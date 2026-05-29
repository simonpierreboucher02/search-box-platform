# Meilisearch
## 6. Filtering, Faceting & Sorting

Filtering, faceting, and sorting let users refine and reorder search results — the backbone of any
ecommerce-style or catalog search experience. All three require declaring the relevant attributes in
your index settings first.

### Prerequisite: Declare Attributes

Before you can filter or facet on a field, add it to **`filterableAttributes`**. Before you can sort
on a field, add it to **`sortableAttributes`**. Meilisearch then builds optimized internal
structures so these operations stay fast on large datasets (changing them triggers a reindex).

```bash
# Enable filtering / faceting
curl -X PUT 'http://localhost:7700/indexes/movies/settings/filterable-attributes' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '["genres", "release_year", "rating", "director"]'

# Enable sorting
curl -X PUT 'http://localhost:7700/indexes/movies/settings/sortable-attributes' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '["release_year", "rating"]'
```

### Filtering

Pass a **filter expression** in the `filter` parameter to restrict the result set. Filters run
before relevancy ranking, so they only narrow which documents are considered.

```bash
curl -X POST 'http://localhost:7700/indexes/movies/search' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "q": "adventure",
    "filter": "release_year > 2010 AND rating >= 7"
  }'
```

**Supported operators:**

| Operator                       | Example                                          |
|--------------------------------|--------------------------------------------------|
| Equality / inequality          | `genres = Action`, `status != draft`             |
| Comparison                     | `rating > 8`, `release_year <= 2000`             |
| Range                          | `rating 7 TO 9`                                   |
| Membership                     | `genres IN [Action, Drama]`                       |
| Existence                      | `director EXISTS`, `subtitle IS NULL`            |
| Emptiness                      | `tags IS EMPTY`                                   |
| Boolean logic                  | `AND`, `OR`, `NOT`                                |
| Grouping                       | `(genres = Action OR genres = Drama) AND rating > 7` |
| Geo (with `_geo`)              | `_geoRadius(48.85, 2.35, 5000)`                   |

Filters can also be expressed as a **nested array**, where the outer array is AND and inner arrays
are OR:

```json
{
  "q": "",
  "filter": [["genres = Action", "genres = Drama"], "rating > 7"]
}
```

This means `(genres = Action OR genres = Drama) AND rating > 7`.

### Faceting

**Facets** are filterable attributes for which Meilisearch also returns a **distribution** — the
count of matching documents per value. They power the "filter sidebar" with counts in ecommerce UIs.
Request them via the `facets` parameter:

```bash
curl -X POST 'http://localhost:7700/indexes/movies/search' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "q": "",
    "facets": ["genres", "release_year"]
  }'
```

The response includes a `facetDistribution` (counts) and `facetStats` (min/max for numeric facets):

```json
{
  "hits": [ ... ],
  "facetDistribution": {
    "genres": { "Action": 273, "Drama": 412, "Comedy": 189 },
    "release_year": { "2019": 42, "2020": 38 }
  },
  "facetStats": {
    "release_year": { "min": 1921, "max": 2026 }
  }
}
```

Combine facets with filters to build interactive navigation: when a user clicks a facet value, add
it to `filter` and re-run the search to update both hits and remaining counts.

### Faceting Settings & Sort Order

You can configure how facet values are returned (e.g. sorted by count or alphabetically) via the
`faceting` setting:

```bash
curl -X PATCH 'http://localhost:7700/indexes/movies/settings/faceting' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "maxValuesPerFacet": 100,
    "sortFacetValuesBy": { "*": "count", "genres": "alpha" }
  }'
```

### Sorting

Pass an array of `field:asc` / `field:desc` directives in the `sort` parameter. Sorting interacts
with the `sort` ranking rule — its **position** in `rankingRules` decides whether sorting overrides
or defers to text relevancy.

```bash
curl -X POST 'http://localhost:7700/indexes/movies/search' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "q": "war",
    "sort": ["rating:desc", "release_year:asc"]
  }'
```

### Geosearch

For location data, store a `_geo` field with `lat`/`lng`, add `_geo` to `sortableAttributes`
(for `_geoPoint` sort) and use it in filters:

```json
{ "id": 1, "name": "Cafe", "_geo": { "lat": 48.8566, "lng": 2.3522 } }
```

```bash
curl -X POST 'http://localhost:7700/indexes/restaurants/search' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "q": "pizza",
    "filter": "_geoRadius(48.8566, 2.3522, 2000)",
    "sort": ["_geoPoint(48.8566, 2.3522):asc"]
  }'
```

### SDK Example (Python)

```python
results = client.index('movies').search('', {
    'filter': 'release_year > 2010 AND rating >= 7',
    'facets': ['genres'],
    'sort': ['rating:desc'],
})
print(results['facetDistribution'])
```

### Key Takeaways

- Declare **`filterableAttributes`** (for filtering/faceting) and **`sortableAttributes`** (for
  sorting) before use — changing them reindexes.
- **Filters** narrow the candidate set with a rich expression language (comparison, ranges, `IN`,
  `EXISTS`, boolean logic, geo).
- **Facets** return a `facetDistribution` of counts per value — ideal for guided navigation.
- **Sorting** uses `field:asc`/`field:desc`; its effect depends on the **`sort` ranking rule's**
  position in `rankingRules`.
- **Geosearch** uses the special `_geo` field with `_geoRadius`, `_geoBoundingBox`, and `_geoPoint`.
