# PostgreSQL
## Large Scale PostgreSQL Systems

As database systems grow to handle tens of terabytes of data, billions of rows, and tens of thousands of concurrent queries, standard single-instance scaling limits are reached [1] [2]. Scaling PostgreSQL to this scale requires implementing connection pooling, read-write separation, and horizontal sharding [1] [2].

### Horizontal Scaling and Read-Write Separation

To scale read capacity, deploy multiple **Hot Standby** replicas and route read-only queries to them, leaving the primary server dedicated exclusively to write transactions [1].

```
                         +-----------------------+
                         |      Application      |
                         +-----------------------+
                           /                   \
                 (Writes) /                     \ (Reads)
                         v                       v
             +-----------------------+       +-----------------------+
             |      PgBouncer        |       |      PgBouncer        |
             +-----------------------+       +-----------------------+
                         |                               |
                         v                               v
             +-----------------------+       +-----------------------+
             |    Primary Server     |       |    Standby Server     |
             |       (Write)         |       |      (Read-Only)      |
             +-----------------------+       +-----------------------+
                         |                               |
                         +-- (Streaming Replication) ----+
```

#### Routing Strategies:
* **Application-Level Routing:** Configure the application framework to use two distinct database connection pools: a primary pool for write transactions and a replica pool for read-only queries.
* **Proxy-Level Routing:** Deploy database-aware proxies (such as ProxySQL or specialized middleware) that inspect SQL statements and automatically route `SELECT` queries to standbys and DML queries to the primary.

### Sharding with Citus

When write volume or table size exceeds the capacity of a single physical server, horizontal scaling is achieved through **Sharding** [1] [2]. **Citus** is an open-source PostgreSQL extension that transforms PostgreSQL into a distributed database [1] [2].

```
                         +-----------------------+
                         |      Citus Coordinator|
                         +-----------------------+
                           /                   \
                 (Query)  /                     \ (Query)
                         v                       v
             +-----------------------+       +-----------------------+
             |     Citus Worker 1    |       |     Citus Worker 2    |
             |   (Shard 1, Shard 2)  |       |   (Shard 3, Shard 4)  |
             +-----------------------+       +-----------------------+
```

#### Citus Architecture:
* **Coordinator Node:** Receives incoming SQL queries from the application, parses them, analyzes the distribution key, and delegates query execution across the worker nodes [1] [2].
* **Worker Nodes:** Store the actual physical shards (smaller PostgreSQL tables) and execute the queries delegated by the coordinator [1] [2].
* **Distributed Queries:** If a query filters by the distribution key (e.g., `WHERE tenant_id = 42`), the coordinator routes the query directly to the single worker node holding that tenant's shard [1] [2]. If the query is a global aggregation, Citus parallelizes execution across all worker nodes and aggregates the results at the coordinator [1] [2].

### Managing Transaction Wrap-Around

At a massive scale, PostgreSQL's 32-bit transaction ID space becomes a critical operational concern [3]. PostgreSQL uses unsigned 32-bit integers for Transaction IDs (XIDs), providing approximately 4 billion transactions [3]. At any given time, half of these IDs (2 billion) are in the "past" and visible, while the other half are in the "future" [3].

If the current Transaction ID advances by more than 2 billion transactions without cleaning up old transactions, transaction ID wrap-around occurs [3]. To prevent this, the database will automatically enter read-only safety mode and shut down to prevent data corruption [3].
* **Mitigation:** Ensure that **Autovacuum** is tuned aggressively on high-throughput databases to continuously freeze old transaction IDs, advancing the table's `relfrozenxid` [3].

---

### References

* [1] [How to Scale PostgreSQL with Citus Sharding - OneUptime](https://oneuptime.com/blog/post/2026-01-24-postgresql-citus-sharding/view)
* [2] [Citus + PostgreSQL: Effortless Horizontal Scaling - Medium](https://medium.com/@parvemayur/citus-postgresql-effortless-horizontal-scaling-without-leaving-sql-behind-e02125c70cac)
* [3] [Preventing Transaction ID Wraparound in PostgreSQL - AWS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Appendix.PostgreSQL.CommonDBATasks.Autovacuum.html)
