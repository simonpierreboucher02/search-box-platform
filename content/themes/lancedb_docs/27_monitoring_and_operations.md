# LanceDB
## 27. Monitoring and Operations

Running LanceDB in production means watching the right signals: query latency and recall, ingestion throughput, fragment and version counts, index freshness, and storage growth. Because LanceDB is embedded, much of "operations" is about instrumenting your own application and the underlying storage. This topic covers what to monitor and how to operate LanceDB reliably.

### What to Monitor

| Signal | Why it matters | Source |
|--------|----------------|--------|
| Query **p50/p95/p99 latency** | User-facing performance | App timing around `search()` |
| **Recall@k** | Search quality | Offline benchmark vs. ground truth |
| Ingestion **throughput** | Pipeline health | App metrics around `add()` |
| **Fragment count** | Compaction trigger | `list_versions` / dataset stats |
| **Deleted-row ratio** | Compaction trigger | Tombstone fraction |
| **Version count / storage size** | Cleanup trigger | `list_versions`, object-store metrics |
| **Index freshness** | Unindexed new rows | rows since last index build |

### Instrumenting Queries

Wrap searches with timing and emit to your metrics system (Prometheus, Datadog, OpenTelemetry).

```python
import time, lancedb

db = lancedb.connect("s3://bucket/lancedb")
table = db.open_table("docs")

def timed_search(query_vec, k=10):
    start = time.perf_counter()
    res = table.search(query_vec).limit(k).to_list()
    elapsed_ms = (time.perf_counter() - start) * 1000
    metrics.observe("lancedb_search_latency_ms", elapsed_ms)  # your client
    return res
```

### Tracking Table Health

```python
import lancedb
db = lancedb.connect("s3://bucket/lancedb")

for name in db.table_names():
    t = db.open_table(name)
    print(name,
          "rows=", t.count_rows(),
          "versions=", len(t.list_versions()),
          "indices=", t.list_indices())
```

Rising **version counts** and **fragment counts** are your cues to compact and clean up (Topics 21–22).

### Measuring Recall Offline

Recall cannot be observed from production traffic alone — build an evaluation harness with known nearest neighbors:

```python
import numpy as np

def recall_at_k(table, queries, ground_truth, k=10, nprobes=20):
    hits = 0
    for q, gt in zip(queries, ground_truth):
        ids = [r["id"] for r in table.search(q).nprobes(nprobes).limit(k).to_list()]
        hits += len(set(ids) & set(gt[:k]))
    return hits / (len(queries) * k)
```

Run this after index parameter changes and on a schedule to catch regressions.

### Storage and Cost Monitoring

- Track **total bytes** in the dataset prefix (object-store metrics or `du` for local).
- Watch for growth from **uncompacted small files** and **uncleaned versions**.
- On **Cloud**, monitor usage-based costs (writes, queries, storage) via the dashboard.

### Concurrency and Error Handling

- Mutations can hit **commit conflicts** under concurrent writers — implement retry with backoff.
- Object-store calls can transiently fail — set sensible **timeouts** in `storage_options` and retry idempotent reads.
- Use the **async client** to bound concurrency and overlap I/O.

```python
import time

def with_retry(fn, attempts=5):
    for i in range(attempts):
        try:
            return fn()
        except Exception:
            if i == attempts - 1:
                raise
            time.sleep(2 ** i * 0.1)
```

### Operational Runbook

| Symptom | Likely cause | Action |
|---------|--------------|--------|
| Latency creeping up | Many small fragments / unindexed new rows | `compact_files()` + `optimize()` |
| Low recall | `nprobes`/`refine_factor` too low; stale index | Tune params; rebuild index |
| Storage ballooning | Old versions, tombstones | `cleanup_old_versions()`, compact |
| Under-filled top-k | Post-filter dropping results | Use `prefilter=True` + scalar index |
| Write conflicts | Concurrent writers | Batch writes; retry on conflict |

### Logging and Observability

- Log query parameters (`nprobes`, `refine_factor`, filter) alongside latency to correlate tuning with performance.
- Emit ingestion batch sizes and durations.
- On Cloud/Enterprise, use the provided dashboards/metrics; maintenance is automatic, so focus on usage, latency, and quality.

### Key Takeaways

- Monitor **latency, recall, throughput, fragment/version counts, and storage**.
- **Recall** must be measured with an **offline benchmark**, not inferred from traffic.
- Use rising **fragment/version counts** as triggers for **compaction and cleanup**.
- Handle **commit conflicts** and transient I/O with **retry/backoff**.
- Keep an **operational runbook** mapping symptoms to actions.

### References

- Operations & maintenance docs: https://docs.lancedb.com/
- Changelog: https://docs.lancedb.com/changelog/changelog
