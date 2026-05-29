# ScyllaDB
## 3. Installation & Cluster Setup

This chapter walks through installing ScyllaDB, configuring `scylla.yaml`, and forming a multi-node cluster across data centers. ScyllaDB runs on Linux (Ubuntu, Debian, RHEL/Rocky/CentOS) and in containers and Kubernetes.

### Installation Options

| Method            | Use Case                                  |
|-------------------|-------------------------------------------|
| Native packages   | Production bare-metal / VM deployments     |
| Docker            | Local dev, testing, CI                     |
| ScyllaDB Operator | Kubernetes production deployments          |
| ScyllaDB Cloud    | Fully managed (no install)                 |

### Quick Start with Docker

For development, a single container gets you running in seconds:

```bash
# Pull and run a single dev node (not for production)
docker run --name scylla -d \
  -p 9042:9042 -p 8000:8000 \
  scylladb/scylla --smp 2 --memory 4G --overprovisioned 1

# Wait until it is ready, then check status
docker exec -it scylla nodetool status

# Open a CQL shell
docker exec -it scylla cqlsh
```

`--overprovisioned 1` relaxes the strict CPU pinning that production requires, which is appropriate on a shared laptop.

### Native Installation (Ubuntu/Debian)

```bash
# Add the repo (replace with the current release line, e.g. 2025.4)
sudo mkdir -p /etc/apt/keyrings
sudo gpg --homedir /tmp --no-default-keyring \
  --keyring /etc/apt/keyrings/scylladb.gpg \
  --keyserver hkp://keyserver.ubuntu.com:80 \
  --recv-keys <SCYLLA_KEY_ID>

sudo curl -fsSL -o /etc/apt/sources.list.d/scylla.list \
  http://downloads.scylladb.com/deb/debian/scylladb-2025.4.list

sudo apt-get update
sudo apt-get install -y scylladb
```

### One-Time Node Tuning

Before first start, run the interactive setup. It tunes IRQ affinity, the I/O scheduler, NIC settings, NTP, and kernel parameters, and benchmarks the disk:

```bash
sudo scylla_setup
# This runs scylla_io_setup (iotune) and writes:
#   /etc/scylla.d/io_properties.yaml   (measured disk capacity)
#   /etc/scylla.d/cpuset.conf          (pinned CPUs)
```

Production guidance: dedicate the node to ScyllaDB, use **local NVMe SSDs** (XFS filesystem), and ensure at least **10 Gbps** networking.

### Core Configuration: scylla.yaml

The main config lives at `/etc/scylla/scylla.yaml`. The minimum fields to form a cluster:

```yaml
# /etc/scylla/scylla.yaml
cluster_name: 'production_cluster'

# Seeds bootstrap new nodes; list 1-3 stable nodes (NOT all nodes)
seed_provider:
  - class_name: org.apache.cassandra.locator.SimpleSeedProvider
    parameters:
      - seeds: "10.0.0.1,10.0.0.2"

# Network
listen_address: 10.0.0.1          # inter-node communication
rpc_address: 10.0.0.1             # CQL client connections
broadcast_address: 10.0.0.1       # address advertised to peers
broadcast_rpc_address: 10.0.0.1

# Snitch: how the cluster learns topology (rack/DC awareness)
endpoint_snitch: GossipingPropertyFileSnitch

# Authentication & authorization (enable in production)
authenticator: PasswordAuthenticator
authorizer: CassandraAuthorizer

# Enable tablets for new keyspaces (default in modern releases)
tablets_mode_for_new_keyspaces: enabled
```

### Rack and Data Center Topology

With `GossipingPropertyFileSnitch`, each node declares its DC and rack:

```
# /etc/scylla/cassandra-rackdc.properties
dc=us-east
rack=rack1
```

Spreading replicas across racks/DCs lets `NetworkTopologyStrategy` survive a rack or DC failure (see Chapter 5).

### Starting and Forming the Cluster

Start the **seed nodes first**, one at a time, letting each fully join before starting the next. Joining nodes one-by-one prevents token/tablet conflicts.

```bash
# Enable and start the service
sudo systemctl enable --now scylla-server

# Watch the cluster form (UN = Up/Normal)
nodetool status
```

Example healthy output:

```
Datacenter: us-east
====================
Status=Up/Down  State=Normal/Leaving/Joining/Moving
--  Address    Load     Tokens  Owns   Host ID    Rack
UN  10.0.0.1   1.05 GB  256     ?      3f2a...    rack1
UN  10.0.0.2   1.07 GB  256     ?      9b1c...    rack2
UN  10.0.0.3   1.02 GB  256     ?      c4d8...    rack3
```

With tablets, the `Owns` column shows `?` because ownership is dynamic, not statically tied to the token ring.

### Adding a Node to an Existing Cluster

```bash
# 1. Install + scylla_setup on the new node
# 2. Set cluster_name, seeds, listen/rpc addresses in scylla.yaml
# 3. Start the service — it auto-bootstraps and streams data
sudo systemctl start scylla-server
nodetool status        # new node shows UJ (Up/Joining) then UN
```

### Removing a Node

```bash
# Graceful decommission (node is alive): streams its data away
nodetool decommission

# Dead node that cannot be recovered: remove by host ID
nodetool removenode <host-id>
```

### Kubernetes (ScyllaDB Operator)

For containerized production, the **ScyllaDB Operator** manages ScyllaClusters as CRDs, handling provisioning, scaling, and rolling upgrades:

```yaml
apiVersion: scylla.scylladb.com/v1
kind: ScyllaCluster
metadata:
  name: production
spec:
  version: 2025.4.0
  agentVersion: 3.5.0
  datacenter:
    name: us-east
    racks:
      - name: rack1
        members: 3
        storage:
          capacity: 500Gi
        resources:
          requests: { cpu: 8, memory: 32Gi }
          limits:   { cpu: 8, memory: 32Gi }
```

### Key Takeaways

- Use Docker for dev, native packages or the **ScyllaDB Operator** for production.
- Always run **`scylla_setup`** once per node so iotune measures real disk capacity and the kernel/IRQ tuning is applied.
- The essentials in **`scylla.yaml`** are `cluster_name`, `seeds`, the listen/rpc/broadcast addresses, and `endpoint_snitch`; enable auth in production.
- Use **`GossipingPropertyFileSnitch`** + `cassandra-rackdc.properties` for rack/DC awareness.
- Bootstrap nodes **one at a time**, verify with **`nodetool status`** (look for `UN`), and use `decommission`/`removenode` to shrink safely.
