# LanceDB
## 30. Production Best Practices

This final topic consolidates the lessons from the whole curriculum into a practical, end-to-end checklist for running LanceDB in production. Treat it as a reference you revisit before launch and during operation. Each section links back to the deeper topic that covers it.

### Schema and Data Modeling

- **Pin vector dimensions** with fixed-size float32 lists (or `Vector(dim)`); never rely on inference in production (Topic 5).
- Keep a stable **primary key** to enable idempotent upserts via `merge_insert` (Topics 6, 18).
- Store filterable attributes as **typed scalar columns**, not packed into strings/JSON (Topic 14).
- Use **Pydantic `LanceModel`** for validation and to attach embedding functions (Topics 5, 7).
- Plan for model migration by treating new embeddings as **new columns** (Topic 19).

### Embeddings

- Pin the **exact embedding model and version**; use the **same** model for ingest and query (Topics 7, 8).
- Choose a **distance metric** matching the model (cosine for most text); normalize consistently (Topic 12).
- For hosted providers, **batch** and **cache** to control cost and latency.
- For huge corpora, compute embeddings with a **distributed engine** (BYOV) (Topic 8).

### Indexing

- Build a **vector index** (IVF_PQ default) once data is loaded; **build after bulk load** (Topic 10).
- Add **scalar indexes** (BTREE/BITMAP/LABEL_LIST) on every frequently filtered column (Topic 13).
- Build an **FTS index** if you need keyword or hybrid search (Topic 15).
- Re-optimize indexes after large writes so new data is searchable (Topics 21, 22).

### Query Design

- Tune **`nprobes`** and **`refine_factor`** with a **recall@k benchmark** on your own data (Topics 9, 10).
- Use **`prefilter=True`** for selective filters to avoid under-filled top-k (Topics 9, 14).
- Prefer **hybrid search + reranking**, and **over-fetch then rerank** (Topic 16).
- **`select`** only the columns you need to minimize I/O (Topic 9).

### Writes and Ingestion

- **Batch** writes (1k–100k rows); avoid row-at-a-time loops (Topic 6).
- Use **`merge_insert`** for idempotent, deduplicating ingestion (Topics 6, 18).
- **Stream** generators for datasets larger than memory (Topic 6).
- Retry on **commit conflicts** with backoff under concurrent writers (Topics 18, 27).

### Storage

- Use **object storage** (S3/GCS/Azure) for scalable, durable deployments; co-locate compute in-region (Topic 20).
- For multi-writer S3, configure **commit coordination** (e.g., DynamoDB locking) (Topic 20).
- Prefer **role-based credentials**, TLS, and encryption at rest (Topic 20).

### Maintenance

- Schedule **`compact_files()` + `optimize()` + `cleanup_old_versions()`** for self-managed deployments (Topics 21, 22).
- Trigger compaction on rising **fragment count** and **deleted-row ratio** (Topic 22).
- **Tag** versions tied to releases, training, or compliance; tags survive cleanup (Topic 17).

### Versioning and Recovery

- Rely on **time travel + `restore()`** for accidental writes within retention (Topic 17).
- Keep **external backups** (`aws s3 sync`) for protection beyond the cleanup window (Topic 28).
- Run periodic **restore drills**; document **RPO/RTO** (Topic 28).
- **Rebuild indexes** after any import/restore (Topic 28).

### Monitoring

- Track **p50/p95/p99 latency**, **recall@k** (offline), **throughput**, **fragment/version counts**, and **storage** (Topic 27).
- Log query parameters alongside latency to correlate tuning with performance (Topic 27).
- Maintain an **operational runbook** mapping symptoms to actions (Topic 27).

### Scaling

- Scale **reads horizontally** (multiple replicas on shared storage); cache hot data/indexes (Topic 29).
- Scale the index with **more IVF partitions + quantization**; benchmark recall (Topics 10, 29).
- Choose a **multi-tenancy** model deliberately (tenant column vs. table-per-tenant) (Topic 29).

### When to Use Managed Offerings

- Use **LanceDB Cloud** for hands-off, serverless, usage-priced operation (auto compaction/index/cleanup) (Topic 26).
- Use **LanceDB Enterprise** for large scale and **SOC 2 / HIPAA / GDPR** compliance (Topic 26).
- The **same SDK** works across OSS, Cloud, and Enterprise — develop locally, deploy anywhere.

### Pre-Launch Checklist

```
[ ] Schema pins vector dims + primary key
[ ] Embedding model/version pinned; metric matches model
[ ] Vector + scalar (+ FTS) indexes built after bulk load
[ ] nprobes / refine_factor tuned against a recall benchmark
[ ] Selective filters use prefilter=True with indexed columns
[ ] Writes batched; ingestion idempotent via merge_insert
[ ] Storage on object store; credentials role-based; encryption on
[ ] Maintenance scheduled (compact/optimize/cleanup) or on managed plan
[ ] Critical versions tagged; external backups + restore drill done
[ ] Monitoring for latency, recall, fragments, versions, storage
[ ] Multi-tenancy and scaling model chosen
```

### Key Takeaways

- Production readiness spans **schema, embeddings, indexing, queries, writes, storage, maintenance, versioning, monitoring, and scaling**.
- **Benchmark recall and latency** on your own data — never tune blind.
- Automate **maintenance** (or use managed plans) and keep **external backups** with restore drills.
- The **same SDK** scales from laptop to Cloud/Enterprise; design once, deploy anywhere.

### References

- LanceDB documentation: https://docs.lancedb.com/
- Best practices & guides: https://www.lancedb.com/
- GitHub: https://github.com/lancedb/lancedb
