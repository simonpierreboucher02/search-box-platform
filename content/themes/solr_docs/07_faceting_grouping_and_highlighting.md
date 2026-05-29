# Apache Solr
## 7. Faceting, Grouping and Highlighting

Beyond returning matching documents, Solr provides rich **navigation and presentation** features: faceting (counts and aggregations for guided navigation), grouping/collapsing (deduplicating results by a field), and highlighting (showing the matched snippets). This chapter covers all three with concrete examples, emphasizing the modern **JSON Facet API**.

### Traditional Faceting

The classic faceting API uses URL parameters and returns a flat namespace of counts.

```text
# Field facet: top categories with counts
q=*:*&facet=true&facet.field=category&facet.limit=10&facet.mincount=1

# Range facet over price
q=*:*&facet=true&facet.range=price&f.price.facet.range.start=0&f.price.facet.range.end=1000&f.price.facet.range.gap=100

# Query facets: arbitrary buckets
q=*:*&facet=true&facet.query=price:[0 TO 50]&facet.query=price:[50 TO 200]
```

A field-facet response fragment:

```json
"facet_counts": {
  "facet_fields": {
    "category": ["electronics", 142, "books", 87, "clothing", 53]
  }
}
```

> Facet fields should have **`docValues=true`** (and typically be `string` or a non-tokenized type). Faceting on a tokenized text field gives token counts, not value counts.

### The JSON Facet API

The **JSON Facet API** is the modern, preferred interface. It emphasizes usability: nested facets are expressed as nested JSON, and it natively supports **analytics/aggregations** (avg, sum, percentiles) alongside counts.

```bash
curl -X POST 'http://localhost:8983/solr/products/query' \
  -H 'Content-Type: application/json' -d '{
  "query": "*:*",
  "limit": 0,
  "facet": {
    "categories": {
      "type": "terms",
      "field": "category",
      "limit": 5,
      "facet": {
        "avg_price": "avg(price)",
        "in_stock": "sum(stock)"
      }
    }
  }
}'
```

Response:

```json
"facets": {
  "count": 282,
  "categories": {
    "buckets": [
      { "val": "electronics", "count": 142, "avg_price": 219.4, "in_stock": 980 },
      { "val": "books",       "count": 87,  "avg_price": 18.7,  "in_stock": 2300 }
    ]
  }
}
```

### Facet Types

| `type` | Purpose |
|--------|---------|
| `terms` | Bucket by distinct field values (the most common). |
| `range` | Numeric/date ranges with `start`, `end`, `gap`. |
| `query` | A single bucket matching an arbitrary query. |

Aggregation functions (stat facets) include `avg`, `sum`, `sumsq`, `min`, `max`, `unique`, `hll` (approximate distinct count), `percentile`, and `variance`. They can be computed at any nesting level, enabling reporting-style analytics directly from Solr.

### Nested and Multi-Select Faceting

Facets nest arbitrarily—e.g. top categories, and within each, top brands:

```json
"facet": {
  "categories": {
    "type": "terms", "field": "category", "limit": 5,
    "facet": {
      "brands": { "type": "terms", "field": "brand", "limit": 3 }
    }
  }
}
```

**Multi-select faceting** uses the `domain` property with **tagged filters** so a facet ignores its own filter—letting a UI show all brand options even after the user selected one brand:

```json
{
  "query": "*:*",
  "filter": ["{!tag=brandf}brand:Dell"],
  "facet": {
    "brands": {
      "type": "terms", "field": "brand",
      "domain": { "excludeTags": "brandf" }
    }
  }
}
```

The `domain` property also supports **block join** transformations (`blockChildren` / `blockParent`) to facet across parent/child nested documents.

### Result Grouping

**Field collapsing / grouping** returns results grouped by a field value—useful to show one representative document per group (e.g. one variant per product, or one result per host).

```text
q=*:*&group=true&group.field=brand&group.limit=3&group.ngroups=true
```

A faster, distributed-friendly alternative is the **Collapsing query parser** plus the **Expand component**, which collapses to one document per group at query time and can expand on demand:

```text
q=laptop&fq={!collapse field=product_group}&expand=true&expand.rows=4
```

The Collapsing parser scales better than classic grouping in SolrCloud and integrates cleanly with faceting and ranking (you can keep the highest-scoring or min/max-by-field member of each group).

### Highlighting

Highlighting returns **snippets** of matched text with the query terms emphasized, so users see *why* a document matched. The default **Unified Highlighter** is fast and supports phrase-aware highlighting.

```text
q=description:wireless
&hl=true
&hl.fl=title,description
&hl.snippets=2
&hl.fragsize=150
&hl.tag.pre=<em>&hl.tag.post=</em>
```

Response:

```json
"highlighting": {
  "P001": {
    "description": [
      "A <em>wireless</em> mouse with ergonomic grip and ..."
    ]
  }
}
```

Highlighter options:

| Param | Purpose |
|-------|---------|
| `hl.method` | `unified` (default), `original`, or `fastVector`. |
| `hl.fl` | Fields to highlight. |
| `hl.snippets` | Max snippets per field. |
| `hl.fragsize` | Approx. snippet length in characters. |
| `hl.tag.pre/post` | Markup wrapping matched terms. |
| `hl.requireFieldMatch` | Only highlight fields the query actually matched. |

For best highlighting fidelity and speed, store the field and consider enabling `storeOffsetsWithPositions="true"` and `termVectors="true"` on heavily highlighted fields.

### Combining Everything

A real e-commerce request typically combines all of these:

```json
{
  "query": "laptop",
  "params": { "defType": "edismax", "qf": "title^5 description^2", "rows": 20,
              "hl": "true", "hl.fl": "title,description" },
  "filter": ["in_stock:true", "{!collapse field=product_group}"],
  "facet": {
    "brand":      { "type": "terms", "field": "brand", "limit": 8 },
    "price_range":{ "type": "range", "field": "price", "start": 0, "end": 2000, "gap": 250 },
    "avg_price":  "avg(price)"
  }
}
```

### Key Takeaways

- Faceting drives **guided navigation**; the **JSON Facet API** is the modern, nestable, analytics-capable interface—prefer it over the legacy URL parameters.
- Facet only on **`docValues`-enabled, non-tokenized** fields; use **stat functions** (`avg`, `sum`, `unique`, `percentile`) for reporting.
- Use **`domain`/`excludeTags`** for multi-select faceting and **block-join** domains for nested documents.
- Use the **Collapsing query parser + Expand** for scalable result grouping in SolrCloud.
- **Highlighting** (default Unified Highlighter) shows matched snippets; control snippet count, size, and markup with `hl.*` params.
