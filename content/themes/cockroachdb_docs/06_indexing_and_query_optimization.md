# CockroachDB
## 6. Indexing & Query Optimization

Good indexing and a healthy query plan are the difference between sub-millisecond and multi-second queries in a distributed database. This chapter covers index types, how the cost-based optimizer works, statistics, and concrete tuning techniques.

### How Indexes Work Here

Every table is stored as its **primary index** (the rows sorted by primary key). **Secondary indexes** are separate copies of the data, keyed by the indexed columns, that also store the primary key so the engine can fetch the rest of the row. Because each index is itself replicated KV data, indexes cost storage and write amplification — index for your real queries, not speculatively.

### Creating Indexes

```sql
-- Single-column index
CREATE INDEX ON orders (status);

-- Composite index (column order matters: filter/sort left-to-right)
CREATE INDEX ON orders (customer_id, created_at);

-- Unique index
CREATE UNIQUE INDEX ON users (email);

-- Partial index (smaller, only indexes matching rows)
CREATE INDEX ON orders (created_at) WHERE status = 'pending';

-- Expression index
CREATE INDEX ON users (lower(email));
```

### Covering Indexes with STORING

A query that can be answered entirely from an index avoids an extra **index join** back to the primary index. Use `STORING` to include non-key columns in the index:

```sql
-- Covers: SELECT status, total FROM orders WHERE customer_id = ?
CREATE INDEX ON orders (customer_id) STORING (status, total);
```

If `EXPLAIN` shows an `index join`, a `STORING` clause that adds the fetched columns often eliminates it.

### Specialized Index Types

```sql
-- Inverted index for JSONB and arrays (membership / containment queries)
CREATE INVERTED INDEX ON products (attributes);
SELECT * FROM products WHERE attributes @> '{"color":"red"}';

-- Spatial index for GEOMETRY / GEOGRAPHY
CREATE INDEX ON stores USING GIST (location);

-- Hash-sharded index to avoid hotspots on sequential columns
CREATE INDEX ON events (ts) USING HASH WITH (bucket_count = 8);

-- Vector index for similarity search (recent versions)
-- supports approximate nearest-neighbor over VECTOR columns
```

### The Cost-Based Optimizer

CockroachDB uses a **cost-based optimizer (CBO)** that chooses among possible plans (which index to use, join order, join algorithm: hash/merge/lookup) based on **table statistics**. Up-to-date statistics are essential.

```sql
-- Statistics are collected automatically; you can force a refresh
CREATE STATISTICS my_stats FROM orders;

-- View collected statistics
SHOW STATISTICS FOR TABLE orders;
```

Automatic statistics are enabled by default (`sql.stats.automatic_collection.enabled`).

### Reading Query Plans

```sql
EXPLAIN SELECT * FROM orders WHERE customer_id = 'c1' AND status = 'paid';
```

Look for:

- **`scan` with a named index** → an index is used (good).
- **full `scan` of the primary index** → likely a missing index (often bad for selective queries).
- **`index join`** → a secondary index was used but extra columns were fetched; consider `STORING`.
- **`lookup join` vs `hash join` vs `merge join`** → join strategy; lookup joins are great when the right side is indexed.

For real measured performance, use `EXPLAIN ANALYZE` (and `EXPLAIN ANALYZE (DEBUG)` to produce a downloadable statement bundle for deep analysis):

```sql
EXPLAIN ANALYZE
SELECT c.name, count(*)
FROM customers c JOIN orders o ON o.customer_id = c.id
GROUP BY c.name;
```

### Forcing an Index (Last Resort)

When the optimizer picks the wrong index, you can hint it — but prefer fixing stats/indexes first:

```sql
SELECT * FROM orders@orders_status_idx WHERE status = 'paid';

-- Or force a full scan if intended
SELECT * FROM orders@{FORCE_INDEX=orders_pkey,NO_FULL_SCAN};
```

### Common Optimization Techniques

1. **Index the columns in your `WHERE`, `JOIN`, and `ORDER BY` clauses**, in the right order. Put equality-filter columns first, range/sort columns last.
2. **Match the index to the query's sort** to avoid a separate sort step.
3. **Use `STORING`** to make hot read paths covering.
4. **Use partial indexes** to shrink indexes when queries always filter on a condition.
5. **Avoid `SELECT *`** on wide tables; fetch only needed columns so covering indexes apply.
6. **Avoid functions on indexed columns in predicates** (e.g., `WHERE lower(email)=...` needs an expression index).
7. **Watch for hotspots**: monitor the DB Console's **Hot Ranges**; redesign keys (UUID / hash-sharded) if writes concentrate on one range.
8. **Paginate with keyset pagination** instead of large `OFFSET`:

```sql
-- Keyset pagination (efficient): pass the last seen id
SELECT * FROM orders WHERE id > $1 ORDER BY id LIMIT 50;
```

### Identifying Slow Queries

The DB Console **SQL Activity / Statements** page and the system tables expose per-statement statistics:

```sql
-- Top statements by total execution time
SELECT key, count, (statistics->'statistics'->>'svcLat') AS svc_lat
FROM crdb_internal.statement_statistics
ORDER BY count DESC
LIMIT 20;
```

### Index Hygiene

```sql
-- Find indexes that are never read (candidates for removal)
SELECT * FROM crdb_internal.index_usage_statistics
WHERE total_reads = 0;

-- Drop an unused index
DROP INDEX orders@orders_status_idx;
```

Unused indexes still cost write throughput and storage — drop them.

### Key Takeaways

- Secondary indexes are **separate replicated copies** keyed by the indexed columns; index for real queries only.
- **Column order** in composite indexes matters: equality filters first, ranges/sorts last.
- Use **`STORING`** to create covering indexes and eliminate index joins; use **inverted/spatial/hash-sharded/vector** indexes for special cases.
- The **cost-based optimizer** relies on **fresh statistics** — keep automatic stats enabled.
- Use **`EXPLAIN` / `EXPLAIN ANALYZE`** to diagnose plans; watch for full scans and index joins.
- Practice **index hygiene** (drop unused indexes), avoid hotspots, and use **keyset pagination**.
