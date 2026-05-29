# Memgraph
## 5. Cypher Query Language

Cypher is Memgraph's declarative query language. You describe **what** pattern you want; the cost-based planner decides **how** to fetch it. This chapter covers the core read and write clauses, filtering, aggregation, path patterns, and subqueries.

### Reading: MATCH, WHERE, RETURN

`MATCH` finds patterns, `WHERE` filters, `RETURN` projects results.

```cypher
MATCH (p:Person)-[:LIVES_IN]->(c:City)
WHERE c.name = 'Paris' AND p.age > 30
RETURN p.name AS name, p.age AS age
ORDER BY age DESC
LIMIT 10;
```

`ORDER BY`, `SKIP`, and `LIMIT` control ordering and pagination. `DISTINCT` removes duplicate rows: `RETURN DISTINCT c.name`.

### Inline Filtering

You can filter directly inside the pattern, which the planner exploits for efficient traversal:

```cypher
MATCH (p:Person {age: 30})-[r:KNOWS]->(f:Person)
WHERE r.since > date('2020-01-01')
RETURN p.name, f.name;
```

### Writing: CREATE, SET, DELETE, REMOVE

```cypher
// Create
CREATE (a:Account {iban: 'A1', balance: 100});

// Update properties
MATCH (a:Account {iban: 'A1'})
SET a.balance = a.balance + 50, a.updated = timestamp();

// Add / remove a label
MATCH (a:Account {iban: 'A1'}) SET a:Frozen;
MATCH (a:Account {iban: 'A1'}) REMOVE a:Frozen;

// Remove a property
MATCH (a:Account {iban: 'A1'}) REMOVE a.updated;

// Delete a relationship, or a node with its relationships
MATCH (a:Account {iban: 'A1'})-[r:OWNS]->() DELETE r;
MATCH (a:Account {iban: 'A1'}) DETACH DELETE a;
```

`DETACH DELETE` removes a node together with all its relationships; a plain `DELETE` on a node still connected to relationships will error.

### MERGE: Match-or-Create

`MERGE` guarantees a pattern exists, with optional branches:

```cypher
MERGE (u:User {id: 42})
  ON CREATE SET u.created = timestamp()
  ON MATCH  SET u.seen = timestamp()
MERGE (u)-[r:VISITED]->(s:Site {url: 'memgraph.com'})
  ON CREATE SET r.count = 1
  ON MATCH  SET r.count = r.count + 1;
```

### Chaining with WITH

`WITH` passes results between query parts, enabling aggregation mid-query, filtering on aggregates, and pipelining. Each `MATCH`, `MERGE`, `WITH`, and `UNWIND` begins a new logical query part.

```cypher
MATCH (u:User)-[:PURCHASED]->(p:Product)
WITH u, count(p) AS purchases
WHERE purchases >= 5
RETURN u.name, purchases
ORDER BY purchases DESC;
```

### Aggregation

Aggregations group implicitly by the non-aggregated return values:

```cypher
MATCH (u:User)-[:PURCHASED]->(p:Product)
RETURN u.name AS user,
       count(p)        AS items,
       sum(p.price)    AS spent,
       avg(p.price)    AS avg_price,
       collect(p.title) AS titles;
```

Common aggregates: `count`, `sum`, `avg`, `min`, `max`, `collect`, `stdev`.

### UNWIND: Lists to Rows

`UNWIND` expands a list into individual rows — ideal for batch creation and for turning ranges into rows (often faster than `IN`):

```cypher
UNWIND [{id: 1, name: 'Ada'}, {id: 2, name: 'Bob'}] AS row
CREATE (:User {id: row.id, name: row.name});

// Range expansion
UNWIND range(1, 5) AS n
MATCH (u:User {id: n}) RETURN u.name;
```

### Path Patterns and Variable-Length Traversal

```cypher
// Fixed two hops
MATCH (a:User)-[:FOLLOWS]->()-[:FOLLOWS]->(b:User)
RETURN a.name, b.name;

// Variable length: 1 to 4 hops
MATCH path = (a:User {id: 1})-[:FOLLOWS*1..4]->(b:User)
RETURN b.name, length(path) AS hops;
```

Memgraph also supports dedicated path algorithms in the planner: **BFS**, **weighted shortest path (WSP)**, and **all shortest paths**:

```cypher
// Breadth-first search up to 5 hops
MATCH path = (a:City {name: 'A'})-[:ROAD *BFS ..5]-(b:City {name: 'B'})
RETURN path;

// Weighted shortest path by edge property 'km'
MATCH path = (a:City {name: 'A'})
             -[:ROAD *WSHORTEST (e, n | e.km)]-(b:City {name: 'B'})
RETURN path;
```

### Conditional Expressions and Functions

```cypher
MATCH (a:Account)
RETURN a.iban,
       CASE WHEN a.balance < 0 THEN 'overdrawn' ELSE 'ok' END AS status,
       coalesce(a.nickname, a.iban) AS label,
       toUpper(a.iban) AS upper;
```

Useful built-ins: `id()`, `labels()`, `type()`, `properties()`, `keys()`, `size()`, `toInteger()`, `toFloat()`, `toString()`, `startNode()`, `endNode()`, string functions, list functions, and math functions.

### Subqueries with CALL { ... }

A `CALL { ... }` subquery runs once per incoming row; if it returns multiple rows the result is a Cartesian product with the outer row.

```cypher
MATCH (u:User)
CALL {
  WITH u
  MATCH (u)-[:PURCHASED]->(p:Product)
  RETURN sum(p.price) AS spent
}
RETURN u.name, spent;
```

### Calling Procedures (MAGE / custom)

`CALL ... YIELD` invokes query-module procedures (covered fully in chapter 7):

```cypher
CALL pagerank.get() YIELD node, rank
RETURN node.name AS name, rank
ORDER BY rank DESC LIMIT 10;
```

### Inspecting Query Plans

Use `EXPLAIN` to see the plan and `PROFILE` to see operator-level cost and row counts:

```cypher
EXPLAIN MATCH (u:User {id: 1})-[:FOLLOWS]->(f) RETURN f;
PROFILE MATCH (u:User {id: 1})-[:FOLLOWS]->(f) RETURN f;
```

### Parameters

Always parameterize values rather than concatenating strings — this lets Memgraph cache plans and prevents injection:

```cypher
// $userId is supplied by the driver
MATCH (u:User {id: $userId}) RETURN u.name;
```

```python
session.run("MATCH (u:User {id: $userId}) RETURN u.name", userId=42)
```

### Key Takeaways

- Cypher is **declarative**; `MATCH` / `WHERE` / `RETURN` are the read core, with `ORDER BY`, `SKIP`, `LIMIT`, `DISTINCT`.
- Write with `CREATE`, `SET`, `REMOVE`, `DELETE` / `DETACH DELETE`, and upsert with **MERGE** + `ON CREATE` / `ON MATCH`.
- **WITH** pipelines query parts and enables mid-query aggregation; **UNWIND** turns lists/ranges into rows.
- Use **variable-length** patterns and the **BFS / WSHORTEST / ALLSHORTEST** path algorithms for traversals.
- **CALL { }** subqueries run per row; **CALL ... YIELD** invokes MAGE and custom procedures.
- Use **EXPLAIN/PROFILE** to inspect plans and always **parameterize** queries.
