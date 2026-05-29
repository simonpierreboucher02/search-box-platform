# OpenSearch
## 6. Aggregations and Analytics

**Aggregations** turn OpenSearch from a search engine into an analytics engine. They summarize, group, and compute statistics over your data — powering dashboards, reports, and metrics.

### How Aggregations Work

Aggregations are specified under the `aggs` (or `aggregations`) key alongside (or instead of) a `query`. Set `size: 0` to skip returning hits when you only want aggregated results.

```json
GET /orders/_search
{
  "size": 0,
  "aggs": {
    "avg_order_value": { "avg": { "field": "amount" } }
  }
}
```

There are three families: **metric**, **bucket**, and **pipeline** aggregations.

### Metric Aggregations

Compute numeric values over a set of documents.

```json
GET /orders/_search
{
  "size": 0,
  "aggs": {
    "total_revenue": { "sum": { "field": "amount" } },
    "average":       { "avg": { "field": "amount" } },
    "max_order":     { "max": { "field": "amount" } },
    "min_order":     { "min": { "field": "amount" } },
    "order_count":   { "value_count": { "field": "amount" } },
    "unique_users":  { "cardinality": { "field": "user_id" } },
    "summary":       { "stats": { "field": "amount" } },
    "extended":      { "extended_stats": { "field": "amount" } },
    "p_latency":     { "percentiles": { "field": "latency_ms", "percents": [50, 95, 99] } }
  }
}
```

| Aggregation | Returns |
|-------------|---------|
| `avg`, `sum`, `min`, `max` | Single value |
| `stats` | count, min, max, avg, sum together |
| `extended_stats` | stats + variance, std deviation |
| `cardinality` | Approximate distinct count (HyperLogLog++) |
| `percentiles` / `percentile_ranks` | Distribution points (e.g., p95 latency) |

### Bucket Aggregations

Group documents into buckets based on criteria; each bucket can hold sub-aggregations.

#### terms — Group by Field Value

```json
GET /orders/_search
{
  "size": 0,
  "aggs": {
    "by_category": {
      "terms": { "field": "category", "size": 10, "order": { "revenue": "desc" } },
      "aggs": {
        "revenue": { "sum": { "field": "amount" } }
      }
    }
  }
}
```

> `terms` requires a `keyword` (doc_values) field, not an analyzed `text` field.

#### date_histogram — Time Series

```json
GET /orders/_search
{
  "size": 0,
  "aggs": {
    "orders_over_time": {
      "date_histogram": {
        "field": "created_at",
        "calendar_interval": "day",
        "time_zone": "America/Montreal",
        "min_doc_count": 0
      },
      "aggs": {
        "daily_revenue": { "sum": { "field": "amount" } }
      }
    }
  }
}
```

#### Other Bucket Aggregations

```json
// histogram: numeric intervals
"price_ranges": { "histogram": { "field": "price", "interval": 50 } }

// range: explicit boundaries
"buckets": {
  "range": {
    "field": "price",
    "ranges": [ { "to": 50 }, { "from": 50, "to": 200 }, { "from": 200 } ]
  }
}

// filters: named arbitrary sub-queries
"by_status": {
  "filters": {
    "filters": {
      "completed": { "term": { "status": "completed" } },
      "pending":   { "term": { "status": "pending"   } }
    }
  }
}
```

### Nested Aggregations

Bucket aggregations nest to build multi-dimensional analytics — for example, revenue by category, then by month within each category:

```json
GET /orders/_search
{
  "size": 0,
  "aggs": {
    "by_category": {
      "terms": { "field": "category" },
      "aggs": {
        "monthly": {
          "date_histogram": { "field": "created_at", "calendar_interval": "month" },
          "aggs": {
            "revenue": { "sum": { "field": "amount" } }
          }
        }
      }
    }
  }
}
```

### Pipeline Aggregations

Operate on the output of other aggregations rather than on documents directly — e.g., moving averages, cumulative sums, derivatives, and bucket selection.

```json
GET /orders/_search
{
  "size": 0,
  "aggs": {
    "sales_per_month": {
      "date_histogram": { "field": "created_at", "calendar_interval": "month" },
      "aggs": {
        "revenue":       { "sum": { "field": "amount" } },
        "cumulative":    { "cumulative_sum": { "buckets_path": "revenue" } },
        "moving_avg":    { "moving_fn": { "buckets_path": "revenue", "window": 3, "script": "MovingFunctions.unweightedAvg(values)" } }
      }
    }
  }
}
```

The `bucket_selector` pipeline filters buckets by a condition (like a SQL `HAVING`):

```json
"sales_bucket_filter": {
  "bucket_selector": {
    "buckets_path": { "totalRevenue": "revenue" },
    "script": "params.totalRevenue > 10000"
  }
}
```

### Working with nested Fields

For arrays of objects mapped as `nested`, use the `nested` aggregation to aggregate within nested scope:

```json
"aggs": {
  "line_items": {
    "nested": { "path": "items" },
    "aggs": { "avg_item_price": { "avg": { "field": "items.price" } } }
  }
}
```

### Performance Considerations

- High-cardinality `terms` aggregations are memory-intensive — raise `size` cautiously and prefer `composite` aggregations for full pagination over buckets.
- Aggregations use **doc_values** (columnar on-disk structures), so ensure aggregated fields have doc_values enabled (default for non-text types).
- Combine a `filter`/`query` to reduce the document set before aggregating.

### Key Takeaways

- Aggregations come in three families: **metric** (compute values), **bucket** (group documents), and **pipeline** (operate on other aggregations' output).
- Use `size: 0` to fetch only aggregated results; `terms` and `date_histogram` are the most common buckets.
- Aggregate on `keyword`/numeric/date fields (doc_values), never on analyzed `text`.
- Nest bucket aggregations for multi-dimensional analytics and use pipeline aggs for moving averages, cumulative sums, and HAVING-style filters.
- For full bucket pagination and high cardinality, prefer `composite` aggregations and pre-filter with a query.
