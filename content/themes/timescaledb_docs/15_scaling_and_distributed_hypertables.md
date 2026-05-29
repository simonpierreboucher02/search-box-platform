# TimescaleDB
## 15. Scaling and Distributed Hypertables

### The Current State of Scaling (2026)

A crucial fact for anyone planning architecture today: **multi-node distributed hypertables are deprecated and removed**. TimescaleDB **2.13 was the last version to include multi-node**; later versions do not ship it. The feature saw very low adoption (~1% of deployments) and carried high operational complexity. The strategy today centers on **vertical scaling, compression, continuous aggregates, read replicas, and tiered storage**, complemented by application-level sharding only when truly necessary.

### Scale Up First

A single, well-tuned node goes very far, benchmarked past **10-billion-row** hypertables without losing insert performance. The path to more capacity on one node:

| Lever | Effect |
|-------|--------|
| More RAM | Larger hot working set, fewer disk reads |
| Faster disks (NVMe) | Higher ingest + scan throughput |
| More cores | Parallel queries and background jobs |
| Compression | 90%+ less storage, faster analytical scans |
| Continuous aggregates | Avoid recomputation entirely |
| Retention/tiering | Keep the active dataset small |

### Read Replicas for Read Scaling

Use **PostgreSQL streaming replication** to add read replicas. Route analytics and dashboards to replicas to isolate them from write traffic on the primary. On **Tiger Cloud**, read replicas are a managed feature and can share tiered object storage without extra cost.

```bash
# Standby recovery configuration (conceptual)
primary_conninfo = 'host=primary port=5432 user=replicator'
# standby.signal present in data directory
```

### Tiered (Bottomless) Storage

On **Tiger Cloud**, **tiered storage** offloads old chunks from high-performance block storage to low-cost object storage (S3/Azure Blob, stored as Apache Parquet). You still query it through the same hypertable; this effectively gives near-unlimited capacity on a single logical database.

```sql
SELECT add_tiering_policy('metrics', INTERVAL '90 days'); -- Tiger Cloud
```

### Application-Level Sharding (When Needed)

If one node cannot handle write volume even after the above, shard at the **application layer**: split tenants/devices across multiple independent TimescaleDB instances and route in your service. This trades cross-shard query convenience for horizontal write capacity. Reserve it for genuine extreme-scale cases.

### Functional Partitioning

Separate workloads onto different databases/instances by concern, e.g., raw high-rate ingest on one cluster, long-term analytics on another fed by logical replication or ETL. This isolates resource contention without distributed-query complexity.

### Capacity Planning Checklist

1. Estimate rows/sec and bytes/row → daily/annual growth.
2. Choose chunk interval so hot chunks fit ~25% RAM.
3. Plan compression after N days (expect ~90% reduction).
4. Define retention; offload to tiered/object storage if on Cloud.
5. Add read replicas for read-heavy analytics.
6. Only then consider app-level sharding.

### Migrating Off Multi-Node

If you run a legacy multi-node cluster on ≤2.13, consolidate to a single node using `pg_dump`/restore or logical replication of each hypertable, then apply compression, CAGGs, and tiering to recover the capacity headroom the single node now provides.

### Key Takeaways

- Multi-node/distributed hypertables are deprecated and gone after 2.13, do not design around them.
- Scale a single node with RAM, NVMe, cores, compression, CAGGs, and retention.
- Use read replicas for read scaling and Tiger Cloud tiered storage for bottomless capacity.
- Use application-level or functional sharding only for genuine extreme scale.
- A tuned single node comfortably handles 10B+ rows.
