# Vespa
## 12. Ranking Expressions And Features

A **ranking expression** is a mathematical formula that produces a relevance score per document. It is built from **rank features** (precomputed signals) combined with arithmetic, math functions, conditionals, and tensor operations. Mastering the feature catalog and the expression language is the core skill of relevance engineering in Vespa.

### The Expression Language

Expressions support standard operators and a large math library:

```
first-phase {
    expression: 0.7 * bm25(title) + 0.3 * bm25(body)
              + log(attribute(popularity) + 1)
              + if(attribute(in_stock) == 1, 0.5, 0)
}
```

Available: `+ - * / %`, comparisons, `&& ||`, `if(cond, a, b)`, and functions like `log`, `exp`, `pow`, `sqrt`, `min`, `max`, `abs`, `floor`, `sigmoid`, `cos`, `atan`.

### Text-Match Features

| Feature | Meaning |
|---------|---------|
| `bm25(field)` | BM25 score for the field (requires `enable-bm25`) |
| `nativeRank(field)` | Vespa's default blended text relevance |
| `nativeRank` | Across all default fields |
| `fieldMatch(field)` | Detailed proximity/segmentation match score |
| `fieldMatch(field).proximity` | Sub-feature: term proximity |
| `fieldTermMatch(field, i)` | Per-term match info |
| `textSimilarity(field)` | Fraction of query terms matched |

```
function text_score() {
    expression: bm25(title) * 2.0 + bm25(body) + nativeProximity(title)
}
```

### Attribute Features

Read stored values directly into the score:

```
expression: attribute(popularity)
          + attribute(rating) * attribute(num_reviews)
```

For multivalue/tensor attributes, use tensor operations (below). `attribute(name, key)` reads a weightedset weight.

### Query Features

Values supplied at query time, declared in `inputs`:

```
inputs { query(boost) double }
first-phase { expression: bm25(title) * query(boost) }
```

`query(name)` reads scalars or tensors; `term(i).weight`, `term(i).significance` expose per-term query info.

### Vector / Closeness Features

For tensor fields used in `nearestNeighbor`:

| Feature | Meaning |
|---------|---------|
| `closeness(field, embedding)` | Normalized similarity (1 = identical), 0..1 |
| `distance(field, embedding)` | Raw distance in the configured metric |
| `closeness(label, vec)` | By query operator label |
| `rawScore(embedding)` | Underlying NN raw score |

```
first-phase { expression: closeness(field, embedding) }
```

The metric is whatever the field declares (`angular`, `euclidean`, `dotproduct`, `hamming`, `prenormalized-angular`).

### Tensor Features In Ranking

Expressions can do full tensor math, enabling custom similarity and ML scoring:

```
inputs { query(q) tensor<float>(x[384]) }
function dot() {
    expression: sum(query(q) * attribute(embedding))
}
first-phase { expression: dot() }
```

### Global / Document Features

```
now()                       -- current epoch seconds
attribute(created)          -- doc timestamp
random                      -- per-doc random in [0,1)
random.match                -- stable per (query, doc)
```

A freshness decay:

```
function freshness() {
    expression: exp( -1.0 * (now() - attribute(created)) / 86400 / 30 )
}
```

### Normalization And Reciprocal Rank Fusion

For hybrid ranking, raw BM25 and cosine scores are on different scales. Vespa provides **global-phase normalizers** to rescale or fuse them:

```
rank-profile hybrid {
    function text()   { expression: bm25(title) }
    function vector() { expression: closeness(field, embedding) }
    global-phase {
        expression: reciprocal_rank_fusion(text, vector)
        rerank-count: 100
    }
}
```

`reciprocal_rank_fusion(...)` and `normalize_linear(...)` operate over the global candidate set, making cross-signal fusion robust.

### Conditionals And Business Rules

```
expression: relevance()
          + if(attribute(sponsored) == 1, query(sponsor_boost), 0)
          - if(attribute(out_of_stock) == 1, 1000, 0)
```

### Inspecting Feature Values

Dump every feature contribution for a query/document with `ranking.listFeatures` or expose chosen ones via `summary-features`. This is how you debug why a document ranked where it did.

### Key Takeaways

- Ranking expressions combine **rank features** with a rich math + tensor language.
- Key feature families: **text** (`bm25`, `nativeRank`, `fieldMatch`), **attribute**, **query**, **closeness/distance**, **tensor**, and **global** (`now`, `random`).
- Use **functions** for reuse and **`if(...)`** for business rules.
- For hybrid signals, fuse with **`reciprocal_rank_fusion`** / **`normalize_linear`** in global-phase.

### References

- Rank features reference: https://docs.vespa.ai/en/reference/rank-features.html
- Ranking expressions: https://docs.vespa.ai/en/reference/ranking-expressions.html
- Ranking: https://docs.vespa.ai/en/ranking.html
