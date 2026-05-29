# Vespa
## 6. Schemas And Document Types

A **schema** (`.sd` file) is the central data model in Vespa. It defines a **document type** — the fields documents carry — together with how those fields are processed, indexed, and ranked. One schema file maps to one document type, lives in `schemas/`, and is referenced from `services.xml`.

### Anatomy Of A Schema

```
schema product {

    document product {
        field id type string {
            indexing: summary | attribute
        }
        field title type string {
            indexing: summary | index
            index: enable-bm25
        }
        field price type float {
            indexing: summary | attribute
        }
    }

    # Synthetic fields computed at index time (outside document {})
    field title_fuzzy type string {
        indexing: input title | normalize | attribute
        match { gram gram-size: 3 }
    }

    fieldset default {
        fields: title
    }

    rank-profile default {
        first-phase { expression: bm25(title) }
    }
}
```

Three structural levels matter:

1. **`document { ... }`** — the persisted fields the feed writes.
2. **Schema-level `field`** — *synthetic* fields derived from document fields at indexing time (not fed directly).
3. **`rank-profile`, `fieldset`, `document-summary`** — query-time configuration.

### Document Type vs. Schema

The `document` block names the document type. Its fields are what the **Document API** reads and writes. Each document is identified by a **document ID** of the form:

```
id:<namespace>:<doctype>::<user-specified-id>
# example:
id:shop:product::sku-12345
```

### Field Sets

A **fieldset** groups fields so a query can search several at once with a single term. The reserved `default` fieldset is what `userQuery()` searches by default.

```
fieldset default {
    fields: title, description, brand
}
```

### Inheritance

Schemas and documents can inherit, promoting reuse across related types:

```
schema base {
    document base {
        field created type long { indexing: attribute }
    }
}

schema article inherits base {
    document article inherits base {
        field body type string { indexing: index }
    }
}
```

Rank profiles also inherit (`rank-profile child inherits parent`), letting you layer ranking variants on a shared core.

### Document Summaries

A **document-summary** controls which fields are returned and how. The implicit `default` summary returns all `summary` fields; you can define lighter summaries for performance.

```
document-summary minimal {
    summary id {}
    summary title {}
}
```

Request it with `summary=minimal` in a query.

### Multiple Document Types In One Content Cluster

A content cluster can host several document types simultaneously:

```xml
<documents>
  <document type="product" mode="index"/>
  <document type="review"  mode="index"/>
</documents>
```

Queries can target one type (`from product`), several (`from product, review`), or all sources via `sources *`.

### Structured And Collection Fields

Schemas support compound and collection types:

```
struct address {
    field street type string {}
    field zip type string {}
}

field addresses type array<address> {
    indexing: summary
    struct-field zip { indexing: attribute }
}

field tags type array<string> { indexing: attribute }
field counts type map<string, int> { indexing: summary }
```

`array`, `weightedset`, and `map` enable multivalue fields; `struct` defines nested records whose sub-fields can be individually indexed.

### Importing Fields (Parent/Child)

Vespa supports a global document join via `reference` and `import field`, letting child documents read parent attributes for ranking and matching without denormalization.

```
field brand_ref type reference<brand> { indexing: attribute }
import field brand_ref.name as brand_name {}
```

### Key Takeaways

- A `.sd` schema defines **one document type** plus its indexing, matching, and ranking config.
- Distinguish **document fields** (fed) from **schema-level synthetic fields** (derived at index time).
- **Field sets** group fields for multi-field matching; `default` backs `userQuery()`.
- Schemas, documents, and rank profiles all support **inheritance**; collections, structs, and references model rich data.

### References

- Schemas: https://docs.vespa.ai/en/basics/schemas.html
- Schema reference: https://docs.vespa.ai/en/reference/schemas/schemas.html
- Document IDs: https://docs.vespa.ai/en/schemas/documents.html
