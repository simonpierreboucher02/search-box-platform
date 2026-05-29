# Typesense
## 4. Collections & Schema

A **collection** is the core container in Typesense — comparable to a table in a relational database. Before indexing documents you define a **schema**: the fields, their data types, and how each participates in search, faceting, and sorting.

### Creating a Collection

```bash
curl http://localhost:8108/collections \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X POST -H 'Content-Type: application/json' \
  -d '{
    "name": "companies",
    "fields": [
      {"name": "company_name",  "type": "string"},
      {"name": "num_employees", "type": "int32"},
      {"name": "country",       "type": "string",  "facet": true},
      {"name": "tags",          "type": "string[]", "facet": true},
      {"name": "location",      "type": "geopoint"},
      {"name": "is_active",     "type": "bool"}
    ],
    "default_sorting_field": "num_employees"
  }'
```

`default_sorting_field` must reference a numeric (or `bool`) field; it is the implicit tie-breaker for ranking and enables sorting without specifying `sort_by`.

### Field Types

| Type | Description |
|------|-------------|
| `string` | Text (indexed for full-text search) |
| `string[]` | Array of strings |
| `int32` / `int64` | Integers (use `int64` for values > 2³¹) |
| `float` | Floating point numbers |
| `bool` | Boolean |
| `geopoint` | `[lat, lng]` for geo filtering/sorting |
| `geopoint[]` | Multiple geo points per document |
| `object` / `object[]` | Nested JSON objects (requires `enable_nested_fields`) |
| `string*` | Auto-detect string-or-string[] |
| `image` | Image field for image embedding models |
| `auto` | Auto-detect type at index time |

Each scalar type has a corresponding array variant (`int32[]`, `float[]`, `bool[]`).

### Field Attributes

```json
{
  "name": "description",
  "type": "string",
  "facet": false,
  "optional": true,
  "index": true,
  "sort": false,
  "infix": false,
  "stem": true,
  "locale": "en"
}
```

| Attribute | Default | Meaning |
|-----------|---------|---------|
| `facet` | `false` | Enable faceted aggregation on this field |
| `optional` | `false` | Allow documents to omit this field |
| `index` | `true` | Include in the search index (set `false` to store-only) |
| `sort` | depends | Make field sortable (`string` fields need it explicitly) |
| `infix` | `false` | Enable mid-string (infix) matching |
| `stem` | `false` | Apply language stemming (e.g. "running" → "run") |
| `locale` | `""` | Language hint for tokenization (e.g. `ja`, `zh`, `th`) |
| `truncate` | — | (v30+) cap indexed token count for very long strings |

### Schema Modes

**1. Explicit schema (strict):** list every field; documents are validated and rejected if types mismatch. Best for predictable data.

**2. Auto schema:** detect all fields automatically using a wildcard field.

```json
{
  "name": "logs",
  "fields": [{"name": ".*", "type": "auto"}]
}
```

**3. Partial / hybrid schema:** define important fields explicitly and let the rest be detected, optionally restricting which auto fields get indexed.

```json
{
  "name": "products",
  "fields": [
    {"name": "title", "type": "string"},
    {"name": "price", "type": "float", "facet": true},
    {"name": ".*",     "type": "auto"}
  ]
}
```

You can target patterns, e.g. `{"name": "specs_.*", "type": "string", "facet": true}` to facet every field beginning with `specs_`.

### Nested Objects

Enable `enable_nested_fields` at the collection level to index `object` / `object[]` fields, then address sub-fields with dot notation.

```json
{
  "name": "orders",
  "enable_nested_fields": true,
  "fields": [
    {"name": "customer",       "type": "object"},
    {"name": "customer.name",  "type": "string"},
    {"name": "customer.tier",  "type": "string", "facet": true}
  ]
}
```

### Modifying a Schema (Add / Drop Fields)

Schemas are evolvable. Use `PATCH` to add or drop fields on a live collection without recreating it.

```bash
curl http://localhost:8108/collections/companies \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X PATCH -H 'Content-Type: application/json' \
  -d '{
    "fields": [
      {"name": "industry", "type": "string", "facet": true},
      {"name": "country",  "drop": true}
    ]
  }'
```

Adding a field re-indexes existing documents for that field; dropping removes it from the index. To change a field's type, drop it then re-add it with the new type.

### Inspecting & Deleting Collections

```bash
# List all collections
curl http://localhost:8108/collections \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"

# Retrieve one collection (schema + num_documents)
curl http://localhost:8108/collections/companies \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"

# Delete a collection
curl http://localhost:8108/collections/companies \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" -X DELETE
```

### Collection Aliases

Aliases let you swap the underlying collection behind a stable name — ideal for **zero-downtime reindexing**: build `companies_v2`, then repoint the alias.

```bash
curl http://localhost:8108/aliases/companies \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X PUT -H 'Content-Type: application/json' \
  -d '{"collection_name": "companies_v2"}'
```

Applications query the alias `companies`; the swap is atomic.

### SDK Example (JavaScript)

```javascript
await client.collections().create({
  name: 'companies',
  fields: [
    { name: 'company_name',  type: 'string' },
    { name: 'num_employees', type: 'int32'  },
    { name: 'country',       type: 'string', facet: true },
  ],
  default_sorting_field: 'num_employees',
});
```

### Key Takeaways

- A **collection** is defined by a **schema** of typed fields; `default_sorting_field` must be numeric/bool.
- Field attributes — `facet`, `optional`, `index`, `sort`, `infix`, `stem`, `locale`, `truncate` — control behavior per field.
- Use **explicit**, **auto** (`.*` / `auto`), or **hybrid** schemas; nested objects need `enable_nested_fields`.
- Evolve schemas live with `PATCH` to add/drop fields; change a type by drop-then-re-add.
- Use **collection aliases** for atomic, zero-downtime reindexing.
