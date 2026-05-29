# Memgraph
## 4. Data Modeling

Good graph models make queries short, fast, and intuitive. Memgraph uses the **labeled property graph (LPG)** model: **nodes** carry one or more **labels** and **properties**, **relationships** are **typed and directed** and may also carry properties. This chapter covers how to model entities, when to use a property versus a relationship, and the data types Memgraph supports.

### The Building Blocks

- **Node** — an entity. Written `(:Label {prop: value})`.
- **Label** — a category/tag on a node, e.g. `:Person`, `:Account`. A node may have several.
- **Relationship** — a typed, directed connection, e.g. `[:TRANSFERRED_TO {amount: 100}]`.
- **Property** — a typed key/value on a node or relationship.

```cypher
CREATE (alice:Person:Customer {id: 1, name: 'Alice', age: 34})
CREATE (acct:Account {iban: 'DE89...', balance: 5200.50})
CREATE (alice)-[:OWNS {since: date('2021-06-01')}]->(acct);
```

Here `alice` has two labels (`Person` and `Customer`), the `OWNS` relationship has a `since` property, and direction is encoded by the arrow.

### Property Data Types

Memgraph supports a rich set of property types:

| Type | Example |
|------|---------|
| Boolean | `true`, `false` |
| Integer | `42` |
| Float | `3.14` |
| String | `'hello'` |
| List | `[1, 2, 3]` |
| Map | `{x: 1, y: 2}` |
| Date | `date('2026-05-29')` |
| LocalTime | `localTime('14:30:00')` |
| LocalDateTime | `localDateTime('2026-05-29T14:30:00')` |
| Duration | `duration('P1DT2H')` |
| ZonedDateTime | `datetime('2026-05-29T14:30:00[Europe/Paris]')` |

Lists and maps can be nested, and you can index properties nested inside map properties.

### Modeling Decisions: Property vs. Relationship vs. Node

A core modeling skill is deciding how to represent a fact.

- Use a **property** for an attribute that belongs to a single entity and you rarely query by alone: `name`, `age`, `balance`.
- Use a **relationship** when the connection itself is meaningful and traversed: `(:Person)-[:FRIENDS_WITH]->(:Person)`.
- Promote a value to a **node** when many entities share it and you want to traverse between them. For example, instead of storing `city: 'Paris'` as a property on thousands of people, model `(:Person)-[:LIVES_IN]->(:City {name: 'Paris'})` so you can find everyone in a city without scanning all people.

This "**promote shared values to nodes**" rule turns expensive property scans into cheap relationship traversals.

### Direction and Relationship Types

Relationships are always stored with a direction, but you can query them either way. Choose a single canonical direction and verb-based type names (`FOLLOWS`, `PURCHASED`, `REPORTS_TO`):

```cypher
// Stored direction: employee -> manager
CREATE (e:Employee {name: 'Sam'})-[:REPORTS_TO]->(m:Employee {name: 'Lee'});

// Query ignoring direction with an undirected pattern
MATCH (a:Employee)-[:REPORTS_TO]-(b:Employee)
RETURN a.name, b.name;
```

### A Worked Example: Social + Commerce Graph

```cypher
// People
CREATE (u1:User {id: 1, name: 'Ada',  joined: date('2024-01-10')});
CREATE (u2:User {id: 2, name: 'Bob',  joined: date('2024-03-02')});

// Products and categories (shared values as nodes)
CREATE (p1:Product {sku: 'A100', title: 'Graph Book', price: 39.0});
CREATE (cat:Category {name: 'Books'});
MATCH (p:Product {sku: 'A100'}), (c:Category {name: 'Books'})
CREATE (p)-[:IN_CATEGORY]->(c);

// Relationships with properties
MATCH (u:User {id: 1}), (p:Product {sku: 'A100'})
CREATE (u)-[:PURCHASED {at: localDateTime('2026-05-01T09:00'), qty: 1}]->(p);

// Social edge
MATCH (a:User {id: 1}), (b:User {id: 2})
CREATE (a)-[:FOLLOWS]->(b);
```

A two-hop recommendation: products bought by people you follow.

```cypher
MATCH (me:User {id: 1})-[:FOLLOWS]->(friend)-[:PURCHASED]->(p:Product)
WHERE NOT (me)-[:PURCHASED]->(p)
RETURN p.title, count(*) AS popularity
ORDER BY popularity DESC;
```

### MERGE for Idempotent Modeling

`MERGE` matches an existing pattern or creates it if missing — essential for upserts during ingestion:

```cypher
MERGE (u:User {id: 1})
  ON CREATE SET u.name = 'Ada', u.created = timestamp()
  ON MATCH  SET u.lastSeen = timestamp();
```

Always back the matched property with an **index or unique constraint**, otherwise `MERGE` scans all nodes of that label.

### Schema Flexibility and Optional Schema

Memgraph is **schema-optional**: nodes with the same label need not share the same properties. This flexibility is powerful but should be governed in production by:

- **Unique constraints** for identity keys (covered in chapter 6).
- **Existence constraints** to require mandatory properties.
- A **convention document** for label and relationship-type names.

You can inspect what exists in the graph at any time:

```cypher
SHOW INDEX INFO;
SHOW CONSTRAINT INFO;
MATCH (n) RETURN DISTINCT labels(n) AS labels, count(*) AS cnt ORDER BY cnt DESC;
CALL schema.node_type_properties() YIELD * RETURN *;  // schema introspection
```

### Anti-Patterns to Avoid

- **Supernodes** with millions of relationships create traversal hotspots; consider modeling intermediate nodes or time-bucketing edges. (The 3.x line added concurrent edge writes on supernodes to ease ingestion, but query hotspots can remain.)
- **Storing arrays of foreign keys** as list properties instead of real relationships defeats the purpose of a graph.
- **Generic labels** like `:Entity` for everything remove the ability to use label indexes effectively.

### Key Takeaways

- Memgraph uses the **labeled property graph**: labeled nodes, typed/directed relationships, typed properties.
- **Promote shared values to nodes** so you can traverse instead of scanning properties.
- Use **properties** for entity attributes, **relationships** for meaningful connections, **nodes** for shared/traversable values.
- Choose a **canonical direction** and verb-based relationship types; query undirected when needed.
- Use **MERGE** for idempotent upserts, backed by an index/constraint on the key.
- Memgraph is **schema-optional**; govern it with constraints, naming conventions, and schema introspection.
- Avoid **supernodes**, list-of-foreign-keys, and overly generic labels.
