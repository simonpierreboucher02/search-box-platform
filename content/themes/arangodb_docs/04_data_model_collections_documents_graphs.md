# ArangoDB
## 4. Data Model: Collections, Documents, Key-Value, and Graphs

This chapter covers how ArangoDB structures data across its three models. Everything is stored as **JSON documents**; the differences lie in collection types, the special system attributes, and how relationships are expressed.

### Databases and Collections

A **database** is an isolated namespace containing collections, indexes, graphs, and Foxx services. The built-in `_system` database is used for administration; create your own databases for applications.

Two collection types exist:

- **Document collection** — stores ordinary JSON documents.
- **Edge collection** — stores documents that additionally carry `_from` and `_to`, representing graph edges.

```js
// arangosh
db._create("authors");                     // document collection
db._create("books");                       // document collection
db._createEdgeCollection("wrote");         // edge collection
```

### Documents and System Attributes

Every document automatically gets three system attributes:

| Attribute | Meaning |
|-----------|---------|
| `_key` | Unique identifier within the collection. User-supplied or auto-generated. Immutable. |
| `_id` | Global identifier `collection/_key`. |
| `_rev` | Revision token; changes on every update. Used for optimistic locking. |

```json
{
  "_key": "tolkien",
  "_id": "authors/tolkien",
  "_rev": "_g8a1xY2---",
  "name": "J.R.R. Tolkien",
  "born": 1892,
  "genres": ["fantasy"]
}
```

`_key` must match the allowed pattern (letters, digits, and `_ - : . @ ( ) + , = ; $ ! * ' %`), be 1–254 bytes, and is case-sensitive.

### CRUD Operations

Both the JavaScript collection API and AQL can manipulate documents.

```js
// JavaScript API
db.authors.save({ _key: "tolkien", name: "J.R.R. Tolkien", born: 1892 });
db.authors.document("tolkien");
db.authors.update("tolkien", { died: 1973 });
db.authors.replace("tolkien", { name: "John Ronald Reuel Tolkien" });
db.authors.remove("tolkien");
```

```aql
-- AQL equivalents
INSERT { _key: "tolkien", name: "J.R.R. Tolkien", born: 1892 } INTO authors
UPDATE "tolkien" WITH { died: 1973 } IN authors
REPLACE "tolkien" WITH { name: "John Tolkien" } IN authors
REMOVE "tolkien" IN authors
```

### Optimistic Concurrency with `_rev`

To prevent lost updates, pass the expected `_rev`. The write fails if another process changed the document:

```aql
UPDATE { _key: "tolkien", _rev: "_g8a1xY2---" }
  WITH { born: 1892 } IN authors
  OPTIONS { ignoreRevs: false }
```

### The Key-Value Model

Key-value usage is just primary-key access. Every collection has a **primary index** on `_key`, giving constant-time lookups:

```aql
// Direct fetch by key — the simplest, fastest access
RETURN DOCUMENT("authors/tolkien")

// Multiple keys at once
RETURN DOCUMENT("authors", ["tolkien", "lewis"])
```

For cache-style data you can add a **TTL index** so documents expire automatically (covered in chapter 8).

### Nested Documents and Schema Flexibility

Documents are schemaless by default — different documents in a collection may have different fields. Nested objects and arrays are first-class:

```json
{
  "_key": "book1",
  "title": "The Hobbit",
  "published": 1937,
  "author": { "name": "Tolkien", "ref": "authors/tolkien" },
  "editions": [
    { "year": 1937, "publisher": "Allen & Unwin" },
    { "year": 1951, "publisher": "Allen & Unwin", "revised": true }
  ]
}
```

### Optional Schema Validation

When you want structure, attach a **JSON Schema** to a collection. Documents that violate it are rejected:

```js
db._create("users", {
  schema: {
    rule: {
      type: "object",
      properties: {
        name: { type: "string" },
        age:  { type: "number", minimum: 0 }
      },
      required: ["name"],
      additionalProperties: true
    },
    level: "strict",                 // strict | moderate | none
    message: "Document failed validation"
  }
});
```

### The Graph Model

A graph is composed of **vertex collections** (ordinary documents) and **edge collections**. An edge must set `_from` and `_to` to vertex `_id` values:

```aql
// Create an edge linking an author to a book
INSERT {
  _from: "authors/tolkien",
  _to:   "books/book1",
  role:  "author"
} INTO wrote
```

ArangoDB automatically maintains an **edge index** on `_from` and `_to`, so both directions traverse efficiently. Traversal direction is one of:

- **`OUTBOUND`** — follow edges from `_from` to `_to`.
- **`INBOUND`** — follow edges from `_to` to `_from`.
- **`ANY`** — both directions.

```aql
// All books written by Tolkien (outbound from the author vertex)
FOR book IN 1..1 OUTBOUND "authors/tolkien" wrote
  RETURN book.title
```

### Anonymous vs. Named Graphs

You can traverse over raw edge collections (an **anonymous graph**, shown above) or define a **named graph** that records which vertex and edge collections belong together and enforces edge consistency:

```js
const graph = require("@arangodb/general-graph");
graph._create("library", [
  graph._relation("wrote", ["authors"], ["books"])
]);
```

Named graphs (and the Enterprise SmartGraphs/EnterpriseGraphs) are covered in chapter 6.

### Data Types in AQL

AQL/JSON values are: **null**, **boolean**, **number** (64-bit), **string** (UTF-8), **array**, and **object**. There is no separate date type — dates are stored as ISO-8601 strings or numeric timestamps and manipulated with the `DATE_*` functions.

### Key Takeaways

- All data is **JSON**; collections are either **document** or **edge** collections.
- Documents carry `_key`, `_id`, and `_rev`; use `_rev` for **optimistic concurrency**.
- **Key-value** access is primary-key lookup via `DOCUMENT()`; collections are schemaless but support optional **JSON Schema validation**.
- Graphs use **edge collections** with `_from`/`_to`; the automatic **edge index** makes `OUTBOUND`/`INBOUND`/`ANY` traversals fast.
- Use **named graphs** when you want managed vertex/edge relationships and consistency.
