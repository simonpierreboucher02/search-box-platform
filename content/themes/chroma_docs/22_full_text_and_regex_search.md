# Chroma
## 22. Full Text And Regex Search

Beyond vector similarity, Chroma supports **lexical** retrieval over document text through **full-text (substring) search** and **regular-expression search**, both via the `where_document` parameter. This topic focuses on using these for keyword and pattern matching, and on combining them with semantic search for **hybrid retrieval**.

### Lexical vs Semantic Retrieval

- **Semantic** search (`query_texts` / `query_embeddings`) finds *meaning-similar* text even without shared keywords.
- **Lexical** search (`where_document`) finds text that literally *contains a substring or matches a pattern*.

Real systems often need both: semantic recall plus the guarantee that a critical term is present.

### Full-Text (Substring) Search

```python
# Pure lexical fetch: every doc containing "refund"
hits = collection.get(where_document={"$contains": "refund"})
print(hits["ids"])

# Exclude a term
collection.get(where_document={"$not_contains": "draft"})
```

`$contains` / `$not_contains` perform **case-sensitive substring** checks against the stored document text.

### Regex Search

The `$regex` and `$not_regex` operators (introduced in 2025, powered by the Rust core) match documents against regular expressions:

```python
# Documents that contain a US-style phone number
collection.get(where_document={"$regex": r"\(\d{3}\)\s*\d{3}-\d{4}"})

# Documents that look like they include a SKU code
collection.query(
    query_texts=["product availability"],
    n_results=10,
    where_document={"$regex": r"SKU-[A-Z0-9]{6}"},
)

# Documents that do NOT contain any hashtag
collection.get(where_document={"$not_regex": r"#\w+"})
```

### Combining Lexical Operators

```python
where_document = {
    "$and": [
        {"$contains": "invoice"},
        {"$not_contains": "cancelled"},
    ]
}

where_document = {
    "$or": [
        {"$contains": "urgent"},
        {"$regex": r"priority\s*[:=]\s*high"},
    ]
}
collection.get(where_document=where_document)
```

### Hybrid Retrieval: Semantic + Lexical

The canonical pattern guarantees a keyword while ranking semantically:

```python
results = collection.query(
    query_texts=["how do I cancel my plan"],
    n_results=8,
    where_document={"$contains": "cancel"},   # must contain the literal term
)
```

You can layer metadata filters too:

```python
results = collection.query(
    query_texts=["billing dispute"],
    n_results=10,
    where={"channel": "support", "year": {"$gte": 2025}},
    where_document={"$regex": r"refund|chargeback"},
)
```

### Practical Use Cases

| Need | Operator |
|------|----------|
| Ensure exact term appears | `$contains` |
| Exclude boilerplate/noise | `$not_contains` |
| Match structured tokens (IDs, emails, codes) | `$regex` |
| Filter out a pattern (e.g., redaction markers) | `$not_regex` |
| Keyword OR semantic relevance | `$or` of `$contains` within `query` |

### Note on True Full-Text Indexing

Chroma's lexical operators are filters applied during retrieval rather than a separate inverted-index ranking engine (like BM25). They are excellent for **constraining** semantic results to those containing required terms/patterns. If you need standalone keyword ranking, combine Chroma's semantic search with these filters, or pair Chroma with a dedicated keyword engine at the application layer.

### Performance Tips

- Substring (`$contains`) is generally cheaper than broad `$regex`; prefer it when sufficient.
- Make regex patterns specific and anchored to limit scanning cost.
- When a lexical filter is highly selective, increase `n_results` so enough semantic neighbors survive.
- Store frequently searched markers as **metadata** (e.g., `{"has_pii": True}`) and filter with `where` for speed instead of regex when feasible.

### Key Takeaways

- Lexical search runs through **`where_document`**: `$contains`, `$not_contains`, `$regex`, `$not_regex`.
- Regex (2025+) enables structured pattern matching over document text.
- Combine lexical filters with `query_texts` and metadata `where` for **hybrid** retrieval.
- Prefer substring over broad regex for performance; precompute markers into metadata when possible.
