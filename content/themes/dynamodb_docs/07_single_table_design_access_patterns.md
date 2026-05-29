# DynamoDB
## 7. Single-Table Data Modeling and Access Patterns

Single-table design is the defining discipline of advanced DynamoDB usage. Instead of mirroring a relational schema with one table per entity, you store **multiple entity types in one table** and shape the keys so that every query your application needs is served by a single, efficient `Query` or `GetItem`. This topic shows the methodology and the core patterns.

### Why Single-Table Design

DynamoDB has **no joins**. In a relational world you fetch an order and its line items with a join; in DynamoDB you would otherwise need multiple round trips. Single-table design solves this by **pre-joining** related entities into the same **item collection** (same partition key), so one `Query` returns the parent and all its children together. Benefits:

- Fewer network round trips (lower latency).
- One set of operational concerns (one table to monitor, back up, scale).
- Lower cost — no redundant capacity spread across many tables.

The cost is upfront design complexity. It is worth it when your access patterns are well understood and you need relational-like retrieval at scale.

### The Methodology: Access Patterns First

The cardinal rule: **define every access pattern before you design a single key.** Schema changes after launch are expensive in DynamoDB, so lock the read shape first.

1. List every entity (User, Order, Product, Review...).
2. List every access pattern as a concrete sentence: "Get a user by ID," "List a user's orders newest-first," "Find all reviews for a product."
3. For each access pattern, decide whether it is served by the **base table** or a **GSI**, and write down the exact `Query`/`GetItem` call.
4. Design generic key attributes (`PK`, `SK`) that satisfy all of them.

### Generic Primary Key Attributes

Because many entity types share one table, name the keys generically — `PK` and `SK` — rather than entity-specific names. Encode the entity type and identifier into the values, usually with a `TYPE#id` convention:

```
PK              SK                  Type      ...attributes
USER#42         PROFILE             User      Name=Ada, Email=ada@x.com
USER#42         ORDER#2026-001      Order     Total=49.99, Status=SHIPPED
USER#42         ORDER#2026-002      Order     Total=12.00, Status=PENDING
PRODUCT#X1      META                Product   Title="Widget", Price=9.99
PRODUCT#X1      REVIEW#42           Review    Stars=5, Body="Great!"
```

Now a single `Query` on `PK = "USER#42"` returns the profile **and** all orders in one shot. Adding `begins_with(SK, "ORDER#")` returns only the orders.

### Item Collections Serve One-to-Many Relationships

The pattern above is the **one-to-many** workhorse: the "one" (the user) and the "many" (their orders) share a partition key, so they live together and come back in a single query, sorted by the sort key.

```python
from boto3.dynamodb.conditions import Key

# User + all orders, newest first
table.query(
    KeyConditionExpression=Key("PK").eq("USER#42"),
    ScanIndexForward=False,
)

# Only orders
table.query(
    KeyConditionExpression=Key("PK").eq("USER#42") & Key("SK").begins_with("ORDER#"),
)
```

### Inverted Index for the Reverse Lookup

To query the **same data from the other direction** (e.g., "which users belong to a given organization" when the base table is keyed by user), create a GSI that **swaps the keys** — a so-called **inverted index** where `GSI1PK = SK` and `GSI1SK = PK`.

```
Base:   PK=USER#42   SK=ORG#acme
GSI1:   GSI1PK=ORG#acme   GSI1SK=USER#42   ->  Query "ORG#acme" lists all its users
```

### Overloaded GSIs and Sort Keys

A single GSI can serve **many different access patterns** by storing different meanings in its key attributes for different entity types — called **GSI overloading**. You attach generic `GSI1PK` / `GSI1SK` attributes to items and let each entity populate them with whatever value enables its needed query. This is how teams keep within the 20-GSI limit while serving dozens of patterns.

```
Item type   GSI1PK            GSI1SK
Order       STATUS#SHIPPED    2026-05-29     -> list shipped orders by date
User        EMAIL#ada@x.com   USER#42        -> look up user by email
```

### Adjacency List Pattern for Many-to-Many

For many-to-many relationships (students↔courses, actors↔movies), model each relationship as an item and use a GSI to traverse it in both directions — the **adjacency list** pattern.

```
PK              SK              GSI1PK          GSI1SK
STUDENT#1       COURSE#CS101    COURSE#CS101    STUDENT#1
STUDENT#2       COURSE#CS101    COURSE#CS101    STUDENT#2
STUDENT#1       COURSE#MA200    COURSE#MA200    STUDENT#1
```

- Query base table `PK = STUDENT#1` -> all courses for a student.
- Query GSI1 `GSI1PK = COURSE#CS101` -> all students in a course.

### Worked Example: E-Commerce

Access patterns:
1. Get customer profile.
2. List a customer's orders (newest first).
3. Get an order with its line items.
4. List orders by status (admin).

Design:

| Entity | PK | SK | GSI1PK | GSI1SK |
|--------|----|----|--------|--------|
| Customer | `CUST#<id>` | `PROFILE` | — | — |
| Order | `CUST#<id>` | `ORDER#<ts>` | `STATUS#<status>` | `<ts>` |
| LineItem | `ORDER#<id>` | `ITEM#<sku>` | — | — |

- Pattern 1: `GetItem(PK=CUST#7, SK=PROFILE)`
- Pattern 2: `Query(PK=CUST#7, SK begins_with ORDER#, desc)`
- Pattern 3: `Query(PK=ORDER#900)`
- Pattern 4: `Query(GSI1, GSI1PK=STATUS#PENDING)`

Four patterns, one table, one GSI.

### When NOT to Use Single-Table Design

Single-table design adds cognitive load and tooling friction. Consider **multiple tables** when: access patterns are still evolving rapidly, entities have wildly different scaling profiles, a team is new to DynamoDB, or you rely heavily on per-table features (separate TTL, distinct backup policies). Many production systems successfully use a pragmatic mix.

### Consistency Across Duplicated Data

Because denormalized copies of an attribute may live in several items (e.g., a username embedded in order records), updating it requires touching all copies — ideally inside a **TransactWriteItems** to keep them consistent.

### Key Takeaways

- Single-table design **pre-joins** related entities into shared **item collections** so one `Query` returns parent + children — compensating for DynamoDB's lack of joins.
- **Define all access patterns first**, then design generic `PK`/`SK` values using a `TYPE#id` convention.
- Use **inverted indexes** for reverse lookups, **overloaded GSIs** to serve many patterns within the 20-index limit, and the **adjacency list** pattern for many-to-many.
- Encode hierarchy and entity type into key values; keep a `Type` attribute for clarity.
- It is not mandatory — use **multiple tables** when patterns are unstable or teams are new; keep duplicated data consistent with **transactions**.
