# Couchbase
## 6. Indexing (GSI) & Query Optimization

The Query Service is only as fast as the indexes behind it. Couchbase's primary mechanism is the **Global Secondary Index (GSI)**, served by the dedicated **Index Service**. This chapter covers index types, creating effective indexes, the cost-based optimizer, and reading query plans.

### How Queries Use Indexes

A SQL++ query without a usable index must do a **primary scan** (or be rejected). With a **GSI** that covers the predicate, the Query Service asks the Index Service for matching document keys, then fetches/filters as needed. GSIs are independent of the Data Service and scale on their own nodes (MDS).

### Primary Index

A primary index indexes every document key—useful for development and ad-hoc queries, but **avoid relying on it in production** (it forces full scans).

```sql
CREATE PRIMARY INDEX ON `app_data`.tenant_acme.orders;
-- Named, deferred build for bulk creation
CREATE PRIMARY INDEX idx_primary ON `app_data`.tenant_acme.orders WITH { "defer_build": true };
```

### Secondary (GSI) Indexes

Index the fields your `WHERE`, `JOIN`, `ORDER BY`, and `GROUP BY` clauses use:

```sql
-- Single-field
CREATE INDEX idx_status ON `app_data`.tenant_acme.orders(status);

-- Composite (order matters: leftmost prefix is what's selective + queried first)
CREATE INDEX idx_status_date ON `app_data`.tenant_acme.orders(status, createdAt);

-- Partial index (smaller, only indexes matching docs)
CREATE INDEX idx_open_orders ON `app_data`.tenant_acme.orders(createdAt)
WHERE status = "open";
```

### Covering Indexes

If an index contains **every field a query reads**, the Query Service answers entirely from the index—no document fetch. This is the single biggest query optimization.

```sql
-- This index "covers" the query below
CREATE INDEX idx_cover ON `app_data`.tenant_acme.orders(status, total, customerId);

-- Covered: all referenced fields (status, total, customerId) are in the index
SELECT total, customerId
FROM `app_data`.tenant_acme.orders
WHERE status = "paid";
```

Look for `"covers"` and the absence of a `Fetch` operator in the plan to confirm.

### Array Indexes

Index inside arrays to query nested collections efficiently:

```sql
CREATE INDEX idx_sched_flight ON `travel-sample`.inventory.route
  (DISTINCT ARRAY s.flight FOR s IN schedule END);

-- Query that uses it
SELECT META().id FROM `travel-sample`.inventory.route
WHERE ANY s IN schedule SATISFIES s.flight = "AF123" END;
```

### Adaptive and Functional Indexes

```sql
-- Adaptive index: indexes many fields, lets the optimizer pick (flexible, ad-hoc)
CREATE INDEX idx_adaptive ON `app_data`.tenant_acme.orders(DISTINCT PAIRS(SELF));

-- Functional/expression index
CREATE INDEX idx_lower_email ON `app_data`.tenant_acme.users(LOWER(email));
SELECT * FROM `app_data`.tenant_acme.users WHERE LOWER(email) = "a@x.com";
```

### Index Replicas & Partitioning

For HA and throughput, create index replicas and partition large indexes:

```sql
CREATE INDEX idx_status ON `app_data`.tenant_acme.orders(status)
WITH { "num_replica": 1 };

-- Hash-partition a large index across index nodes
CREATE INDEX idx_big ON `app_data`.tenant_acme.events(eventType, ts)
PARTITION BY HASH(eventType)
WITH { "num_partition": 8 };
```

### The Cost-Based Optimizer (CBO) and Statistics

Couchbase includes a **cost-based optimizer** that uses collected statistics to choose join order and indexes. Keep stats fresh:

```sql
UPDATE STATISTICS FOR `app_data`.tenant_acme.orders(status, createdAt, total);
```

### Reading the Query Plan: EXPLAIN & ADVISE

`EXPLAIN` shows the chosen plan; `ADVISE` recommends indexes for a query.

```sql
EXPLAIN
SELECT total FROM `app_data`.tenant_acme.orders WHERE status = "paid";

-- Index Advisor: tells you which index would help
ADVISE
SELECT total FROM `app_data`.tenant_acme.orders WHERE status = "paid";
```

The **Index Advisor** is also built into the Query Workbench. Look for these operators in plans:

| Operator | Meaning | Want? |
|----------|---------|-------|
| `IndexScan3` | Used a GSI | Yes |
| `PrimaryScan3` | Scanned the primary index | Usually no |
| `Fetch` | Fetched full docs from Data Service | Avoid if covered |
| `Filter` | Post-filter after the scan | Minimize |

### Monitoring Indexes & Slow Queries

```sql
-- Active/completed query catalog (system keyspaces)
SELECT * FROM system:active_requests WHERE elapsedTime > "1s";
SELECT statement, elapsedTime FROM system:completed_requests ORDER BY elapsedTime DESC LIMIT 10;

-- List indexes and their state
SELECT name, state, index_key FROM system:indexes
WHERE keyspace_id = "orders";
```

Build deferred indexes together (efficient single scan):

```sql
BUILD INDEX ON `app_data`.tenant_acme.orders(idx_primary, idx_status);
```

### Flex Index (Search-Backed)

**Flex Index** lets SQL++ use the **Full-Text Search** inverted index for complex predicates (e.g., many optional filters) without building a GSI for every combination.

### Optimization Checklist

1. Create **covering** composite indexes for your hot queries.
2. Put the **most selective, always-present** field as the index's leftmost key.
3. Use **partial indexes** to shrink index size and improve cache residency.
4. Run **`ADVISE`** / Index Advisor on slow queries; verify with **`EXPLAIN`**.
5. Keep **statistics** updated so the CBO chooses well.
6. Add **index replicas** for HA; **partition** very large indexes.
7. Prefer **`USE KEYS`** / key-value gets when you already know the document ID.

### Key Takeaways

- **GSIs** on the dedicated Index Service are the primary path to fast SQL++; avoid relying on the **primary index** in production.
- **Covering indexes** (all read fields indexed) eliminate document fetches—the highest-impact optimization.
- Use **composite, partial, array, adaptive, and functional** indexes to match query shapes.
- The **cost-based optimizer** needs fresh statistics (`UPDATE STATISTICS`); inspect plans with **`EXPLAIN`** and get suggestions with **`ADVISE`**.
- Add **`num_replica`** for HA and **`PARTITION BY HASH`** for very large indexes.
- Diagnose with `system:active_requests`, `system:completed_requests`, and `system:indexes`.
