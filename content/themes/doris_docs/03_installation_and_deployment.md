# Apache Doris
## 3. Installation and Deployment

This chapter covers deploying an Apache Doris cluster in the classic
**compute-storage coupled** mode (the simplest production setup), plus notes on
Docker, Kubernetes, and the **decoupled** mode. Examples target the **3.x** line.

### Prerequisites

| Requirement | Recommendation |
|-------------|----------------|
| **OS** | Linux x86-64 (AVX2) or ARM64; CentOS/RHEL 7+, Ubuntu 20.04+ |
| **JDK** | JDK 17 for FE (Doris 3.x); set `JAVA_HOME` |
| **Memory** | FE: 8–16 GB+; BE: 16 GB+ per node (more is better) |
| **Disk** | SSD/NVMe for BE storage; separate disk for logs/metadata |
| **Network** | Low-latency LAN; open ports between FE and BE |

#### System Tuning (run on all BE hosts)

```bash
# Raise max open file descriptors
ulimit -n 65536

# Raise max memory map areas (required by BE)
sysctl -w vm.max_map_count=2000000

# Disable swap for predictable performance
swapoff -a

# Disable transparent huge pages (recommended)
echo never > /sys/kernel/mm/transparent_hugepage/enabled
```

#### Key Ports

| Process | Port | Purpose |
|---------|------|---------|
| FE | 9030 | MySQL-protocol query port |
| FE | 8030 | HTTP port (web UI, Stream Load redirect) |
| FE | 9010 | Edit-log / FE-to-FE port |
| FE | 9020 | RPC (Thrift) port |
| BE | 9060 | BE Thrift/heartbeat port |
| BE | 8040 | BE HTTP port (Stream Load entry) |
| BE | 9050 | BE heartbeat service port |
| BE | 8060 | BE BRPC port |

### Download and Lay Out the Binaries

```bash
# Download the official binary release (example version)
wget https://apache-doris-releases.oss-accelerate.aliyuncs.com/apache-doris-3.0.x-bin-x64.tar.gz
tar -zxvf apache-doris-3.0.x-bin-x64.tar.gz
mv apache-doris-3.0.x-bin-x64 /opt/doris

# Layout:
#   /opt/doris/fe   -> Frontend
#   /opt/doris/be   -> Backend
```

### Configure and Start the Frontend (FE)

Edit `/opt/doris/fe/conf/fe.conf`:

```properties
# Bind FE to the correct subnet (CIDR of this host's NIC)
priority_networks = 10.1.3.0/24

# Metadata directory (defaults to ${DORIS_HOME}/doris-meta)
meta_dir = /opt/doris/fe/doris-meta

# JVM heap; size to available memory
JAVA_OPTS="-Xmx8192m -XX:+UseG1GC"

# MySQL-compatible table name case handling (0=sensitive,1/2=insensitive)
lower_case_table_names = 0
```

Start the FE as the first (Master) node:

```bash
/opt/doris/fe/bin/start_fe.sh --daemon
```

### Configure and Start the Backend (BE)

Edit `/opt/doris/be/conf/be.conf`:

```properties
priority_networks = 10.1.3.0/24

# One or more storage paths; specify medium per path
storage_root_path = /data1/doris,medium:SSD;/data2/doris,medium:HDD

# Memory limit for the BE process (percentage or absolute)
mem_limit = 80%
```

Create the data directories and start the BE:

```bash
mkdir -p /data1/doris /data2/doris
/opt/doris/be/bin/start_be.sh --daemon
```

### Register Nodes in the Cluster

Connect to the FE with the MySQL client and register the BEs (and any
additional FE nodes):

```bash
mysql -h 10.1.3.10 -P 9030 -u root
```

```sql
-- Add Backend nodes (host:heartbeat_port)
ALTER SYSTEM ADD BACKEND "10.1.3.11:9050";
ALTER SYSTEM ADD BACKEND "10.1.3.12:9050";
ALTER SYSTEM ADD BACKEND "10.1.3.13:9050";

-- Verify
SHOW BACKENDS\G        -- look for Alive: true
SHOW FRONTENDS\G
```

### High-Availability FE Setup

Add Follower/Observer FEs after the first Master is up:

```sql
-- On the Master FE
ALTER SYSTEM ADD FOLLOWER "10.1.3.21:9010";
ALTER SYSTEM ADD OBSERVER "10.1.3.31:9010";
```

Then start each new FE pointing at an existing node (the `--helper`):

```bash
/opt/doris/fe/bin/start_fe.sh --helper 10.1.3.10:9010 --daemon
```

Run **3 Followers** for a fault-tolerant metadata quorum; add **Observers** to
scale read concurrency.

### Secure the Root Account

```sql
SET PASSWORD FOR 'root' = PASSWORD('a-strong-password');
```

### Quick Start with Docker

For a single-node trial, official Docker images exist for FE and BE:

```bash
# Example: run an all-in-one FE for evaluation (illustrative)
docker run -itd --name doris-fe \
  -p 8030:8030 -p 9030:9030 \
  -e FE_SERVERS="fe1:127.0.0.1:9010" \
  -e FE_ID=1 \
  apache/doris:fe-3.0.x
```

### Kubernetes Deployment

For production on Kubernetes, use the **Doris Operator** (`apache/doris-operator`),
which manages FE and BE StatefulSets, supports rolling upgrades, and offers a
dedicated path for the **separating storage-compute (decoupled)** mode.

### Notes on the Decoupled (3.0+) Deployment

The decoupled mode requires additional components beyond FE/BE:

- A **Meta Service (MS)** process (and a supporting transactional KV store,
  e.g., FoundationDB) for stateless metadata.
- A **shared storage backend** — S3-compatible object storage, OSS, or HDFS.

BEs are configured to use the shared storage as the data tier and a local
directory only as a **cache**. Consult the official "Separating Storage Compute"
deployment guide for the exact MS bootstrap and storage-vault configuration.

### Verifying the Cluster

```sql
SHOW BACKENDS\G       -- all Alive: true, no errors
SHOW FRONTENDS\G      -- Master + Followers/Observers Alive

CREATE DATABASE smoke;
USE smoke;
CREATE TABLE t (k INT) DISTRIBUTED BY HASH(k) BUCKETS 3
  PROPERTIES("replication_num"="3");
INSERT INTO t VALUES (1),(2),(3);
SELECT COUNT(*) FROM t;   -- expect 3
```

### Key Takeaways

- A minimal Doris cluster needs only **FE and BE** binaries — no external
  dependencies in coupled mode.
- Always set **`priority_networks`** on both FE and BE, and apply BE host tuning
  (`vm.max_map_count`, `ulimit -n`, disable swap).
- Bring up the **Master FE first**, register **BEs** with
  `ALTER SYSTEM ADD BACKEND`, then add **Followers/Observers** with `--helper`.
- Use **3 Followers** for FE high availability and **Observers** for read scaling.
- **Docker** suits trials; the **Doris Operator** is the production path on
  Kubernetes; the **3.0 decoupled mode** additionally needs a **Meta Service** and
  **object/HDFS shared storage**.
