# TigerGraph
## 3. Installation and Setup (Self-Managed and Cloud)

TigerGraph can be run as a fully managed cloud service (**TigerGraph Savanna**) or installed and operated yourself (**TigerGraph DB**) on Linux, bare metal, VMs, or Kubernetes. This chapter covers both paths plus first-time configuration and verification.

### Option A: TigerGraph Savanna (Managed Cloud)

**Savanna** is TigerGraph's cloud-native Graph-as-a-Service, accessible at `tgcloud.io`. It runs on AWS (with GCP and Azure expansion underway) and lets you scale **compute and storage independently**.

Setup flow:

1. Sign up / log in at `https://tgcloud.io`.
2. Create an **Organization** and invite team members with roles.
3. Create a **Workspace**, choosing:
   - TigerGraph **version**,
   - **compute size** (instance class / cores / RAM),
   - **replication factor** (1, 2, or 3 for HA),
   - **partitioning factor** for large datasets.
4. Optionally start from a **Solution Kit** (prebuilt schema + queries for fraud, recommendations, entity resolution, KYC, customer 360, supply chain, etc.).
5. Connect via the built-in **GraphStudio**, **GSQL Editor**, or the REST API.

Savanna conveniences:

- **Backups** on by default (daily), with daily/weekly/monthly/ad-hoc schedules.
- **High-speed ingestion** from Snowflake, Spark, Delta Lake, Iceberg, and Postgres.
- **Bring Your Own Cloud (BYOC)** for enterprise customers needing to deploy in their own account.
- Workspaces can be **paused** to save cost and resumed on demand.

### Option B: Self-Managed Install on Linux

#### Hardware and Software Requirements

| Resource | Development minimum | Production recommendation |
|----------|--------------------|--------------------------|
| CPU | x86_64, 4 cores | 8+ cores, >= 3.2 GHz clock |
| RAM | 8 GB | 32 GB+ (scales with data) |
| Disk | SSD (required) | NVMe SSD, sized to data + headroom |
| OS | 64-bit Linux (RHEL/CentOS, Ubuntu, etc.) | Same |

> SSD is **required**, not optional. HDDs cause timeouts and timing issues in the engine.

#### Install Steps

Download the tarball from TigerGraph, extract, and run the installer:

```bash
tar -xzf tigergraph-<version>-offline.tar.gz
cd tigergraph-<version>-offline
sudo ./install.sh                 # interactive single-node install
```

For non-interactive or cluster installs, supply a configuration file:

```bash
sudo ./install.sh -n              # non-interactive using install_conf.json
```

After installation, switch to the TigerGraph OS user (default `tigergraph`) and load the environment:

```bash
sudo su - tigergraph
source ~/.bashrc
```

### Managing the Server with gadmin

**gadmin** (TigerGraph Graph Administrator) is the primary CLI for managing services and configuration.

```bash
gadmin start all          # start all services
gadmin status             # show status of every service
gadmin stop all           # stop all services
gadmin restart gpe gse    # restart specific components
gadmin version            # show installed version
```

Configuration is managed with the `gadmin config` family:

```bash
gadmin config get GPE.BasicConfig.Env         # read a setting
gadmin config set RESTPP.Factory.DefaultQueryTimeoutSec 60
gadmin config apply -y                          # apply staged changes
gadmin restart restpp -y                        # restart affected service
```

Licensing:

```bash
gadmin license set <LICENSE_KEY>
gadmin license status
```

#### Post-Install Verification

```bash
gadmin status            # all services should report "Running" / "Online"
```

Verify the GSQL shell connects:

```bash
gsql version
gsql                     # opens interactive GSQL shell
GSQL> ls                 # list catalog (empty on a fresh install)
GSQL> quit
```

### Option C: Kubernetes (TigerGraph Operator)

For containerized, self-managed deployments, TigerGraph provides a **Kubernetes Operator** that manages clusters as a Custom Resource. After installing the operator, a cluster is declared with a manifest specifying size, replication, and storage class:

```bash
kubectl tg create --cluster-name mygraph \
  --size 3 --ha 2 \
  --cpu 8 --memory 32Gi \
  --storage-class standard --storage-size 100Gi \
  --namespace tigergraph
```

The operator handles provisioning, scaling, and rolling upgrades of pods backed by persistent volumes.

### First Graph: End-to-End Smoke Test

```sql
gsql
CREATE VERTEX Person (PRIMARY_ID id STRING, name STRING)
CREATE UNDIRECTED EDGE Knows (FROM Person, TO Person)
CREATE GRAPH Test (Person, Knows)

USE GRAPH Test
INSERT INTO Person VALUES ("p1", "Ada")
INSERT INTO Person VALUES ("p2", "Linus")
INSERT INTO Knows VALUES ("p1", "p2")

SELECT count(*) FROM Person      # interactive built-in count
```

### Connecting Applications

- **REST**: every installed query is a REST endpoint served by RESTPP (default port `9000`).
- **GraphStudio / Insights**: browser UI (default port `14240`).
- **Client SDKs**: `pyTigerGraph` (Python), plus JDBC and REST-based clients.

```python
import pyTigerGraph as tg
conn = tg.TigerGraphConnection(host="https://your-host", graphname="Test")
conn.getToken(conn.createSecret())
print(conn.getVertexCount("Person"))
```

### Key Takeaways

- Choose **Savanna** for a managed, cloud-native experience with independent compute/storage scaling, automatic backups, and solution kits; choose **self-managed** for full control on Linux, bare metal, VMs, or Kubernetes.
- Self-managed deployments **require SSD**, at least 4 cores for dev (8+ for production), and adequate RAM scaled to data size.
- **gadmin** is the operational CLI: `start`, `stop`, `status`, `config get/set/apply`, `license`, and `restart`.
- The **Kubernetes Operator** declaratively manages cluster size, HA, and storage for containerized installs.
- Verify any install with `gadmin status` and a quick GSQL schema/insert/select smoke test; connect apps over **REST (9000)**, the **UI (14240)**, or **pyTigerGraph**.
