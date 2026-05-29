# RavenDB
## 2. Architecture: Document Store, ACID & the Voron Storage Engine

This chapter explains how RavenDB is built internally: the storage engine **Voron**, how it delivers **ACID transactions**, how concurrent access is isolated, and how the server is layered from disk pages up to the document model.

### Layered Architecture

From the bottom up, a single RavenDB node is composed of:

| Layer                | Responsibility                                                      |
|----------------------|--------------------------------------------------------------------|
| **Voron**            | ACID, memory-mapped, B+Tree storage engine (the durability layer). |
| **Transaction merger** | Batches many logical write transactions into one physical commit. |
| **Document model**   | JSON documents, collections, metadata, change vectors.            |
| **Indexing engine**  | Corax / Lucene background index builders.                          |
| **Query engine**     | Parses and executes RQL against indexes.                           |
| **Cluster (Rachis)** | Raft consensus for cluster-wide operations.                        |
| **Replication**      | Master-to-master document propagation between nodes.              |
| **HTTP / Studio**    | REST API and the embedded web management UI.                       |

### Voron: The Storage Engine

**Voron** is RavenDB's own storage engine (introduced in RavenDB 3.0, replacing the earlier ESENT engine). It is:

- A **single-writer, multiple-reader** engine built on **memory-mapped files**.
- Organized as **B+Trees** ("trees") of fixed-size **pages** (default 8 KB).
- **Fully ACID** via a **Write-Ahead Journal (WAJ)**.
- Uses **MVCC** (Multi-Version Concurrency Control) with **snapshot isolation**.

Voron stores everything in a single data file (`Raven.voron`) plus journal files. Logical "tables" inside Voron include the documents store, the indexes' own state, the schema, and counters.

### How ACID Is Achieved

RavenDB transactions are **A**tomic, **C**onsistent, **I**solated, and **D**urable on a single node.

**Atomicity & Durability — the Write-Ahead Journal.** Every modification in a transaction is first appended to a **journal file** and flushed (`fsync`) to disk before the transaction is acknowledged as committed. The actual data pages are written to the main data file later, asynchronously. If the process crashes, on restart Voron **replays the journal** to bring the data file to a consistent committed state. A transaction is therefore either fully on disk or not at all.

```
write request -> modify pages in memory (scratch)
             -> append changes to journal
             -> fsync journal       (commit point: durability guaranteed)
             -> ack to client
             -> (later) flush data pages to main file -> recyclable journal
```

**Isolation — snapshot via Page Translation Tables.** Each transaction sees a consistent **snapshot** of the database. Voron maintains a **Page Translation Table (PTT)** mapping logical pages to physical page versions. A write transaction creates new versions of modified pages in **scratch space**; readers continue to see the older versions until the writer commits. This gives **snapshot isolation** with no read locks blocking writers and no writers blocking readers.

**Consistency.** Because there is a single writer at a time per storage environment, all integrity rules (unique IDs, index consistency, atomic multi-document batches) are enforced without contention.

### Transaction Merging

Voron permits only **one write transaction at a time**. A naive design would serialize all writers and kill throughput. RavenDB solves this with a **transaction merger**: incoming logical write transactions are queued and **merged into a single physical Voron transaction**, committed together with one `fsync`. This amortizes the expensive disk sync across many operations and is why RavenDB can sustain high write throughput (well over 100,000 writes/sec on commodity hardware).

### Transaction Modes

RavenDB exposes a per-database **transaction mode** that controls durability vs. throughput:

| Mode             | Behavior                                                                 |
|------------------|--------------------------------------------------------------------------|
| **Safe** (default) | Every transaction is `fsync`-ed before acknowledgment. Full durability. |
| **Lazy**         | Acknowledges before `fsync`; flushes in batches. Higher throughput, a small window of risk on power loss. |

You can opt into lazy commits per `SaveChanges` for performance-sensitive bulk work:

```csharp
session.Advanced.WaitForFlushAfterSaveChanges(); // ensure durability
// or use bulk insert for very high throughput (below)
```

### ACID Reads and the "Include" Optimization

Reads by document ID are ACID and always return the latest committed version. You can fetch related documents in a single round-trip with **`Include`**, avoiding N+1 queries:

```csharp
var order = session.Include<Order>(o => o.CompanyId)
                   .Load("orders/1-A");
var company = session.Load<Company>(order.CompanyId); // no server call - already loaded
```

### Eventual Consistency Lives Only in Indexes

A critical architectural point: **documents are ACID, but indexes are eventually consistent (BASE)**. When you write a document, it is immediately durable and readable **by ID**. The background indexing process then updates indexes asynchronously, so a **query** might briefly not reflect the latest write — this state is called **stale**. You can wait for non-stale results when needed:

```csharp
var results = session.Query<Product>()
    .Customize(x => x.WaitForNonStaleResults(TimeSpan.FromSeconds(10)))
    .Where(p => p.Category == "Beverages")
    .ToList();
```

This separation is deliberate: it keeps writes fast and consistent while letting expensive index maintenance happen off the write path.

### Bulk Insert for High Throughput

For loading large datasets, the **bulk insert** API bypasses session tracking and streams documents in optimized batches:

```csharp
using (var bulk = store.BulkInsert())
{
    for (int i = 0; i < 1_000_000; i++)
        bulk.Store(new Product { Name = $"Item {i}" });
} // disposed -> remaining batch flushed
```

### Storage Layout on Disk

A database directory typically contains:

```
Databases/Northwind/
  Raven.voron            # main data file (memory-mapped)
  Journals/*.journal     # write-ahead journal files
  Indexes/<IndexName>/   # each index has its own Voron environment
  Temp/                  # scratch space for active transactions
```

Each **index has its own isolated Voron environment**, so corrupting or rebuilding one index never affects documents or other indexes.

### Key Takeaways

- **Voron** is RavenDB's single-writer/multi-reader, memory-mapped, B+Tree storage engine.
- **ACID** is delivered through a **Write-Ahead Journal** (atomicity/durability) and **MVCC snapshot isolation** via **Page Translation Tables**.
- A **transaction merger** combines many logical writes into one physical commit for high throughput.
- **Documents are ACID**; **indexes are eventually consistent** and may be briefly **stale**.
- Each **index** and the document store live in **separate Voron environments** on disk for isolation and resilience.
