# Milvus
## 12. Vector Index Types Overview

A **vector index** is a data structure that makes **Approximate Nearest Neighbor (ANN)** search fast by avoiding a brute-force scan of every vector. Milvus supports a broad family of indexes spanning exact, graph-based, quantization-based, disk-based, and GPU-accelerated approaches.

### The Core Trade-off

Every ANN index balances three competing goals:

- **Recall** — how many true nearest neighbors are found (accuracy).
- **Latency / QPS** — how fast queries run.
- **Resource cost** — memory and/or disk footprint.

No single index wins on all three. You pick based on dataset size, accuracy needs, and budget.

### Index Families in Milvus

| Family | Indexes | Idea |
|--------|---------|------|
| **Flat (exact)** | `FLAT` | Brute force; 100% recall, no compression |
| **IVF (inverted file)** | `IVF_FLAT`, `IVF_SQ8`, `IVF_PQ`, `IVF_RABITQ`, `SCANN` | Cluster vectors into buckets; search nearest buckets |
| **Graph** | `HNSW` | Navigable small-world graph traversal |
| **Disk** | `DISKANN` | Graph index stored on SSD for huge datasets |
| **GPU** | `GPU_IVF_FLAT`, `GPU_IVF_PQ`, `GPU_CAGRA`, `GPU_BRUTE_FORCE` | Hardware-accelerated search |
| **Sparse** | `SPARSE_INVERTED_INDEX` | For sparse / BM25 vectors |
| **Binary** | `BIN_FLAT`, `BIN_IVF_FLAT` | For binary vectors (Hamming/Jaccard) |

### Quick Comparison

| Index | Recall | Speed | Memory | Best for |
|-------|--------|-------|--------|----------|
| FLAT | Perfect | Slow | High | Small (< ~1M), exactness required |
| IVF_FLAT | High | Medium | High | Balanced, < ~2GB datasets |
| IVF_SQ8 | Good | Fast | Lower | Memory-constrained, mild recall loss |
| IVF_PQ | Lower | Fast | Lowest (IVF) | Very large, memory-tight |
| IVF_RABITQ | High | Very fast | Very low | 2.6 — 1-bit quant, ~72% memory cut |
| HNSW | Very high | Very fast | High | Most production workloads |
| DISKANN | High | Medium | Low RAM (SSD) | Billion-scale, RAM-limited |
| GPU_CAGRA | High | Highest | High (GPU) | GPU available, max throughput |

### Building an Index (PyMilvus)

```python
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="vector",
    index_type="HNSW",
    metric_type="COSINE",
    params={"M": 16, "efConstruction": 200},
)
client.create_index(collection_name="articles", index_params=index_params)
```

### How to Choose

A practical decision flow:

1. **Need exact results / tiny data?** → `FLAT`.
2. **Default production choice with enough RAM?** → `HNSW`.
3. **Memory-constrained but want speed?** → `IVF_SQ8`, `IVF_PQ`, or 2.6's `IVF_RABITQ`.
4. **Billions of vectors, limited RAM?** → `DISKANN`.
5. **GPU available, need max QPS?** → `GPU_CAGRA` (or `GPU_IVF_PQ` to save GPU memory).
6. **Sparse / full-text vectors?** → `SPARSE_INVERTED_INDEX`.

### Index vs Metric

The **metric type** (L2, IP, COSINE, HAMMING, JACCARD) is chosen alongside the index and must be compatible with the vector type. See topic 17 for metrics.

### Key Takeaways

- ANN indexes trade off recall, speed, and resource cost — none is best at all three.
- Milvus offers flat, IVF, graph (HNSW), disk (DiskANN), GPU, sparse, and binary indexes.
- HNSW is the strong default for in-memory production; DiskANN for billion-scale on a RAM budget.
- 2.6's RaBitQ-based IVF dramatically cuts memory while keeping recall and boosting QPS.
