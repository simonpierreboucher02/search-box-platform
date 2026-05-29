# InfluxDB
## 16. Replication and High Availability

### What HA Means for a Time Series Database

**High availability (HA)** ensures the database keeps accepting writes and serving queries despite node failures. For InfluxDB, the relevant questions are:

- If an **ingest** node dies, are writes still accepted?
- If a **query** node dies, can dashboards still read?
- Is **persisted data** safe regardless of node failures?

### Durability Is Delegated to Object Storage

In InfluxDB 3, the durable copy of data is **Parquet in object storage** (S3/GCS/Azure), which provides its own multi-replica durability. This means **persisted data survives node loss inherently** — losing an InfluxDB node does not lose persisted Parquet. The HA concern narrows to the **compute layer** and the **unflushed WAL buffer**.

### High Availability in InfluxDB 3 Enterprise

A **minimum of two nodes** provides basic HA. In the canonical HA topology, **both nodes read and write data**, sharing the same `--cluster-id` and object-store `--bucket`. If one node fails:

- The surviving node continues accepting writes and serving queries.
- Persisted data remains fully available via shared object storage.
- A load balancer routes traffic away from the failed node.

```bash
# Two-node HA: both ingest+query, one also compacts
influxdb3 serve --node-id nodeA --mode ingest,query,compact \
  --cluster-id prod --object-store s3 --bucket influx-prod

influxdb3 serve --node-id nodeB --mode ingest,query \
  --cluster-id prod --object-store s3 --bucket influx-prod
```

Place a load balancer (NGINX, HAProxy, cloud LB) in front for write/read distribution and health-check-based failover.

### Read Replication

In Enterprise, nodes sharing the same `cluster-id` and `bucket` achieve **read replication**: data written by one node becomes queryable from the other after it is persisted and the catalog is updated. **Data replication occurs between cluster nodes at a configured interval**, controlling how quickly newly written data becomes visible across query nodes.

### The Single-Compactor and HA

Recall that only **one node may run `compact` mode**. For HA, you should be able to promote another node to compactor if the compactor fails — design the deployment so the compact role can be reassigned (e.g., via configuration/orchestration), since compaction is a background optimization and brief gaps do not lose data.

### Edge-to-Core Replication

For distributed/edge architectures, InfluxDB 3 supports **replicating data from edge instances to a central instance**. Lightweight Core nodes at the edge capture local data and forward important measurements upstream to an Enterprise cluster or Cloud, providing both local availability and centralized aggregation. (See the Edge chapter for details.)

### Legacy HA Notes

- **InfluxDB 1.x OSS** had no native clustering; HA required the commercial **InfluxDB Enterprise (v1)** cluster product with meta and data nodes, or external replication tooling.
- **InfluxDB 2.x OSS** is single-node; HA was offered via **InfluxDB Cloud** or the v1-Enterprise lineage. A common 2.x pattern was **dual-write** (writing to two independent instances) for redundancy.

### HA Design Checklist

| Concern | InfluxDB 3 Enterprise approach |
|---------|-------------------------------|
| Node failure (compute) | 2+ nodes behind a load balancer |
| Data durability | Object storage multi-replica (S3/GCS/Azure) |
| Recent unflushed data | Short WAL flush interval; replicas |
| Compactor failure | Reassign compact role |
| Cross-region DR | Object-store replication / multi-region |
| Read scaling + redundancy | Multiple query nodes |

### Failover Behavior

When a node behind the load balancer fails its health check:

1. The LB stops routing new requests to it.
2. Surviving nodes handle writes and reads.
3. Any data the failed node had persisted is still in object storage and queryable.
4. Only data buffered in that node's WAL but not yet flushed/replicated is at risk — minimized by the ~1s flush and short replication interval.

### Key Takeaways

- v3 delegates **data durability to object storage**, so persisted data survives node loss; HA focuses on the **compute layer**.
- **Two-node Enterprise** clusters (shared cluster-id + bucket) provide basic HA with read replication at a configurable interval.
- Only **one compactor** runs at a time — plan for its reassignment on failure.
- Legacy 1.x/2.x OSS lacked native clustering; HA relied on commercial Enterprise, Cloud, or dual-write patterns.
