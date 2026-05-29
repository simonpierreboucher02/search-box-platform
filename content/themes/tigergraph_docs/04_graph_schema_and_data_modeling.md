# TigerGraph
## 4. Graph Schema and Data Modeling

TigerGraph is **schema-first**: you define vertex types, edge types, and graphs using GSQL **Data Definition Language (DDL)** before loading data. A well-designed schema is the single biggest factor in query performance and clarity.

### Defining Vertex Types

Use `CREATE VERTEX` to declare a vertex type. Every vertex type needs a **primary identifier** that uniquely identifies each instance.

```sql
CREATE VERTEX Person (
  PRIMARY_ID id STRING,
  name STRING,
  age INT,
  gender STRING DEFAULT "unknown",
  joined DATETIME
)
```

- `PRIMARY_ID id STRING` declares both the unique key and its type.
- Attributes follow with their types and optional `DEFAULT` values.

To use the primary ID as a queryable attribute (so you can filter on it like a normal field), declare it as a **PRIMARY KEY**:

```sql
CREATE VERTEX Account (
  PRIMARY_ID acct_no STRING,
  balance DOUBLE,
  status STRING
) WITH PRIMARY_ID_AS_ATTRIBUTE="true"
```

### Defining Edge Types

Edges connect a `FROM` vertex type to a `TO` vertex type and can be **directed** or **undirected**.

```sql
# Undirected: traversable from either endpoint
CREATE UNDIRECTED EDGE Friendship (FROM Person, TO Person, since DATETIME)

# Directed: flows FROM -> TO only
CREATE DIRECTED EDGE Transfer (
  FROM Account, TO Account,
  amount DOUBLE, ts DATETIME
)
```

A directed edge can declare a **reverse edge** so traversals in the opposite direction are efficient:

```sql
CREATE DIRECTED EDGE Follows (FROM Person, TO Person) WITH REVERSE_EDGE="FollowedBy"
```

#### Multi-Endpoint (Generic) Edges

A single edge type can connect multiple vertex-type pairs:

```sql
CREATE DIRECTED EDGE Linked (
  FROM Person, TO Account |
  FROM Person, TO Person  |
  FROM Account, TO Account
)
```

### Supported Attribute Types

| Category | Types |
|----------|-------|
| Numeric | `INT`, `UINT`, `FLOAT`, `DOUBLE` |
| Text | `STRING`, `STRING COMPRESS` |
| Boolean | `BOOL` |
| Temporal | `DATETIME` |
| Collections | `LIST<type>`, `SET<type>`, `MAP<k,v>` |
| Composite | `TUPLE` (user-defined) |
| Vector | vertex embeddings via `TigerVector` (v4.2+) |

User-defined tuples are declared with `TYPEDEF`:

```sql
TYPEDEF TUPLE <field1 STRING, field2 INT> MyTuple
```

### Creating the Graph

A graph groups the types it contains:

```sql
CREATE GRAPH FinancialNetwork (Person, Account, Friendship, Transfer)
```

Use `CREATE GRAPH G (*)` to include **all** existing vertex and edge types. Switch context with:

```sql
USE GRAPH FinancialNetwork
```

### Modifying an Existing Schema

Schema changes are done inside a **SCHEMA_CHANGE JOB** so they apply atomically:

```sql
CREATE SCHEMA_CHANGE JOB add_fields FOR GRAPH FinancialNetwork {
  ALTER VERTEX Person ADD ATTRIBUTE (risk_score DOUBLE DEFAULT 0.0);
  ADD VERTEX Merchant (PRIMARY_ID m_id STRING, category STRING);
  ADD DIRECTED EDGE PaidTo (FROM Account, TO Merchant, amount DOUBLE);
}
RUN SCHEMA_CHANGE JOB add_fields
```

You can also `DROP` attributes, vertex types, or edge types within a schema-change job.

### Data Modeling Principles

Graph modeling differs from relational normalization. Apply these guidelines:

1. **Model nouns as vertices, verbs as edges.** A `Transaction` may be a vertex (so it can have its own edges) or an edge (if it is purely a relationship). Choose based on whether it needs its own connections.
2. **Promote to a vertex when shared.** If many entities reference the same value (e.g., a shared phone number used for fraud-ring detection), model it as its own vertex so traversals can hub through it.
3. **Avoid super-nodes where possible.** A vertex with millions of edges (a "super-node") can dominate traversal cost. Consider time-bucketing or intermediate vertices.
4. **Use edge attributes for relationship facts.** Properties like `amount`, `timestamp`, or `weight` belong on the edge, not duplicated on vertices.
5. **Add reverse edges for bidirectional access patterns** so directed traversals are efficient both ways.
6. **Denormalize selectively.** Unlike RDBMS, duplicating a frequently filtered attribute onto an edge can save a hop.

### Worked Example: Fraud-Ring Schema

Modeling shared identifiers as vertices is a classic fraud pattern:

```sql
CREATE VERTEX Customer (PRIMARY_ID cust_id STRING, name STRING, signup DATETIME)
CREATE VERTEX Device   (PRIMARY_ID device_id STRING)
CREATE VERTEX IPAddr   (PRIMARY_ID ip STRING)
CREATE VERTEX Phone    (PRIMARY_ID phone STRING)

CREATE UNDIRECTED EDGE Uses_Device (FROM Customer, TO Device)
CREATE UNDIRECTED EDGE Uses_IP     (FROM Customer, TO IPAddr)
CREATE UNDIRECTED EDGE Has_Phone   (FROM Customer, TO Phone)

CREATE GRAPH FraudGraph (*)
```

Two unrelated-looking customers that **share a device, IP, and phone** form a tight cluster, instantly visible to a 2-hop traversal because the shared identifiers are first-class vertices.

### Inspecting the Schema

```sql
USE GRAPH FraudGraph
ls                      # list all types, jobs, and queries in the catalog
SHOW VERTEX Customer    # show definition of a vertex type
SHOW GRAPH FraudGraph   # show the full graph schema
```

### Key Takeaways

- TigerGraph is **schema-first**; use `CREATE VERTEX`, `CREATE EDGE`, and `CREATE GRAPH` DDL before loading.
- Every vertex needs a **PRIMARY_ID**; edges connect `FROM`/`TO` types and may be **directed** (optionally with a **reverse edge**) or **undirected**.
- Rich attribute types include numerics, `STRING COMPRESS`, `DATETIME`, collections (`LIST`/`SET`/`MAP`), user `TUPLE`s, and **vectors**.
- Evolve schemas atomically with **SCHEMA_CHANGE JOB** (`ALTER`, `ADD`, `DROP`).
- Model **nouns as vertices and verbs as edges**, **promote shared values to vertices** (key for fraud detection), watch for **super-nodes**, and use **edge attributes** for relationship facts.
