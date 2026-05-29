# QuestDB
## 3. Installation And Setup

QuestDB ships as a single self-contained binary and can be installed in many ways: Docker, native binaries, Homebrew, Kubernetes (Helm), or QuestDB Cloud. This section covers getting a running instance and the essentials of the data directory and configuration.

### Docker (Quickest Start)

```bash
docker run -d --name questdb \
  -p 9000:9000 \
  -p 8812:8812 \
  -p 9009:9009 \
  -p 9003:9003 \
  -v "$(pwd)/qdb_data:/var/lib/questdb" \
  questdb/questdb:latest
```

| Port | Use |
|------|-----|
| 9000 | REST API + Web Console |
| 8812 | PostgreSQL wire protocol |
| 9009 | ILP over TCP |
| 9003 | Prometheus metrics / health |

Always mount a volume (`-v`) so data survives container restarts. Pin a specific version tag (e.g. `questdb/questdb:9.4.0`) in production rather than `latest`.

### Native Binary

```bash
# Download and extract the no-JVM or bundled-JVM tarball
tar -xvf questdb-<version>-rt-linux-x86-64.tar.gz
cd questdb-<version>-rt-linux-x86-64

# Start / stop / status
./bin/questdb.sh start -d /var/lib/questdb
./bin/questdb.sh status
./bin/questdb.sh stop
```

QuestDB requires a recent JDK if you use the no-JVM build; the bundled-JVM (`-rt-`) builds include a compatible runtime.

### Homebrew (macOS)

```bash
brew install questdb
questdb start          # data dir defaults under the Homebrew prefix
questdb stop
```

### Kubernetes With Helm

```bash
helm repo add questdb https://helm.questdb.io/
helm repo update
helm install my-questdb questdb/questdb \
  --set metrics.enabled=true
```

Override server settings via a `values.yaml` (e.g., to enable the metrics endpoint, set resource limits, or attach a PersistentVolume).

### The Data Root Directory

QuestDB stores everything under a single **root directory** (default `/var/lib/questdb` in Docker). Its structure:

```
/var/lib/questdb/
  conf/        # server.conf, mime.types, log config
  db/          # table data (one dir per table, partitions inside)
  log/         # server logs
  public/      # Web Console static assets
  snapshot/    # snapshot metadata
```

### Configuration Files

The main config file is `conf/server.conf`, a flat `key=value` file:

```ini
# Networking
http.bind.to=0.0.0.0:9000
pg.net.bind.to=0.0.0.0:8812
line.tcp.net.bind.to=0.0.0.0:9009

# Default partitioning behaviour and WAL
cairo.wal.enabled.default=true

# Shared worker pool
shared.worker.count=8

# Prometheus metrics
metrics.enabled=true
```

Every setting can also be supplied as an **environment variable** by uppercasing and replacing dots with underscores and prefixing `QDB_`:

```bash
export QDB_HTTP_BIND_TO=0.0.0.0:9000
export QDB_PG_PASSWORD=mySecret
export QDB_SHARED_WORKER_COUNT=8
```

Environment variables override `server.conf`, which is convenient for containers and Kubernetes secrets.

### System Requirements And Tuning

- **Memory**: QuestDB relies heavily on the OS page cache; more RAM means more hot data cached.
- **Disk**: prefer fast NVMe SSDs; columnar I/O is sequential but heavy.
- **File descriptors**: each open column file consumes an fd. Raise the OS limit:

```bash
ulimit -n 1048576              # session
# /etc/security/limits.conf:   * - nofile 1048576
```

- **max_map_count** (Linux): memory-mapped files require a high vm limit:

```bash
sysctl -w vm.max_map_count=1048576
```

Failing to raise these limits causes "too many open files" or mmap errors under load.

### First Connection

```bash
# REST query
curl -G "http://localhost:9000/exec" --data-urlencode "query=SELECT 1"

# PGWire (default creds admin/quest in open source)
psql -h localhost -p 8812 -U admin -d qdb
```

### QuestDB Cloud

For a fully managed option, **QuestDB Cloud** provisions instances with built-in monitoring, backups, and TLS. It removes the operational burden of capacity planning and OS tuning, at the cost of cloud hosting.

### Key Takeaways

- Docker with a mounted volume is the fastest path; pin versions for production.
- All state lives under one **root directory** with `conf/`, `db/`, `log/` subfolders.
- Configure via `server.conf` or `QDB_*` environment variables (env wins).
- Raise OS limits for **file descriptors** and **vm.max_map_count** before production load.
- Helm (Kubernetes) and QuestDB Cloud are first-class deployment options.
