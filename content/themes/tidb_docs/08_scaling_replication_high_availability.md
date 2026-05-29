# TiDB
## 8. Scaling, Replication, and High Availability

TiDB is built to grow online and survive failures without data loss. This chapter covers how replication and Raft provide HA, how to scale each layer, and how to design multi-zone and multi-region topologies.

### Replication with Raft

Every TiKV **Region** is a **Raft group** with multiple **replicas** (default **3**) on distinct nodes. Writes are committed only after a **majority** (quorum) of replicas durably persist the log entry. With 3 replicas, the quorum is 2, so the cluster tolerates **one replica failure** with zero data loss and continued availability.

If a Region's leader node fails, the remaining replicas elect a new leader within seconds (Raft election) and serve traffic. PD then schedules a fresh replica elsewhere to restore the replica count.

```sql
-- See replica placement for a table
SHOW TABLE orders REGIONS;
```

```yaml
# PD config controls the cluster-wide replica count
server_configs:
  pd:
    replication.max-replicas: 3
    replication.location-labels: ["zone", "host"]
```

### Failure Domains with Location Labels

To survive a whole **rack** or **availability zone** failure, label each node with its location and tell PD to spread replicas across those domains. PD will never place two replicas of the same Region in the same failure domain if it can avoid it.

```yaml
tikv_servers:
  - host: 10.0.1.31
    config: { server.labels: { zone: "az-a", host: "h31" } }
  - host: 10.0.2.31
    config: { server.labels: { zone: "az-b", host: "h32" } }
  - host: 10.0.3.31
    config: { server.labels: { zone: "az-c", host: "h33" } }
```

With one replica per AZ across three AZs, losing an entire AZ still leaves a quorum (2 of 3).

### Scaling Each Layer

TiDB scales each tier **independently and online**:

- **More QPS / connections** → add **TiDB servers** (stateless) behind a load balancer.
- **More storage / write throughput** → add **TiKV nodes**; PD rebalances Regions automatically.
- **More analytics throughput** → add **TiFlash nodes** and/or replicas.

```bash
# Scale out TiKV
cat > scale-out.yaml <<'EOF'
tikv_servers:
  - host: 10.0.1.35
    data_dir: "/data1/tikv"
EOF
tiup cluster scale-out prod-cluster ./scale-out.yaml -p

# Scale in (PD drains the node's Regions first)
tiup cluster scale-in prod-cluster -N 10.0.1.35:20160
```

After scale-out, PD's balance schedulers gradually move Regions onto the new node; after scale-in, PD evacuates Regions before the node is removed — both happen without downtime.

### Load Balancing the SQL Layer

Because TiDB servers are stateless and interchangeable, put a TCP load balancer in front:

```
# HAProxy snippet
listen tidb-cluster
    bind 0.0.0.0:4000
    mode tcp
    balance leastconn
    server tidb1 10.0.1.21:4000 check inter 2000 rise 2 fall 3
    server tidb2 10.0.1.22:4000 check inter 2000 rise 2 fall 3
```

Clients connect to the VIP; the LB spreads connections and routes around failed TiDB nodes.

### Read Scaling: Follower Read and Stale Read

Beyond adding nodes, you can offload the Raft leader:

```sql
-- Allow reads from Raft followers (still strongly consistent via read-index)
SET SESSION tidb_replica_read = 'follower';
SET SESSION tidb_replica_read = 'leader-and-follower';

-- Or accept slightly stale data from the nearest replica for lowest latency
SELECT * FROM orders AS OF TIMESTAMP NOW() - INTERVAL 5 SECOND WHERE id = 1;
```

`closest-replica` / `closest-adaptive` modes route reads to the geographically nearest replica, cutting cross-AZ latency.

### Multi-Region and Geo-Distribution

For multi-region resilience you have several patterns:

- **3-AZ within one region** — the standard HA setup; survives one AZ loss with synchronous Raft and low latency.
- **Geo-distributed Raft (3+ regions)** — replicas span regions; survives a full region loss but write latency rises (cross-region Raft round trips).
- **Placement rules** to pin specific data to specific regions for data-residency/compliance:

```sql
CREATE PLACEMENT POLICY eu_resident
  PRIMARY_REGION="eu-west-1" REGIONS="eu-west-1,eu-central-1";
ALTER TABLE eu_users PLACEMENT POLICY = eu_resident;
```

### Disaster Recovery: TiCDC

For cross-cluster replication (active-passive DR, or feeding downstream systems), **TiCDC** captures changes and streams them to another TiDB cluster, Kafka, or object storage:

```bash
# Create a changefeed replicating to a downstream TiDB
tiup ctl:v8.5.4 cdc changefeed create \
  --server=http://10.0.1.61:8300 \
  --sink-uri="mysql://user:pass@downstream-host:4000/" \
  --changefeed-id="dr-feed"
```

TiCDC provides low-latency, ordered change replication and is the standard tool for building a standby cluster in another region.

### Online Operations Without Downtime

Thanks to Raft + stateless SQL, these are all online:

- Rolling **upgrades** (`tiup cluster upgrade`).
- **Scale-out / scale-in** of any tier.
- **Config reloads** (`tiup cluster reload`).
- **Node replacement** after hardware failure.

### Capacity Planning Quick Rules

- Start with **3 PD**, **3+ TiKV**, **2+ TiDB** for any production cluster.
- Keep TiKV node disk usage below ~80% to leave room for rebalancing and compaction.
- Size TiDB servers for connection count and join/aggregation memory.
- Add TiFlash only for tables that need analytics; it does not need to mirror every table.

### Key Takeaways

- HA comes from **Raft**: 3 replicas per Region, **majority-quorum** commits, automatic leader re-election — one node loss means no data loss and continued service.
- Use **location labels** + `location-labels` so PD spreads replicas across racks/AZs, surviving whole-zone failures.
- Scale each tier **independently and online**: TiDB for QPS, TiKV for storage, TiFlash for analytics; PD auto-rebalances.
- Load-balance the **stateless TiDB layer** (HAProxy/cloud LB) and offload reads with **follower/stale/closest-replica reads**.
- Use **placement policies** for geo/compliance and **TiCDC** for cross-cluster DR and change streaming.
