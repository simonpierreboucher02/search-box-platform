# Vespa
## 15. Hybrid Search: Text + Vector

**Hybrid search** combines lexical (keyword/BM25) and semantic (vector) retrieval in a single query and a single ranking expression. This is where Vespa fundamentally differs from systems that bolt a vector database next to a keyword engine: both representations live in the same document, are retrieved in one pass, and are fused by one rank profile — no client-side merging or two-system orchestration.

### Why Hybrid?

- **Lexical** excels at exact terms, rare tokens, names, codes, and high precision.
- **Semantic** excels at synonyms, paraphrase, and intent — high recall on natural language.
- Together they cover each other's blind spots, consistently beating either alone on relevance benchmarks.

### Schema: One Document, Two Representations

```
schema doc {
    document doc {
        field title type string {
            indexing: summary | index
            index: enable-bm25
        }
        field body type string {
            indexing: summary | index
            index: enable-bm25
        }
    }

    field embedding type tensor<float>(x[384]) {
        indexing: input title . " " . input body | embed e5 | attribute | index
        attribute { distance-metric: angular }
    }
}
```

The synthetic `embedding` field is computed from title+body at index time via the `embed` function.

### Query: Retrieve Both Ways In One Pass

```sql
select * from doc
where userQuery()
   or ({targetHits:100}nearestNeighbor(embedding, q))
```

The `or` makes the retriever surface documents matching **either** the lexical branch **or** the vector branch. The query embedding is produced server-side:

```json
{
  "yql": "select * from doc where userQuery() or ({targetHits:100}nearestNeighbor(embedding, q))",
  "query": "noise cancelling headphones",
  "input.query(q)": "embed(noise cancelling headphones)",
  "ranking.profile": "hybrid",
  "hits": 20
}
```

### Fusing The Signals

The two signals are on different scales (BM25 unbounded, closeness 0..1). Three robust fusion strategies:

**1. Linear combination (with tuning weight):**

```
rank-profile hybrid {
    inputs {
        query(q) tensor<float>(x[384])
        query(alpha) double
    }
    first-phase {
        expression: query(alpha) * bm25(title)
                  + (1 - query(alpha)) * closeness(field, embedding)
    }
}
```

**2. Reciprocal Rank Fusion (RRF)** — scale-free, rank-based, very robust:

```
rank-profile hybrid_rrf {
    inputs { query(q) tensor<float>(x[384]) }
    function text()   { expression: bm25(title) + bm25(body) }
    function vector() { expression: closeness(field, embedding) }
    global-phase {
        expression: reciprocal_rank_fusion(text, vector)
        rerank-count: 200
    }
}
```

**3. Normalized linear fusion:**

```
global-phase {
    expression: normalize_linear(text) + normalize_linear(vector)
    rerank-count: 200
}
```

### Phased Hybrid (Retrieve → Rerank)

A common production shape: cheap hybrid first-phase for recall, then an expensive cross-encoder in global-phase for precision:

```
rank-profile hybrid_rerank {
    inputs { query(q) tensor<float>(x[384]) }
    first-phase {
        expression: bm25(title) + closeness(field, embedding)
    }
    global-phase {
        expression: onnx(cross_encoder).score
        rerank-count: 50
    }
}
```

### Weighting And Per-Query Control

Expose the lexical/semantic balance to the client without redeploying:

```json
{ "ranking.profile": "hybrid", "input.query(alpha)": 0.6 }
```

This enables A/B testing the balance, or adapting it per query type (short keyword queries lean lexical; long natural-language queries lean semantic).

### Filters Apply To Both Branches

Structured filters constrain hybrid retrieval cleanly:

```sql
select * from doc
where (userQuery() or ({targetHits:100}nearestNeighbor(embedding, q)))
  and language contains "en"
  and timestamp > 1700000000
```

### Practical Tips

- Use **RRF** when you can't easily calibrate score scales; use **linear** when you want fine control and have eval data.
- Set `targetHits` high enough that the vector branch contributes meaningful candidates before fusion.
- Mark pure filter terms `{ranked:false}` so they don't distort BM25.
- Measure with a labeled set (nDCG/recall) — hybrid gains are real but tuning-dependent.

### Key Takeaways

- Hybrid search stores **both lexical and vector** signals in one document, retrieved in **one query** via `userQuery() or nearestNeighbor(...)`.
- Fuse with **linear weighting**, **reciprocal_rank_fusion**, or **normalize_linear** (the latter two are scale-free).
- A **phased** approach pairs cheap hybrid recall with an expensive **global-phase cross-encoder**.
- Filters apply to both branches; expose `alpha` for per-query tuning.

### References

- Hybrid search blog: https://blog.vespa.ai/redefining-hybrid-search-possibilities-with-vespa/
- Nearest neighbor search: https://docs.vespa.ai/en/querying/nearest-neighbor-search.html
- Ranking: https://docs.vespa.ai/en/ranking.html
