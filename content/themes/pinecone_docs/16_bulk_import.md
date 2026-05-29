# Pinecone
## 16. Bulk Import

For loading large datasets — millions of records or more — **bulk import** is far more efficient than streaming upserts. Bulk import reads files directly from your cloud **object storage** (e.g. Amazon S3) and ingests them asynchronously, at lower cost and higher throughput than the upsert API.

### When to Use Bulk Import vs Upsert

| Scenario | Recommended |
|----------|-------------|
| Initial load of millions of records | Bulk import |
| Periodic large backfills | Bulk import |
| Real-time / incremental writes | Upsert / upsert_records |
| A few thousand records | Upsert (batched) |

Bulk import is **asynchronous**: you start an import job and poll its status. It targets serverless indexes.

### Prepare the Data Files

Records are stored as **Parquet** files in object storage, with columns for the ID, the dense vector, and metadata. The expected layout is roughly:

```
s3://my-bucket/pinecone/
  ├── namespace1/
  │     ├── part-0.parquet
  │     └── part-1.parquet
  └── namespace2/
        └── part-0.parquet
```

A Parquet schema typically includes:

| Column | Meaning |
|--------|---------|
| `id` | record ID (string) |
| `values` | list of floats (the dense vector) |
| `metadata` | JSON/struct of metadata fields |
| `sparse_values` | optional sparse indices/values |

Subfolders under the import root map to **namespaces**.

### Grant Access with a Storage Integration

Pinecone needs read access to your bucket. You configure a **storage integration** (IAM role / access policy) in the Pinecone console that authorizes Pinecone to read the specified path. Reference that integration when starting the import.

### Start an Import

```python
from pinecone import Pinecone, ImportErrorMode

pc = Pinecone()
index = pc.Index("products")

op = index.start_import(
    uri="s3://my-bucket/pinecone/",
    integration_id="my-storage-integration-id",
    error_mode=ImportErrorMode.CONTINUE,   # or ABORT on first error
)
print("Import id:", op.id)
```

`error_mode`:
- **CONTINUE** — skip bad records and finish the rest.
- **ABORT** — stop the entire import on the first error.

### Monitor Import Progress

```python
desc = index.describe_import(id=op.id)
print(desc.status, desc.records_imported, desc.percent_complete)

# List recent imports (paginated)
for imp in index.list_imports():
    print(imp.id, imp.status)
```

Statuses progress through `Pending` -> `InProgress` -> `Completed` (or `Failed`/`Cancelled`).

### Cancel an Import

```python
index.cancel_import(id=op.id)
```

### REST

```bash
# Start import
curl -s "$INDEX_HOST/bulk/imports" -H "Api-Key: $PINECONE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"uri":"s3://my-bucket/pinecone/","integrationId":"my-integration","errorMode":{"onError":"continue"}}'

# Check status
curl -s "$INDEX_HOST/bulk/imports/IMPORT_ID" -H "Api-Key: $PINECONE_API_KEY"
```

### Best Practices

- **Pre-embed offline.** Generate embeddings in a batch job (Spark, Ray, or distributed workers) and write Parquet, rather than embedding on the fly.
- **Partition into many files.** Multiple Parquet parts parallelize ingestion.
- **Match dimensions.** Vector length in the files must equal the index dimension.
- **Map namespaces via folders.** Keep tenant/category data in separate subfolders.
- **Use CONTINUE for first runs** to surface data issues without losing the whole job, then fix and re-import.
- **Validate with stats.** After completion, check `describe_index_stats()` per-namespace counts.

### Limits and Cost

Bulk import has its own throughput characteristics and limits (large but plan-dependent); check current quotas. It is typically much cheaper per record than the upsert write path, making it the right tool for first-time and periodic large loads.

### Key Takeaways

- Bulk import ingests large datasets asynchronously from object storage (Parquet).
- Configure a storage integration to grant Pinecone read access to your bucket.
- Subfolders map to namespaces; columns carry id, values, metadata, sparse.
- Start with `start_import`, poll with `describe_import`, list with `list_imports`.
- Pre-embed offline and partition into many files for best throughput and cost.

### References

- Import data: https://docs.pinecone.io/guides/index-data/import-data
- Bulk import overview: https://docs.pinecone.io/guides/index-data/understanding-imports
