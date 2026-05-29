# OpenTSDB
## 4. TSD Daemon Setup And Configuration

The **TSD** (Time Series Daemon) is the OpenTSDB server process. It listens for writes and
queries, talks to HBase, and serves the GUI. This topic covers running the TSD and the
configuration properties you will actually tune.

### Launching The TSD

```bash
tsdb tsd --config=/etc/opentsdb/opentsdb.conf
```

The `tsdb` wrapper sets the classpath and invokes
`net.opentsdb.tools.TSDMain`. Properties can be supplied via the config file, repeated
`--property=value` flags, or JVM system properties — config file is the norm.

### Anatomy Of opentsdb.conf

The config file is a flat `key = value` properties file. The most important keys:

```properties
# --- Network ---
tsd.network.port = 4242
tsd.network.bind = 0.0.0.0
tsd.network.async_io = true
tsd.network.worker_threads = 8
tsd.network.keep_alive = true

# --- HTTP / GUI ---
tsd.http.staticroot = /usr/share/opentsdb/static/
tsd.http.cachedir = /tmp/opentsdb
tsd.http.request.enable_chunked = true
tsd.http.request.max_chunk = 16384

# --- Core behavior ---
tsd.core.auto_create_metrics = true
tsd.core.auto_create_tagks = true
tsd.core.auto_create_tagvs = true
tsd.core.meta.enable_realtime_ts = false

# --- Storage / HBase ---
tsd.storage.hbase.zk_quorum = zk1:2181,zk2:2181,zk3:2181
tsd.storage.hbase.zk_basedir = /hbase
tsd.storage.hbase.data_table = tsdb
tsd.storage.hbase.uid_table = tsdb-uid
tsd.storage.hbase.meta_table = tsdb-meta
tsd.storage.hbase.tree_table = tsdb-tree
tsd.storage.flush_interval = 1000

# --- Compactions / appends ---
tsd.storage.enable_compaction = true
tsd.storage.enable_appends = false
```

### Key Properties Explained

| Property | What It Controls |
|----------|------------------|
| `tsd.network.port` | TCP port for telnet `put` **and** HTTP API (default 4242). |
| `tsd.core.auto_create_metrics` | If `false`, unknown metrics are **rejected** (recommended for prod). |
| `tsd.storage.hbase.zk_quorum` | ZooKeeper ensemble locating HBase. |
| `tsd.storage.flush_interval` | Max ms before buffered writes are flushed to HBase. |
| `tsd.storage.enable_compaction` | Whether the TSD compacts rows after their hour passes. |
| `tsd.storage.enable_appends` | Use HBase append-style columns instead of compactions. |
| `tsd.query.timeout` | Max ms a query may run before aborting. |

### Auto-Create Settings: A Production Decision

`auto_create_metrics = true` is convenient in dev but dangerous in prod: a typo or a
runaway client can mint millions of bogus metrics and exhaust the UID space. The common
pattern is **`auto_create_tagks`/`auto_create_tagvs = true`** (tag values change constantly)
but **`auto_create_metrics = false`**, pre-assigning the legitimate metric set.

### JVM Tuning

The TSD is a JVM. Set heap and GC in the environment the wrapper reads
(e.g. `JVMARGS` / `OPENTSDB_OPTS`):

```bash
export JVMARGS="-Xms4g -Xmx4g \
  -XX:+UseG1GC -XX:MaxGCPauseMillis=200 \
  -XX:+HeapDumpOnOutOfMemoryError"
```

Keep heap moderate (4–8 GB); the heavy lifting and caching happen in HBase, not the TSD.

### Running Multiple TSDs

Because TSDs are stateless, run several per host or across hosts and front them with a TCP
load balancer (HAProxy, nginx stream, or a hardware LB) on port 4242. Writers and readers
can share a pool, or you can dedicate pools (see the scaling topic).

### Validating A Running TSD

```bash
# Version & build info
curl http://tsd:4242/api/version

# Live config dump
curl http://tsd:4242/api/config

# Internal stats (great for monitoring)
curl http://tsd:4242/api/stats
```

### Logging

OpenTSDB uses **Log4j**; logging is controlled by a `logback.xml` / `log4j.properties`
shipped in the config dir. Send TSD logs to your central log system and watch for
`HBaseException`, UID exhaustion warnings, and slow-query messages.

### Graceful Shutdown

Stop via the service manager (`systemctl stop opentsdb`) or send `SIGTERM`. The TSD flushes
buffered writes on a clean shutdown; a `kill -9` can drop unflushed points.

### Key Takeaways

- One config file drives the TSD; the critical knobs are **port**, **zk_quorum**,
  **auto_create_metrics**, and **compaction/append** mode.
- Disable `auto_create_metrics` in production to protect the UID space.
- Tune JVM heap modestly with **G1GC**; HBase does the heavy lifting.
- Use `/api/version`, `/api/config`, and `/api/stats` to validate and monitor.

### References

- Configuration reference: https://opentsdb.net/docs/build/html/user_guide/configuration.html
