# CockroachDB
## 3. Installation & Cluster Setup

This chapter covers installing CockroachDB and standing up clusters — from a quick local demo to a secure, multi-node production-style deployment, including Docker and Kubernetes.

### Installing the Binary

CockroachDB ships as a single self-contained binary. On macOS and Linux:

```bash
# macOS (Homebrew)
brew install cockroachdb/tap/cockroach

# Linux (download a specific version)
curl https://binaries.cockroachdb.com/cockroach-v25.4.0.linux-amd64.tgz | tar -xz
sudo cp cockroach-v25.4.0.linux-amd64/cockroach /usr/local/bin/

# Verify
cockroach version
```

### Quick Start: Local Single Node (Insecure)

For development only — never use `--insecure` in production:

```bash
cockroach start-single-node \
  --insecure \
  --store=node1 \
  --listen-addr=localhost:26257 \
  --http-addr=localhost:8080 \
  --background

# Open the SQL shell
cockroach sql --insecure --host=localhost:26257
```

The **DB Console** (web UI) is now available at `http://localhost:8080`.

### Running a Local Multi-Node Cluster

To simulate a real cluster on one machine, start three nodes that point at each other via `--join`, then initialize:

```bash
cockroach start --insecure --store=node1 \
  --listen-addr=localhost:26257 --http-addr=localhost:8080 \
  --join=localhost:26257,localhost:26258,localhost:26259 --background

cockroach start --insecure --store=node2 \
  --listen-addr=localhost:26258 --http-addr=localhost:8081 \
  --join=localhost:26257,localhost:26258,localhost:26259 --background

cockroach start --insecure --store=node3 \
  --listen-addr=localhost:26259 --http-addr=localhost:8082 \
  --join=localhost:26257,localhost:26258,localhost:26259 --background

# Initialize the cluster (run ONCE against any node)
cockroach init --insecure --host=localhost:26257
```

The `--join` flag is critical: every node uses the **same** join list so they discover one another and form a single cluster. `cockroach init` is run **exactly once** to bootstrap.

### Secure Production Cluster

Production clusters use **TLS certificates** for node-to-node and client-to-node communication. CockroachDB includes a simple CA tooling for getting started:

```bash
# 1. Create the CA key pair
cockroach cert create-ca \
  --certs-dir=certs --ca-key=my-safe-directory/ca.key

# 2. Create a node certificate (list every hostname/IP the node uses)
cockroach cert create-node \
  node1.example.com 10.0.0.1 localhost 127.0.0.1 \
  --certs-dir=certs --ca-key=my-safe-directory/ca.key

# 3. Create a client cert for the root user
cockroach cert create-client root \
  --certs-dir=certs --ca-key=my-safe-directory/ca.key
```

Distribute `certs/` (CA + each node's cert) to the nodes, then start each node securely:

```bash
cockroach start \
  --certs-dir=certs \
  --store=/mnt/data1 \
  --listen-addr=node1.example.com:26257 \
  --http-addr=node1.example.com:8080 \
  --locality=region=us-east1,zone=us-east1-a \
  --cache=.25 --max-sql-memory=.25 \
  --join=node1.example.com:26257,node2.example.com:26257,node3.example.com:26257

cockroach init --certs-dir=certs --host=node1.example.com:26257
```

Then connect securely:

```bash
cockroach sql --certs-dir=certs --host=node1.example.com:26257
```

### Important Start Flags

| Flag | Purpose |
|------|---------|
| `--store` | Disk path (or `type=mem,size=...` for in-memory) |
| `--listen-addr` | Address for inter-node + SQL traffic |
| `--http-addr` | Address for the DB Console |
| `--join` | Addresses of other nodes to form the cluster |
| `--locality` | Topology tags (region/zone) used for placement & multi-region |
| `--cache` | Memory for the storage cache (recommend `.25`) |
| `--max-sql-memory` | Memory budget for SQL operations (recommend `.25`) |
| `--advertise-addr` | Address other nodes/clients use to reach this node |

**Locality** is essential for production: it tells CockroachDB the physical topology so it can spread replicas across failure domains and enable multi-region features. Order tiers from broadest to narrowest, e.g. `--locality=cloud=gcp,region=us-east1,zone=us-east1-b`.

### Docker

```bash
docker run -d --name=roach1 --hostname=roach1 \
  -p 26257:26257 -p 8080:8080 \
  -v "roach1-data:/cockroach/cockroach-data" \
  cockroachdb/cockroach:v25.4.0 start-single-node --insecure
```

### Kubernetes (Operator / Helm)

For production Kubernetes, use the **CockroachDB Kubernetes Operator** or the official Helm chart. A typical operator-managed cluster declares a `CrdbCluster` custom resource:

```yaml
apiVersion: crdb.cockroachlabs.com/v1alpha1
kind: CrdbCluster
metadata:
  name: cockroachdb
spec:
  dataStore:
    pvc:
      spec:
        resources:
          requests:
            storage: 100Gi
  resources:
    requests:
      cpu: "4"
      memory: "16Gi"
  tlsEnabled: true
  nodes: 3
  image:
    name: cockroachdb/cockroach:v25.4.0
```

The operator handles certificates, rolling upgrades, and scaling.

### First Steps After Bootstrap

```sql
-- Create an admin SQL user and a database
CREATE USER app WITH PASSWORD 'a-strong-password';
CREATE DATABASE store;
GRANT ALL ON DATABASE store TO app;

-- For multi-region: tell the cluster which regions exist
SET CLUSTER SETTING cluster.organization = 'My Company';

-- Check cluster health
SHOW DATABASES;
SELECT node_id, address, is_live FROM crdb_internal.gossip_nodes;
```

### Sizing Recommendations

- **At least 3 nodes** in production (so a quorum survives one failure).
- **Minimum ~4 vCPU and 8–16 GB RAM per node**; provision generously for SQL memory.
- Use **fast SSD/NVMe** local storage; avoid network-attached storage with unpredictable latency.
- Run an **odd number** of nodes spread across **distinct failure domains** (zones).
- Keep clock sync tight with **NTP/chrony**; large clock skew triggers node shutdowns.

### Key Takeaways

- CockroachDB is a **single binary**; start nodes with `start`, link them via `--join`, and bootstrap once with `init`.
- Use `start-single-node` or `cockroach demo` for development; never use `--insecure` in production.
- Production clusters require **TLS certs** and meaningful **`--locality`** tags.
- Run **3+ nodes across separate failure domains**, on fast SSDs, with synced clocks.
- Docker and the **Kubernetes Operator / Helm** chart are first-class deployment paths.
- Set `--cache` and `--max-sql-memory` (commonly `.25` each) to control memory usage.
