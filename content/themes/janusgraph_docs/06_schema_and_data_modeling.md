# JanusGraph
## 6. Schema and Data Modeling

A JanusGraph schema defines **vertex labels**, **edge labels**, and **property keys**, along with their data types, cardinalities, and multiplicities. Good schema design is the single biggest lever on correctness and performance. This chapter covers the management API, schema constraints, advanced features, and modeling patterns.

### Explicit vs Implicit Schema

JanusGraph can create schema elements **implicitly** on first use (`schema.default=default`) or require them to be defined **explicitly** (`schema.default=none`). Production graphs should use **explicit schema** to prevent typos from creating new labels and to control data types and indexes.

```properties
schema.default=none   # require explicit schema definitions
```

### The Management System

All schema operations go through a `JanusGraphManagement` transaction, separate from data transactions:

```groovy
mgmt = graph.openManagement()
// ... define schema ...
mgmt.commit()        // or mgmt.rollback()
```

### Property Keys

A property key has a **name**, a **data type**, and a **cardinality**.

```groovy
mgmt = graph.openManagement()
name   = mgmt.makePropertyKey('name').dataType(String.class).cardinality(Cardinality.SINGLE).make()
emails = mgmt.makePropertyKey('email').dataType(String.class).cardinality(Cardinality.SET).make()
age    = mgmt.makePropertyKey('age').dataType(Integer.class).make()      // SINGLE is default
born   = mgmt.makePropertyKey('birthDate').dataType(Long.class).make()
loc    = mgmt.makePropertyKey('location').dataType(Geoshape.class).make()
mgmt.commit()
```

**Cardinality** options:

| Cardinality | Meaning                                         |
|-------------|-------------------------------------------------|
| `SINGLE`    | At most one value per key (default)             |
| `LIST`      | Multiple values, duplicates allowed, ordered    |
| `SET`       | Multiple values, no duplicates                  |

Supported data types include `String`, `Character`, `Boolean`, `Byte`, `Short`, `Integer`, `Long`, `Float`, `Double`, `Date`, `Geoshape`, `UUID`, and serializable Java types.

### Vertex Labels

```groovy
mgmt = graph.openManagement()
person  = mgmt.makeVertexLabel('person').make()
company = mgmt.makeVertexLabel('company').make()
// Partitioned label for super-dense / hot vertices (spreads a vertex across partitions)
event   = mgmt.makeVertexLabel('event').partition().make()
// Static label: vertices that are never modified after creation
log      = mgmt.makeVertexLabel('logEntry').setStatic().make()
mgmt.commit()
```

### Edge Labels and Multiplicity

Edge **multiplicity** constrains how many edges of a label may connect vertices.

```groovy
mgmt = graph.openManagement()
knows   = mgmt.makeEdgeLabel('knows').multiplicity(Multiplicity.MULTI).make()
married = mgmt.makeEdgeLabel('marriedTo').multiplicity(Multiplicity.ONE2ONE).make()
worksAt = mgmt.makeEdgeLabel('worksAt').multiplicity(Multiplicity.MANY2ONE).make()
mgmt.commit()
```

| Multiplicity | Constraint                                                        |
|--------------|------------------------------------------------------------------|
| `MULTI`      | No constraint (default); many edges between any pair             |
| `SIMPLE`     | At most one edge of this label between a given pair              |
| `ONE2ONE`    | Each vertex has at most one in and one out edge of this label    |
| `MANY2ONE`   | Each out-vertex has at most one such out-edge                    |
| `ONE2MANY`   | Each in-vertex has at most one such in-edge                      |

### Schema Constraints (Connection and Property Constraints)

Enable explicit constraints to enforce which labels may connect and which properties a label may carry:

```properties
schema.constraints=true
```

```groovy
mgmt = graph.openManagement()
person  = mgmt.getVertexLabel('person')
company = mgmt.getVertexLabel('company')
worksAt = mgmt.getEdgeLabel('worksAt')

// Allowed connection: (person) -worksAt-> (company)
mgmt.addConnection(worksAt, person, company)

// Property constraints: which keys a label may have
mgmt.addProperties(person, mgmt.getPropertyKey('name'), mgmt.getPropertyKey('age'))
mgmt.addProperties(worksAt, mgmt.getPropertyKey('since'))
mgmt.commit()
```

### Inspecting and Evolving Schema

```groovy
mgmt = graph.openManagement()
mgmt.printSchema()                              // dump labels, keys, indexes
mgmt.getPropertyKey('name')

// Rename a label (evolution)
mgmt.changeName(mgmt.getVertexLabel('person'), 'human')
mgmt.commit()
```

JanusGraph 1.1 also supports **defining and initializing schema from JSON**, which is convenient for version-controlled, declarative schema bootstrapping.

### Modeling Patterns and Anti-Patterns

- **Index your entry points.** Every query needs a starting set; back the starting `has()` filter with a composite or mixed index. Unindexed `g.V().has(...)` triggers a **full scan**.
- **Avoid super-nodes** (vertices with millions of edges). Mitigate with `vertex-centric indexes`, edge partitioning (`partition()`), or remodeling.
- **Use vertex-centric indexes** to make traversals over high-degree vertices fast by sorting edges by an edge property:

```groovy
mgmt = graph.openManagement()
knows = mgmt.getEdgeLabel('knows')
since = mgmt.getPropertyKey('since')
mgmt.buildEdgeIndex(knows, 'knowsBySince', Direction.OUT, Order.desc, since)
mgmt.commit()
// Fast: g.V(aliceId).outE('knows').has('since', gt(2015)).inV()
```

- **Prefer many small, typed labels** over a few generic ones plus a `type` property — labels are cheaper to filter and constrain.
- **Model time-series / append-only data** with `setStatic()` labels to avoid lock overhead.

### Forcing Schema Creation Up Front

Define the full schema (keys, labels, indexes, constraints) **before** loading data, ideally in a single management transaction or JSON file, and reindex any indexes added later.

### Key Takeaways

- Schema is defined via **`graph.openManagement()`**: **property keys** (data type + `Cardinality` SINGLE/LIST/SET), **vertex labels**, and **edge labels** (with `Multiplicity`).
- Use **`schema.default=none`** and **`schema.constraints=true`** in production to enforce explicit, well-typed schema and valid connections.
- **Vertex-centric indexes** (`buildEdgeIndex`) keep traversals over **high-degree vertices** fast; **partitioned/static labels** handle super-nodes and append-only data.
- Always **index your query entry points** to avoid full scans, and define schema **before** bulk loading.
- JanusGraph 1.1 supports **JSON-based schema** definition for declarative, version-controlled bootstrapping.
