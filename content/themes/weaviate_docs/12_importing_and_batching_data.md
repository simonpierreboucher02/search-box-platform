# Weaviate
## 12. Importing and Batching Data

Efficient data ingestion is critical for both speed and cost. Weaviate's clients provide **batch import** APIs that group many objects into single gRPC requests, dramatically outperforming one-at-a-time inserts. This topic covers batching strategies, error handling, and large-scale import patterns.

### Why Batch?

- **Throughput**: batches amortize network and vectorization overhead.
- **Rate-limit friendliness**: dynamic batching adapts to embedding-API limits.
- **Lower cost**: fewer round trips and grouped vectorizer calls.

### Dynamic Batching (Recommended)

The **dynamic** batcher auto-tunes batch size and concurrency based on server responses and rate limits.

```python
import weaviate

client = weaviate.connect_to_local()
docs = client.collections.use("Doc")

with docs.batch.dynamic() as batch:
    for record in dataset:
        batch.add_object(
            properties={"title": record["title"], "body": record["body"]},
            # vector=record["embedding"],  # only for BYO vectors
        )
        if batch.number_errors > 100:
            print("Too many errors; aborting")
            break

# Inspect failures AFTER the context manager flushes
failed = docs.batch.failed_objects
print(f"Imported with {len(failed)} failures")
for f in failed[:5]:
    print(f.message)

client.close()
```

### Fixed-Size and Rate-Limited Batching

```python
# Fixed batch size with fixed concurrency
with docs.batch.fixed_size(batch_size=200, concurrent_requests=4) as batch:
    for r in dataset:
        batch.add_object(properties=r)

# Respect an embedding provider's requests-per-minute limit
with docs.batch.rate_limit(requests_per_minute=600) as batch:
    for r in dataset:
        batch.add_object(properties=r)
```

### Error Handling

Batch errors do not raise exceptions per object; they accumulate. Always check `failed_objects` after the batch flushes.

```python
with docs.batch.dynamic() as batch:
    for r in dataset:
        batch.add_object(properties=r)

if docs.batch.failed_objects:
    for err in docs.batch.failed_objects:
        # err.object_ contains the original object; err.message the reason
        logging.error("Failed %s: %s", err.original_uuid, err.message)
```

### Idempotent Imports with Deterministic UUIDs

To make re-runs safe (upsert-like behavior), derive UUIDs from a natural key:

```python
from weaviate.util import generate_uuid5

with docs.batch.dynamic() as batch:
    for r in dataset:
        batch.add_object(
            properties=r,
            uuid=generate_uuid5(r["external_id"]),
        )
```

Re-importing the same key overwrites the existing object rather than duplicating it.

### Adding Cross-References in Batch

```python
with docs.batch.dynamic() as batch:
    batch.add_reference(
        from_uuid=doc_uuid,
        from_property="author",
        to=author_uuid,
    )
```

### JavaScript / TypeScript Example

```typescript
import weaviate from 'weaviate-client';

const client = await weaviate.connectToLocal();
const docs = client.collections.use('Doc');

const objects = dataset.map((r) => ({
  properties: { title: r.title, body: r.body },
}));

const result = await docs.data.insertMany(objects);
if (result.hasErrors) {
  console.error(result.errors);
}
await client.close();
```

### REST Batch Endpoint

```bash
curl -X POST http://localhost:8080/v1/batch/objects \
  -H "Content-Type: application/json" \
  -d '{
    "objects": [
      {"class": "Doc", "properties": {"title": "A"}},
      {"class": "Doc", "properties": {"title": "B"}}
    ]
  }'
```

### Performance Tips

- Use **gRPC** (default in v4 clients) — far faster than REST for bulk loads.
- Prefer **dynamic batching**; let the client manage size/concurrency.
- For very large loads, consider **disabling async indexing waits** and building the HNSW index after import.
- Temporarily raise vectorizer rate limits or supply **precomputed vectors** to avoid embedding-API bottlenecks.
- Monitor `failed_objects` and retry transient failures with backoff.

### Key Takeaways

- Always batch imports; never insert millions of objects one at a time.
- `batch.dynamic()` auto-tunes size and concurrency — the default choice.
- Errors accumulate in `failed_objects`; check after the batch flushes.
- Use `generate_uuid5` for idempotent, re-runnable imports.

### References

- Batch import: https://docs.weaviate.io/weaviate/manage-objects/import
- Python client batching: https://weaviate-python-client.readthedocs.io
