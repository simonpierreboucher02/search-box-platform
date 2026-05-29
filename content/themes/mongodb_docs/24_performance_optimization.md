# MongoDB
## Performance Optimization

### The Database Optimization Lifecycle

Optimizing MongoDB performance requires a systematic, iterative approach that spans schema design, index optimization, query tuning, and hardware provisioning. Performance optimization is not a one-time task but a continuous lifecycle of measuring, analyzing, adjusting, and verifying database behavior under realistic application workloads.

### Diagnostic Tools: Database Profiler and Slow Query Logs

The first step in performance optimization is identifying which operations are driving resource utilization and causing latency. MongoDB provides two native diagnostic tools for this purpose:

#### The Database Profiler

An internal profiler that captures detailed execution statistics for operations executed on a database. It can be configured to run in three modes:

* **`0`**: Profiling off.
* **`1`**: Profile slow operations (captures operations exceeding a specified threshold, e.g., 100ms).
* **`2`**: Profile all operations (introduces high overhead, only for development).

```javascript
// Enable profiling for operations taking longer than 100 milliseconds
db.setProfilingLevel(1, { slowms: 100 });
```

#### Slow Query Logs

MongoDB automatically logs any operation that exceeds the `slowms` threshold to the main diagnostic log file. These log entries contain comprehensive execution metrics, including the query shape, index usage, keys examined, documents scanned, and lock acquisition times.

### Analyzing Query Plans via `explain()`

To diagnose a slow query, developers must append the `.explain("executionStats")` modifier to the query. This outputs the query planner's execution plan, detailing how the database resolved the query:

```javascript
db.orders.find({ status: "completed", total: { $gt: 500 } }).explain("executionStats");
```

Key metrics to evaluate in the execution stats include:

* **`totalKeysExamined` vs `nReturned`**: In a highly optimized query, the number of index keys examined should closely match the number of documents returned. If `totalKeysExamined` is significantly higher, the index is not sufficiently selective.
* **`totalDocsExamined`**: The number of documents read from disk. If this is high, it indicates that the query is scanning documents to resolve filters that should have been handled by the index.
* **`stage`**: Look for `IXSCAN` (Index Scan) and `FETCH` (Retrieving documents). Avoid `COLLSCAN` (Collection Scan) and `SORT` (In-memory blocking sort).

### Optimizing WiredTiger Cache and Memory Allocation

WiredTiger's cache management is critical to read and write throughput. To maximize performance:

1. **Avoid Cache Overcommit**: Ensure that the WiredTiger cache size is configured to fit the application's **Working Set** (the data and indexes accessed most frequently). If the working set exceeds the cache size, WiredTiger will continuously swap pages in and out of disk, causing severe disk I/O bottlenecks.
2. **Index Co-location**: Ensure that all indexes fit entirely within RAM. If indexes spill to disk, query performance will degrade exponentially.

### References

[1] [Analyze Query Performance](https://www.mongodb.com/docs/manual/tutorial/analyze-query-plan/) - Guide to using the explain plan and optimizing queries.
