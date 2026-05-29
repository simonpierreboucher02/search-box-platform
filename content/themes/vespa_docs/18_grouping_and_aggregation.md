# Vespa
## 18. Grouping And Aggregation

Vespa's **grouping** language turns a flat result list into structured, aggregated views — counts per category, average price per brand, top-N per group, histograms, and nested drill-downs. It runs distributed across content nodes and merges at the container, making faceting and analytics over large corpora fast and real-time. Grouping operates on **attribute** fields.

### The Grouping Model

A grouping expression takes the full set of query matches and processes it through a pipeline of operations: **`all`** (apply to the whole set or each group) and **`each`** (iterate), combined with **`group`** (partition by an expression) and **output** functions like `count()`, `sum()`, `avg()`, and `hitlist`.

### Basic Faceting: Count Per Category

```sql
select * from product where userQuery()
| all(group(category) each(output(count())))
```

Result: one group per distinct `category` with its document count. The `|` separates the YQL `where` from the grouping clause.

### Aggregation Functions

| Function | Result |
|----------|--------|
| `count()` | Number of documents in the group |
| `sum(expr)` | Sum of an attribute/expression |
| `avg(expr)` | Average |
| `min(expr)` / `max(expr)` | Extremes |
| `stddev(expr)` | Standard deviation |
| `xor()` / `count()` | Cardinality estimation helpers |

```sql
select * from product where true
| all(group(brand) each(
    output(count(), avg(price), max(rating))
  ))
```

### Ordering And Limiting Groups

`order` sorts groups; `max` limits how many are returned:

```sql
select * from product where true
| all(group(brand) max(10) order(-count()) each(output(count())))
```

`-count()` sorts descending by count (top 10 brands). You can order by any aggregate, e.g. `order(-avg(rating))`.

### Returning Hits Per Group (Top-N Per Group)

`each(max(3) each(output(summary())))` returns the top documents within each group — useful for "top products per category":

```sql
select * from product where userQuery()
| all(group(category)
      each(max(3) each(output(summary())))
  )
```

The inner ordering follows the query's rank score by default.

### Nested Grouping (Drill-Down)

Groups nest to arbitrary depth for multi-level breakdowns:

```sql
select * from product where true
| all(group(brand) each(
    group(category) each(output(count(), avg(price)))
  ))
```

This yields brand → category → metrics, a hierarchical pivot table.

### Numeric Bucketing (Histograms)

Bucket continuous values with predefined ranges or fixed-width buckets:

```sql
-- explicit buckets
select * from product where true
| all(group(predefined(price,
        bucket(0,50), bucket(50,100), bucket(100,500), bucket(500,inf)))
      each(output(count())))

-- fixed-width buckets via expression
select * from product where true
| all(group(fixedwidth(price, 100)) each(output(count())))
```

### Grouping On Expressions And Time

Group by computed values, e.g. month from an epoch timestamp:

```sql
select * from event where true
| all(group(time.date(timestamp)) each(output(count())))
```

Other helpers: `time.year`, `time.monthofyear`, `mod`, arithmetic on attributes, and `tostring`.

### Continuations (Pagination Of Groups)

Grouping results include opaque **continuation** tokens to page deeper into large group sets without recomputing from scratch:

```sql
... | all(group(brand) max(20) each(output(count())))
```

Pass the returned continuation back in the next request to fetch the following page of groups.

### Performance Considerations

- Group/aggregate only on **attribute** fields (in-memory) — required and fast.
- `precision` on a group controls accuracy vs. speed when distributing partial groups across nodes; raise it if top-group counts look slightly off.
- Deeply nested grouping over high-cardinality fields costs memory; bound with `max`.
- Grouping runs alongside ranking in the same query — no separate analytics pass.

### Key Takeaways

- The grouping language **partitions and aggregates** query matches into nested, ordered structures.
- Use **`group(...)`** with outputs like `count()`, `avg()`, `sum()`, plus `max`/`order` to shape facets.
- **Nest** groups for drill-downs; bucket numerics/time for **histograms**; page with **continuations**.
- Grouping requires **attribute** fields and runs distributed in the same real-time query.

### References

- Grouping and aggregation: https://docs.vespa.ai/en/querying/grouping.html
- Grouping reference: https://docs.vespa.ai/en/reference/grouping-syntax.html
