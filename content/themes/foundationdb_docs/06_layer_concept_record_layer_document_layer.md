# FoundationDB
## 6. The Layer Concept and Building Layers (Record Layer, Document Layer)

The **layer concept** is FoundationDB's most distinctive architectural idea. Rather than baking data
models into the database, FoundationDB keeps the core a minimal transactional key-value store and
expresses every richer model — relational records, documents, queues, graphs, indexes — as a
**layer**: a stateless client-side library that maps the model onto the ordered keyspace.

### Why Layers?

A monolithic database must bundle a query planner, schema engine, index manager, and storage engine
into one tightly coupled system, where a bug anywhere threatens the whole. FoundationDB instead
**decouples the data model from the storage technology**. Because the core ordered key-value store
is general and rock-solid (validated by simulation testing), many different data models can be built
on top of the same engine and inherit its transactional guarantees for free.

Key consequences of this design:

- The core stays small, fast, and bulletproof.
- Layers are **stateless** — they hold no data of their own; all state lives in FoundationDB. This
  makes them trivially scalable and fault-tolerant.
- Multiple layers can coexist in the same cluster, even in the same transaction, sharing strict
  serializability across models.
- You can build your *own* layer tailored to your domain.

### What a Layer Actually Is

A layer is just code that:

1. Encodes its data model into key-value pairs (using the tuple/subspace/directory tools).
2. Runs all its reads and writes inside FoundationDB transactions.
3. Optionally maintains secondary structures (indexes, metadata) transactionally alongside the data.

Because the layer is stateless and the database is transactional, the layer automatically inherits
ACID semantics. There is no separate consistency protocol to write.

### A Minimal Custom Layer: A Queue

Here is a tiny layer that implements a FIFO queue using versionstamps for ordering:

```python
import fdb, fdb.tuple
fdb.api_version(740)

class Queue:
    def __init__(self, subspace):
        self.space = subspace

    @fdb.transactional
    def push(self, tr, value):
        # versionstamp gives a globally ordered, unique key
        key = self.space.pack_with_versionstamp((fdb.tuple.Versionstamp(),))
        tr.set_versionstamped_key(key, value)

    @fdb.transactional
    def pop(self, tr):
        for k, v in tr.get_range(*self.space.range(), limit=1):
            del tr[k]
            return v
        return None
```

This ~15-line layer is fully transactional, multi-producer/multi-consumer safe, and fault-tolerant
— all inherited from FoundationDB.

### The Record Layer

The **FoundationDB Record Layer** is the flagship open-source layer. It is a **Java library** that
provides a record-oriented, relational-style datastore on top of FoundationDB, including modern SQL
support. It powers Apple's CloudKit and serves applications for hundreds of millions of users.

Capabilities:

- **Structured records** defined with **Protocol Buffers** (typed fields, nested messages).
- **Schema management and evolution** — add fields and change indexes safely over time.
- **Primary and complex secondary indexes** (value, rank, aggregate, text, etc.), maintained
  transactionally with the records.
- **Declarative queries** with a cost-based query planner.
- **Multi-tenancy**: a *record store* is a lightweight unit scoped to a directory subspace, so a
  single cluster can host millions of isolated stores cheaply.

```java
// Conceptual Record Layer usage
RecordMetaDataBuilder metaData = RecordMetaData.newBuilder()
    .setRecords(OrdersProto.getDescriptor());
metaData.getRecordType("Order").setPrimaryKey(field("order_id"));
metaData.addIndex("Order", new Index("byCustomer", field("customer_id")));

FDBRecordStore store = FDBRecordStore.newBuilder()
    .setMetaDataProvider(metaData)
    .setContext(context)              // wraps an FDB transaction
    .setKeySpacePath(tenantPath)      // a directory subspace per tenant
    .createOrOpen();

store.saveRecord(order);
RecordQuery query = RecordQuery.newBuilder()
    .setRecordType("Order")
    .setFilter(Query.field("customer_id").equalsValue(42))
    .build();
```

#### Continuations: Beating the 5-Second / 10-MB Limits

A core Record Layer feature is **continuations**. A logical query or scan that would exceed
FoundationDB's transaction limits is broken into a sequence of small independent transactions. Each
transaction processes a segment of work and returns a **continuation token** if more remains; the
caller resumes from that token in a fresh transaction. This lets the Record Layer run effectively
unbounded queries while each underlying transaction stays well within the 5 s / 10 MB envelope.

### The Document Layer

The **FoundationDB Document Layer** exposes a **MongoDB-compatible API** (the MongoDB wire
protocol) for JSON-like document storage, backed by FoundationDB transactions. Applications and
drivers written for MongoDB can talk to it largely unchanged, while gaining FoundationDB's strict
serializability and operational robustness underneath. It demonstrates how a completely different
data model — schemaless documents with their own query operators and indexes — maps cleanly onto the
same key-value core.

### Other Layers and the Ecosystem

The layer concept has produced a broad ecosystem:

- **Queue, graph, time-series, and blob** layers built by the community.
- **Tenant-isolation** patterns built on the directory layer.
- Vendor systems (e.g., Snowflake's metadata, various control planes) that treat FoundationDB as a
  transactional substrate beneath a bespoke layer.

### Designing Your Own Layer: Guidelines

1. **Use the tuple/subspace/directory tools** for all key construction; never hand-roll prefixes.
2. **Keep the layer stateless** — all durable state must live in FoundationDB.
3. **Maintain indexes in the same transaction** as the data they describe, so they can never drift.
4. **Respect transaction limits** — design operations to chunk via continuations or indirection.
5. **Make operations idempotent** to survive `commit_unknown_result` retries.

### Key Takeaways

- The **layer concept** decouples the data model from storage: the core stays minimal, models are
  built as **stateless client libraries** that inherit ACID guarantees.
- A layer just encodes its model into keys and runs inside transactions — even a FIFO queue is a few
  lines.
- The **Record Layer** (Java) adds Protobuf records, schema evolution, rich indexes, a query
  planner, cheap multi-tenancy, and **continuations** to escape transaction limits.
- The **Document Layer** offers a MongoDB-compatible API over FoundationDB.
- You can build your own layer by following the keyspace-design and transactional-index conventions.
