# Vespa
## 7. Field Types And Indexing Options

The behavior of a Vespa field is determined by two things: its **type** and its **indexing statement**. The type defines what the field stores; the indexing statement defines how it is processed and which data structures back it (inverted index, in-memory attribute, summary store, HNSW). Choosing these correctly is the single biggest lever on performance and capability.

### Scalar And Collection Types

| Category | Types |
|----------|-------|
| Numeric | `int`, `long`, `float`, `double`, `byte`, `bool` |
| Text | `string` |
| Time | `long` (epoch) — there is no native date type |
| Geo | `position` |
| Collections | `array<T>`, `weightedset<T>`, `map<K,V>` |
| Compound | `struct`, `reference<doctype>` |
| ML | `tensor<...>(...)` |
| Other | `raw`, `predicate`, `uri`, `annotationreference` |

### The Indexing Statement

The `indexing:` line is a small pipeline of statements separated by `|`. The three terminal *index expressions* are:

| Statement | Backing structure | Purpose |
|-----------|-------------------|---------|
| **`index`** | Inverted index (disk + memory) | Tokenized **text search** with linguistic processing (stemming, normalization), BM25. |
| **`attribute`** | In-memory column store | Exact match, range, sorting, **grouping**, ranking, partial updates. |
| **`summary`** | Summary / document store | Field is **returned** in results. |

```
field title type string {
    indexing: summary | index      # returned AND text-searchable
    index: enable-bm25
}

field price type float {
    indexing: summary | attribute  # returned, sortable, groupable
}

field sku type string {
    indexing: summary | attribute  # exact-match DB-style lookups
}
```

### index vs. attribute — The Crucial Distinction

- **`index`**: applies **linguistic processing** (tokenization, stemming, normalization, case folding). Use for natural-language text where you want partial-word/term matching and BM25 relevance.
- **`attribute`**: stores the **exact value** in memory for structured operations — exact string match, numeric range, sorting, grouping, and ranking features. Required for fields used in grouping, sorting, or `nearestNeighbor`.

A field can be **both** (`indexing: index | attribute`) when you need text search *and* exact filtering on the same data — at the cost of more memory/disk.

### fast-search

Attributes are scanned linearly by default. Adding `attribute: fast-search` builds a **dictionary (B-tree/hash) index** over the attribute, making it efficient as a query filter term.

```
field category type string {
    indexing: attribute | summary
    attribute: fast-search
}
```

Use `fast-search` for attributes frequently used as **selective filters**; avoid it for low-cardinality fields used only post-filter.

### Indexing Pipeline Functions

The indexing language can transform values inline:

```
field title_lc type string {
    indexing: input title | lowercase | attribute
}

field combined type string {
    indexing: (input a . " " . input b) | index   # concatenate
}

field embedding type tensor<float>(x[384]) {
    indexing: input text | embed e5 | attribute | index
}
```

Common functions: `lowercase`, `trim`, `normalize`, `to_array`, `embed`, `hash`, `set_language`, `for_each`.

### Match Settings

The `match` block tunes how an indexed field matches:

```
field code type string {
    indexing: index | summary
    match { word }            # treat the whole value as one token
}

field name type string {
    indexing: index
    match { gram gram-size: 3 }   # n-gram matching for fuzzy/substring
}
```

Modes: `text` (default for `index`), `word`, `exact`, `prefix`, `gram`, `cased`.

### Tensor Fields And HNSW

Tensor fields hold embeddings. Declaring `index` on a tensor builds an **HNSW** approximate-nearest-neighbor index; `attribute` alone keeps it for exact search and ranking.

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

### Bitwise / Quantized Fields

For storage efficiency, embeddings can be stored as `int8` (binary/quantized) with a `hamming` distance metric — a 32x reduction versus float.

```
field binary_emb type tensor<int8>(x[96]) {
    indexing: attribute | index
    attribute { distance-metric: hamming }
}
```

### Quick Decision Guide

| Goal | Indexing |
|------|----------|
| Full-text relevance search | `index` + `enable-bm25` |
| Exact filter / range / sort | `attribute` (+ `fast-search` if selective) |
| Return in results | add `summary` |
| Vector ANN | `tensor` + `attribute | index` + `distance-metric` |
| Partial-updatable | `attribute` |

### Key Takeaways

- **Type** defines storage; the **indexing statement** defines structures and processing.
- `index` = tokenized text search; `attribute` = in-memory exact/range/sort/group/rank; `summary` = returnable.
- Use `fast-search` to make selective attribute filters efficient.
- Tensor `index` builds **HNSW**; quantize to `int8`/`hamming` for storage savings.

### References

- Attributes: https://docs.vespa.ai/en/content/attributes.html
- Indexing: https://docs.vespa.ai/en/writing/indexing.html
- Schema reference: https://docs.vespa.ai/en/reference/schemas/schemas.html
