# LanceDB
## 14. Metadata Filtering with SQL Where

LanceDB lets you filter rows with **SQL `where` predicates**, both as a standalone query and combined with vector or full-text search. Filtering is powered by **Apache DataFusion**, so the predicate syntax is standard SQL expressions evaluated over your columns. This topic covers filter syntax, pre- vs. post-filtering, and how filtering interacts with indexes.

### Filtering Without a Vector Query

You can use LanceDB as a columnar store and run pure SQL-style filters via `where`.

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

# Pure metadata filter, no vector search
rows = table.search().where("category = 'news' AND year >= 2024").limit(100).to_pandas()

# Or the dedicated scan-with-filter API
rows = table.to_pandas()  # full table
```

You can also use `table.search(None).where(...)` or the query builder to fetch rows by predicate alone.

### Combining Filters with Vector Search

The most common pattern is to constrain a vector search to a subset of rows.

```python
results = (
    table.search(query_vec)
         .where("category = 'news' AND lang = 'en'")
         .limit(10)
         .to_pandas()
)
```

### Supported SQL Operators

DataFusion supports a rich expression language:

| Category | Examples |
|----------|----------|
| Comparison | `=`, `!=`, `<`, `<=`, `>`, `>=` |
| Boolean | `AND`, `OR`, `NOT` |
| Sets | `IN (...)`, `NOT IN (...)` |
| Ranges | `BETWEEN x AND y` |
| Null checks | `IS NULL`, `IS NOT NULL` |
| Text | `LIKE`, `ILIKE` |
| Arrays | `array_contains(col, value)` |
| Functions | string/date/math functions |

```python
table.search(query_vec).where(
    "price BETWEEN 10 AND 100 "
    "AND brand IN ('acme', 'globex') "
    "AND name LIKE 'Pro%' "
    "AND discontinued IS NOT NULL"
).limit(20).to_pandas()
```

### Pre-Filtering vs. Post-Filtering

This is one of the most important concepts for filtered vector search:

- **Post-filter (default)**: LanceDB runs the ANN search first, then drops rows that fail the predicate. Fast, but if the filter is selective you may get **fewer than `limit`** results because matching rows were never in the ANN candidate set.
- **Pre-filter (`prefilter=True`)**: LanceDB applies the predicate **before** the vector search, so the ANN step only considers matching rows. Better recall for selective filters; benefits greatly from a scalar index.

```python
# Pre-filter for selective predicates
results = (
    table.search(query_vec)
         .where("tenant_id = 42", prefilter=True)
         .limit(10)
         .to_pandas()
)
```

### Performance: Index Your Filter Columns

Pre-filtering is only fast if the filter columns have **scalar indexes** (Topic 13). Without them, the engine scans values to evaluate the predicate.

```python
table.create_scalar_index("tenant_id", index_type="BITMAP")
table.create_scalar_index("created_at", index_type="BTREE")
```

### Multi-Tenancy Pattern

A common production use is partitioning data by tenant within one table and pre-filtering by tenant:

```python
results = (
    table.search(query_vec)
         .where(f"tenant_id = '{tenant}'", prefilter=True)
         .limit(10)
         .to_pandas()
)
```

Always parameterize/sanitize values that come from users to avoid building malformed predicates.

### Filtering in Full-Text and Hybrid Search

`where` predicates also apply to full-text (Topic 15) and hybrid (Topic 16) queries, letting you combine keyword/semantic relevance with structured constraints.

```python
table.search("climate policy", query_type="fts").where("year >= 2024").limit(10).to_pandas()
```

### Best Practices

- Use **`prefilter=True`** when the filter is selective and you need reliable top-k.
- **Index** every frequently filtered column.
- Keep predicates simple and pushdown-friendly; avoid expensive per-row UDFs.
- Store filterable attributes as **typed scalar columns**, not packed into strings/JSON when possible.

### Key Takeaways

- `where("...")` accepts standard **SQL expressions** evaluated by DataFusion.
- **Post-filter** (default) is fast but can under-fill results; **pre-filter** (`prefilter=True`) is better for selective filters.
- Pre-filtering performs best with **scalar indexes** on the filter columns.
- Filters work with vector, full-text, and hybrid search alike.

### References

- Filtering / SQL docs: https://docs.lancedb.com/search/
- DataFusion expressions: https://datafusion.apache.org/
