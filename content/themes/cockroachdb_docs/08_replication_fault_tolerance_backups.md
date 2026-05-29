# CockroachDB
## 8. Replication, Fault Tolerance & Backups

CockroachDB is engineered to keep serving data through failures and to recover cleanly from disasters. This chapter covers replication mechanics, automatic fault tolerance, and the backup/restore and changefeed tooling that protect your data.

### Replication Recap

Every range is replicated (default **3 replicas**) and kept consistent by its own **Raft group**. A write commits only after a **quorum** acknowledges it. The replication factor is configurable via zone configs:

```sql
-- Survive two simultaneous node failures for a critical database
ALTER DATABASE payments CONFIGURE ZONE USING num_replicas = 5;
```

| Replicas | Quorum | Failures tolerated |
|----------|--------|--------------------|
| 3 | 2 | 1 |
| 5 | 3 | 2 |
| 7 | 4 | 3 |

### Automatic Fault Tolerance

When a node fails, CockroachDB handles it without operator intervention:

1. The failed node stops responding to Raft heartbeats.
2. Affected ranges that lost their **leaseholder** elect a new leaseholder among surviving replicas — reads/writes continue within seconds.
3. If the node stays down past `server.time_until_store_dead` (**default 5 minutes**), CockroachDB **up-replicates** the under-replicated ranges onto other nodes to restore the replication factor.
4. When the node returns, it re-syncs and the cluster rebalances.

```sql
-- Tune how long before a dead node's ranges are re-replicated
SET CLUSTER SETTING server.time_until_store_dead = '5m';
```

This means **rolling upgrades and maintenance cause no downtime** — drain one node, patch it, bring it back, repeat.

### Decommissioning Nodes Gracefully

To remove a node permanently, decommission it so its replicas move off first:

```bash
cockroach node decommission <node-id> --certs-dir=certs --host=<addr>
cockroach node status --certs-dir=certs --host=<addr>
```

### Garbage Collection and MVCC

CockroachDB is **MVCC** (multi-version): updates write new versions rather than overwriting. Old versions are kept for the **GC TTL** (`gc.ttlseconds`, default **~4 hours / 14400s**, configurable). This window enables **time-travel reads** and **incremental backups** — but anything older than the TTL cannot be read with `AS OF SYSTEM TIME`. Set the TTL to cover at least your backup interval.

```sql
ALTER DATABASE store CONFIGURE ZONE USING gc.ttlseconds = 90000; -- 25h
```

### Backups

CockroachDB takes **consistent, distributed, online backups** to cloud object storage (S3, GCS, Azure) or other stores. Backups are non-blocking and use MVCC snapshots.

```sql
-- Full cluster backup to S3
BACKUP INTO 's3://my-bucket/backups?AWS_ACCESS_KEY_ID=...&AWS_SECRET_ACCESS_KEY=...'
  AS OF SYSTEM TIME '-10s';

-- Backup a single database
BACKUP DATABASE store INTO 'gs://my-bucket/store-backups?AUTH=implicit';

-- Incremental backup into the same collection (auto-detects the base)
BACKUP INTO LATEST IN 's3://my-bucket/backups?...' AS OF SYSTEM TIME '-10s';
```

**Best practices:**
- Start backups from a time slightly in the past with **`AS OF SYSTEM TIME '-10s'`** to reduce contention.
- Take **daily full + hourly incremental** backups (a common production pattern).
- Store backups in **cloud object storage** and enable **object locking** to protect them from tampering/deletion.
- Set **`gc.ttlseconds` >= your incremental interval** (with buffer) so incrementals always have the versions they need.

### Scheduled Backups

Automate backups with `CREATE SCHEDULE`:

```sql
CREATE SCHEDULE store_backup
  FOR BACKUP INTO 's3://my-bucket/backups?AUTH=implicit'
  RECURRING '@daily'
  FULL BACKUP '@weekly'
  WITH SCHEDULE OPTIONS first_run = 'now';

-- Manage schedules
SHOW SCHEDULES;
PAUSE SCHEDULE <id>;
RESUME SCHEDULE <id>;
```

This automatically takes weekly full backups and daily incrementals.

### Restore

```sql
-- Inspect available backups
SHOW BACKUPS IN 's3://my-bucket/backups?...';
SHOW BACKUP LATEST IN 's3://my-bucket/backups?...';

-- Restore an entire cluster (into a fresh cluster)
RESTORE FROM LATEST IN 's3://my-bucket/backups?...';

-- Restore one database or table
RESTORE DATABASE store FROM LATEST IN 's3://my-bucket/backups?...';
RESTORE TABLE store.public.orders FROM LATEST IN 's3://my-bucket/backups?...';

-- Point-in-time restore within the backup's coverage
RESTORE FROM LATEST IN 's3://my-bucket/backups?...'
  AS OF SYSTEM TIME '2026-05-29 08:00:00';
```

Restoring an **incremental** backup automatically pulls the required **full** backup plus the chain of incrementals — you cannot restore an incremental alone.

### Change Data Capture (Changefeeds)

For streaming data to downstream systems (Kafka, cloud storage, webhooks), use **changefeeds** — CockroachDB's CDC. Enterprise changefeeds emit row-level changes with ordering guarantees.

```sql
-- Enable rangefeeds (required for changefeeds)
SET CLUSTER SETTING kv.rangefeed.enabled = true;

-- Stream a table's changes to Kafka
CREATE CHANGEFEED FOR TABLE orders
  INTO 'kafka://broker:9092'
  WITH updated, resolved = '10s', format = json;

-- To cloud storage
CREATE CHANGEFEED FOR TABLE orders
  INTO 's3://my-bucket/feed?AUTH=implicit'
  WITH updated, resolved;

-- Manage
SHOW CHANGEFEED JOBS;
PAUSE JOB <job-id>;
CANCEL JOB <job-id>;
```

Changefeeds support **at-least-once delivery**, **resolved timestamps** (for downstream consistency), and various sinks. A lightweight **core changefeed** (`EXPERIMENTAL CHANGEFEED FOR`) streams to the SQL client without a sink.

### Disaster Recovery Layers

| Mechanism | Protects against | RPO |
|-----------|------------------|-----|
| Raft replication | Node/zone failure | ~0 (synchronous) |
| Multi-region survival | Region failure | ~0 |
| Backups | Operator error, corruption, full loss | minutes–hours |
| Changefeeds | Feeding DR/analytics systems | seconds |
| Physical Cluster Replication (PCR) | Whole-cluster DR with fast failover | seconds–minutes |

**Physical Cluster Replication (PCR)** asynchronously replicates an entire cluster to a standby cluster for fast failover, complementing logical backups.

### Key Takeaways

- Ranges replicate via **Raft**; raise **`num_replicas`** to 5/7 to survive more simultaneous failures.
- Fault tolerance is **automatic**: leaseholders re-elect in seconds; dead nodes' ranges **up-replicate** after ~5 minutes; rolling upgrades are zero-downtime.
- CockroachDB is **MVCC**; the **`gc.ttlseconds`** window enables time-travel and incremental backups — size it to your backup interval.
- Take **online backups** with `BACKUP INTO`, use **`AS OF SYSTEM TIME '-10s'`**, and automate **daily full + hourly incremental** via `CREATE SCHEDULE` to **object-locked cloud storage**.
- **Restore** with `RESTORE FROM LATEST IN ...`, including **point-in-time**; incrementals auto-resolve their full base.
- Use **changefeeds (CDC)** for streaming and **PCR** for whole-cluster disaster recovery.
