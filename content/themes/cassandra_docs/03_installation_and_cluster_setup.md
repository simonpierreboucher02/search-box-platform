# Apache Cassandra
## 3. Installation & Cluster Setup

This topic covers installing Apache Cassandra 5.0, configuring a single node, and building a multi-node cluster correctly. The emphasis is on the settings that actually matter for a stable, production-grade ring.

### Prerequisites

- **Java**: Cassandra 5.0 supports **JDK 11 and JDK 17** (JDK 17 recommended). Verify with `java -version`.
- **Python 3** for `cqlsh`.
- **OS**: Linux is standard for production. Use a recent kernel; disable swap.
- **Disk**: Prefer local **SSD/NVMe**. Keep the commit log and data directories on separate devices when possible.
- **Clocks**: Run **NTP/chrony** on every node — Cassandra resolves conflicts by timestamp, so clock skew causes data correctness problems.

### Installation Options

#### Debian/Ubuntu (APT)

```bash
echo "deb https://debian.cassandra.apache.org 50x main" | \
  sudo tee /etc/apt/sources.list.d/cassandra.sources.list
curl -fsSL https://downloads.apache.org/cassandra/KEYS | \
  sudo gpg --dearmor -o /usr/share/keyrings/cassandra-archive.gpg
sudo apt-get update
sudo apt-get install -y cassandra
```

#### RHEL/CentOS (YUM)

```bash
sudo tee /etc/yum.repos.d/cassandra.repo <<'EOF'
[cassandra]
name=Apache Cassandra
baseurl=https://redhat.cassandra.apache.org/50x/
gpgcheck=1
repo_gpgcheck=1
gpgkey=https://downloads.apache.org/cassandra/KEYS
EOF
sudo yum install -y cassandra
```

#### Tarball (any Linux)

```bash
curl -O https://downloads.apache.org/cassandra/5.0.4/apache-cassandra-5.0.4-bin.tar.gz
tar xzf apache-cassandra-5.0.4-bin.tar.gz
cd apache-cassandra-5.0.4
bin/cassandra -f          # run in foreground
```

#### Docker (for local testing)

```bash
docker run --name cass -p 9042:9042 -d cassandra:5.0
docker exec -it cass cqlsh
```

### Verifying a Single Node

```bash
nodetool status
# Datacenter: datacenter1
# ==========
# Status=Up/Down |/ State=Normal/Leaving/Joining/Moving
# --  Address    Load    Tokens  Owns   Host ID    Rack
# UN  127.0.0.1  120 KiB 16      100%   3a1f...     rack1

cqlsh                      # connect
cqlsh> SELECT release_version FROM system.local;
```

`UN` means **U**p / **N**ormal — the healthy state.

### Key Configuration: `cassandra.yaml`

The main config file lives at `/etc/cassandra/cassandra.yaml` (package) or `conf/cassandra.yaml` (tarball). The settings below are the ones you must get right for a cluster.

```yaml
# Cluster identity — MUST be identical on every node in the cluster
cluster_name: 'ProductionCluster'

# Token distribution
num_tokens: 16
allocate_tokens_for_local_replication_factor: 3

# How new nodes find the cluster — list a few stable nodes
seed_provider:
  - class_name: org.apache.cassandra.locator.SimpleSeedProvider
    parameters:
      - seeds: "10.0.0.1,10.0.0.2,10.0.0.3"

# Network — bind to the real NIC, not localhost, for a cluster
listen_address: 10.0.0.11          # inter-node communication
rpc_address: 0.0.0.0               # client (CQL) interface
broadcast_rpc_address: 10.0.0.11

# Topology awareness
endpoint_snitch: GossipingPropertyFileSnitch

# Storage directories
data_file_directories:
  - /var/lib/cassandra/data
commitlog_directory: /var/lib/cassandra/commitlog
hints_directory: /var/lib/cassandra/hints

# Authentication / authorization (production)
authenticator: PasswordAuthenticator
authorizer: CassandraAuthorizer
```

Set rack/DC names per node:

```properties
# cassandra-rackdc.properties
dc=us_east
rack=rack1
```

### Building a Multi-Node Cluster

Follow this order carefully — most cluster problems come from inconsistent config or starting nodes too fast.

1. **Identical `cluster_name`** on all nodes.
2. **Same seed list** on all nodes (use 2–3 seeds per DC; not every node should be a seed).
3. Set per-node `listen_address`, `broadcast_rpc_address`, and the correct `dc`/`rack`.
4. Use **NetworkTopologyStrategy** for all real keyspaces.
5. **Open firewall ports** between nodes:

| Port | Purpose |
|------|---------|
| 7000 | Inter-node (storage), non-TLS |
| 7001 | Inter-node, TLS |
| 7199 | JMX (nodetool) — bind to localhost |
| 9042 | CQL native protocol (clients) |

6. **Start seed nodes first**, one at a time. **Wait for each node to reach `UN`** in `nodetool status` before starting the next. Bootstrapping nodes in parallel can corrupt token allocation.

```bash
sudo systemctl start cassandra
# wait until UN, then start the next node
watch -n2 nodetool status
```

### Adding a Node to an Existing Cluster

1. Install Cassandra with matching version and `cluster_name`.
2. Point it at existing seeds; set its `dc`/`rack`.
3. Ensure `auto_bootstrap: true` (default) so it streams its share of data.
4. Start it; it will join as `UJ` (Joining) then become `UN`.
5. After it is `UN`, run `nodetool cleanup` on the **other** nodes to remove data they no longer own.

```bash
nodetool status            # confirm UJ -> UN
nodetool cleanup           # run on pre-existing nodes
```

### Removing a Node

```bash
# Graceful decommission (node is alive) — streams its data away first
nodetool decommission

# Dead node that cannot be recovered — run from another node
nodetool removenode <Host-ID>
nodetool removenode force        # if it stalls
```

### Initial Sanity Checks

```bash
nodetool status            # all nodes UN, ownership balanced
nodetool describecluster   # one schema version across the cluster
nodetool gossipinfo        # gossip state per node
nodetool info              # load, heap, uptime for the local node
```

A **single schema version** in `describecluster` is critical — schema disagreement means a node missed a DDL change.

### Production Hardening Checklist

- Disable swap (`swapoff -a`) and set `vm.max_map_count=1048575`.
- Use `GossipingPropertyFileSnitch`, never `SimpleSnitch`, in production.
- Set the JVM heap appropriately (commonly 8–16 GB; do not exceed ~31 GB to keep compressed oops). Cassandra 5.0 defaults to **G1GC**.
- Enable authentication/authorization before exposing port 9042.
- Use at least **RF=3 per DC** and **NetworkTopologyStrategy**.
- Spread nodes across **multiple racks** (or AZs) so the snitch can place replicas safely.

### Key Takeaways

- Install Cassandra 5.0 on **JDK 11/17** via APT/YUM/tarball/Docker; always run **NTP**.
- The cluster-critical settings are **`cluster_name`**, **`seeds`**, **`listen_address`**, **snitch**, and **rack/DC** properties.
- **Bootstrap nodes one at a time**, waiting for `UN` between each.
- After adding nodes run **`nodetool cleanup`**; remove nodes with **`decommission`** (live) or **`removenode`** (dead).
- Confirm health with **`nodetool status`** (all `UN`) and a **single schema version** in `describecluster`.
