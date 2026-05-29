# LanceDB
## 22. Compaction and Data Maintenance

While Topic 21 framed compaction as part of performance tuning, this topic dives deeper into **data maintenance** as an operational discipline: the lifecycle of fragments and versions, how deletions become permanent, distributed compaction at scale, and building a reliable maintenance schedule. Healthy maintenance is what keeps a long-running LanceDB deployment fast and storage-efficient.

### The Fragment Lifecycle

1. **Write** — an `add`/`merge_insert` creates one or more new fragments.
2. **Mutate** — `delete`/`update` mark rows in existing fragments as tombstoned (soft delete).
3. **Accumulate** — over time, many small fragments and tombstones build up.
4. **Compact** — fragments are rewritten: small ones merge, tombstoned rows are dropped (deletions materialized).
5. **Supersede** — old fragments/versions become unreferenced.
6. **Clean up** — unreferenced, untagged old versions are deleted, reclaiming storage.

### What Compaction Does, Precisely

```python
import lancedb
db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

table.compact_files()
```

- **Merges small files** into fewer, larger fragments → fewer object-store requests per query.
- **Materializes deletions** → physically removes soft-deleted rows so queries no longer skip them.
- **Improves layout** → better compression and read efficiency.

### Soft Deletes Become Hard Deletes

A `delete` does not immediately erase data; it is recoverable via time travel until two things happen:

1. **Compaction** rewrites the affected fragments without the deleted rows.
2. **Cleanup** removes the old versions that still referenced them.

On **LanceDB Cloud**, this happens automatically with a default retention window (e.g., 30 days), during which deleted rows remain queryable through old versions and restorable.

### Distributed Compaction at Scale

For very large datasets, compaction can be parallelized. Engines like **Daft** provide distributed compaction (e.g., `daft_lance.compact_files`) so the rewrite is spread across a cluster rather than bottlenecked on a single process.

```python
# Conceptual: distributed compaction with Daft
import daft_lance
daft_lance.compact_files("s3://my-bucket/lancedb/docs.lance")
```

### Controlling Storage Growth

When you perform many individual operations, storage can balloon from old versions and small files. The remedy is a regular cycle of **compact + cleanup**:

```python
import datetime

table.compact_files()
table.cleanup_old_versions(older_than=datetime.timedelta(days=3))
```

### Index Maintenance

New rows added after an index is built are not in the index until refreshed. Periodically rebuild/optimize:

```python
table.optimize()                  # refresh indexes + compact in supported versions
# or rebuild explicitly
table.create_index(index_type="IVF_PQ", replace=True)
```

### A Production Maintenance Schedule

| Frequency | Action | Why |
|-----------|--------|-----|
| Continuous (Cloud) | Auto compaction/index/cleanup | Hands-off |
| Hourly–daily (self-managed, hot tables) | `compact_files()` | Tame small files |
| Daily | `optimize()` / index refresh | Keep new data indexed |
| Daily–weekly | `cleanup_old_versions(...)` | Reclaim storage |
| Before major migration | Tag current version | Safety/rollback |

### Monitoring Maintenance Health

Track these signals to decide when to compact/clean:

- **Fragment count** per table (rising = needs compaction).
- **Deleted-row ratio** (high tombstone fraction = needs compaction).
- **Number of versions** and total storage size (rising = needs cleanup).
- **Index freshness** (rows added since last index build).

```python
print(table.count_rows())
print(len(table.list_versions()))
print(table.list_indices())
```

### Automating Maintenance

For self-managed deployments, run maintenance from a scheduler:

```python
# maintenance_job.py — run via cron/Airflow
import datetime, lancedb

db = lancedb.connect("s3://my-bucket/lancedb")
for name in db.table_names():
    t = db.open_table(name)
    t.compact_files()
    t.optimize()
    t.cleanup_old_versions(older_than=datetime.timedelta(days=7))
```

### Key Takeaways

- Maintenance manages the **fragment/version lifecycle**: write → mutate → compact → clean up.
- **Compaction** merges files and materializes deletions; **cleanup** reclaims storage from old versions.
- **Soft deletes** become permanent only after compaction + cleanup (default retention on Cloud).
- Use **distributed compaction** (e.g., Daft) for huge datasets.
- Self-managed deployments should **schedule** compact + optimize + cleanup; Cloud/Enterprise automate it.

### References

- Compaction docs: https://docs.lancedb.com/
- Daft Lance connector: https://docs.daft.ai/en/stable/connectors/lance/
