# MongoDB
## Troubleshooting and Diagnostics

### Systemic Troubleshooting Methodology

When a production database experiences performance degradation, latency spikes, or connection failures, database administrators must apply a structured, evidence-based troubleshooting methodology. Rather than guessing or applying random configuration changes, administrators must analyze database telemetry, system logs, and hardware utilization metrics to isolate the root cause of the issue.

### Common Production Issues and Diagnostic Workflows

#### Unindexed Queries and High CPU Utilization

* **Symptom**: Database CPU utilization spikes to 100%, and application response times increase.
* **Diagnostic Workflow**:
  1. Inspect the slow query logs or run `db.currentOp()` to identify long-running operations.
  2. Run `db.setProfilingLevel(1, { slowms: 100 })` to capture slow queries.
  3. Analyze the slow query's execution plan using `.explain("executionStats")`.
  4. If the execution plan reveals a `COLLSCAN` (Collection Scan), create an appropriate index to cover the query.

#### Connection Exhaustion and Thread Starvation

* **Symptom**: Application servers report connection timeouts, and `mongod` rejects new connections.
* **Diagnostic Workflow**:
  1. Check `db.serverStatus().connections` to analyze active and available connections.
  2. If active connections are near the maximum limit, inspect application connection pools to ensure client singletons are reused.
  3. Check system resource limits (`ulimit -n`) to ensure the operating system permits sufficient open file descriptors for the `mongod` process.

#### WiredTiger Cache Pressure and Write Conflicts

* **Symptom**: High write latency, and logs contain frequent `WriteConflict` warnings.
* **Diagnostic Workflow**:
  1. Run `db.serverStatus().wiredTiger.cache` to analyze cache saturation.
  2. If dirty data in the cache exceeds 20%, it indicates that the storage engine cannot write data to disk fast enough to keep up with incoming write volume.
  3. Inspect disk I/O metrics (such as disk queue depth and write IOPS) to identify physical disk bottlenecks, and consider upgrading to faster storage (e.g., NVMe SSDs).

### Essential Diagnostic Commands

* **`db.currentOp()`**: Returns a document detailing all active operations currently running on the `mongod` instance, allowing administrators to identify and terminate blocking queries:

```javascript
// Find and terminate any query that has been running for more than 30 seconds
db.currentOp({ secs_running: { $gt: 30 } }).inprog.forEach(op => {
   db.killOp(op.opid);
});
```

* **`db.serverStatus()`**: Outputs a comprehensive diagnostic document detailing memory usage, connection pools, locking statistics, and storage engine metrics.

### References

[1] [Troubleshooting MongoDB Performance](https://www.mongodb.com/docs/manual/administration/analyzing-database-performance/) - Official diagnostic guide.
