# Milvus
## 14. HNSW Graph Index

**HNSW (Hierarchical Navigable Small World)** is a graph-based ANN index and the most popular default for in-memory production workloads in Milvus. It delivers very high recall with very low latency at the cost of higher memory usage.

### How HNSW Works

HNSW builds a **multi-layer proximity graph**:

- **Upper layers** are sparse — few nodes, long-range "highway" links for fast traversal.
- **Lower layers** are dense — many nodes, short-range links for precise local search.

A search **enters at the top layer**, greedily hops to the node closest to the query, descends a layer, repeats, and finishes with a fine-grained search at the bottom layer. This logarithmic descent makes HNSW extremely fast.

```text
Layer 2:   o-----------o-----------o        (sparse, long links)
              \         |          /
Layer 1:   o--o---o-----o----o----o--o       (denser)
           | / | \ |   /|\   | \  |  |
Layer 0:   o-o-o-o-o-o-o-o-o-o-o-o-o-o-o     (all vectors, dense)
```

### Build Parameters

```python
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="vector",
    index_type="HNSW",
    metric_type="COSINE",
    params={
        "M": 16,                # max edges per node (graph connectivity)
        "efConstruction": 200,  # candidate list size while building
    },
)
client.create_index("articles", index_params)
```

| Param | Meaning | Effect |
|-------|---------|--------|
| `M` | Max neighbors per node | Higher = better recall, more memory, slower build |
| `efConstruction` | Build-time candidate breadth | Higher = better graph quality, slower build |

### Search Parameter: `ef`

`ef` controls the breadth of the candidate list **at query time**. It must be ≥ the requested `limit` (top-k).

```python
results = client.search(
    collection_name="articles",
    data=[[...]],
    limit=10,
    search_params={"params": {"ef": 64}},   # higher ef = better recall, higher latency
)
```

| Param | Effect |
|-------|--------|
| `ef` (query) | Higher = higher recall and latency; lower = faster, less accurate |

### Tuning Guidance

- **`M`**: 8–64. Use 16 as a default; raise to 32–48 for high-recall needs on high-dimensional data.
- **`efConstruction`**: 100–500. Higher improves index quality but slows building (one-time cost).
- **`ef`**: start at ~2–4x your top-k and increase until recall targets are met.

### When to Use HNSW

| Scenario | HNSW fit |
|----------|----------|
| In-memory, latency-sensitive search | Excellent default |
| Datasets > ~2GB needing high recall | Strong choice |
| Very large data, limited RAM | Consider DiskANN instead (HNSW is memory-heavy) |
| Need exact results | Use FLAT |

### Memory Considerations

HNSW stores the full vectors **plus** the graph edges, so its memory footprint is higher than IVF. For billion-scale datasets where RAM is the constraint, prefer **DiskANN** (topic 15) or quantized indexes. Milvus also supports building HNSW on top of quantization in some configurations to reduce footprint.

### Comparison with IVF

| Aspect | HNSW | IVF_FLAT |
|--------|------|----------|
| Structure | Multi-layer graph | Clustered buckets |
| Query speed | Faster (typically) | Medium |
| Recall | Very high | High |
| Memory | Higher | High |
| Build time | Slower | Faster |
| Tuning knobs | `M`, `efConstruction`, `ef` | `nlist`, `nprobe` |

### Key Takeaways

- HNSW is a multi-layer navigable graph offering top-tier recall and low latency.
- Build with `M` (connectivity) and `efConstruction` (build quality); search with `ef` (recall vs latency).
- It is the strong default for in-memory production but is memory-heavy.
- For RAM-constrained billion-scale data, prefer DiskANN or quantized indexes.
