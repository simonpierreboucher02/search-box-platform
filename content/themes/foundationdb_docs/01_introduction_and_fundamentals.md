# FoundationDB
## 1. Introduction and Fundamentals

FoundationDB (FDB) is an open-source, **distributed, ordered key-value store** that provides
**strictly serializable, ACID multi-key transactions** across an entire cluster. It was created
by the FoundationDB company, acquired by Apple in 2015, and open-sourced under the Apache 2.0
license in 2018. Today it powers some of the largest production systems in the world, including
Apple's CloudKit, Snowflake's metadata store, and many internal services at companies that need a
rock-solid transactional foundation.

The central idea behind FoundationDB is deliberately minimalist: build the **smallest possible
transactional engine** that is correct, fast, and fault-tolerant, then expose rich data models on
top of it through the **layer concept**. The core does one thing extremely well — it stores sorted
key-value pairs and lets you read and write many of them in a single transaction that either fully
commits or fully aborts.

### What FoundationDB Is

- A **key-value store**: keys and values are arbitrary byte strings.
- **Ordered**: keys are kept in lexicographic (byte-wise) sort order, which makes efficient range
  reads possible — the foundation for building higher-level data models.
- **Transactional**: every operation runs inside a transaction with full ACID guarantees.
- **Distributed**: data is automatically sharded and replicated across many machines.
- **Strictly serializable**: the strongest practical isolation level — transactions appear to
  execute one at a time, in an order consistent with real time.

### What FoundationDB Is Not

FoundationDB is intentionally **not** a SQL database, a document store, or a graph database out of
the box. It has no query language, no built-in indexes, no schema, and no data types beyond bytes.
These features are expected to be implemented as **layers** — stateless client libraries that map
a rich data model onto the ordered key-value space. This separation is the project's defining
architectural decision.

### The ACID Guarantees

| Property        | How FoundationDB delivers it                                                   |
|-----------------|-------------------------------------------------------------------------------|
| **Atomicity**   | A transaction's writes all commit together or none do.                        |
| **Consistency** | The database moves from one valid state to another; invariants hold per-txn.  |
| **Isolation**   | Strict serializability via optimistic concurrency control and a global order. |
| **Durability**  | Commits are persisted to multiple transaction logs before acknowledgment.     |

### Why "Ordered" Matters So Much

Because keys are stored in sorted order, you can model almost any data structure by carefully
designing your keyspace. A few examples of what ordering enables:

- **Range queries**: read every key between `users/0001` and `users/9999` efficiently.
- **Indexes**: store an index entry whose key is `index/<field-value>/<primary-key>` and scan it.
- **Hierarchies**: model directories, trees, and prefixes naturally.
- **Time-series**: key by timestamp and scan a window.

### A First Look at the Data Model

A FoundationDB database is conceptually a single, enormous, sorted map from byte-string keys to
byte-string values:

```
\x00...                -> ...
mykeyspace/users/0001  -> "{\"name\": \"alice\"}"
mykeyspace/users/0002  -> "{\"name\": \"bob\"}"
\xff...                -> ... (system keyspace)
```

Keys beginning with `\xff` are the **system keyspace**, reserved for FoundationDB's own metadata
(cluster configuration, storage server assignments, etc.). Application data lives below `\xff`.

### Your First Transaction (Python)

The recommended way to interact with FoundationDB in Python uses the `@fdb.transactional`
decorator, which automatically handles the retry loop:

```python
import fdb

fdb.api_version(740)   # pin the API version you were written against
db = fdb.open()        # uses the default cluster file

@fdb.transactional
def set_and_get(tr):
    tr[b'hello'] = b'world'
    return tr[b'hello']

print(set_and_get(db))  # b'world'
```

The decorator passes a **transaction object** `tr` to the function. Everything inside runs as one
atomic unit. If a conflict occurs, FoundationDB raises a retryable error and the decorator
transparently re-runs the function with a fresh transaction.

### Core Design Principles

1. **Do one thing well.** The core is a transactional key-value engine — nothing more.
2. **Correctness above all.** FoundationDB is famous for its deterministic simulation testing,
   which has uncovered bugs that other systems would only hit years into production.
3. **Layers, not features.** Data models are built externally so the core stays small and robust.
4. **Optimistic concurrency.** Transactions read freely and detect conflicts at commit time.
5. **Shared-nothing scaling.** Reads scale with storage servers; writes scale with the
   transaction system.

### Key Concepts You Will Meet

- **Cluster file** (`fdb.cluster`): tells clients how to find the cluster's coordinators.
- **Coordinators**: a small set of processes holding the cluster's authoritative configuration.
- **Storage servers**: hold shards of the data and serve reads.
- **Transaction system**: sequencer, proxies, resolvers, and transaction logs that order and
  commit writes.
- **Tuple layer / subspaces / directories**: client-side helpers for designing keyspaces.

### When to Choose FoundationDB

FoundationDB is an excellent fit when you need:

- Multi-key ACID transactions across a horizontally scalable store.
- A reliable substrate to build a custom data model (a "layer") on top of.
- Operational robustness — automatic failover, replication, and rebalancing.
- Predictable behavior under failure, validated by simulation testing.

It is a poorer fit when you need ad-hoc SQL queries out of the box, very large values/blobs, or
long-running analytical transactions, due to the 5-second / 10 MB transaction limits covered later.

### Key Takeaways

- FoundationDB is a distributed, **ordered key-value store** with **strictly serializable ACID
  transactions**.
- Its defining philosophy is a **minimal, bulletproof core** plus a **layer concept** for rich
  data models.
- Keys are sorted bytes, which makes range reads and custom data modeling possible.
- Use the `@fdb.transactional` decorator (or equivalent retry loops) to interact safely.
- Choose FDB when you need transactional correctness and horizontal scale; build the data model
  yourself as a layer.
