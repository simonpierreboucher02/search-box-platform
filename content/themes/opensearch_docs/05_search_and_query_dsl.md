# OpenSearch
## 5. Search and Query DSL

The **Query DSL** (Domain Specific Language) is OpenSearch's JSON-based query language. It expresses everything from simple lookups to complex relevance-tuned full-text searches.

### The Search Endpoint

```json
GET /products/_search
{
  "query": { "match_all": {} },
  "from": 0,
  "size": 10,
  "sort": [ { "price": "asc" } ],
  "_source": ["name", "price"]
}
```

Key top-level parameters: `query`, `from`/`size` (pagination), `sort`, `_source` (field filtering), `aggs`, `highlight`, and `track_total_hits`.

### Query Context vs. Filter Context

This distinction is fundamental to performance and relevance:

- **Query context** — "How well does this document match?" Computes a relevance **`_score`**. Used inside `must` and `should`.
- **Filter context** — "Does this document match yes/no?" No scoring, **cacheable**, and faster. Used inside `filter` and `must_not`.

Use filter context for exact, structured criteria (dates, ranges, terms, booleans) and query context for full-text relevance.

### Term-Level Queries (Exact, Unanalyzed)

Operate on the exact stored values — best on `keyword`, numeric, date, and boolean fields.

```json
// term: exact single value
GET /products/_search
{ "query": { "term": { "in_stock": true } } }

// terms: match any value in a list
GET /products/_search
{ "query": { "terms": { "tags": ["electronics", "sale"] } } }

// range
GET /products/_search
{ "query": { "range": { "price": { "gte": 10, "lte": 50 } } } }

// exists / prefix / wildcard / fuzzy / ids
GET /products/_search
{ "query": { "prefix": { "name.keyword": "Wire" } } }
```

> Avoid `term` on a `text` field — the analyzer changes the indexed tokens, so a literal term often won't match.

### Full-Text Queries (Analyzed)

```json
// match: analyzed single-field full-text
GET /products/_search
{ "query": { "match": { "description": "wireless bluetooth mouse" } } }

// control matching with operator and minimum_should_match
GET /products/_search
{
  "query": {
    "match": {
      "description": {
        "query": "wireless bluetooth mouse",
        "operator": "and",
        "minimum_should_match": "75%"
      }
    }
  }
}

// match_phrase: terms in order
GET /products/_search
{ "query": { "match_phrase": { "description": "wireless mouse" } } }

// multi_match: search several fields, boost some
GET /products/_search
{
  "query": {
    "multi_match": {
      "query": "wireless mouse",
      "fields": ["name^3", "description"],
      "type": "best_fields"
    }
  }
}

// query_string: Lucene syntax with operators
GET /products/_search
{ "query": { "query_string": { "query": "(mouse OR keyboard) AND in_stock:true" } } }
```

### Compound Queries: bool

The **`bool`** query combines clauses with boolean logic and is the workhorse of complex search:

| Clause | Effect | Context |
|--------|--------|---------|
| `must` | Must match; contributes to score | query |
| `should` | Optional; boosts score; can become required via `minimum_should_match` | query |
| `must_not` | Must NOT match; no scoring | filter |
| `filter` | Must match; no scoring; cacheable | filter |

```json
GET /products/_search
{
  "query": {
    "bool": {
      "must":     [ { "match": { "description": "mouse" } } ],
      "should":   [ { "match": { "name": "wireless" } } ],
      "filter":   [
        { "term":  { "in_stock": true } },
        { "range": { "price": { "lte": 50 } } }
      ],
      "must_not": [ { "term": { "tags": "refurbished" } } ],
      "minimum_should_match": 0
    }
  }
}
```

### Relevance Scoring and Boosting

OpenSearch ranks with **BM25** by default. Tune relevance with field boosts (`name^3`), the `boost` parameter, and `function_score` / `script_score` for custom signals:

```json
GET /products/_search
{
  "query": {
    "function_score": {
      "query": { "match": { "name": "mouse" } },
      "functions": [
        { "field_value_factor": { "field": "popularity", "modifier": "log1p", "factor": 1.2 } }
      ],
      "boost_mode": "sum"
    }
  }
}
```

### Sorting, Pagination, and Deep Paging

```json
GET /products/_search
{
  "size": 20,
  "sort": [ { "price": "desc" }, "_score" ],
  "query": { "match_all": {} }
}
```

For **deep pagination**, avoid large `from` values. Use **`search_after`** with a tiebreaker sort, or the **Scroll API** / **Point in Time (PIT)** for full exports:

```json
// Create a PIT, then page with search_after
POST /products/_search/point_in_time?keep_alive=1m

GET /_search
{
  "size": 100,
  "pit": { "id": "<pit_id>", "keep_alive": "1m" },
  "sort": [ { "created_at": "asc" }, { "_id": "asc" } ],
  "search_after": [ 1716940800000, "doc_42" ]
}
```

### Highlighting

```json
GET /products/_search
{
  "query": { "match": { "description": "wireless" } },
  "highlight": { "fields": { "description": {} } }
}
```

### Other Query Languages: SQL and PPL

OpenSearch also supports **SQL** and **PPL** (Piped Processing Language) for analysts:

```json
POST /_plugins/_sql
{ "query": "SELECT name, price FROM products WHERE price < 50 ORDER BY price LIMIT 10" }
```

```json
POST /_plugins/_ppl
{ "query": "source=products | where in_stock=true | stats avg(price) by tags" }
```

### Key Takeaways

- The Query DSL splits into **term-level** (exact, on keyword/numeric) and **full-text** (analyzed) queries.
- Use **filter context** (`filter`, `must_not`) for non-scoring, cacheable conditions and **query context** (`must`, `should`) for relevance.
- The `bool` query composes complex logic; BM25 scoring is tunable with boosts and `function_score`.
- Avoid deep `from` paging; use `search_after` with a PIT, or Scroll for bulk export.
- SQL and PPL endpoints offer alternative query interfaces over the same data.
