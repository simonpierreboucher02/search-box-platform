# ArangoDB
## 5. AQL: The ArangoDB Query Language

**AQL** (ArangoDB Query Language) is a declarative, SQL-inspired language designed for JSON and graphs. It supports reading and modifying data, joins, aggregation, subqueries, graph traversals, and full-text/vector search — all in one language across all data models. Keywords are case-insensitive; this chapter uppercases them by convention.

### The Core Pipeline: FOR ... RETURN

Every read query iterates with `FOR` and produces output with `RETURN`:

```aql
FOR doc IN collection
  RETURN doc
```

You compose a query as a pipeline of operations. The main high-level operations are `FOR`, `FILTER`, `SORT`, `LIMIT`, `COLLECT`, `LET`, `RETURN`, and the data-modification operations `INSERT`, `UPDATE`, `REPLACE`, `REMOVE`, `UPSERT`.

### FILTER, SORT, LIMIT

```aql
FOR p IN products
  FILTER p.price >= 10 AND p.category == "books"
  SORT p.price DESC
  LIMIT 5
  RETURN { name: p.name, price: p.price }
```

- Multiple `FILTER` clauses combine with logical **AND**.
- `LIMIT offset, count` supports pagination; `LIMIT 20, 10` skips 20 and returns 10.
- `SORT` accepts multiple keys: `SORT p.category, p.price DESC`.

### LET and Computed Values

`LET` binds an intermediate variable, useful for readability and reuse:

```aql
FOR o IN orders
  LET total = SUM(o.items[*].price)
  FILTER total > 100
  RETURN { order: o._key, total }
```

The `[*]` array expansion projects a field out of every array element.

### Aggregation with COLLECT

`COLLECT` groups rows (analogous to SQL `GROUP BY`) and supports aggregate accumulators:

```aql
FOR o IN orders
  COLLECT region = o.region
  AGGREGATE revenue = SUM(o.total), cnt = LENGTH(o.total)
  SORT revenue DESC
  RETURN { region, revenue, orders: cnt }
```

`COLLECT ... INTO groups` collects the grouped rows; `COLLECT WITH COUNT INTO n` efficiently counts distinct groups.

### Joins

AQL joins by nesting `FOR` loops and filtering on matching keys. The optimizer uses indexes to make these efficient:

```aql
FOR o IN orders
  FOR c IN customers
    FILTER o.customerId == c._key
    RETURN { order: o._key, customer: c.name }
```

When you have a document reference, `DOCUMENT()` is a direct, index-free lookup:

```aql
FOR o IN orders
  RETURN { order: o._key, customer: DOCUMENT("customers", o.customerId).name }
```

### Subqueries

A subquery is a parenthesized query whose result becomes a value:

```aql
FOR c IN customers
  LET recentOrders = (
    FOR o IN orders
      FILTER o.customerId == c._key AND o.year == 2025
      RETURN o.total
  )
  RETURN { customer: c.name, total2025: SUM(recentOrders) }
```

### Data Modification

```aql
-- Insert and capture the new document
INSERT { name: "Widget", price: 9.99 } INTO products RETURN NEW

-- Update many documents matching a filter
FOR p IN products
  FILTER p.category == "clearance"
  UPDATE p WITH { price: p.price * 0.5 } IN products

-- UPSERT: insert if absent, update if present
UPSERT { _key: "alice" }
  INSERT { _key: "alice", visits: 1 }
  UPDATE { visits: OLD.visits + 1 }
  IN users
```

`NEW` and `OLD` pseudo-variables expose the document after/before the write.

### Bind Parameters (Always Use Them)

Never concatenate user input into queries. Use **bind parameters** (`@name` for values, `@@name` for collection names) to prevent injection and enable plan caching:

```js
// arangosh / driver
db._query(
  `FOR p IN @@coll FILTER p.price > @min RETURN p`,
  { "@coll": "products", min: 50 }
);
```

### Common Built-in Functions

| Category | Examples |
|----------|----------|
| String | `CONCAT`, `LOWER`, `SUBSTRING`, `REGEX_TEST`, `SPLIT` |
| Numeric | `ABS`, `FLOOR`, `ROUND`, `RAND` |
| Array | `LENGTH`, `APPEND`, `UNIQUE`, `FLATTEN`, `SLICE` |
| Object | `KEEP`, `UNSET`, `MERGE`, `ATTRIBUTES`, `VALUES` |
| Date | `DATE_NOW`, `DATE_ISO8601`, `DATE_DIFF`, `DATE_ADD` |
| Aggregate | `SUM`, `AVG`, `MIN`, `MAX`, `COUNT_DISTINCT` |
| Document | `DOCUMENT`, `PARSE_IDENTIFIER` |

### Graph Traversal in AQL

The traversal form binds three variables — vertex, edge, and path:

```aql
FOR v, e, p IN 1..3 OUTBOUND "users/alice" friendships
  FILTER v.active == true
  RETURN { person: v.name, hops: LENGTH(p.edges) }
```

`1..3` is the min..max depth. Path-based filters (`p.edges[*]`, `p.vertices[*]`) can prune entire branches during traversal for efficiency. Graph features are detailed in chapter 6.

### Inspecting and Profiling Queries

Use `EXPLAIN` to view the execution plan and which indexes are used; use profiling to see real runtime per node:

```js
db._explain("FOR p IN products FILTER p.price > 50 RETURN p");
db._profileQuery("FOR p IN products FILTER p.price > 50 RETURN p", {});
```

Watch for **full collection scans** (`EnumerateCollectionNode`) where an `IndexNode` is expected — that signals a missing index.

### Transactions

A multi-document AQL query is transactional. For multi-collection logic you can use stream transactions or the JS transaction API:

```js
db._executeTransaction({
  collections: { write: ["accounts"] },
  action: function () {
    const db = require("@arangodb").db;
    db._query(`FOR a IN accounts FILTER a._key=="x" UPDATE a WITH {bal: a.bal-10} IN accounts`);
  }
});
```

### Key Takeaways

- AQL pipelines start with `FOR` and end with `RETURN`; chain `FILTER`, `SORT`, `LIMIT`, `LET`, and `COLLECT`.
- **Joins** are nested `FOR` loops the optimizer accelerates with indexes; `DOCUMENT()` is a direct lookup.
- Use `COLLECT ... AGGREGATE` for grouping, and `UPSERT` with `OLD`/`NEW` for write-or-update logic.
- **Always use bind parameters** (`@value`, `@@collection`) to prevent injection.
- Use `EXPLAIN`/`_profileQuery` to verify indexes are used and avoid full collection scans.
