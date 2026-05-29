# YugabyteDB
## 3. Installation & Cluster Setup

This chapter covers getting YugabyteDB running — from a single-node laptop instance to a fault-tolerant multi-node cluster — using the **`yugabyted`** orchestration tool and the lower-level `yb-master`/`yb-tserver` daemons, plus Docker and Kubernetes options.

### Prerequisites

- **OS:** Linux (x86_64 / aarch64); macOS for development only.
- **Resources:** production nodes typically 8+ vCPU, 32+ GB RAM, fast SSD/NVMe.
- **Clock sync:** keep clocks within a small skew using **NTP/chrony** (HybridTime relies on bounded clock drift).
- **Limits:** raise `ulimit -n` (open files) and `vm.swappiness`, disable transparent huge pages, configure `ulimit -u`.
- **Ports:** open `7100`/`7000` (master RPC/UI), `9100`/`9000` (tserver RPC/UI), `5433` (YSQL), `9042` (YCQL).

### Quick Install

```bash
# Download and unpack a release (replace version as needed)
wget https://software.yugabyte.com/releases/2025.2.0.0/yugabyte-2025.2.0.0-b1-linux-x86_64.tar.gz
tar xvf yugabyte-2025.2.0.0-b1-linux-x86_64.tar.gz
cd yugabyte-2025.2.0.0/
./bin/post_install.sh    # patches binaries for the local environment
```

### Single Node with yugabyted

`yugabyted` is the easiest way to start a node. It launches both a YB-Master and a YB-TServer and wires them together.

```bash
# Start a local single-node instance
./bin/yugabyted start --base_dir=/home/yugabyte/data

# Check status
./bin/yugabyted status

# Connect
./bin/ysqlsh -h 127.0.0.1     # YSQL (PostgreSQL)
./bin/ycqlsh 127.0.0.1        # YCQL (Cassandra)
```

The local admin UI is at `http://127.0.0.1:7000` (master) and `http://127.0.0.1:9000` (tserver).

### Multi-Node Cluster with yugabyted

To build a 3-node, RF=3 cluster, start the first node, then **join** the others to it. Specify the cloud location so YugabyteDB knows fault domains (cloud.region.zone).

```bash
# Node 1 (first/seed node)
./bin/yugabyted start \
  --advertise_address=10.0.0.1 \
  --base_dir=/home/yugabyte/data \
  --cloud_location=aws.us-east-1.us-east-1a

# Node 2 (join the cluster)
./bin/yugabyted start \
  --advertise_address=10.0.0.2 \
  --base_dir=/home/yugabyte/data \
  --join=10.0.0.1 \
  --cloud_location=aws.us-east-1.us-east-1b

# Node 3 (join the cluster)
./bin/yugabyted start \
  --advertise_address=10.0.0.3 \
  --base_dir=/home/yugabyte/data \
  --join=10.0.0.1 \
  --cloud_location=aws.us-east-1.us-east-1c
```

Set the replication factor and data placement (so each replica lands in a different zone):

```bash
./bin/yugabyted configure data_placement \
  --base_dir=/home/yugabyte/data \
  --fault_tolerance=zone
```

`--fault_tolerance=zone` ensures the cluster survives a full zone outage (RF=3 across 3 zones).

### Manual Daemons (yb-master / yb-tserver)

For full control (the model used by automation tools), run the daemons directly. Start the masters first so they form their quorum, then the tservers point at the masters.

```bash
# On each master node (3 masters):
./bin/yb-master \
  --master_addresses=10.0.0.1:7100,10.0.0.2:7100,10.0.0.3:7100 \
  --rpc_bind_addresses=10.0.0.1:7100 \
  --fs_data_dirs=/data/disk1,/data/disk2 \
  --replication_factor=3 \
  --placement_cloud=aws --placement_region=us-east-1 --placement_zone=us-east-1a \
  >& /home/yugabyte/master.out &

# On each tserver node:
./bin/yb-tserver \
  --tserver_master_addrs=10.0.0.1:7100,10.0.0.2:7100,10.0.0.3:7100 \
  --rpc_bind_addresses=10.0.0.1:9100 \
  --enable_ysql=true \
  --pgsql_proxy_bind_address=10.0.0.1:5433 \
  --cql_proxy_bind_address=10.0.0.1:9042 \
  --fs_data_dirs=/data/disk1,/data/disk2 \
  --placement_cloud=aws --placement_region=us-east-1 --placement_zone=us-east-1a \
  >& /home/yugabyte/tserver.out &
```

`--fs_data_dirs` accepts multiple directories so DocDB spreads tablets across multiple disks.

### Docker

```bash
docker run -d --name yugabyte \
  -p 7000:7000 -p 9000:9000 -p 5433:5433 -p 9042:9042 \
  yugabytedb/yugabyte:latest \
  bin/yugabyted start --background=false
```

### Kubernetes (Helm)

YugabyteDB ships an official Helm chart and a Kubernetes Operator for stateful, declarative deployments.

```bash
helm repo add yugabytedb https://charts.yugabyte.com
helm repo update

kubectl create namespace yb-demo
helm install yb-demo yugabytedb/yugabyte \
  --namespace yb-demo \
  --set replicas.master=3,replicas.tserver=3 \
  --set storage.master.size=50Gi,storage.tserver.size=200Gi
```

This provisions a `StatefulSet` per role with persistent volumes; tablets and replication are managed automatically.

### Verifying the Cluster

```bash
# List masters and confirm a leader exists
yb-admin --master_addresses 10.0.0.1:7100,10.0.0.2:7100,10.0.0.3:7100 list_all_masters

# List tablet servers and their load
yb-admin --master_addresses 10.0.0.1:7100,10.0.0.2:7100,10.0.0.3:7100 list_all_tablet_servers

# Check overall cluster health / placement
yb-admin --master_addresses 10.0.0.1:7100,10.0.0.2:7100,10.0.0.3:7100 get_universe_config
```

A healthy 3-node RF=3 cluster shows three live masters (one leader), three live tservers, and tablets evenly distributed with one leader and two followers each.

### Adding & Removing Nodes (Elastic Scale)

To **scale out**, simply start a new tserver pointed at the existing masters; the YB-Master automatically rebalances tablets onto it. To **scale in / decommission** a node gracefully:

```bash
# Blacklist a node so its tablets drain to others before removal
yb-admin --master_addresses <masters> change_blacklist ADD 10.0.0.4:9100
# Wait for data move to finish:
yb-admin --master_addresses <masters> get_load_move_completion
```

### Key Takeaways

- Use **`yugabyted`** for simple single- or multi-node setups; use **`yb-master`/`yb-tserver`** daemons (or the Helm chart/Operator) for production-grade control.
- Always supply **cloud/region/zone placement** so replicas spread across **fault domains** and set the matching **fault_tolerance / replication_factor**.
- Start **masters first** to form their quorum, then point **tservers** at them; use **multiple `fs_data_dirs`** for multi-disk throughput.
- Verify health with `yb-admin list_all_masters` / `list_all_tablet_servers` / `get_universe_config`.
- Scaling is **elastic**: add tservers to scale out (auto-rebalance) and use **blacklisting** to drain nodes before removal.
