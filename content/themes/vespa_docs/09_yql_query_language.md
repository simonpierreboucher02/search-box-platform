# Vespa
## 9. The YQL Query Language

**YQL** (Vespa Query Language) is the SQL-like language used to express queries. It selects documents from one or more schemas, filters them with a `where` clause, and combines lexical, structured, and vector predicates into a single retrieval. YQL describes **what to retrieve**; ranking (a separate rank profile) decides **how to order**.

### Basic Form

```sql
select * from product where title contains "headphones"
```

- `select *` — return the default document summary (use a field list or `summary=...` to narrow).
- `from product` — the source schema(s); `from product, review` or `from sources *` for multiple.
- `where ...` — the matching predicate.

Send it via the query API:

```bash
vespa query 'select * from product where title contains "headphones"'

curl http://localhost:8080/search/ \
  --data-urlencode 'yql=select * from product where title contains "headphones"'
```

### Term And Field Matching

```sql
-- single term in a field
select * from product where brand contains "sony"

-- phrase
select * from product where title contains phrase("noise", "cancelling")

-- the user's free-text query against the default fieldset
select * from product where userQuery()
```

`userQuery()` injects the parsed `query=` parameter (a full user query string with its own operators) into YQL.

### Boolean Logic And Grouping

```sql
select * from product
where (title contains "headphones" or title contains "earbuds")
  and brand contains "sony"
  and !(tags contains "refurbished")
```

`and`, `or`, and `!` (not) combine predicates; parentheses control precedence.

### Numeric And Range Predicates

```sql
select * from product where price < 200
select * from product where price >= 50 and price <= 150
select * from product where range(price, 50, 150)
select * from product where created > 1700000000
```

### Structured Operators

```sql
-- weighted multi-term OR (each term carries a weight)
select * from product
where weakAnd(title contains "wireless", title contains "bluetooth")

-- match-all
select * from product where true

-- exact attribute equality
select * from product where category contains "audio"
```

The **`weakAnd`** operator is the workhorse for web-style retrieval: it efficiently returns the best-scoring documents without requiring all terms to match, using the WAND algorithm to skip low-scoring candidates.

### Vector / Nearest-Neighbor

```sql
select * from product
where {targetHits: 100}nearestNeighbor(embedding, q)
```

`nearestNeighbor(<doc_field>, <query_tensor>)` retrieves the closest vectors; `targetHits` sets how many candidates to surface. The query tensor `q` is supplied as `input.query(q)` or produced by an embedder.

### Hybrid Queries

Combine lexical and vector retrieval in one `where`:

```sql
select * from product
where userQuery()
   or ({targetHits: 100}nearestNeighbor(embedding, q))
```

Documents matching either branch are retrieved, then a hybrid rank profile scores them together.

### Annotations

Curly-brace **annotations** attach per-operator parameters:

```sql
select * from product
where {targetHits: 50, approximate: true}nearestNeighbor(embedding, q)
```

```sql
select * from product
where {grammar: "any"}userInput(@userText)
```

Annotations also tune matching, e.g. `{stem: false}`, `{distance: ...}`, `{label: "vec"}`.

### Ordering, Limits, And Pagination

```sql
select * from product where price < 200
order by price asc
limit 20 offset 40
```

`order by` sorts by an **attribute** (default ordering is by rank score). `limit`/`offset` paginate; `hits` and `offset` query parameters do the same.

### Parameters And Programmatic Values

Use `@name` placeholders bound to request parameters to avoid string interpolation:

```bash
curl http://localhost:8080/search/ \
  --data-urlencode 'yql=select * from product where title contains (@q)' \
  --data-urlencode 'q=headphones'
```

### Full Request With Ranking

```json
{
  "yql": "select * from product where userQuery() or ({targetHits:100}nearestNeighbor(embedding, q))",
  "query": "wireless headphones",
  "input.query(q)": "embed(wireless headphones)",
  "ranking.profile": "hybrid",
  "hits": 20,
  "timeout": "500ms"
}
```

### Key Takeaways

- YQL is **SQL-like**: `select ... from ... where ...`, expressing *what* to retrieve.
- **`userQuery()`** injects the parsed text query; **`weakAnd`** powers efficient web-style retrieval.
- **`nearestNeighbor`** does vector retrieval; combine with `userQuery()` for **hybrid** search.
- **Annotations** ({...}) carry per-operator parameters; use **`@param`** placeholders for safe value binding.

### References

- Query language (YQL) reference: https://docs.vespa.ai/en/reference/query-language-reference.html
- Querying: https://docs.vespa.ai/en/query-api.html
