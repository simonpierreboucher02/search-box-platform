# LanceDB
## 15. Full-Text Search

In addition to vector similarity, LanceDB provides **full-text search (FTS)** — classic keyword search with **BM25** relevance ranking. FTS is essential for queries where exact terms matter (names, codes, rare keywords) and is a key ingredient of hybrid search. This topic covers building an FTS index, querying, and the move from Tantivy to LanceDB's native FTS.

### Native FTS vs. Tantivy

Historically LanceDB supported full-text search through **Tantivy** (a Rust search engine). LanceDB has since built a **native, Lance-integrated FTS index** that lives inside the Lance dataset. The native index:

- Stays **in sync with the data** automatically (no separate engine to maintain).
- Works across local and object-storage backends.
- Scales to very large corpora (demonstrated on tens of millions of documents).

The native FTS does not accept legacy Tantivy-only parameters. New projects should use native FTS; it is the focus of ongoing development.

### Creating an FTS Index

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

# Build a native full-text index on a text column
table.create_fts_index("text")
```

You can index multiple text columns and configure tokenization options (lowercasing, stemming, stop words) depending on the API version.

```python
table.create_fts_index(
    "text",
    use_tantivy=False,        # native FTS (default in current versions)
    # tokenizer options, e.g. stemming/stop-words, where supported
)
```

### Running a Full-Text Query

Pass a string and set `query_type="fts"` (or rely on `auto` detection — a `str` query triggers FTS if an FTS index exists and no vector function is attached).

```python
results = (
    table.search("climate change policy", query_type="fts")
         .limit(10)
         .to_pandas()
)
print(results[["text", "_score"]])
```

Full-text results carry a relevance **`_score`** (BM25), where higher is more relevant — the opposite direction of vector `_distance`.

### Auto Query-Type Detection

LanceDB can infer the search mode:

- A **string** input searches the FTS index (if present).
- A **vector** input searches the ANN index.
- `query_type="auto"` chooses based on the input and available indexes.

```python
table.search("renewable energy").limit(5).to_pandas()   # FTS if text index exists
table.search([0.1, 0.2, 0.3]).limit(5).to_pandas()       # vector search
```

### Combining FTS with Filters

Full-text queries support the same `where` predicates as vector search.

```python
results = (
    table.search("supreme court ruling", query_type="fts")
         .where("year >= 2024 AND lang = 'en'")
         .limit(10)
         .to_pandas()
)
```

### BM25 Relevance Model

FTS uses **BM25**, which scores documents by:

- **Term frequency** — how often query terms appear in the document.
- **Inverse document frequency** — rarer terms count more.
- **Length normalization** — long documents do not unfairly dominate.

This makes FTS strong for precise keyword matching where embeddings might miss exact tokens (e.g., product SKUs, person names, acronyms).

### Phrase and Boolean Queries

Depending on the tokenizer and query syntax supported, FTS can handle multi-term and phrase queries. Combine FTS with structured filters to scope keyword search to relevant subsets.

### FTS vs. Vector Search

| Aspect | Full-Text (BM25) | Vector (ANN) |
|--------|------------------|--------------|
| Matches | Exact/lexical terms | Semantic meaning |
| Strength | Names, codes, rare words | Paraphrases, concepts |
| Weakness | Synonyms, paraphrase | Exact rare tokens |
| Score column | `_score` (higher better) | `_distance` (lower better) |

Because they have complementary strengths, the best results often come from **combining both** — see Topic 16.

### Maintenance

- Re-build/optimize the FTS index after large appends so new documents are searchable (automatic on Cloud/Enterprise).
- Choose tokenization (stemming, stop words) to match your language and domain.

### Key Takeaways

- LanceDB offers **native, Lance-integrated full-text search** with **BM25** ranking (replacing Tantivy).
- Build with `table.create_fts_index("col")`; query with `query_type="fts"` and read `_score`.
- FTS supports the same **`where` filters** as vector search and **auto** query-type detection.
- FTS and vector search are **complementary**; combine them with hybrid search.

### References

- Full-text search docs: https://docs.lancedb.com/search/full-text-search
- Native FTS blog: https://www.lancedb.com/blog/feature-full-text-search
