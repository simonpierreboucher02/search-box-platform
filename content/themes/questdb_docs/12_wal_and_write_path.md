# QuestDB
## 12. WAL And Write Path

The **Write-Ahead Log (WAL)** is the heart of QuestDB's modern write path. It decouples concurrent writers from the columnar store, enables out-of-order ingestion, deduplication, and replication, and underpins crash recovery.

### Why A WAL?

In a high-throughput time-series database, many writers may target the same table simultaneously while readers run analytics. A naive design would lock the whole table per write. QuestDB instead records changes in a WAL first, then asynchronously applies them to the columnar store. This gives:

- **Concurrent, lock-free ingestion**: each writer owns its own WAL segment.
- **Crash recovery**: unapplied WAL entries replay on restart.
- **Out-of-order handling**: the apply step sorts and merges late rows.
- **Deduplication**: dedup happens during apply.
- **Replication**: WAL segments are shipped to replicas/object storage.

### Enabling WAL

WAL requires a **partitioned** table and is enabled with the `WAL` keyword (the default for new partitioned tables in recent versions):

```sql
CREATE TABLE trades (
    symbol SYMBOL, price DOUBLE, ts TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

Check WAL status:

```sql
SELECT name, walEnabled, partitionBy FROM tables();
```

### The Write Path In Steps

1. **Receive**: data arrives via ILP/PGWire/REST.
2. **WAL write (row-oriented)**: the change is appended to a per-writer WAL segment—fast sequential I/O. The writer gets an acknowledgement.
3. **Sequencer**: a per-table **sequencer** assigns a global transaction order across all WAL writers, ensuring a consistent serialized history.
4. **Apply job (column-oriented)**: a background job reads WAL segments in transaction order, performs **O3 sort/merge** and **deduplication**, and writes into the native columnar partitions.
5. **Visible**: once applied, data is queryable in the columnar store.

```
Writers ──> WAL segments ──> Sequencer (order) ──> Apply job ──> Columnar store ──> Queries
```

### Sequencer And Transaction Numbers

The **sequencer** is the table's source of truth for ordering. Every committed WAL transaction gets a monotonically increasing transaction number. Replicas and the apply job consume transactions strictly in this order, guaranteeing deterministic state.

### Out-Of-Order (O3) Merge During Apply

When applied rows have earlier timestamps than already-stored data, the apply job merges them into the correct temporal position. This **O3 path** uses configurable memory:

```ini
# Memory per column during O3 merge (default 8M)
cairo.o3.column.memory.size=8M
# Reduce for many-column / many-table workloads to cut RAM
# valid range roughly [128K, 8M]
```

Sending data roughly in time order minimizes O3 work.

### Commit Behavior And Visibility

The apply job runs continuously; there is a small, tunable delay between WAL write and column-store visibility. For ILP/HTTP, the response acknowledges WAL durability; reads see data after apply. You can monitor apply lag with system tables.

### Monitoring WAL Health

```sql
-- Per-table WAL transaction progress
SELECT * FROM wal_tables();

-- Inspect transactions
SELECT * FROM tables();
```

`wal_tables()` shows `sequencerTxn` (latest written) vs `writerTxn` (latest applied). A growing gap means the apply job is falling behind—scale workers or investigate O3/dedup load.

### Tuning The Apply Job

```ini
# Shared worker pool also drives WAL apply
shared.worker.count=8
# Dedicated WAL apply workers (where configurable)
wal.apply.worker.count=4
```

More workers parallelize apply across tables, improving throughput when many tables ingest concurrently.

### Crash Recovery

On restart, QuestDB replays any WAL transactions not yet applied to the columnar store, restoring a consistent state up to the last durably-written WAL transaction. This makes the WAL the durability boundary.

### Non-WAL Tables (Legacy)

Tables created with `BYPASS WAL` or `PARTITION BY NONE` skip the WAL. They lack concurrent ingestion, dedup, and replication, and are only appropriate for tiny static/reference data. Prefer WAL for everything time-series.

### Key Takeaways

- The **WAL** decouples row-oriented writes from the columnar store, enabling concurrency, recovery, O3, dedup, and replication.
- A per-table **sequencer** assigns a global transaction order consumed by the **apply job**.
- The apply job performs **O3 merge** and **deduplication**; tune `cairo.o3.column.memory.size` and worker counts.
- Monitor `wal_tables()` for apply lag (`sequencerTxn` vs `writerTxn`).
- Use WAL for all time-series tables; non-WAL is only for tiny reference data.
