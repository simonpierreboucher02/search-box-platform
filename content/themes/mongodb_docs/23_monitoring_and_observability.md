# MongoDB
## Monitoring and Observability

### The Importance of Continuous Database Monitoring

In high-throughput enterprise environments, proactive monitoring and observability are critical to maintaining database health, predicting scaling requirements, and diagnosing performance bottlenecks before they impact end users. 

Observability requires collecting and analyzing three core telemetry pillars: database metrics (counters and gauges), system logs (structured events), and query performance traces.

### Core Database Performance Metrics

When monitoring MongoDB, database administrators must track a specific set of key performance indicators (KPIs):

#### Connection Pool Saturation

An unexpected surge in active connections can indicate application connection leaks or slow-running queries holding connections open.

#### Memory Usage (WiredTiger Cache)

WiredTiger's cache usage must be monitored closely. If dirty data in the cache exceeds 20%, or if total cache usage exceeds 80%, WiredTiger will initiate aggressive background eviction, potentially causing write operations to block.

#### Ticket Saturation

WiredTiger manages concurrent read and write operations using **Tickets** (defaulting to 128 read and 128 write tickets). If available tickets drop to zero, new incoming operations are queued, indicating severe database overload.

#### Replication Lag

The delay in time between writes on the Primary and their application on the secondaries. High replication lag risks data loss during failovers and prevents successful `{ w: "majority" }` write concerns.

### Diagnostic Command-Line Utilities

MongoDB provides several built-in utilities to capture real-time performance diagnostics:

* **`mongostat`**: A real-time monitoring tool that outputs a rolling summary of database operations (inserts, queries, updates, deletes), connection counts, queue depths, and dirty cache percentages every second.
* **`mongotop`**: Tracks and reports the amount of time the `mongod` instance spends reading and writing to each collection, helping identify which collections are driving disk I/O.

```bash
# Run mongostat, updating stats every 2 seconds
mongostat --rowNames --discover 2
```

### Logging and Log Component Management

MongoDB logs diagnostic events in a structured JSON format, making it easy to parse and ingest logs into centralized log management platforms (such as Splunk, Datadog, or the ELK Stack). Logs are classified into distinct **Components** (e.g., `ACCESS`, `COMMAND`, `QUERY`, `REPL`, `SHARDING`), and administrators can adjust the verbosity level of each component independently to capture granular debugging details:

```javascript
// Increase query diagnostic verbosity to capture slow queries
db.setLogLevel(2, "query");
```

### References

[1] [Monitoring for MongoDB](https://www.mongodb.com/docs/manual/administration/monitoring/) - Official guide to monitoring metrics and tools.
