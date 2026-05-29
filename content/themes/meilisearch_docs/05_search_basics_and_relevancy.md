# Meilisearch
## 5. Search Basics & Relevancy

This chapter covers how to query Meilisearch and, crucially, how it decides which results are most
**relevant** — through its chain of **ranking rules** and its **typo tolerance** system.

### The Search Endpoint

The primary way to search is a `POST` to `/indexes/{index}/search` with a JSON body. The most
important parameter is `q`, the query string.

```bash
curl -X POST 'http://localhost:7700/indexes/movies/search' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{ "q": "wonder woman" }'
```

A `GET` variant exists for convenience, but `POST` is preferred for complex queries.

### Common Search Parameters

| Parameter               | Purpose                                                          |
|-------------------------|------------------------------------------------------------------|
| `q`                     | The query terms                                                  |
| `offset` / `limit`      | Pagination (default `limit` is 20)                              |
| `hitsPerPage` / `page`  | Alternative, finite pagination with exhaustive total counts      |
| `attributesToRetrieve`  | Which fields to return in each hit                               |
| `attributesToSearchOn`  | Restrict the search to specific fields for this query            |
| `attributesToHighlight` | Fields to wrap matches with highlight tags                       |
| `attributesToCrop`      | Fields to crop around the match                                  |
| `filter`                | Filter expression (covered in chapter 6)                        |
| `sort`                  | Custom sort order (covered in chapter 6)                        |
| `facets`                | Request facet distributions (covered in chapter 6)              |
| `matchingStrategy`      | `last` (default), `all`, or `frequency`                          |
| `showRankingScore`      | Include the relevancy score (0..1) of each hit                   |

Example with several parameters:

```bash
curl -X POST 'http://localhost:7700/indexes/movies/search' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "q": "adventure",
    "limit": 5,
    "attributesToRetrieve": ["title", "genres"],
    "attributesToHighlight": ["title"],
    "highlightPreTag": "<em>",
    "highlightPostTag": "</em>",
    "showRankingScore": true
  }'
```

### Highlighting & Cropping

Highlighting wraps matched terms; cropping returns a snippet around the match — both ideal for
search UIs:

```json
{
  "q": "shifu",
  "attributesToCrop": ["overview"],
  "cropLength": 20,
  "attributesToHighlight": ["overview"]
}
```

Highlighted/cropped output appears under each hit's `_formatted` object.

### Ranking Rules: How Relevancy Works

When a query matches many documents, Meilisearch sorts them by applying **ranking rules in order**.
The default rules, from highest to lowest priority, are:

1. **words** — documents containing more of the query terms rank higher.
2. **typo** — fewer typos rank higher.
3. **proximity** — query terms appearing closer together rank higher.
4. **attribute** — matches in more important attributes rank higher.
5. **sort** — applies user-specified `sort` parameters at this stage.
6. **exactness** — exact term matches rank above prefix/typo matches.

The default `rankingRules` setting:

```json
{
  "rankingRules": ["words", "typo", "proximity", "attribute", "sort", "exactness"]
}
```

**Order matters**: the first rule has the most impact; the last has the least. You can reorder,
remove, or add rules. You can also add **custom ranking rules** based on numeric fields using
`fieldName:asc` or `fieldName:desc` to bias results (e.g. boost higher-rated movies):

```bash
curl -X PUT 'http://localhost:7700/indexes/movies/settings/ranking-rules' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '[
    "words", "typo", "proximity", "attribute", "sort", "exactness",
    "rating:desc"
  ]'
```

### Searchable Attributes & Their Order

The `searchableAttributes` setting controls **which fields are searched** and their **relative
importance** (the `attribute` ranking rule uses this order). By default all fields are searchable,
ordered by their first appearance.

```bash
curl -X PUT 'http://localhost:7700/indexes/movies/settings/searchable-attributes' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '["title", "overview", "genres"]'
```

Here a match in `title` outweighs a match in `overview`.

### Typo Tolerance

Meilisearch tolerates misspellings out of the box. The default rules:

- **0 typos** allowed for query words shorter than **5** characters.
- **1 typo** allowed for words **5–8** characters long.
- **2 typos** allowed for words **9+** characters long.

The default `typoTolerance` setting:

```json
{
  "typoTolerance": {
    "enabled": true,
    "minWordSizeForTypos": { "oneTypo": 5, "twoTypos": 9 },
    "disableOnWords": [],
    "disableOnAttributes": []
  }
}
```

You can tune it: disable entirely, disable on specific words (e.g. product codes), or disable on
specific attributes (e.g. SKUs):

```bash
curl -X PATCH 'http://localhost:7700/indexes/products/settings/typo-tolerance' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "enabled": true,
    "minWordSizeForTypos": { "oneTypo": 4, "twoTypos": 8 },
    "disableOnWords": ["zelda"],
    "disableOnAttributes": ["sku"]
  }'
```

### Other Relevancy Settings

- **`stopWords`** — common words ignored during search (e.g. "the", "a"), improving relevance and speed.
- **`synonyms`** — treat sets of words as equivalent (e.g. `"phone": ["smartphone", "mobile"]`).
- **`distinctAttribute`** — collapse near-duplicate results on a field (e.g. one result per `product_id`).
- **`rankingScoreThreshold`** — drop hits below a relevancy score (helps prune weak matches).

```bash
curl -X PUT 'http://localhost:7700/indexes/movies/settings/synonyms' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{ "wolverine": ["logan"], "logan": ["wolverine"] }'
```

### Matching Strategy

`matchingStrategy` controls how all query words must be present:

- **`last`** (default): progressively drops the last words until results are found.
- **`all`**: every query word must appear.
- **`frequency`**: drops the most frequent (least selective) words first.

### SDK Example (JavaScript)

```javascript
const results = await client.index('movies').search('botman', {
  limit: 10,
  attributesToHighlight: ['title'],
  showRankingScore: true,
})
console.log(results.hits)
```

### Key Takeaways

- Search with `POST /indexes/{index}/search`; `q` is the core parameter, with rich options for
  pagination, field selection, highlighting, and cropping.
- **Relevancy is governed by ordered ranking rules**: `words, typo, proximity, attribute, sort,
  exactness` — reorder them and add **custom numeric rules** to tune ranking.
- **Typo tolerance** is on by default (0/1/2 typos by word length) and fully configurable.
- Use **`searchableAttributes`**, **`synonyms`**, **`stopWords`**, and **`distinctAttribute`** to
  shape relevancy precisely.
