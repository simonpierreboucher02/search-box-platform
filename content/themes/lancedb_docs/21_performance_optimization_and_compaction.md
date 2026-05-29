# LanceDB
## 21. Performance Optimization and Compaction

LanceDB is fast by default, but production workloads with heavy writes, deletes, and updates accumulate **small fragments** and **soft-deleted rows** that degrade query performance and inflate storage. **Compaction** rewrites the dataset into an optimal layout, and a handful of other techniques keep queries snappy. This topic is your performance playbook.

### Why Performance Degrades Over Time

- Each `add` creates a new **fragment**; many small appends produce thousands of tiny files, increasing metadata overhead and per-query GET requests.
- `delete` and `update` mark rows as deleted rather than physically removing them; queries must skip these "tombstoned" rows.
- New data added after an index is built is **unindexed**, so it is searched via flat scan until the index is refreshed.

### Compaction

**Compaction** rewrites a Lance dataset to optimize structure: it merges small fragments into fewer large ones, **materializes deletions** (physically dropping deleted rows), and improves layout for compression and read throughput.

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

# Compact small files into larger fragments
table.compact_files()
```

When to compact:

- After many small appends.
- After a high volume of deletes/updates (many tombstones).
- When the dataset has accumulated a large number of small files.

### The optimize Method

Newer SDKs expose `table.optimize()`, which combines maintenance steps — compacting fragments, updating/refreshing indexes to fold in new data, and (optionally) cleaning old versions — in one call.

```python
# Run a full maintenance pass (compact + index refresh)
table.optimize()
```

On **LanceDB Cloud and Enterprise**, compaction, index refresh, and cleanup run **automatically** in the background — you do not call these manually.

### Cleaning Up Old Versions

Old versions retain superseded data. Reclaim space by removing untagged versions older than a threshold.

```python
import datetime
table.cleanup_old_versions(older_than=datetime.timedelta(days=7))
```

Tagged versions (Topic 17) are protected from cleanup.

### A Typical Maintenance Routine

```python
import datetime

table = db.open_table("docs")

# 1) Merge small fragments and materialize deletions
table.compact_files()

# 2) Refresh/rebuild indexes so new data is indexed
table.optimize()

# 3) Reclaim storage from old versions
table.cleanup_old_versions(older_than=datetime.timedelta(days=7))
```

Schedule this (cron, Airflow, or a background worker) for self-managed deployments.

### Query-Side Optimizations

| Technique | Benefit |
|-----------|---------|
| Build a **vector index** | Avoids full-table scans for ANN |
| Build **scalar indexes** | Fast filters and pre-filtering |
| Tune **`nprobes` / `refine_factor`** | Balance recall vs. latency |
| Use **`prefilter=True`** for selective filters | Fewer candidates scanned |
| **`select`** only needed columns | Less I/O |
| Use the **async client** | Overlap I/O across queries |

### Write-Side Optimizations

- **Batch** writes (1k–100k rows) instead of row-at-a-time.
- Use **streaming generators** for huge ingests.
- **Build indexes after bulk load**, not before.
- Use **`merge_insert`** for idempotent ingestion to avoid duplicate cleanup later.

### Storage-Side Optimizations

- **Co-locate compute** with the object store's region.
- Compact to reduce the number of GET requests per query.
- Use **`float16`** vectors or PQ to cut memory/storage where accuracy allows.

### Measuring Performance

- Build a **recall@k benchmark** with ground-truth neighbors to tune index parameters.
- Track query **p50/p95/p99 latency** and **recall** together — never optimize one in isolation.
- Monitor **fragment count** and **deleted-row ratio** as triggers for compaction.

### Key Takeaways

- Performance degrades from **small fragments**, **tombstoned rows**, and **unindexed new data**.
- **`compact_files()`** merges fragments and materializes deletions; **`optimize()`** also refreshes indexes.
- **`cleanup_old_versions()`** reclaims storage (tagged versions are protected).
- On **Cloud/Enterprise**, this maintenance is automatic.
- Combine compaction with query/write/storage tuning and a recall+latency benchmark.

### References

- Compaction & optimization: https://docs.lancedb.com/
- Lance feature roundup: https://blog.lancedb.com/lance-v0-16-1-feature-roundup/
