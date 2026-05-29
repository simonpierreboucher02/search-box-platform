# Chroma
## 17. HNSW Indexing Configuration

Chroma uses the **HNSW (Hierarchical Navigable Small World)** algorithm to perform fast **approximate nearest neighbor (ANN)** search over embeddings. Tuning HNSW lets you trade off between **query speed**, **recall (accuracy)**, and **memory/build cost**. This topic explains the index and its configuration knobs.

### What Is HNSW?

HNSW builds a multi-layer graph of vectors. Higher layers are sparse and act as "highways" for coarse navigation; lower layers are dense for fine-grained search. A query starts at the top and greedily descends toward the nearest neighbors, achieving logarithmic-like search complexity instead of scanning every vector. The trade-off is that results are **approximate** — extremely accurate in practice when parameters are tuned well.

### Configuring HNSW at Collection Creation

```python
collection = client.create_collection(
    name="docs",
    configuration={
        "hnsw": {
            "space": "cosine",
            "ef_construction": 200,
            "ef_search": 100,
            "max_neighbors": 16,
        }
    },
)
```

Older syntax uses `metadata` keys (`hnsw:space`, `hnsw:construction_ef`, etc.); the structured `configuration` form is preferred in modern versions.

### Core HNSW Parameters

| Parameter | Role | Effect of increasing |
|-----------|------|----------------------|
| `space` | Distance metric (`l2`/`cosine`/`ip`) | N/A (fixed at creation) |
| `ef_construction` | Candidate list size while building the graph | Better graph quality/recall, slower builds, more memory |
| `ef_search` (a.k.a. `ef`) | Candidate list size at query time | Higher recall, slower queries |
| `max_neighbors` (M) | Edges per node in the graph | Higher recall and memory, slower builds |

`space` is **immutable** after creation. The other parameters govern the speed/accuracy/memory balance.

### Distributed / Tuning Parameters

In distributed and newer engines you may also see:

| Parameter | Meaning |
|-----------|---------|
| `search_nprobe` | Number of centers probed per query (e.g., 64/128); higher = more accurate, slower |
| `write_nprobe` | Centers searched during index construction/append |
| `batch_size` | Size of the in-memory brute-force buffer (default ~100) |
| `sync_threshold` | When to flush the buffer into the persisted index |

```python
collection = client.create_collection(
    name="tuned",
    configuration={"hnsw": {"space": "cosine", "batch_size": 100}},
)
```

### Mutable vs Immutable Parameters

- **Immutable** (set once at creation): `space`. Changing it requires a new collection.
- **Mutable** (can be adjusted later via `modify`/configuration update in supported versions): `ef_search` and similar query-time knobs.

```python
# Adjust query-time recall after the fact
collection.modify(configuration={"hnsw": {"ef_search": 200}})
```

### Practical Tuning Guidance

1. **Start with defaults.** For most workloads the defaults plus `space="cosine"` are fine.
2. **Low recall?** Increase `ef_search` first (query-time, no rebuild), then `ef_construction` / `max_neighbors` (build-time).
3. **Slow queries?** Decrease `ef_search`; ensure the index fits in RAM.
4. **Slow ingest / high memory?** Lower `ef_construction` and `max_neighbors`.

| Goal | Action |
|------|--------|
| Higher accuracy | ↑ `ef_search`, ↑ `ef_construction`, ↑ `max_neighbors` |
| Faster queries | ↓ `ef_search` |
| Faster builds / less RAM | ↓ `ef_construction`, ↓ `max_neighbors` |

### The Brute-Force Buffer

Recently added vectors live in a small **brute-force buffer** and are searched exactly until merged into the HNSW graph. This guarantees new data is immediately queryable. The `batch_size`/`sync_threshold` settings control how often the buffer is folded into the main index.

### Memory Considerations

The HNSW index for an active collection is held in RAM for fast traversal. Memory grows with the number of vectors, their dimensionality, and `max_neighbors`. Size hosts so that hot collections' indexes fit comfortably in memory; otherwise queries slow dramatically.

### Key Takeaways

- Chroma uses **HNSW** for fast **approximate** nearest-neighbor search.
- Key knobs: **`ef_construction`** (build), **`ef_search`** (query recall), **`max_neighbors`/M** (graph degree), plus `space`.
- `space` is immutable; `ef_search` can typically be tuned later.
- Increase `ef_search` first to raise recall; lower it to speed up queries.
- The HNSW index lives in RAM — size hosts accordingly, and a brute-force buffer keeps new data instantly searchable.
