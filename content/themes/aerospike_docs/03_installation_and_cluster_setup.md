# Aerospike
## 3. Installation and Cluster Setup

This chapter walks through installing the Aerospike server, configuring a single node, and forming a multi-node cluster. Examples target Linux (the supported production platform) and Docker for local development.

### 3.1 Prerequisites

| Requirement | Recommendation |
| --- | --- |
| **OS** | Modern 64-bit Linux (RHEL/Rocky 8+, Ubuntu 20.04+/22.04+) |
| **CPU** | Multi-core; Aerospike scales with cores via service threads |
| **RAM** | Size for the primary index (~64 bytes/record) plus headroom |
| **Storage** | Dedicated **raw** SSD/NVMe devices for HMA namespaces |
| **Network** | Low-latency LAN; ports 3000–3004 open between nodes |

**Default ports:**

| Port | Purpose |
| --- | --- |
| 3000 | Client service |
| 3001 | Fabric (intra-cluster data) |
| 3002 | Heartbeat (mesh/multicast) |
| 3003 | Info |
| 8081 | XDR / monitoring (optional) |

### 3.2 Quick Start with Docker

The fastest way to evaluate Aerospike locally:

```bash
# Run a single Community Edition node
docker run -d --name aerospike \
  -p 3000-3002:3000-3002 \
  aerospike/aerospike-server

# Connect with AQL
docker run -it --rm aerospike/aerospike-tools:latest \
  aql -h $(docker inspect -f '{{.NetworkSettings.IPAddress}}' aerospike)
```

For Enterprise, mount a feature key file:

```bash
docker run -d --name aerospike-ee \
  -v /etc/aerospike/features.conf:/etc/aerospike/features.conf \
  -p 3000-3002:3000-3002 \
  aerospike/aerospike-server-enterprise
```

### 3.3 Package Installation (Linux)

```bash
# Download the tarball/package from aerospike.com, then:
sudo ./asinstall          # installs the server package

# Or with the distro package directly (example, RPM):
sudo rpm -Uvh aerospike-server-enterprise-*.rpm

# Install tools (aql, asadm, asinfo, asbackup/asrestore)
sudo rpm -Uvh aerospike-tools-*.rpm
```

Enterprise requires a **feature key file** placed at `/etc/aerospike/features.conf` and referenced in the config.

### 3.4 The Configuration File

The main config lives at `/etc/aerospike/aerospike.conf`. A minimal single-node config:

```ini
service {
    cluster-name mycluster
    proto-fd-max 15000
}

logging {
    file /var/log/aerospike/aerospike.log {
        context any info
    }
}

network {
    service {
        address any
        port 3000
    }
    heartbeat {
        mode mesh
        port 3002
        interval 150
        timeout 10
    }
    fabric { port 3001 }
    info   { port 3003 }
}

namespace test {
    replication-factor 1
    storage-engine memory {
        data-size 1G
    }
}
```

Start, check, and stop the service:

```bash
sudo systemctl start aerospike
sudo systemctl status aerospike
sudo systemctl enable aerospike      # start on boot
sudo systemctl stop aerospike
```

### 3.5 Forming a Multi-Node Cluster (Mesh)

All nodes must share the same `cluster-name` and namespace definitions, and list each other (or a subset of seeds) in the heartbeat stanza.

```ini
network {
    heartbeat {
        mode mesh
        address any
        port 3002
        # Seed addresses of peer nodes (at least one reachable seed)
        mesh-seed-address-port 10.0.0.1 3002
        mesh-seed-address-port 10.0.0.2 3002
        mesh-seed-address-port 10.0.0.3 3002
        interval 150
        timeout 10
    }
    fabric { port 3001 }
}
```

Start `asd` on each node. The nodes discover each other, run Paxos to agree on membership, compute the partition map, and migrate partitions to balance.

### 3.6 Verifying the Cluster with asadm

```bash
asadm -h 10.0.0.1
```

```
Admin> info network      # node list, build, uptime
Admin> info namespace    # objects, memory/disk usage per namespace
Admin> show config       # effective configuration
Admin> show statistics   # live stats
Admin> info              # high-level cluster summary
```

Quick checks with `asinfo`:

```bash
asinfo -h 10.0.0.1 -v "build"        # server version
asinfo -h 10.0.0.1 -v "namespaces"   # list namespaces
asinfo -h 10.0.0.1 -v "statistics"   # cluster_size, cluster_key, migrations
```

A healthy cluster shows a consistent `cluster_size` and `cluster_key` across all nodes and `migrate_partitions_remaining` trending to 0.

### 3.7 Strong Consistency: Setting the Roster

SC namespaces require an explicit **roster** of node IDs:

```bash
# Find node IDs
asadm -e "asinfo -v 'roster:namespace=ssd'"

# Set and apply the roster (asadm enterprise mode)
asadm -e "manage roster stage observed ns ssd"
asadm -e "manage recluster"
```

### 3.8 Kubernetes Deployment

For production-grade orchestration, use the **Aerospike Kubernetes Operator (AKO)**, which manages an `AerospikeCluster` custom resource handling rolling configuration changes, scaling, and storage provisioning. This is the recommended path for cloud-native deployments.

### Key Takeaways

- Use **Docker** for local evaluation; use **packages + systemd** or the **Kubernetes Operator** for production.
- Enterprise features require a **feature key file** at `/etc/aerospike/features.conf`.
- The core config is `/etc/aerospike/aerospike.conf` with `service`, `network`, `logging`, and `namespace` stanzas.
- Clusters form over **mesh heartbeats**: all nodes share `cluster-name` and seed each other; the cluster auto-balances via migrations.
- Verify health with **asadm** and **asinfo** (`cluster_size`, `cluster_key`, migrations remaining).
- **Strong Consistency** namespaces require setting and reclustering an explicit **roster**.
