# QuestDB
## 27. Configuration And Tuning

QuestDB exposes hundreds of settings in `server.conf` (or via `QDB_*` environment variables). This section organizes the most impactful ones by area and gives sane production starting points.

### Configuration Sources And Precedence

1. **Environment variables** (`QDB_<KEY_WITH_UNDERSCORES>`) — highest precedence; ideal for containers/Kubernetes secrets.
2. **`conf/server.conf`** — the persistent file.
3. **Built-in defaults** — used when unset.

```bash
export QDB_SHARED_WORKER_COUNT=8
export QDB_PG_PASSWORD=strong-secret
```

### Networking

```ini
http.bind.to=0.0.0.0:9000
pg.net.bind.to=0.0.0.0:8812
line.tcp.net.bind.to=0.0.0.0:9009
metrics.enabled=true                 # metrics + health on 9003

# Connection limits
http.net.connection.limit=256
pg.net.connection.limit=64
line.tcp.net.connection.limit=256
```

### Worker Pools

```ini
# General-purpose pool: queries + WAL apply + housekeeping
shared.worker.count=8

# Dedicated WAL apply parallelism (across tables)
wal.apply.worker.count=4

# ILP/TCP writer workers
line.tcp.writer.worker.count=4
line.tcp.io.worker.count=4
```

Rule of thumb: set `shared.worker.count` near the core count, leaving a couple of cores for the OS and dedicated pools. Over-subscribing workers causes context-switch thrash.

### Storage Engine (Cairo)

```ini
# Default to WAL + partitioning for new tables
cairo.wal.enabled.default=true

# Out-of-order merge memory per column (default 8M; writer uses ~2x)
cairo.o3.column.memory.size=8M

# Commit/visibility batching
cairo.commit.lag=...
cairo.max.uncommitted.rows=...
```

For O3-heavy workloads with many columns/tables, **lower** `cairo.o3.column.memory.size` (range ~128K–8M) to cut RAM; for few large tables you can keep it high for merge speed.

### SQL Engine

```ini
# JIT compilation of filters (x86 + ARM64)
cairo.sql.jit.mode=on

# Page frame parallelism
cairo.page.frame.shard.count=4
cairo.page.frame.reduce.queue.capacity=64
```

### Symbol Defaults

```ini
# Default symbol capacity for auto-created columns/tables
cairo.default.symbol.capacity=256
```

Override per-table with `SYMBOL CAPACITY n` for known high-cardinality columns rather than inflating the global default.

### Ingestion (ILP)

```ini
line.http.enabled=true
line.auto.create.new.tables=true
line.auto.create.new.columns=true

# TCP authentication (JWK public key)
line.tcp.auth.db.path=conf/auth.txt
```

In production, consider disabling auto-creation and pre-defining schemas for control.

### Security

```ini
http.user=admin
http.password=strong-secret
pg.user=admin
pg.password=strong-secret
pg.readonly.user.enabled=true

# Enterprise TLS
tls.enabled=true
http.tls.cert.path=/etc/questdb/certs/server.crt
http.tls.private.key.path=/etc/questdb/certs/server.key
```

### Logging

```ini
# conf/log.conf
writers=stdout,file
w.file.level=INFO,ERROR,CRITICAL
w.file.location=log/questdb.log.${date:yyyyMMdd}
```

### OS-Level Tuning (Critical)

These are outside `server.conf` but essential:

```bash
# File descriptors (each column file uses one)
ulimit -n 1048576

# Linux memory-map limit for mmap-heavy storage
sysctl -w vm.max_map_count=1048576
```

Failing to raise these causes "too many open files" or mmap allocation errors under load.

### A Production Starting Point

```ini
http.bind.to=0.0.0.0:9000
pg.net.bind.to=0.0.0.0:8812
line.tcp.net.bind.to=0.0.0.0:9009
metrics.enabled=true

cairo.wal.enabled.default=true
shared.worker.count=12
wal.apply.worker.count=4
cairo.sql.jit.mode=on
cairo.o3.column.memory.size=2M

http.user=admin
http.password=${env:QDB_HTTP_PASSWORD}
pg.password=${env:QDB_PG_PASSWORD}
```

Then load-test and adjust workers and O3 memory based on observed apply lag and RAM.

### Verifying Configuration

```sql
-- Inspect effective build/runtime info
SELECT * FROM build();

-- Confirm table-level settings
SELECT name, walEnabled, partitionBy, dedup FROM tables();
```

### Key Takeaways

- Configure via **`server.conf`** or **`QDB_*` env vars** (env wins); secrets belong in env/secret stores.
- Tune **worker pools** (`shared.worker.count`, `wal.apply.worker.count`) near core count.
- Tune **Cairo** O3 memory (`cairo.o3.column.memory.size`) for your column/table breadth; keep **JIT on**.
- Raise OS **file-descriptor** and **`vm.max_map_count`** limits—these are mandatory for production.
- Start from a baseline config, then **load-test** and adjust by observed apply lag and memory.
