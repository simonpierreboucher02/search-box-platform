# Memgraph
## 6. Indexing and Constraints

Indexes and constraints are the difference between a query that scans the whole graph and one that jumps straight to the data it needs. In Memgraph, **indexes are never created automatically** — not even by constraints — so you must create them explicitly. This chapter covers index types, when to use each, the constraint types, and how to verify they are used.

### Why Indexes Matter

By default a query like `MATCH (p:Person {email: 'x@y.com'})` scans **every** `:Person` node and compares the property. With the right index it goes directly to the matching node. Indexes are backed by **skip lists**, giving fast point lookups and ordered range scans while supporting concurrent reads and writes.

The general rule: index **high-cardinality** properties you filter, match, or `MERGE` on. Low-cardinality properties (e.g. a boolean flag) make poor indexes.

### Index Types

| Index | Created on | Use |
|-------|-----------|-----|
| **Label index** | A label | Speed up `MATCH (n:Label)` and label counts |
| **Label-property index** | Label + one property | Speed up `MATCH (n:Label {prop: ...})` |
| **Composite index** | Label + 2+ properties | Filter on several properties together |
| **Nested index** | Property nested in a map | Index `n.config.region` style paths |
| **Edge-type index** | A relationship type | Speed up relationship scans |
| **Point index** | Spatial point property | Geospatial lookups |
| **Vector index** | Embedding property | Similarity / vector search (node and edge) |

#### Label and Label-Property Indexes

```cypher
CREATE INDEX ON :Person;                 -- label index
CREATE INDEX ON :Person(email);          -- label-property index
CREATE INDEX ON :Account(iban);
```

#### Composite Indexes

An index on a label and two or more properties:

```cypher
CREATE INDEX ON :Person(lastName, firstName);
```

This accelerates queries that filter on both properties together.

#### Nested Indexes

Label-property indexes can target a property nested inside a map property:

```cypher
CREATE INDEX ON :Server(meta.region);
MATCH (s:Server {meta: {region: 'eu'}}) RETURN s;
```

#### Edge-Type Indexes

```cypher
CREATE EDGE INDEX ON :PURCHASED;
CREATE EDGE INDEX ON :PURCHASED(amount);   -- edge-type-property index
```

#### Vector Indexes

Vector indexes power similarity search over embeddings stored as list properties. They can be created on nodes or edges (edge vector search arrived in 3.4), and the 3.x line added a function-based config form:

```cypher
CREATE VECTOR INDEX docEmbeddings
ON :Document(embedding)
WITH CONFIG {"dimension": 768, "capacity": 100000, "metric": "cos"};
```

Query it with the vector search procedure:

```cypher
CALL vector_search.search('docEmbeddings', 5, $queryVector)
YIELD node, similarity
RETURN node.title, similarity ORDER BY similarity DESC;
```

### Inspecting and Dropping Indexes

```cypher
SHOW INDEX INFO;                 -- list all indexes and their sizes
DROP INDEX ON :Person(email);    -- drop a specific index
DROP EDGE INDEX ON :PURCHASED;
```

### Verifying Index Usage

Use `EXPLAIN` / `PROFILE` and look for a `ScanAllByLabelProperty` operator (index used) instead of `ScanAllByLabel` followed by a `Filter` (full label scan):

```cypher
EXPLAIN MATCH (p:Person {email: 'x@y.com'}) RETURN p;
```

You can also force or hint planning with `ANALYZE GRAPH`, which gathers statistics so the cost-based planner picks the most selective index:

```cypher
ANALYZE GRAPH;          -- collect index statistics
ANALYZE GRAPH DELETE STATISTICS;
```

### Constraints

Memgraph supports **uniqueness** and **existence** constraints. Crucially, **creating a constraint does not create an index** — add the matching index yourself if you also query on that property.

#### Uniqueness Constraint

Ensures no two nodes with a label share the same value(s) for one or more properties:

```cypher
CREATE CONSTRAINT ON (u:User) ASSERT u.email IS UNIQUE;

-- Composite uniqueness across multiple properties
CREATE CONSTRAINT ON (p:Product) ASSERT p.sku, p.region IS UNIQUE;
```

Pair it with an index for fast `MERGE`/lookups:

```cypher
CREATE CONSTRAINT ON (u:User) ASSERT u.email IS UNIQUE;
CREATE INDEX ON :User(email);   -- separate, explicit
```

#### Existence Constraint

Requires that a property is present on every node with a given label:

```cypher
CREATE CONSTRAINT ON (u:User) ASSERT EXISTS (u.id);
```

#### Inspecting and Dropping Constraints

```cypher
SHOW CONSTRAINT INFO;
DROP CONSTRAINT ON (u:User) ASSERT u.email IS UNIQUE;
DROP CONSTRAINT ON (u:User) ASSERT EXISTS (u.id);
```

### Indexing Strategy for MERGE and Import

When loading data, create the indexes and constraints **before** large `MERGE`-based ingestion so each `MERGE` is an index lookup instead of a full scan. A typical bootstrap:

```cypher
CREATE CONSTRAINT ON (u:User) ASSERT u.id IS UNIQUE;
CREATE INDEX ON :User(id);
CREATE INDEX ON :Product(sku);
CREATE EDGE INDEX ON :PURCHASED;
ANALYZE GRAPH;
```

### Practical Guidelines

- Index the properties used in **`WHERE` equality**, **pattern key matches**, and **`MERGE` keys**.
- Prefer **high-cardinality** properties; avoid indexing booleans or low-distinct enums.
- Use **composite indexes** when queries consistently filter on the same property set together.
- Run **`ANALYZE GRAPH`** after bulk loads so the planner has fresh statistics.
- Remember **constraints do not imply indexes** — create both when you need uniqueness and fast lookups.

### Key Takeaways

- Memgraph **never auto-creates indexes**, including for constraints — create them explicitly.
- Index types: **label**, **label-property**, **composite**, **nested**, **edge-type**, **point**, and **vector**.
- Back indexes with **skip lists**; index **high-cardinality** properties used in filters and `MERGE` keys.
- Constraints come in two kinds: **uniqueness** (single or composite) and **existence**; they do **not** create indexes.
- Verify usage with **EXPLAIN/PROFILE** and refresh planner statistics with **`ANALYZE GRAPH`**.
- Create constraints and indexes **before bulk import** for fast, idempotent `MERGE`.
