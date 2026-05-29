# QuestDB
## 16. Replication And High Availability

**QuestDB Enterprise** provides primary-replica **replication** for high availability (HA) and disaster recovery. Its distinctive design routes replication through **object storage** rather than direct node-to-node connections, yielding a decoupled, elastic topology.

### Architecture: Replication Through Object Storage

- The **primary** writes data to its WAL and uploads WAL segments to an **object store** (AWS S3, Azure Blob Storage, Google Cloud Storage, or NFS).
- **Replicas** continuously download and apply these WAL segments, staying in sync with **eventual consistency**.
- Replicas and primary never connect directly—coordination is entirely through the object store.

```
            ┌──────────┐   WAL upload   ┌───────────────┐
Writers ──> │ Primary  │ ─────────────> │ Object Store  │
            └──────────┘                │ (S3/Azure/GCS)│
                                        └──────┬────────┘
                          WAL download   ┌─────┴─────┐ ┌──────────┐
                                         │ Replica 1 │ │ Replica 2│ (read-only)
                                         └───────────┘ └──────────┘
```

This design means replicas can be added/removed freely, and a fresh replica can **bootstrap quickly** by reading from object storage.

### Configuring Replication

On the **primary**, set the replication role and object store:

```ini
replication.role=primary
replication.object.store=s3::bucket=questdb-wal;region=us-east-1;
```

On a **replica**:

```ini
replication.role=replica
replication.object.store=s3::bucket=questdb-wal;region=us-east-1;
```

(The exact object-store connection string syntax depends on the backend—S3, Azure, GCS, or NFS—and credentials are supplied via environment/IAM.)

### High Availability Modes

| Mode | Description | Recovery | Cost |
|------|-------------|----------|------|
| **Hot** | Replicas run continuously alongside the primary | Instant failover (sub-second) | Higher |
| **Cold** | Rebuild a primary from latest snapshot + WAL when needed | Slower | Lower |

Enterprise supports **automatic failover** to standby replicas with very low (sub-100ms) detection-to-promotion targets in hot configurations, minimizing downtime.

### Read Scaling

Replicas are **read-only** and serve queries, so you can scale read throughput horizontally—point dashboards and analytics at replicas while the primary handles ingestion. This separates the read and write planes for stability under load.

### Multi-Primary Ingestion

QuestDB Enterprise supports **multi-primary ingestion**, where multiple primaries write to the same logical database, with automatic failover among primaries for continuous availability and zero-downtime upgrades. This increases ingestion capacity and resilience beyond a single primary.

### Replication Of Materialized Views

Materialized views are fully replicated: their pre-computed state stays synchronized across primary/replica topologies. If the primary fails, a replica already holds the same materialized views, ready to serve immediately after promotion.

### Reliability And Observability Features

Modern Enterprise replication includes:

- **Transient error tolerance** with configurable retry policies and timeouts.
- **Per-table replication metrics** exposed via **Prometheus** with configurable retention.
- **Large WAL segment support** (segments >4 GiB) for very high-throughput tables.
- Multiple **storage backends**: S3, Azure Blob, GCS, NFS.

### Monitoring Replication

```sql
-- Apply progress per table (sequencer vs writer txn)
SELECT * FROM wal_tables();
```

Combined with Prometheus replication metrics (lag, bytes uploaded/downloaded, errors), you can alert when a replica falls behind or uploads stall.

### Disaster Recovery Flow (Cold)

1. Object store retains WAL segments (and snapshots).
2. On primary loss, provision a new node.
3. Restore the latest snapshot, then replay WAL from the object store.
4. Promote to primary and resume ingestion.

### Key Takeaways

- Enterprise replication is **primary → object store → replicas** with **eventual consistency** and no direct node links.
- Supports **hot** (instant failover) and **cold** (rebuild) HA; automatic failover targets sub-100ms in hot mode.
- **Replicas are read-only** for horizontal read scaling; **multi-primary** boosts ingestion HA and enables zero-downtime upgrades.
- **Materialized views replicate**; backends include S3, Azure, GCS, NFS with large-segment support.
- Monitor via `wal_tables()` and Prometheus replication metrics.
