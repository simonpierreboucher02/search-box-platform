# Chroma
## 16. Document Content Filters Where Document

While `where` filters on metadata, **`where_document`** filters on the **text content** of the stored documents. This enables lexical constraints — keyword and pattern matching — that complement semantic similarity. This topic covers all `where_document` operators, including the modern regex support.

### The where_document Filter

`where_document` is a dictionary whose keys are document operators:

```python
collection.query(
    query_texts=["pricing"],
    n_results=5,
    where_document={"$contains": "discount"},
)
```

This returns semantically relevant results **that also contain** the substring `"discount"` in their document text.

### Supported Document Operators

| Operator | Meaning |
|----------|---------|
| `$contains` | Document text contains the given substring |
| `$not_contains` | Document text does NOT contain the substring |
| `$regex` | Document text matches the regular expression |
| `$not_regex` | Document text does NOT match the regular expression |

`$contains` / `$not_contains` are case-sensitive substring checks. `$regex` / `$not_regex` (added in 2025) bring full regular-expression matching.

### Substring Filtering

```python
# Only documents mentioning "refund"
collection.get(where_document={"$contains": "refund"})

# Exclude documents that mention "draft"
collection.get(where_document={"$not_contains": "draft"})
```

### Regex Filtering

The `$regex` operator matches documents against a regular expression — useful for patterns like emails, order numbers, or codes:

```python
# Documents containing something that looks like an email address
collection.get(
    where_document={"$regex": r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"}
)

# Documents containing an order id like ORD-12345
collection.query(
    query_texts=["where is my order"],
    n_results=10,
    where_document={"$regex": r"ORD-\d{5}"},
)

# Exclude documents mentioning any year in the 1900s
collection.get(where_document={"$not_regex": r"\b19\d{2}\b"})
```

This regex capability is powered by the Rust core's unified `Where` AST, where document operators map to `Contains`, `NotContains`, `Regex`, and `NotRegex`.

### Combining Document Operators Logically

`where_document` supports `$and` / `$or` to combine multiple text conditions:

```python
where_document = {
    "$and": [
        {"$contains": "invoice"},
        {"$not_contains": "void"},
    ]
}

where_document = {
    "$or": [
        {"$contains": "urgent"},
        {"$regex": r"priority\s*[:=]\s*high"},
    ]
}
```

### Combining where and where_document

The real power comes from combining semantic search, metadata filtering, and content filtering in one call:

```python
results = collection.query(
    query_texts=["customer complaint about billing"],
    n_results=5,
    where={"$and": [
        {"channel": "email"},
        {"year": {"$gte": 2025}},
    ]},
    where_document={"$contains": "refund"},
)
```

Chroma applies the metadata and document filters to constrain candidates, then ranks the survivors by vector similarity.

### Hybrid Retrieval Pattern

Using `where_document` alongside vector search approximates **hybrid retrieval** (semantic + lexical):

```python
# Ensure a critical keyword is present while still ranking semantically
results = collection.query(
    query_texts=["how to cancel subscription"],
    n_results=8,
    where_document={"$contains": "cancel"},
)
```

This is a pragmatic way to guarantee that exact terms the user cares about appear in retrieved chunks.

### Performance Considerations

- Content filtering scans document text; very broad regex patterns over large collections can be slower than substring matches.
- Anchor regex patterns and keep them as specific as possible.
- When a content filter is highly selective, raise `n_results` so enough semantic neighbors survive the filter.

### Key Takeaways

- **`where_document`** filters on document **text**, complementing metadata `where`.
- Operators: **`$contains`**, **`$not_contains`**, **`$regex`**, **`$not_regex`**.
- Regex matching (2025+) enables pattern-based lexical filtering.
- Combine `where` + `where_document` + `query_texts` for hybrid semantic/lexical retrieval.
- Keep regex specific for performance and raise `n_results` under selective filters.
