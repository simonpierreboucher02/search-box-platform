# Pinecone
## 28. Migration from Pod-Based to Serverless

Pods are Pinecone's **legacy** architecture. They are still supported for existing users, but all new development, algorithm improvements, and performance work target **serverless**. Migrating usually **reduces cost significantly** and unlocks new features (integrated inference, backups, dedicated read nodes). This chapter covers the migration paths and how to avoid data loss.

### Why Migrate

- **Lower cost** — serverless removes always-on pod-hour billing; most workloads get cheaper.
- **No capacity management** — no pods/replicas to size or monitor (`index_fullness`).
- **New features** — integrated inference, backups/restore, dedicated read nodes, multicloud.
- **Same data APIs** — query/upsert calls are unchanged; you mainly update the index name/host.

### Migration Eligibility and Cost

- Migration is supported for pod-based indexes across **AWS, GCP, and Azure**.
- There are size limits (e.g. historically up to ~25 million records and ~20,000 namespaces per index) — check current limits and split very large indexes if needed.
- The **migration itself is free**: standard upsert charges are not applied to the copy.

### The Built-In Migration Path (Backup/Restore)

The recommended approach uses Pinecone's snapshot mechanism: back up the pod-based index, then create a serverless index from that backup/collection.

```python
from pinecone import Pinecone

pc = Pinecone()

# 1) Snapshot the pod-based index (collection on legacy / backup tooling)
pc.create_collection(name="pod-snapshot", source="my-pod-index")

# 2) Create a serverless index from the snapshot (or restore from a backup)
#    Newer flows: pc.create_index_from_backup(backup_id=..., name="my-serverless-index")
```

Your pod-based index remains **available during the entire process**, so there is **no downtime** for reads. Migration can take minutes to hours depending on index size.

### Handling Writes During Migration

Migration is a **point-in-time copy**. Writes (upserts/updates/deletes) to the pod-based index *after* the snapshot will **not** appear in the new serverless index automatically. Choose one strategy:

| Strategy | When to use | How |
|----------|-------------|-----|
| **Pause writes** | Downtime is acceptable | Stop writes, migrate, cut over |
| **Log writes** | Must keep serving during migration | Keep reading from pods; log all writes to a temporary store (e.g. S3). After migration, **replay** the logged writes to the serverless index, then cut over all traffic |

### Manual Re-Upsert Path

For full control (e.g. to re-embed, change dimension, or re-chunk), export from the old index and upsert into a new serverless one.

```python
old = pc.Index("my-pod-index")
new = pc.Index("my-serverless-index")

for ids_page in old.list(namespace="ns"):
    fetched = old.fetch(ids=ids_page, namespace="ns")
    batch = [
        {"id": vid, "values": rec["values"], "metadata": rec.get("metadata", {})}
        for vid, rec in fetched["vectors"].items()
    ]
    new.upsert(namespace="ns", vectors=batch)
```

For large datasets, prefer **bulk import** from object storage over streaming re-upsert.

### Cut-Over Steps

1. Create the serverless index (via backup/restore or re-upsert).
2. Verify counts and spot-check queries (`describe_index_stats`, sample `query` results).
3. Replay any logged writes (if using the log strategy).
4. Switch application config to the serverless index **name/host** (no query/upsert code changes).
5. Monitor latency, errors, and counts on the new index.
6. Decommission the pod-based index once confident; keep a backup.

### Validation Checklist

- Per-namespace record counts match between old and new.
- Sample queries return equivalent top results.
- Metadata and (if applicable) sparse values are intact.
- Filters behave identically.
- Latency/cost on serverless meet expectations.

### Key Takeaways

- Serverless is the modern default; migrate off legacy pods for lower cost and new features.
- Use backup/restore for a no-downtime copy; the migration copy is free.
- Migration is point-in-time — pause writes or log-and-replay to avoid losing updates.
- Data APIs are unchanged; you mainly repoint to the new index name/host.
- Validate counts, sample queries, and filters before decommissioning the pod index.

### References

- Migrate a pod-based index to serverless: https://docs.pinecone.io/guides/indexes/pods/migrate-a-pod-based-index-to-serverless
- Pods vs serverless: https://www.pinecone.io/lp/pods-vs-serverless/
