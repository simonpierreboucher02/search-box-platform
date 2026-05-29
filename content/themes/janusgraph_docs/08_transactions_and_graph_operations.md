# JanusGraph
## 8. Transactions and Graph Operations

Every read and write in JanusGraph happens inside a **transaction**. Understanding transaction semantics, isolation, locking, and the bulk/management operations around them is essential for correctness under concurrency. This chapter covers the transaction lifecycle, consistency modes, multi-threaded transactions, and operational graph tasks.

### The Transaction Lifecycle

JanusGraph opens a transaction **automatically** the first time you read or write through `graph` or `g`. You must **commit** or **roll back**:

```groovy
g = graph.traversal()
g.addV('person').property('name','alice').iterate()
graph.tx().commit()        // persist

// On error
try {
    g.addV('person').property('name','bob').iterate()
    graph.tx().commit()
} catch (Exception e) {
    graph.tx().rollback()  // discard
}
```

- A committed transaction is durable per the **storage backend's** guarantees.
- An open transaction holds resources; **always commit or roll back**.
- Threads each get their own transaction by default (thread-bound transactions).

### Isolation and the Backend

JanusGraph's transactional guarantees are **inherited from the storage backend**:

| Backend            | Guarantee                                              |
|--------------------|-------------------------------------------------------|
| **BerkeleyDB**     | Full **ACID**, serializable isolation (single node)    |
| **Cassandra/ScyllaDB** | **Eventual consistency**; tunable via consistency level |
| **HBase/Bigtable** | Row-level atomicity, stronger consistency              |

On eventually consistent backends, JanusGraph provides **optimistic** transaction semantics: conflicts are detected at commit time for elements protected by locking.

### Consistency Modes and Locking

For correctness on AP backends, mark schema elements with a **consistency modifier**:

```groovy
mgmt = graph.openManagement()
name = mgmt.getPropertyKey('name')
idx  = mgmt.getGraphIndex('byNameUnique')

// Force a distributed lock to enforce uniqueness / no concurrent modification
mgmt.setConsistency(idx, ConsistencyModifier.LOCK)
mgmt.setConsistency(name, ConsistencyModifier.LOCK)

// Or allow eventual consistency explicitly (no locking, faster)
mgmt.setConsistency(name, ConsistencyModifier.DEFAULT)

// FORK: for edges, resolve concurrent edge modifications by forking
edge = mgmt.getEdgeLabel('knows')
mgmt.setConsistency(edge, ConsistencyModifier.FORK)
mgmt.commit()
```

| Modifier  | Effect                                                              |
|-----------|--------------------------------------------------------------------|
| `DEFAULT` | Backend's default consistency, no extra locking                    |
| `LOCK`    | Acquire a distributed lock at commit to guarantee correctness      |
| `FORK`    | (Edges/properties) avoid conflicts by writing a new copy           |

> Locking adds latency and contention. Apply `LOCK` **only** where you truly need uniqueness or strict no-concurrent-modification.

### Multi-Threaded Transactions

For parallel loading, open a **thread-independent** transaction:

```groovy
tx = graph.tx().createThreadedTx()   // independent of thread-bound tx
gtx = tx.traversal()
// many threads can share `tx` and submit work
gtx.addV('person').property('name','dave').iterate()
tx.commit()
```

This is the basis for concurrent bulk loaders that fan out writes across worker threads against a single logical transaction.

### Transaction Configuration

You can build transactions with explicit options:

```groovy
tx = graph.buildTransaction()
        .consistencyChecks(true)
        .checkExternalVertexExistence(true)
        .start()
gtx = tx.traversal()
// ...
tx.commit()
```

JanusGraph 1.1 added **lazy loading of relations** as a transaction configuration, deferring property/edge fetches until accessed to reduce read amplification.

### Bulk / Batch Operations

For large ingests, combine batch loading with periodic commits to bound transaction size:

```groovy
// In the properties file
// storage.batch-loading=true
// ids.block-size=10000000

g = graph.traversal()
int batch = 0
records.each { r ->
    g.addV('person').property('name', r.name).iterate()
    if (++batch % 10000 == 0) { graph.tx().commit() }   // commit every 10k
}
graph.tx().commit()
```

- Keep transactions **bounded** (e.g., 1k–10k mutations) to limit memory and lock duration.
- With `storage.batch-loading=true`, **uniqueness checks are skipped** — pre-clean your data.

### Reading Your Own Writes

Within an open transaction, your uncommitted mutations are visible to your subsequent reads (read-your-writes). Other transactions do **not** see them until commit (and, on eventual backends, after propagation).

### Graph-Level Operations

```groovy
// Force-close all open transactions (admin)
graph.tx().rollback()

// Close the graph instance
graph.close()

// Drop the entire graph (DESTRUCTIVE)
JanusGraphFactory.drop(graph)
```

To clear stale instance registrations (e.g., after crashes), use the management API:

```groovy
mgmt = graph.openManagement()
mgmt.getOpenInstances()                       // list registered JG instances
mgmt.forceCloseInstance('host1:...')          // remove a dead instance
mgmt.commit()
```

### Common Pitfalls

- **Leaking transactions**: forgetting `commit()/rollback()` exhausts backend connections. Use try/finally.
- **Giant transactions**: a single multi-million-mutation commit can OOM the JanusGraph node — chunk it.
- **Over-locking**: blanket `ConsistencyModifier.LOCK` serializes writes and kills throughput.
- **Assuming ACID on Cassandra**: it is **not** serializable; design for eventual consistency or use `LOCK` selectively.

### Key Takeaways

- Transactions open **automatically** on first access; you **must** `commit()` or `rollback()`, ideally in try/finally.
- Transactional guarantees come from the **storage backend**: ACID on BerkeleyDB, eventual on Cassandra/ScyllaDB, row-level on HBase/Bigtable.
- Enforce uniqueness/no-conflict with **`ConsistencyModifier.LOCK`** (sparingly); use **`FORK`** for concurrent edge writes.
- Use **`createThreadedTx()`** / `buildTransaction()` for concurrent loaders, and **commit in bounded batches** during bulk ingest.
- Manage the deployment with **`getOpenInstances()` / `forceCloseInstance()`**, and avoid the pitfalls of leaked transactions, oversized commits, and over-locking.
