# OpenTSDB
## 3. Installation And Dependencies

Installing OpenTSDB means standing up its dependency stack first — a **JVM**, a running
**HBase** cluster, and the **ZooKeeper** ensemble HBase depends on — then deploying the TSD
itself and creating its HBase tables. This topic walks the full bootstrap.

### Dependency Matrix

| Component | Purpose | Typical Version |
|-----------|---------|-----------------|
| **Java (JRE/JDK)** | Runs the TSD (JVM) | Java 8+ (Java 8/11 common) |
| **Apache HBase** | Durable storage | 1.x or 2.x |
| **Apache ZooKeeper** | HBase coordination | 3.4+ (bundled or standalone) |
| **HDFS (Hadoop)** | HBase's filesystem (distributed mode) | 2.x/3.x |
| **GnuPlot** | Renders graphs in the built-in GUI (optional) | 4.2+ |

OpenTSDB itself is distributed as a JAR plus helper scripts, or as `.deb`/`.rpm` packages.

### Step 1: Install Java

```bash
# Debian/Ubuntu
sudo apt-get install -y openjdk-11-jre-headless
java -version
```

### Step 2: Stand Up HBase

For evaluation you can run HBase in **standalone mode** (HBase manages its own ZooKeeper
and uses the local filesystem). For production, run **distributed HBase on HDFS** with an
external ZooKeeper ensemble.

Minimal standalone `hbase-site.xml`:

```xml
<configuration>
  <property>
    <name>hbase.rootdir</name>
    <value>file:///var/hbase</value>
  </property>
  <property>
    <name>hbase.zookeeper.property.dataDir</name>
    <value>/var/zookeeper</value>
  </property>
</configuration>
```

Start it and confirm:

```bash
$HBASE_HOME/bin/start-hbase.sh
echo "status" | $HBASE_HOME/bin/hbase shell
```

### Step 3: Install OpenTSDB

From a package:

```bash
# RPM-based
sudo rpm -ivh opentsdb-2.4.1.noarch.rpm
# Debian-based
sudo dpkg -i opentsdb-2.4.1_all.deb
```

From source:

```bash
git clone https://github.com/OpenTSDB/opentsdb.git
cd opentsdb
./build.sh        # produces build/opentsdb-*.jar and the tsdb wrapper script
```

### Step 4: Create The HBase Tables

OpenTSDB ships a `create_table.sh` script that creates `tsdb`, `tsdb-uid`, `tsdb-meta`, and
`tsdb-tree` with the correct column families and compression.

```bash
env COMPRESSION=SNAPPY HBASE_HOME=/opt/hbase \
    /usr/share/opentsdb/tools/create_table.sh
```

This produces tables with the **`t`** column family on `tsdb` (data), and **`id`** / **`name`**
families on `tsdb-uid`. Verify in the HBase shell:

```
hbase> list
TABLE
tsdb
tsdb-meta
tsdb-tree
tsdb-uid
```

### Step 5: Minimal Configuration

Create `/etc/opentsdb/opentsdb.conf`:

```properties
tsd.network.port = 4242
tsd.http.staticroot = /usr/share/opentsdb/static/
tsd.http.cachedir = /tmp/opentsdb
tsd.core.auto_create_metrics = true
tsd.storage.hbase.zk_quorum = zk1:2181,zk2:2181,zk3:2181
```

### Step 6: Start The TSD

```bash
tsdb tsd --config=/etc/opentsdb/opentsdb.conf
```

Or as a service (systemd unit shipped with the package):

```bash
sudo systemctl enable --now opentsdb
sudo systemctl status opentsdb
```

Confirm it is alive:

```bash
curl http://localhost:4242/api/version
# {"version":"2.4.1", ...}
```

### Deployment Topologies

- **Standalone/dev** — single host running HBase standalone + one TSD.
- **Small prod** — dedicated HBase cluster (3+ RegionServers), 2–3 TSDs behind a load
  balancer.
- **Large prod** — many RegionServers, dozens of TSDs, salting enabled, separate ingest and
  query TSD pools.

### Common Pitfalls

- **ZooKeeper quorum mismatch** — `tsd.storage.hbase.zk_quorum` must point at the same
  ensemble HBase uses.
- **Missing tables** — the TSD logs `TableNotFoundException` if `create_table.sh` was not
  run.
- **Clock skew** — HBase and TSD hosts must run NTP; timestamps are central to everything.
- **Compression codec** — install Snappy/LZO natives on RegionServers or table creation
  fails.

### Key Takeaways

- Dependency order: **Java → ZooKeeper → HBase (→ HDFS) → tables → TSD**.
- Use `create_table.sh` (with a compression codec) to build the four tables.
- `tsd.storage.hbase.zk_quorum` is the critical link from TSD to storage.
- Validate with `/api/version` and the HBase shell `list` command.

### References

- Installation guide: https://opentsdb.net/docs/build/html/installation.html
- HBase: https://hbase.apache.org/
