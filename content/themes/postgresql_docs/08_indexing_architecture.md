# PostgreSQL
## Indexing Architecture

Indexes are secondary data structures designed to accelerate data retrieval by minimizing disk I/O. PostgreSQL features a highly modular index access method interface, allowing the database to support several distinct indexing architectures optimized for different data types and query patterns [1] [2].

### B-Tree Indexes (The Default)

The **B-Tree** (specifically a high-concurrency B-link tree variant) is the default index type used by `CREATE INDEX` [1] [2]. It is highly optimized for sorted, one-dimensional data.

```
                         [ Root Node ]
                        /             \
             [ Internal Node ]       [ Internal Node ]
               /          \             /          \
        [ Leaf Node ] [ Leaf Node ] [ Leaf Node ] [ Leaf Node ]
        (Contains line pointers to actual heap page tuples)
```

* **Supported Operators:** `<`, `<=`, `=`, `>=`, `>`, `BETWEEN`, `IN`, `IS NULL`, and `IS NOT NULL` [1] [2].
* **Pattern Matching:** Can optimize `LIKE 'prefix%'` queries (if using the C locale or a specific operator class like `varchar_pattern_ops`) [1] [2].
* **Sorting:** B-Trees maintain data in a sorted sequence, allowing the query planner to use the index to satisfy `ORDER BY` clauses without performing an explicit sort operation [1] [2].

### GIN (Generalized Inverted Index)

**GIN** is an inverted index, mapping component values (such as array elements, JSONB keys, or lexemes in a document) to the matching heap rows [1] [2] [3].

* **Use Cases:** Arrays, JSONB documents, Full-Text Search vectors (`tsvector`) [2] [3].
* **Supported Operators:** `@>` (contains), `<@` (is contained by), `&&` (overlaps), `?` (key exists) [1] [2].
* **Structure:** A GIN index contains a B-Tree built over the *keys* (e.g., individual words or array elements). Each key points to a list or a secondary B-Tree of physical row identifiers (TIDs) where that key appears [1] [2].

### GiST (Generalized Search Tree)

**GiST** is a highly extensible, template-based indexing infrastructure [1] [2]. It allows developers to define custom tree-structured indexes for highly complex, multi-dimensional data types [1] [2].

* **Use Cases:** Geospatial data (PostGIS geometry/geography), range types, 2D/3D points, and geometric shapes [2].
* **Supported Operators:** `&&` (overlaps), `@>` (contains), `<@` (within), `<<` (left of) [1] [2].
* **Nearest-Neighbor (KNN):** GiST indexes support distance-ordering operators (e.g., `<->`), allowing the planner to perform extremely fast "find the 10 closest points" queries without scanning the entire dataset [1] [2].

### BRIN (Block Range Index)

**BRIN** indexes are designed for indexing extremely large tables where the physical order of rows on disk is highly correlated with the values of the indexed column (e.g., auto-incrementing IDs, transaction timestamps, or log dates) [1] [2].

* **How it Works:** Instead of storing pointers to every single row, a BRIN index divides the table into physical ranges of blocks (default **128 pages**, or 1MB of data) [1] [2]. For each range, the index stores only the **minimum** and **maximum** values of the column within those blocks [1] [2].
* **Supported Operators:** `<`, `<=`, `=`, `>=`, `>` [1] [2].
* **Storage Efficiency:** A BRIN index is exceptionally small, often consuming less than 1% of the space required by an equivalent B-Tree index, while still allowing the query planner to skip millions of irrelevant pages during a scan.

### Hash Indexes

**Hash** indexes store a 32-bit hash code computed from the indexed column value [1] [2].
* **Supported Operators:** Only `=` (equality comparisons) [1] [2].
* **Comparison:** While historically discouraged, Hash indexes in modern PostgreSQL are fully crash-safe, write-ahead logged, and can sometimes outperform B-Trees for simple equality lookups on extremely long text columns.

### Specialized Indexing Techniques

PostgreSQL supports advanced indexing features that can be applied to these access methods:

#### 1. Partial Indexes
An index built over a subset of a table, defined by a `WHERE` clause. This minimizes index size and write overhead.
```sql
-- Index only active users, ignoring deleted or inactive rows
CREATE INDEX idx_active_users_email ON users (email) WHERE status = 'ACTIVE';
```

#### 2. Expression (Functional) Indexes
An index built over the result of an expression or function, rather than a raw column value.
```sql
-- Speed up case-insensitive lookups
CREATE INDEX idx_users_lower_email ON users (lower(email));
```

#### 3. Covering Indexes (`INCLUDE` clause)
Allows columns to be appended to a B-Tree index as non-key payload columns. This enables **Index-Only Scans** for queries that require those payload columns, without including them in the B-Tree sorting logic.
```sql
CREATE INDEX idx_orders_customer_id_include_total 
ON orders (customer_id) INCLUDE (total_amount);
```

---

### References

* [1] [PostgreSQL: Documentation: Index Types](https://www.postgresql.org/docs/current/indexes-types.html)
* [2] [PostgreSQL Index Internals Demystified - Medium](https://medium.com/@priyansu011/postgresql-index-internals-demystified-b-tree-gin-gist-brin-made-ridiculously-simple-b8dc913a279c)
* [3] [Indexing JSONB in Postgres - Crunchy Data](https://www.crunchydata.com/blog/indexing-jsonb-in-postgres)
