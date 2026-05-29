# TiDB
## 3. Installation and Deployment with TiUP

**TiUP** is the official component manager and cluster orchestrator for self-managed TiDB. It downloads components, manages versions, and deploys, scales, upgrades, and maintains production clusters. This chapter walks from a laptop playground to a production deployment.

### Installing TiUP

```bash
curl --proto '=https' --tlsv1.2 -sSf https://tiup-mirrors.pingcap.com/install.sh | sh
source ~/.bashrc          # or ~/.zshrc
tiup --version
```

TiUP installs into `~/.tiup`. The `tiup` binary fetches other components on demand (e.g., `tiup cluster`, `tiup playground`, `tiup ctl`).

### Quick Start: Local Playground

For development and learning, `tiup playground` spins up a full cluster (TiDB + TiKV + PD + TiFlash + monitoring) on one machine:

```bash
tiup playground v8.5.4 --db 1 --pd 1 --kv 1 --tiflash 1 --monitor
```

Connect once it is up:

```bash
mysql --host 127.0.0.1 --port 4000 -u root
```

The playground prints the TiDB Dashboard (`http://127.0.0.1:2379/dashboard`) and Grafana URLs. Stop it with `Ctrl-C`. **Never** use the playground for production — it is single-node and non-durable across restarts in default mode.

### Production Deployment Overview

A production deployment with `tiup cluster` involves:

1. Prepare hosts (OS tuning, SSH access, disks).
2. Write a **topology YAML** describing which components go on which machines.
3. `tiup cluster check` the topology and fix issues.
4. `tiup cluster deploy` the cluster.
5. `tiup cluster start` and verify.

### Host Preparation

TiDB recommends Linux (e.g., RHEL/Rocky/Ubuntu) with these baseline tunings on storage/compute nodes:

```bash
# Recommended filesystem mount options for TiKV/TiFlash data dirs (ext4)
# /dev/nvme0n1p1 /data1 ext4 defaults,nodelalloc,noatime 0 2

# Disable transparent huge pages and swap
echo never > /sys/kernel/mm/transparent_hugepage/enabled
swapoff -a

# Increase limits (in /etc/security/limits.conf)
# tidb soft nofile 1000000
# tidb hard nofile 1000000
```

TiUP can run a **system tuning** step automatically during deploy. Best practice: dedicate fast **NVMe SSDs** to TiKV and TiFlash, separate from the OS disk.

### Topology Configuration File

Create `topology.yaml`. A minimal but realistic production layout:

```yaml
global:
  user: "tidb"
  ssh_port: 22
  deploy_dir: "/tidb-deploy"
  data_dir: "/tidb-data"
  arch: "amd64"

monitored:
  node_exporter_port: 9100
  blackbox_exporter_port: 9115

pd_servers:
  - host: 10.0.1.11
  - host: 10.0.1.12
  - host: 10.0.1.13

tidb_servers:
  - host: 10.0.1.21
  - host: 10.0.1.22

tikv_servers:
  - host: 10.0.1.31
    data_dir: "/data1/tikv"
  - host: 10.0.1.32
    data_dir: "/data1/tikv"
  - host: 10.0.1.33
    data_dir: "/data1/tikv"

tiflash_servers:
  - host: 10.0.1.41
    data_dir: "/data1/tiflash"

monitoring_servers:
  - host: 10.0.1.51
grafana_servers:
  - host: 10.0.1.51
alertmanager_servers:
  - host: 10.0.1.51
```

You can also embed per-component config under a `config:` key, for example:

```yaml
server_configs:
  tidb:
    performance.txn-total-size-limit: 1073741824
  tikv:
    storage.block-cache.capacity: "8GB"
  pd:
    replication.max-replicas: 3
```

### Check, Deploy, Start

```bash
# Validate hosts against the topology and apply fixes
tiup cluster check ./topology.yaml --user root -p
tiup cluster check ./topology.yaml --apply --user root -p

# Deploy a named cluster on a pinned version
tiup cluster deploy prod-cluster v8.5.4 ./topology.yaml --user root -p

# Start it
tiup cluster start prod-cluster --init   # --init sets a random root password (printed once)

# Verify
tiup cluster display prod-cluster
```

`tiup cluster display` shows every node, its role, status (Up/Down), ports, and directories.

### Day-2 Operations with TiUP

```bash
# List all clusters TiUP manages
tiup cluster list

# Stop / restart specific roles or nodes
tiup cluster stop  prod-cluster -R tidb
tiup cluster restart prod-cluster -N 10.0.1.21:4000

# Reload config after editing topology (rolling, minimal disruption)
tiup cluster edit-config prod-cluster
tiup cluster reload prod-cluster
```

### Scaling Out and In

Add capacity by writing a small scale-out file and applying it:

```yaml
# scale-out-tikv.yaml
tikv_servers:
  - host: 10.0.1.34
    data_dir: "/data1/tikv"
```

```bash
tiup cluster scale-out prod-cluster ./scale-out-tikv.yaml -p
```

PD will automatically rebalance Regions onto the new node. To remove a node, **scale in** (PD drains its data first):

```bash
tiup cluster scale-in prod-cluster -N 10.0.1.34:20160
```

### Upgrading

```bash
# Refresh TiUP's component catalog, then rolling-upgrade
tiup update --self && tiup update cluster
tiup cluster upgrade prod-cluster v8.5.6
```

Upgrades are **rolling** by default: nodes are upgraded one at a time, leaders transferred away first, keeping the cluster online.

### Deploying on Kubernetes (Alternative)

For containerized environments, use **TiDB Operator**:

```bash
helm repo add pingcap https://charts.pingcap.org
kubectl create namespace tidb-admin
helm install --namespace tidb-admin tidb-operator pingcap/tidb-operator
# Then apply a TidbCluster custom resource (CR)
kubectl apply -f tidb-cluster.yaml
```

### Key Takeaways

- **TiUP** is the one tool to install, deploy, scale, upgrade, and maintain self-managed TiDB.
- Use `tiup playground` for local testing only; use `tiup cluster` with a **topology YAML** for production.
- Always **pin a specific version** (e.g., `v8.5.4`) and run `tiup cluster check --apply` before deploying.
- Production needs **3 PD nodes**, **3+ TiKV nodes**, **2+ TiDB nodes**, dedicated **NVMe SSDs**, and OS tuning.
- Scaling and upgrades are **online and rolling**; PD automatically rebalances data after scale-out/in.
- For Kubernetes, use **TiDB Operator** instead of TiUP.
