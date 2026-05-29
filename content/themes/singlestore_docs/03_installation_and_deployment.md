# SingleStore
## 3. Installation and Deployment

SingleStore can run as a fully managed cloud service (**Helios**) or be **self-managed** on VMs, bare metal, or Kubernetes. This chapter covers all three paths plus the tooling you use to operate a cluster.

### Option A — SingleStore Helios (Managed Cloud)

Helios is the fastest way to start. You create a **workspace group** (the compute fabric) in a region/cloud, then one or more **workspaces** within it.

Key Helios concepts:

- **Workspace group** — a logical container bound to a cloud region and a shared storage layer (object storage like S3).
- **Workspace** — an independently scalable compute unit (sized in "vCPU" classes such as S-2, S-4, S-8). Multiple workspaces can attach to the same databases for **workload isolation** (e.g., one for ingest, one for analytics).
- **Helios connects to object storage as the source of truth** (Bottomless architecture), so compute can scale and even be suspended independently of stored data.

You provision via the **SingleStore Portal** (portal.singlestore.com), the Management API, or Terraform. Once running, connect with any MySQL client to the workspace endpoint.

### Option B — Self-Managed with Toolbox

For self-hosted clusters, **SingleStore Toolbox** (`sdb-toolbox`) is the cluster lifecycle CLI. The workflow:

```bash
# 1. Install Toolbox on a deployment host (Linux x86_64/ARM64)
sudo yum install -y singlestoredb-toolbox     # RHEL/CentOS
# or
sudo apt-get install -y singlestoredb-toolbox # Debian/Ubuntu

# 2. Register the hosts that will run nodes (passwordless SSH required)
sdb-deploy setup-cluster \
  --master-host 10.0.0.10 \
  --aggregator-hosts 10.0.0.11 \
  --leaf-hosts 10.0.0.12,10.0.0.13,10.0.0.14 \
  --license "<YOUR_LICENSE_KEY>" \
  --password "<ROOT_PASSWORD>"
```

`setup-cluster` installs the engine on every host, starts a Master Aggregator, child aggregator(s), and leaf nodes, then bootstraps the cluster. Behind the scenes it uses `sdb-admin` for fine-grained operations:

```bash
sdb-admin list-nodes              # show all nodes and roles
sdb-admin create-node --host 10.0.0.15 --port 3306
sdb-admin add-leaf  --memsql-id <id>
sdb-admin restart-node --memsql-id <id>
sdb-admin update-config --key maximum_memory --value 60000 --all
```

#### Minimum production topology

A redundancy-2 (HA) cluster needs at least:

- 1 Master Aggregator host
- 1 Child Aggregator host (so MA can fail over)
- 2 Leaf hosts (one per **availability group** so partitions have replicas)

### Option C — Kubernetes with the SingleStore Operator

For containerized deployments, the **SingleStore Kubernetes Operator** manages clusters declaratively via a `MemsqlCluster` Custom Resource:

```yaml
apiVersion: memsql.com/v1alpha1
kind: MemsqlCluster
metadata:
  name: singlestore-cluster
spec:
  license: "<BASE64_LICENSE>"
  adminHashedPassword: "<HASH>"
  redundancyLevel: 2
  aggregatorSpec:
    count: 2
    height: 0.5
    storageGB: 256
    storageClass: gp3
  leafSpec:
    count: 4
    height: 1
    storageGB: 1024
    storageClass: gp3
```

```bash
kubectl apply -f operator-deployment.yaml   # install the operator
kubectl apply -f singlestore-cluster.yaml   # create the cluster
kubectl get memsqlclusters
```

The operator handles pod scheduling, StatefulSets, persistent volumes, rolling upgrades, and leaf rebalancing.

### Configuration Essentials

Engine variables are set per node and are critical for stability:

```sql
-- View and set global/engine variables
SHOW VARIABLES LIKE 'maximum_memory';
SET GLOBAL maximum_table_memory = 50000;   -- MB cap for in-memory rowstore data
```

Important variables to plan for:

| Variable | Purpose |
|----------|---------|
| `maximum_memory` | Hard memory ceiling for the node process. |
| `maximum_table_memory` | Cap on memory used by rowstore table data. |
| `snapshot_trigger_size` | Controls how often rowstore snapshots flush. |
| `columnstore_segment_rows` | Rows per columnstore segment (default 1,024,000). |
| `redundancy_level` | 1 (no replicas) or 2 (HA). |

### Storage Layout (Self-Managed)

Each node uses local disk for:
- **Data** (`datadir`) — rowstore snapshots, columnstore segment blob files, transaction logs.
- **Plancache** — compiled query plans.
- **Tracelogs / audit logs**.

In Helios and Bottomless self-managed setups, columnstore blobs are continuously backed by **object storage**, decoupling durability from local disk.

### Post-Install Validation

```bash
sdb-admin query --sql "SELECT @@memsql_version;"
sdb-report collect            # gather a diagnostic bundle for support
```

```sql
SELECT * FROM information_schema.MV_NODES;
SHOW LEAVES;
SHOW AGGREGATORS;
```

### Key Takeaways

- **Helios** is the managed path: create a workspace group + workspaces; compute scales independently of object-storage-backed data.
- **Self-managed** clusters are deployed and operated with **Toolbox** (`sdb-deploy`, `sdb-admin`, `sdb-report`).
- **Kubernetes** deployments use the **SingleStore Operator** and a `MemsqlCluster` CR for declarative lifecycle management.
- A minimal HA topology is MA + child aggregator + 2 leaves with **redundancy level 2**.
- Plan memory variables (`maximum_memory`, `maximum_table_memory`) and **partition count** before going to production — partition count is fixed for a database's life.
