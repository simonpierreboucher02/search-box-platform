# Typesense
## 6. Searching: Query, Ranking & Typo Tolerance

Search is the heart of Typesense. A query combines a text term (`q`) with one or more searchable fields (`query_by`), then layers on filtering, ranking, typo tolerance, highlighting, and pagination. This chapter covers single and federated (multi) search, the ranking model, and typo-tolerance controls.

### Anatomy of a Search Request

```bash
curl "http://localhost:8108/collections/companies/documents/search\
?q=stork&query_by=company_name&filter_by=num_employees:>100\
&sort_by=num_employees:desc&per_page=10&page=1" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

Note `q=stork` matches "Stark" thanks to typo tolerance.

| Parameter | Purpose |
|-----------|---------|
| `q` | The query string (`*` matches everything) |
| `query_by` | Comma-separated fields to search (required) |
| `query_by_weights` | Relative weight per `query_by` field |
| `filter_by` | Boolean filter expression (Chapter 7) |
| `sort_by` | Sort/tie-break ordering |
| `facet_by` | Fields to compute facet counts for (Chapter 7) |
| `page` / `per_page` | Page-based pagination |
| `offset` / `limit` | Offset-based pagination |
| `include_fields` / `exclude_fields` | Projection of returned fields |
| `highlight_full_fields` | Fields to fully highlight |
| `prefix` | Per-field prefix (search-as-you-type) toggle |

### Multi-Field Search & Weights

`query_by` order matters: earlier fields are weighted more heavily by default. Override with explicit weights.

```bash
curl "http://localhost:8108/collections/companies/documents/search\
?q=acme&query_by=company_name,description,tags&query_by_weights=4,2,1" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

### Federated / Multi-Search

`multi_search` runs several queries (across collections or with different params) in **one HTTP round trip** — ideal for tabbed UIs or querying multiple indexes at once.

```bash
curl "http://localhost:8108/multi_search" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X POST -d '{
    "searches": [
      {"collection": "companies", "q": "acme", "query_by": "company_name"},
      {"collection": "products",  "q": "acme", "query_by": "title,brand"}
    ]
  }'
```

### How Ranking Works

Typesense ranks via a **tie-breaking** sort: it computes a relevance signal, then breaks ties by subsequent criteria you specify in `sort_by`. The default ordering is roughly:

1. **`_text_match`** — the text relevance score (exposed as a special field).
2. **`default_sorting_field`** (or whatever you put next in `sort_by`).

`sort_by` can chain up to three criteria:

```bash
curl "http://localhost:8108/collections/books/documents/search\
?q=harry&query_by=title\
&sort_by=_text_match:desc,average_rating:desc,publication_year:desc" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

### Text-Match Scoring Signals

The `_text_match` score blends several factors, each tunable:

- **Field weights** (`query_by_weights`) — which field matched.
- **Exactness** — exact matches rank above partial/typo matches. Disable with `prioritize_exact_match=false`.
- **Token proximity** — query terms appearing closer together score higher.
- **Word position / order** — matches earlier in the field and in query order rank higher.
- **`text_match_type`** — choose how multi-field scores combine: `max_score` (default) vs `max_weight`.

```bash
# Tune scoring behavior
curl ".../search?q=red+running+shoes&query_by=title\
&prioritize_exact_match=true&prioritize_token_position=true&text_match_type=max_score"
```

### Typo Tolerance

Typesense automatically tolerates typos. Behavior is governed by these parameters:

| Parameter | Default | Meaning |
|-----------|---------|---------|
| `num_typos` | `2` | Max typos allowed per token (0, 1, or 2) |
| `min_len_1typo` | `4` | Min token length before **1** typo is allowed |
| `min_len_2typo` | `7` | Min token length before **2** typos are allowed |
| `typo_tokens_threshold` | `1` | If fewer than N results, search wider for more typos |
| `drop_tokens_threshold` | `1` | If fewer than N results, drop query tokens to find more |

`num_typos` can be set **per field** to match `query_by`. For example, allow typos on a name but not on exact-match fields:

```bash
curl "http://localhost:8108/collections/users/documents/search\
?q=jonh&query_by=name,phone_number,zip_code&num_typos=2,0,0" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

### Token Dropping & Threshold Tuning

When a multi-word query returns too few results, Typesense progressively **drops tokens** (least-hit first) until `drop_tokens_threshold` is met, and **looks for more typos** until `typo_tokens_threshold` is met. Raise these to widen recall, lower them to keep results tight.

### Prefix Search (Search-as-you-type)

Prefix matching is **on by default** for the last query token, enabling instant search. Toggle per field:

```bash
# Prefix on title, exact-only on category
curl ".../search?q=lapt&query_by=title,category&prefix=true,false"
```

### Highlighting & Snippets

```bash
curl "http://localhost:8108/collections/books/documents/search\
?q=harry&query_by=title,description\
&highlight_full_fields=title&highlight_affix_num_tokens=4" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

Each hit returns a `highlight` object with matched terms wrapped in `<mark>` tags (configurable via `highlight_start_tag` / `highlight_end_tag`).

### Reading the Response

```json
{
  "found": 12,
  "out_of": 5000,
  "page": 1,
  "search_time_ms": 3,
  "hits": [
    {
      "document": { "id": "124", "company_name": "Stark Industries" },
      "highlight": { "company_name": { "snippet": "<mark>Stark</mark> Industries" } },
      "text_match": 578730089005...
    }
  ],
  "facet_counts": []
}
```

### SDK Example (JavaScript)

```javascript
const res = await client.collections('books').documents().search({
  q: 'harry',
  query_by: 'title,description',
  query_by_weights: '4,1',
  num_typos: '2,1',
  sort_by: '_text_match:desc,average_rating:desc',
  per_page: 10,
});
```

### Other Useful Features

- **Synonyms** — define equivalent terms (e.g. "sneakers" ↔ "running shoes"); in v30 synonyms are top-level, shareable resources.
- **Curation / Overrides** — pin or hide specific documents for given queries; also top-level in v30, with **dynamic sorting** in override rules.
- **Natural-language queries** — v30 can convert phrases like "a Honda with at least 200 hp" into structured filters.

### Key Takeaways

- A search needs at minimum `q` and `query_by`; order of `query_by` and `query_by_weights` drives relevance.
- Use **`multi_search`** to run multiple/federated queries in one round trip.
- Ranking is **tie-breaking**: `_text_match` first, then your `sort_by` chain (up to three fields).
- Typo tolerance is automatic and tunable via `num_typos`, `min_len_1typo`/`min_len_2typo`, and `*_tokens_threshold` — and can be set **per field**.
- Prefix search powers search-as-you-type; highlighting, synonyms, and curation refine the experience.
