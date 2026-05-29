# Pinecone
## 18. Data Freshness and Consistency

Pinecone is an **eventually consistent** system. After a write (upsert, update, delete), there is a brief window before the change is fully reflected in query results. Understanding this **freshness** model is essential for correct application behavior, especially in read-your-writes scenarios.

### The Consistency Model

Writes to Pinecone are acknowledged quickly, but the data must be **indexed** before it can be returned by similarity queries. During this indexing window:

- A newly upserted record may not yet appear in `query` results.
- A deleted record may still appear briefly.
- An updated record may return its old values for a short time.

This is the expected behavior of a high-throughput, distributed vector index. The freshness delay is typically short (often sub-second to a few seconds) but is **not guaranteed** to be instantaneous.

### Operations and Their Freshness Behavior

| Operation | Reflected in `query` | Reflected in `fetch` |
|-----------|----------------------|----------------------|
| Upsert | After indexing (eventual) | Usually faster |
| Update | After indexing (eventual) | Usually faster |
| Delete | After indexing (eventual) | Usually faster |
| describe_index_stats | Counts may lag slightly | n/a |

`fetch` (lookup by exact ID) generally reflects writes sooner than `query` (similarity search), because it does not depend on the ANN index being rebuilt.

### Read-Your-Writes Patterns

If your application writes then immediately reads the same data:

1. **Verify with fetch, not query.** To confirm a record was written, `fetch` it by ID rather than searching for it.
2. **Poll with backoff.** If a query must reflect a just-written record, retry with exponential backoff until it appears or a timeout elapses.
3. **Hold a write-through cache.** Cache the record in your application after writing so reads do not depend on Pinecone freshness.
4. **Design UX for eventual visibility.** For example, show "indexing..." for content the user just added.

```python
import time

def wait_for_visible(index, namespace, vid, query_vec, timeout=10):
    deadline = time.time() + timeout
    while time.time() < deadline:
        res = index.query(namespace=namespace, vector=query_vec, top_k=20, include_values=False)
        if any(m["id"] == vid for m in res["matches"]):
            return True
        time.sleep(0.5)
    return False
```

### Stats Freshness

`describe_index_stats()` returns per-namespace record counts. These counts may lag immediately after large writes or deletes. Treat them as approximate during active ingestion and re-check after the write burst settles.

```python
stats = index.describe_index_stats()
print(stats["total_vector_count"], stats["namespaces"])
```

### Bulk Operations and Freshness

- **Bulk import** is asynchronous; data becomes queryable progressively as the job ingests. Use `describe_import` to track progress, and `describe_index_stats` to confirm final counts.
- **Mass deletes** (by filter or `delete_all`) also propagate eventually.

### Durability vs Freshness

Do not confuse the two. **Durability** is strong: once a write is acknowledged, it is safely persisted in object storage and will not be lost. **Freshness** is about *visibility latency* — how soon a durable write shows up in queries. Your data is safe even before it is fully queryable.

### Practical Guidance

- Never assume a query immediately after an upsert will include the new record.
- Use `fetch` for confirmation and `query` for discovery.
- Add retries/backoff where a fresh read is functionally required.
- For strict ordering or transactional semantics, manage that logic in your application or a system of record; Pinecone is a retrieval layer, not an OLTP database.

### Key Takeaways

- Pinecone is eventually consistent: writes are durable immediately but visible after a short indexing delay.
- `fetch` by ID reflects writes sooner than similarity `query`.
- Use fetch-to-verify, poll-with-backoff, or write-through caching for read-your-writes.
- Stats and bulk imports reflect changes progressively.
- Durability is strong even when freshness lags — your data is never lost.

### References

- Data freshness: https://docs.pinecone.io/guides/index-data/data-freshness
- Check data freshness: https://docs.pinecone.io/guides/index-data/check-data-freshness
