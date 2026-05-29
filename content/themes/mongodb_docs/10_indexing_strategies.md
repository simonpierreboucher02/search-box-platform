# MongoDB
## Indexing Strategies

### The Role of Indexes in Query Optimization

Without indexes, MongoDB must perform a **collection scan** (`COLLSCAN`), reading every document in a collection sequentially to select those matching a query. For large datasets, collection scans introduce severe disk I/O bottlenecks and high latency. Indexes solve this by storing a small, ordered subset of the collection's data in a highly traversable B-Tree structure. By navigating the B-Tree, MongoDB can locate matching documents in logarithmic time (`IXSCAN`), drastically reducing query response times and system resource utilization.

### Index Types and Structure

MongoDB supports several index types, each optimized for specific data structures and query patterns:

#### Single Field Indexes

The simplest index type, created on a single field. MongoDB automatically creates a single-field index on the `_id` field of every collection.

```javascript
db.users.createIndex({ email: 1 }); // 1 for ascending order, -1 for descending
```

#### Compound Indexes

An index composed of multiple fields. Compound indexes are critical for optimizing queries that filter on multiple criteria or sort results.

```javascript
db.users.createIndex({ status: 1, age: -1 });
```

#### Multikey Indexes

Created automatically when an index is defined on a field that contains an array value. MongoDB creates separate index entries for every element in the array, enabling efficient queries on array elements.

#### Partial and Sparse Indexes

* **Partial Indexes**: Only index documents that meet a specified filter expression, reducing index size and write overhead.
* **Sparse Indexes**: Only index documents that contain the indexed field, ignoring documents where the field is missing.

```javascript
// Create a partial index on email, but only for active users
db.users.createIndex(
   { email: 1 },
   { partialFilterExpression: { status: "active" } }
);
```

### The ESR (Equal, Sort, Range) Rule

When designing compound indexes to optimize queries that involve filtering, sorting, and range conditions, developers must strictly adhere to the **ESR (Equality, Sort, Range)** rule [1]. This rule dictates the optimal order of fields in a compound index:

1. **Equality (E)**: Fields that undergo exact match conditions (e.g., `{ status: "active" }`) must be placed first in the index.
2. **Sort (S)**: Fields used for sorting (e.g., `{ sort: { createdAt: 1 } }`) must be placed next. This allows the index to provide the requested sort order directly, avoiding an expensive in-memory sort (**blocking sort**).
3. **Range (R)**: Fields that undergo range conditions (e.g., `{ age: { $gt: 21 } }` or `$in` queries) must be placed last.

Following the ESR rule ensures that the query engine can narrow down the index keys efficiently, sort the results without memory overhead, and apply range filters at the very end of the index scan.

### Index Analysis and Execution Plans

To evaluate index efficiency and diagnose slow queries, MongoDB provides the `explain()` utility, which outputs the query execution plan:

```javascript
db.users.find({ status: "active" }).sort({ age: -1 }).explain("executionStats");
```

Key execution plan statistics to analyze include:

* **`stage`**: Look for `IXSCAN` (Index Scan) and `FETCH` (Retrieving documents). Avoid `COLLSCAN` (Collection Scan) and `SORT` (In-memory blocking sort).
* **`nReturned`**: The number of documents returned to the client.
* **`totalKeysExamined`**: The number of index entries scanned. In an ideal index, `totalKeysExamined` should closely match `nReturned`.
* **`totalDocsExamined`**: The number of documents read from disk. If this is significantly higher than `nReturned`, the index is not sufficiently selective.

### References

[1] [Performance Best Practices: Indexing](https://www.mongodb.com/company/blog/performance-best-practices-indexing) - MongoDB guide on compound indexes and the ESR rule.
