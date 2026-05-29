# QuestDB
## 29. Troubleshooting And Operations

Even a well-tuned QuestDB deployment needs day-2 operational skills: diagnosing ingestion stalls, apply lag, memory pressure, and disk issues, plus routine maintenance. This section is a practical operations playbook.

### First-Line Diagnostics

```sql
-- Overall table state
SELECT * FROM tables();

-- WAL apply progress (the #1 health signal)
SELECT name, sequencerTxn, writerTxn FROM wal_tables();

-- Partition sizes and counts
SELECT * FROM table_partitions('trades');

-- Active queries
SELECT * FROM query_activity();

-- Memory breakdown
SELECT * FROM memory_metrics();
```

Plus the server logs in `log/` and Prometheus metrics on port 9003.

### Symptom: Growing WAL Apply Lag

`sequencerTxn` far ahead of `writerTxn` means the apply job can't keep up.

Causes and fixes:

- **Heavy out-of-order writes** → ingest more in time order; tune `cairo.o3.column.memory.size`.
- **Too few apply workers** → raise `wal.apply.worker.count` / `shared.worker.count`.
- **Disk too slow** → move to NVMe.
- **Many tables ingesting at once** → add apply workers; consolidate tables if reasonable.

### Symptom: "Too Many Open Files"

Each open column file consumes a file descriptor. Fix by raising OS limits:

```bash
ulimit -n 1048576
# Persist in /etc/security/limits.conf:  * - nofile 1048576
```

Also reduce over-partitioning (e.g., switch `HOUR`→`DAY` for low-volume tables) to cut the file count.

### Symptom: mmap / Memory Allocation Errors

Raise the memory-map limit on Linux:

```bash
sysctl -w vm.max_map_count=1048576
# Persist in /etc/sysctl.conf
```

### Symptom: High Memory Usage

- O3 buffers: lower `cairo.o3.column.memory.size` (range ~128K–8M) for wide/many-table O3 workloads.
- Expensive queries: large `count(distinct)`/percentiles → use `approx_count_distinct()` / `approx_percentile()`.
- Wide window frames: bound `ROWS`/`RANGE` and partition appropriately.

### Symptom: Slow Queries

- Run `EXPLAIN` — confirm **partition pruning** and **JIT filter** are applied.
- Ensure time filters use raw `ts` (not `func(ts)`).
- Add an **index** to selectively-filtered symbols.
- Replace `GROUP BY` latest-per-key with **LATEST ON**.
- Back dashboards with **materialized views**.

```sql
EXPLAIN SELECT count() FROM trades WHERE symbol='BTC-USD' AND ts IN '2026-05-29';
```

### Symptom: Disk Filling Up

- Check growth: `SELECT sum(diskSize) FROM table_partitions('trades');`
- Tighten **TTL** to drop old partitions.
- **Convert** cold partitions to Parquet (smaller) and/or move to object storage (Enterprise).
- Remember WAL + O3 scratch + snapshots need headroom; clean stale snapshots.

### Symptom: Ingestion Errors Over ILP/HTTP

- Inspect the HTTP 4xx/5xx response body—type mismatches and malformed lines report clearly.
- Ensure integer fields use the `i` suffix and strings are quoted.
- Confirm the table schema matches the data (or auto-create is enabled).

### Routine Maintenance Tasks

| Task | How |
|------|-----|
| Backups | `CHECKPOINT CREATE` → volume snapshot → `CHECKPOINT RELEASE` |
| Retention | Set/verify `TTL`; `DROP PARTITION WHERE ts < ...` |
| Cold tiering | `CONVERT PARTITION TO PARQUET WHERE ts < ...` |
| Index hygiene | Add/drop indexes as query patterns change |
| Capacity review | Trend `table_partitions()` disk sizes |
| Upgrades | Snapshot first, pin new version, test in staging |

### Detaching A Corrupt Or Problematic Partition

```sql
ALTER TABLE trades DETACH PARTITION LIST '2026-01-15';
-- investigate / restore from backup, then optionally re-attach
```

### Safe Upgrade Procedure

1. Read release notes / changelog for breaking changes.
2. Take a **snapshot** (`CHECKPOINT CREATE` + volume snapshot).
3. Test the new version in **staging** with a copy of data.
4. Upgrade with a **pinned** version tag; verify with `SELECT * FROM build();` and sample queries.
5. Keep the snapshot until validated.

### Escalation Signals

Page/alert when:

- WAL apply lag grows continuously.
- Disk free < threshold.
- `/status` unhealthy or scrape failing.
- p95 query latency exceeds SLO.
- (Enterprise) replication lag beyond RPO.

### Key Takeaways

- Start every investigation with **`wal_tables()`**, **`tables()`**, **`table_partitions()`**, logs, and Prometheus.
- **Apply lag** → more workers, time-ordered ingest, faster disk, lower O3 memory.
- **fd / mmap errors** → raise `nofile` and `vm.max_map_count`; avoid over-partitioning.
- **Slow queries** → `EXPLAIN`, time-prune, index, `LATEST ON`, materialized views.
- **Disk** → TTL, Parquet conversion, object-store tiering, and snapshot cleanup.
- Always **snapshot before upgrades** and test in staging with pinned versions.
