# LanceDB
## 29. Scaling Considerations

LanceDB is designed to scale from a laptop prototype to **billions of vectors and petabytes of multimodal data**. Because storage and compute are decoupled, scaling is mostly about choosing the right storage backend, index configuration, and read/write parallelism — not about provisioning ever-larger servers. This topic covers the dimensions of scale and how to handle each.

### Dimensions of Scale

| Dimension | Lever |
|-----------|-------|
| **Dataset size** (rows/vectors) | Object storage + IVF index partition count |
| **Vector dimension** | Quantization (PQ/SQ), `float16` |
| **Query throughput** (QPS) | Read parallelism, multiple compute readers, caching |
| **Ingestion rate** | Batching, streaming, distributed write |
| **Concurrency** (writers) | Commit coordination, batching |
| **Multimodal volume** (blobs) | URIs vs. inline bytes, lifecycle tiers |

### Scaling Storage with Object Stores

Move from local disk to **S3/GCS/Azure** so dataset size is bounded only by the object store, not by a single machine's disk. Storage scales independently of compute, and you pay only for what you store and read (Topic 20).

### Scaling Reads (Query Throughput)

Since LanceDB is embedded, **read scaling is horizontal**: run many reader processes/instances, each opening the same dataset on shared object storage. There is no single query server to bottleneck.

- Add more **compute replicas** behind a load balancer; each reads the same bucket.
- Use the **async client** to overlap I/O within a process.
- **Cache hot data** (and index files) near compute to cut object-store round-trips.
- Keep **indexes built** so queries read index files, not full scans.

```python
# Each replica independently connects to the same shared dataset
db = lancedb.connect("s3://bucket/lancedb")
table = db.open_table("docs")
```

### Scaling Writes and Ingestion

- **Batch** writes (1k–100k rows) to avoid small-file explosion.
- **Stream** generators for datasets that exceed memory.
- Use **distributed engines** (Daft, Spark, Ray) to compute embeddings and write Lance in parallel.
- For multiple concurrent writers on S3, configure **commit coordination** (e.g., DynamoDB locking) to serialize manifest commits safely.

### Scaling the Index

As data grows, scale IVF granularity:

- Increase **`num_partitions`** (≈ sqrt(rows); `num_rows // 1,048,576` for huge tables).
- Use **PQ/SQ** quantization to keep the index memory-resident at large scale.
- Pair with **`refine_factor`** to maintain recall under heavy compression.
- For billions of vectors, prefer **IVF_PQ** (memory-efficient) and benchmark recall.

```python
table.create_index(
    index_type="IVF_PQ",
    num_partitions=8192,     # large dataset
    num_sub_vectors=96,
    metric="cosine",
)
```

### Memory vs. Disk Trade-offs

| Approach | Effect |
|----------|--------|
| `float32` + IVF_FLAT | Highest accuracy, largest memory |
| IVF_PQ | Small footprint, slight recall loss (use refine) |
| `float16` vectors | ~half storage, minor accuracy impact |
| HNSW (IVF_HNSW_*) | Fast graph search, more memory |

### Multi-Tenancy at Scale

Two patterns:

1. **Single table + tenant column** with `prefilter=True` on an indexed `tenant_id` (simplest; good with bitmap index).
2. **Table-per-tenant** for strong isolation and independent lifecycle (more tables to manage).

Choose based on tenant count, isolation needs, and per-tenant data size.

### When to Move to Cloud/Enterprise

Self-managing scale (compaction, index refresh, cleanup, multi-writer coordination, monitoring) is real operational work. At large scale or with compliance needs, **LanceDB Cloud** (serverless, auto-maintenance) or **Enterprise** (dedicated lakehouse, SOC 2/HIPAA/GDPR) offload this entirely while keeping the same SDK (Topic 26).

### Scaling Checklist

- Store on **object storage**; co-locate compute in-region.
- **Horizontally scale readers**; cache hot data and indexes.
- **Batch/stream/distribute** writes; configure multi-writer coordination.
- Scale **IVF partitions** and use **quantization** for large indexes; benchmark recall.
- Schedule **compaction + cleanup** (or use managed plans).
- Pick a **multi-tenancy** model deliberately.

### Key Takeaways

- LanceDB scales by **decoupling storage and compute**: object storage for data, many readers for throughput.
- **Read scaling is horizontal** (multiple replicas on the same bucket); writes scale via **batching and distributed engines**.
- Scale the index with **more IVF partitions + quantization**, validated by a recall benchmark.
- Choose a **multi-tenancy** strategy; consider **Cloud/Enterprise** to offload operational scale.

### References

- Scaling & architecture: https://www.lancedb.com/
- Vector index tuning: https://docs.lancedb.com/indexing/vector-index
