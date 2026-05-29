# Vespa
## 14. Vector / ANN Search With HNSW And nearestNeighbor

Vector search finds the documents whose embeddings are closest to a query embedding in a high-dimensional space. Vespa implements this with the **`nearestNeighbor`** query operator, backed optionally by an **HNSW** (Hierarchical Navigable Small World) graph index for fast **approximate** nearest-neighbor (ANN) retrieval — or brute-force **exact** search when needed.

### Declaring A Vector Field

```
field embedding type tensor<float>(x[768]) {
    indexing: attribute | index
    attribute { distance-metric: angular }
    index {
        hnsw {
            max-links-per-node: 16
            neighbors-to-explore-at-insert: 200
        }
    }
}
```

- **`attribute`** keeps the vectors in memory for exact search and ranking features.
- **`index`** on a tensor builds the **HNSW** graph for approximate search. Specifying `index` with no `hnsw` block uses default HNSW settings.
- **`distance-metric`** must match how the embeddings were trained.

### Distance Metrics

| Metric | Use for |
|--------|---------|
| `angular` | Cosine-style similarity (most text embeddings) |
| `prenormalized-angular` | Pre-L2-normalized vectors (faster) |
| `euclidean` | L2 distance |
| `dotproduct` | Maximum inner product (e.g., some MIPS models) |
| `hamming` | Binary/quantized `int8` vectors |

### The nearestNeighbor Operator

```sql
select * from doc
where {targetHits: 100}nearestNeighbor(embedding, q)
```

- First argument: the **document tensor field**.
- Second argument: the **query tensor** name, supplied as `input.query(q)`.
- `targetHits`: how many nearest candidates to surface per content node (the matcher returns at least this many).

Supply the query vector:

```json
{
  "yql": "select * from doc where {targetHits:100}nearestNeighbor(embedding, q)",
  "input.query(q)": [0.12, -0.04, 0.88, ...],
  "ranking.profile": "semantic"
}
```

### Approximate vs. Exact

With an HNSW index present you choose per query:

```sql
-- approximate (fast, uses HNSW graph)  -- default when index exists
where {targetHits:100, approximate:true}nearestNeighbor(embedding, q)

-- exact (brute-force, perfect recall, slower)
where {targetHits:100, approximate:false}nearestNeighbor(embedding, q)
```

Exact search is fine for small corpora or per-user subsets (streaming mode); HNSW shines at scale.

### HNSW Tuning Trade-offs

| Parameter | Effect |
|-----------|--------|
| `max-links-per-node` (M) | Graph connectivity; higher = better recall, more memory |
| `neighbors-to-explore-at-insert` (efConstruction) | Build quality; higher = better recall, slower indexing |
| query `hnsw.exploreAdditionalHits` | Runtime breadth; higher = better recall, slower query |

```sql
where {targetHits:100, hnsw.exploreAdditionalHits:200}nearestNeighbor(embedding, q)
```

Recall is governed at query time by `targetHits + exploreAdditionalHits`; raise it when measured recall is too low.

### Ranking Vector Hits

`nearestNeighbor` retrieves; a rank profile scores. Use `closeness`/`distance`:

```
rank-profile semantic {
    inputs { query(q) tensor<float>(x[768]) }
    first-phase { expression: closeness(field, embedding) }
}
```

`closeness(field, embedding)` returns a normalized 0..1 similarity (1 = identical), regardless of metric.

### Filtered (Constrained) ANN

A major Vespa strength: combine ANN with structured filters in one query. Vespa performs **filter-aware HNSW traversal**, preserving recall even under selective filters:

```sql
select * from product
where {targetHits:100}nearestNeighbor(embedding, q)
  and category contains "audio"
  and price < 300
```

For very restrictive filters Vespa may fall back to exact search automatically to guarantee enough hits — controlled by `approximate` and post-filtering thresholds.

### Multiple Vector Fields And Labels

Query several vector fields and distinguish them with labels:

```sql
where ({targetHits:50, label:"title"}nearestNeighbor(title_emb, q))
   or ({targetHits:50, label:"body"}nearestNeighbor(body_emb, q))
```
```
first-phase { expression: max(closeness(label,"title"), closeness(label,"body")) }
```

### Memory And Storage

HNSW graphs live in memory; plan RAM for `vectors * dims * bytes_per_cell` plus graph overhead. Reduce cost with `bfloat16`/`int8` cell types, **binarization** (hamming), or `paged` attributes for cold data.

### Key Takeaways

- Build ANN with a **tensor field** + `index` (**HNSW**); pick a `distance-metric` matching your embeddings.
- Query with **`nearestNeighbor(field, q)`** and `targetHits`; toggle `approximate` for speed vs. exact recall.
- Tune recall via **M / efConstruction** (build) and **exploreAdditionalHits** (query).
- Vespa supports **filtered ANN** in a single query and falls back to exact search to protect recall.

### References

- Nearest neighbor search: https://docs.vespa.ai/en/querying/nearest-neighbor-search.html
- Approximate NN (HNSW): https://docs.vespa.ai/en/querying/approximate-nn-hnsw.html
- Practical guide: https://docs.vespa.ai/en/querying/nearest-neighbor-search-guide.html
