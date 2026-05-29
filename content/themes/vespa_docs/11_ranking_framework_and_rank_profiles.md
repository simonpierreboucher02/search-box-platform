# Vespa
## 11. Ranking Framework And Rank Profiles

Ranking is where Vespa decides the **order** of matched documents. A **rank profile** is a named, self-contained ranking configuration declared in the schema: it specifies the math (rank expressions), the inputs, the phases, and any ML models. Because ranking runs on the content nodes next to the data, it scales horizontally with the corpus.

### What Is A Rank Profile?

```
rank-profile default {
    first-phase {
        expression: bm25(title) + 0.5 * bm25(body)
    }
}
```

A schema can hold **many** rank profiles; the query picks one with `ranking.profile=<name>` (default is `default`). Profiles can inherit:

```
rank-profile semantic inherits default {
    inputs { query(q) tensor<float>(x[384]) }
    first-phase {
        expression: closeness(field, embedding)
    }
}
```

### The Ranking Phases

Vespa ranks in up to three phases, each operating on a successively smaller candidate set, trading cost for quality:

| Phase | Where | Operates on | Typical use |
|-------|-------|-------------|-------------|
| **first-phase** | Content node | Every matched doc | Cheap, broad scoring (BM25, closeness) |
| **second-phase** | Content node | Top-N per node | More expensive per-node re-rank |
| **global-phase** | Container | Global top-K (merged) | Most expensive: cross-encoders, big ONNX models |

```
rank-profile two_phase {
    first-phase  { expression: bm25(title) }
    second-phase {
        expression: firstPhase + 2.0 * attribute(popularity)
        rerank-count: 1000
    }
}
```

`rerank-count` controls how many top first-phase hits each node re-scores in second phase. `firstPhase` is a built-in reference to the prior phase's score.

### Inputs

Query-time tensors and scalars are declared as `inputs` so the ranking expression can reference them type-safely:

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

Provide them at query time:

```json
{ "ranking.profile": "hybrid",
  "input.query(alpha)": 0.7,
  "input.query(q)": "embed(wireless headphones)" }
```

### Functions

Reusable named sub-expressions keep profiles readable:

```
rank-profile scored {
    function freshness() {
        expression: exp(-0.0001 * (now() - attribute(created)))
    }
    function relevance() {
        expression: bm25(title) + bm25(body)
    }
    first-phase {
        expression: relevance() * freshness()
    }
}
```

### Rank Features

Expressions are built from **rank features** — signals Vespa computes per document. Categories include text-match features (`bm25`, `nativeRank`, `fieldMatch`), attribute access (`attribute(name)`), vector closeness (`closeness`, `distance`), query features (`query(name)`), and global features (`now()`, `random`). (Covered in detail in the next chapter.)

### Weights And Per-Query Tuning

Inject weights without editing the schema using `query(...)` features or **rank properties**:

```sql
select * from product where userQuery()
```
```json
{ "ranking.profile": "hybrid",
  "ranking.features.query(alpha)": 0.6 }
```

### Match Features And Summary Features

To **return** ranking signals with each hit (for debugging or client-side logic):

```
rank-profile explainable {
    first-phase { expression: bm25(title) + attribute(popularity) }
    summary-features {
        bm25(title)
        attribute(popularity)
    }
}
```

`match-features` are computed during matching and available cheaply; `summary-features` are attached to returned hits.

### Sorting vs. Ranking

`order by` in YQL sorts by an attribute and **bypasses** rank-profile scoring. Use ranking for relevance; use sorting for deterministic field-based ordering (e.g., price low-to-high).

### Key Takeaways

- A **rank profile** bundles inputs, functions, phases, and expressions; queries select one via `ranking.profile`.
- Ranking runs in **first-phase** (all matches, cheap), **second-phase** (per-node top-N), and **global-phase** (container, global top-K).
- Declare query tensors/scalars in **`inputs`**; reuse logic with **functions**.
- Use **summary-features / match-features** to expose signals for tuning and debugging.

### References

- Ranking: https://docs.vespa.ai/en/ranking.html
- Introduction to ranking: https://docs.vespa.ai/en/ranking/ranking-intro.html
- Phased ranking: https://docs.vespa.ai/en/ranking/phased-ranking.html
