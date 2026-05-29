# TigerGraph
## 6. The GSQL Query Language

**GSQL** is TigerGraph's query language. It blends familiar **SQL-like syntax** (`SELECT ... FROM ... WHERE`) with **graph traversal** semantics and is **Turing-complete**, supporting variables, control flow, procedures, and parallel accumulators. Queries are typically **compiled and installed** as REST endpoints.

### Query Structure

```sql
CREATE QUERY queryName(<parameters>) FOR GRAPH GraphName
  RETURNS (<type>)            # optional
  SYNTAX v3 {                 # syntax version (v3 is current default)
    <declarations>
    <statements>
    PRINT ...;
}
```

After definition, install and run:

```sql
INSTALL QUERY queryName       # compile to C++ endpoint
RUN QUERY queryName(args)     # execute
```

Use `INTERPRET QUERY` for ad-hoc execution without installing.

### The SELECT Statement and Vertex Sets

GSQL operates on **vertex sets**. A `SELECT` block traverses from a source set across edges to a target set. The result of a `SELECT` is itself a vertex set, which can feed the next `SELECT` (chaining hops).

```sql
CREATE QUERY neighbors(VERTEX<Person> seed) FOR GRAPH Social {
  Start = {seed};                          # a single-vertex seed set

  Friends =
    SELECT t
    FROM   Start:s -(Friendship:e)- Person:t
    WHERE  t.age >= 18;                     # filter on target attributes

  PRINT Friends;
}
```

Pattern syntax `Start:s -(Friendship:e)- Person:t`:

- `Start:s` binds source vertices to alias `s`,
- `-(Friendship:e)-` traverses the edge type (alias `e`); use `-( :e )->` for directed-out and `<-( :e )-` for directed-in,
- `Person:t` binds target vertices to alias `t`.

### The FROM, WHERE, ACCUM, POST-ACCUM Clauses

A `SELECT` block can contain these clauses in order:

| Clause | Runs | Purpose |
|--------|------|---------|
| `FROM` | — | Defines the traversal pattern. |
| `WHERE` | per match | Filters edges/vertices. |
| `ACCUM` | once per matched edge, **in parallel** | Aggregate into accumulators. |
| `POST-ACCUM` | once per vertex, after ACCUM | Finalize per-vertex computation. |
| `HAVING` | per vertex | Filter the output set. |
| `ORDER BY` / `LIMIT` | — | Sort and truncate output. |

```sql
CREATE QUERY topFriends(INT k) FOR GRAPH Social {
  SumAccum<INT> @degree;

  Result =
    SELECT s
    FROM   Person:s -(Friendship:e)- Person:t
    ACCUM  s.@degree += 1                 # parallel count over all edges
    POST-ACCUM s.@degree = s.@degree      # (per-vertex finalize)
    HAVING s.@degree > 0
    ORDER BY s.@degree DESC
    LIMIT  k;

  PRINT Result;
}
```

### Multi-Hop Traversal

Chain `SELECT` blocks to walk further; each hop's output feeds the next:

```sql
CREATE QUERY twoHop(VERTEX<Person> seed) FOR GRAPH Social {
  Start = {seed};

  Hop1 = SELECT t FROM Start:s  -(Friendship)- Person:t;
  Hop2 = SELECT t FROM Hop1:s   -(Friendship)- Person:t
         WHERE t != seed;        # exclude the origin

  PRINT Hop2;
}
```

Multiple edge types can be traversed in one pattern using `(Friendship | Knows)`.

### Control Flow

GSQL supports imperative constructs for iterative algorithms:

```sql
CREATE QUERY bfsLevels(VERTEX<Person> seed, INT maxDepth) FOR GRAPH Social {
  OrAccum  @visited;
  SumAccum<INT> @@level = 0;

  Frontier = {seed};
  WHILE Frontier.size() > 0 AND @@level < maxDepth DO
    @@level += 1;
    Frontier =
      SELECT t
      FROM   Frontier:s -(Friendship)- Person:t
      WHERE  t.@visited == FALSE
      ACCUM  t.@visited += TRUE;
  END;

  PRINT @@level;
}
```

Available constructs: `IF / ELSE IF / ELSE`, `WHILE ... DO ... END`, `FOREACH x IN set DO ... END`, `CASE`, plus `CONTINUE` and `BREAK`.

### Parameters and Data Types

Query parameters can be primitives, `VERTEX`, `VERTEX<Type>`, `EDGE`, `SET<...>`, `BAG<...>`, or `DATETIME`:

```sql
CREATE QUERY search(SET<STRING> ids, DOUBLE minAmt, DATETIME since) FOR GRAPH G { ... }
```

### Updating Data Within Queries

GSQL queries can mutate the graph (DML):

```sql
CREATE QUERY flagHighRisk(DOUBLE threshold) FOR GRAPH FinancialNetwork {
  Targets =
    SELECT a
    FROM   Account:a
    WHERE  a.balance > threshold
    POST-ACCUM a.status = "review";     # write attribute back

  INSERT INTO Transfer VALUES ("audit", a.acct_no, 0, now());  # insert edges
  PRINT Targets.size();
}
```

### Output with PRINT and RETURN

```sql
PRINT Result;                          # JSON output
PRINT Result[Result.name, Result.age]; # project specific attributes
PRINT @@globalAccum AS summary;        # named output
RETURN @@count;                        # for RETURNS queries / subqueries
```

### Subqueries

A query that `RETURNS` a value can be called from another query, enabling modular composition:

```sql
CREATE QUERY degreeOf(VERTEX<Person> v) FOR GRAPH Social RETURNS (INT) {
  SumAccum<INT> @@d = 0;
  X = SELECT s FROM {v}:s -(Friendship)- :t ACCUM @@d += 1;
  RETURN @@d;
}
```

### Running and Reusing Queries

```sql
INSTALL QUERY ALL                      # install every uninstalled query
SHOW QUERY topFriends                  # display source
RUN QUERY topFriends(10)               # execute
DROP QUERY topFriends                  # remove
```

Installed queries are callable over REST: `GET /restpp/query/{graph}/topFriends?k=10`.

### Key Takeaways

- GSQL is a **Turing-complete, SQL-like** language operating on **vertex sets**; `SELECT` blocks traverse a `FROM` pattern and return new vertex sets that **chain** into multi-hop queries.
- Clause order is **FROM -> WHERE -> ACCUM (parallel) -> POST-ACCUM -> HAVING -> ORDER BY/LIMIT**.
- Imperative control flow (`WHILE`, `FOREACH`, `IF`, `CASE`) enables iterative algorithms like BFS and PageRank directly in-query.
- Queries can **read and write** the graph (attribute updates, `INSERT`), and `RETURNS` queries act as reusable **subqueries**.
- Queries are usually **compiled with INSTALL** into REST endpoints (`INTERPRET` for ad-hoc), making them callable from applications.
