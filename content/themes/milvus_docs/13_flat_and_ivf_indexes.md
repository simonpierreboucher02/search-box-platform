# Milvus
## 13. FLAT and IVF Indexes

This topic covers the **exact** index (`FLAT`) and the **inverted-file (IVF)** family — the cluster-based indexes that partition the vector space into buckets.

### FLAT — Exact Search

`FLAT` performs a **brute-force** comparison of the query against every vector. It does not compress data and is the only index that guarantees **100% recall**.

```python
index_params = client.prepare_index_params()
index_params.add_index(field_name="vector", index_type="FLAT", metric_type="L2")
client.create_index("small_coll", index_params)
```

- **Pros**: perfect accuracy, no build parameters, no recall tuning.
- **Cons**: linear cost — slow and memory-heavy on large data.
- **Use when**: datasets are small (roughly < 1M) or exactness is mandatory.

### IVF Family — Inverted File Indexes

IVF indexes cluster all vectors into **`nlist`** buckets (Voronoi cells) using k-means. At query time only the **`nprobe`** buckets nearest to the query are scanned, drastically cutting comparisons.

```text
nlist  = number of clusters built (build-time)
nprobe = number of clusters searched (query-time) — higher = better recall, slower
```

### IVF_FLAT

Stores full vectors inside each bucket — no compression. High recall, balanced speed.

```python
index_params.add_index(
    field_name="vector", index_type="IVF_FLAT", metric_type="L2",
    params={"nlist": 1024},
)
# search-time
client.search("coll", data=[[...]], limit=10,
              search_params={"params": {"nprobe": 16}})
```

### IVF_SQ8 — Scalar Quantization

Compresses each dimension from float32 to an 8-bit integer (~4x smaller) with modest recall loss.

```python
index_params.add_index(field_name="vector", index_type="IVF_SQ8",
                       metric_type="L2", params={"nlist": 1024})
```

### IVF_PQ — Product Quantization

Splits vectors into `m` sub-vectors and quantizes each with `nbits`, giving the **smallest** IVF footprint at a higher accuracy cost.

```python
index_params.add_index(
    field_name="vector", index_type="IVF_PQ", metric_type="L2",
    params={"nlist": 1024, "m": 16, "nbits": 8},
)
```

### IVF_RABITQ — 1-Bit Quantization (2.6+)

A 2.6 addition using **RaBitQ** 1-bit quantization: about **72% memory reduction** while keeping recall comparable and serving roughly **3x the QPS**.

```python
index_params.add_index(field_name="vector", index_type="IVF_RABITQ",
                       metric_type="L2", params={"nlist": 2048})
```

### SCANN

A high-performance IVF-style index (inspired by Google's ScaNN) offering excellent speed/recall on large datasets.

```python
index_params.add_index(field_name="vector", index_type="SCANN",
                       metric_type="L2", params={"nlist": 2048})
```

### Comparison

| Index | Compression | Recall | Memory | Build params | Search param |
|-------|-------------|--------|--------|--------------|--------------|
| FLAT | None | Perfect | High | — | — |
| IVF_FLAT | None | High | High | `nlist` | `nprobe` |
| IVF_SQ8 | ~4x | Good | Medium | `nlist` | `nprobe` |
| IVF_PQ | High | Lower | Low | `nlist`, `m`, `nbits` | `nprobe` |
| IVF_RABITQ | Very high | High | Very low | `nlist` | `nprobe` |
| SCANN | Medium | High | Medium | `nlist` | `nprobe` |

### Tuning IVF Indexes

- **`nlist`**: roughly `4 * sqrt(N)` is a common starting point for N vectors; larger = finer buckets.
- **`nprobe`**: start small (8–16) and raise until recall meets target; it trades latency for recall.
- For **IVF_PQ**, `m` must divide the vector dimension; smaller `m` and larger `nbits` improve recall but cost memory.

### Key Takeaways

- FLAT is exact and simple but linear — reserve it for small or accuracy-critical data.
- IVF indexes cluster vectors into `nlist` buckets and search `nprobe` of them.
- IVF_FLAT keeps full vectors; SQ8/PQ/RaBitQ compress progressively to save memory.
- Tune `nlist` at build time and `nprobe` at query time to balance recall vs latency.
