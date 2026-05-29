# Typesense
## 7. Filtering, Faceting & Sorting

Beyond matching text, real search UIs need to **narrow** results (filtering), **summarize** them (faceting), and **order** them (sorting). Typesense expresses all three with compact, composable parameters: `filter_by`, `facet_by`, and `sort_by`.

### Filtering with `filter_by`

`filter_by` restricts results to documents matching a boolean expression. Filters apply *before* ranking and do not affect the text-match score.

```bash
curl "http://localhost:8108/collections/products/documents/search\
?q=*&query_by=title\
&filter_by=price:>100 && in_stock:=true" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

#### Filter Operators

| Operator | Meaning | Example |
|----------|---------|---------|
| `:=` | Exact equals (string/bool/int) | `country:=USA` |
| `:` | Contains / matches (string) | `tags:premium` |
| `:>` `:>=` | Greater than (numeric) | `price:>=50` |
| `:<` `:<=` | Less than (numeric) | `rating:<3` |
| `:[a..b]` | Numeric range | `price:[50..200]` |
| `:[a, b, c]` | In list (OR) | `brand:=[Nike, Adidas]` |
| `:!=` | Not equals | `status:!=archived` |
| `&&` | Logical AND | `a:=1 && b:>2` |
| `\|\|` | Logical OR | `a:=1 \|\| b:=2` |
| `()` | Grouping | `(a:=1 \|\| a:=2) && c:=3` |

#### String, Boolean & Array Filters

```bash
# Exact string match
filter_by=category:=Electronics

# Match any of several values (OR)
filter_by=category:=[Electronics, Books]

# Boolean
filter_by=is_active:=true

# Array field contains a value
filter_by=tags:premium
```

#### Numeric Ranges

```bash
filter_by=price:[100..500]
filter_by=num_employees:>=1000 && num_employees:<5000
```

#### Geo Filtering

For `geopoint` fields, filter within a radius or a polygon.

```bash
# Within 2 km of a point (lat, lng, radius)
filter_by=location:(48.8566, 2.3522, 2 km)

# Within an arbitrary polygon
filter_by=location:(48.8,2.3, 48.9,2.3, 48.9,2.4, 48.8,2.4)
```

### Faceting with `facet_by`

Faceting returns **aggregate counts** of field values so you can build filter sidebars ("Brand (42), Category (18)..."). Enable `facet: true` on a field in the schema first (Chapter 4).

```bash
curl "http://localhost:8108/collections/products/documents/search\
?q=shoes&query_by=title&facet_by=brand,category" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

Response includes `facet_counts`:

```json
{
  "facet_counts": [
    {
      "field_name": "brand",
      "counts": [
        {"value": "Nike",   "count": 120},
        {"value": "Adidas", "count": 87}
      ]
    }
  ]
}
```

#### Numeric Range Facets

Bucket a numeric field into labeled ranges:

```bash
facet_by=rating(Average:[0,3], Good:[3,4], Great:[4,5])
```

For numeric facet fields, Typesense also returns **min, max, sum, and avg** stats in addition to counts.

#### Facet Search & Controls

```bash
# Limit facet values returned per field
max_facet_values=20

# Type-ahead within a facet's values (e.g. brand picker search)
facet_query=brand:nik

# Sort facet values (alphabetical or by count)
facet_by=brand(sort_by:_value:asc)
```

### The Filter/Facet Pattern (Faceted Navigation)

A typical e-commerce flow:

1. Initial search returns `facet_counts` for all facetable fields.
2. User clicks "Nike" → app adds `filter_by=brand:=Nike` and re-searches.
3. Remaining facet counts update to reflect the narrowed result set.

```bash
curl "http://localhost:8108/collections/products/documents/search\
?q=shoes&query_by=title\
&filter_by=brand:=Nike && price:[50..150]\
&facet_by=brand,category,size&max_facet_values=50" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

### Sorting with `sort_by`

`sort_by` accepts up to **three** comma-separated criteria, applied as tie-breakers in order. String fields must have `sort: true` in the schema to be sortable.

```bash
# Relevance, then rating, then recency
sort_by=_text_match:desc,average_rating:desc,published_at:desc

# Pure attribute sort (browse mode, q=*)
sort_by=price:asc
```

#### Special Sort Expressions

```bash
# Geo distance sort (nearest first) for a geopoint field
sort_by=location(48.8566, 2.3522):asc

# Sort by a computed/eval expression (conditional boosting)
sort_by=_eval(in_stock:=true):desc,_text_match:desc

# Handle missing values: place docs missing the field last
sort_by=average_rating(missing_values:last):desc
```

`_eval()` lets you boost documents matching a filter to the top — e.g. surface in-stock items first while preserving relevance ordering within each group.

### Combining Everything (SDK)

```javascript
const res = await client.collections('products').documents().search({
  q: 'running shoes',
  query_by: 'title,description',
  filter_by: 'brand:=[Nike,Adidas] && price:[50..200] && in_stock:=true',
  facet_by: 'brand,category,size',
  max_facet_values: 50,
  sort_by: '_eval(in_stock:=true):desc,_text_match:desc,average_rating:desc',
  per_page: 24,
});
```

### Performance Notes

- Only mark fields `facet: true` if you actually facet on them — faceting adds memory and compute overhead.
- Prefer `:=` (exact) over `:` (contains) for high-cardinality string filters; it is faster.
- Numeric range filters are very efficient because numeric fields are stored in sorted structures.

### Key Takeaways

- **`filter_by`** is a composable boolean expression supporting `:=`, ranges `[a..b]`, lists `[..]`, geo, `&&`/`||`, and grouping `()`.
- **`facet_by`** returns value counts (and min/max/sum/avg for numeric fields); enable `facet: true` per field and use `facet_query` for facet type-ahead.
- The **faceted-navigation loop** = facet counts → user clicks → add `filter_by` → re-search.
- **`sort_by`** chains up to three tie-breakers; supports geo-distance sort, `missing_values`, and `_eval()` conditional boosting.
- Facet and contains-filters add cost — enable them deliberately and prefer exact `:=` matches where possible.
