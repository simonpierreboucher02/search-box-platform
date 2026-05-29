# LanceDB
## 3. Architecture: Embedded and Object-Storage Native

LanceDB's architecture is defined by two design choices that set it apart from most vector databases: it is **embedded** (runs in-process, no server) and **object-storage native** (separates storage from compute and persists data as files). Together these decisions make LanceDB cheap to operate, simple to deploy, and capable of scaling to petabytes.

### The Embedded Model

Like **SQLite** or **DuckDB**, LanceDB runs as a library inside your application process. There is no daemon, no socket, no cluster coordinator. When you call `lancedb.connect(...)`, you are simply opening a handle to a directory or object-store location.

Benefits of the embedded model:

- **Zero deployment overhead** — `pip install lancedb` and you have a database.
- **No network latency** for local queries — vector search happens in your process.
- **Trivial reproducibility** — the database is just files you can copy, version, or share.
- **Same code, multiple targets** — point the connection at a local path, an S3 bucket, or LanceDB Cloud without changing query logic.

### Separation of Storage and Compute

In LanceDB, **data lives in storage** (a filesystem or object store) and **computation happens wherever your code runs**. There is no always-on storage node. This is fundamentally different from databases that keep data resident in a running server's memory and disk.

Consequences of this design:

- You can store **terabytes or petabytes** on cheap object storage and only pay for what you read.
- Multiple readers can query the same dataset concurrently from different machines.
- Compute can **scale to zero** when idle — nothing is running between queries.
- Backups are as simple as snapshotting an object-store prefix.

### The Rust Core and Polyglot SDKs

Under the hood, LanceDB is implemented in **Rust** for performance and memory safety. The Python, JavaScript/TypeScript, and Rust SDKs are thin bindings over this shared core, so behavior is consistent across languages.

```python
import lancedb

# Local embedded usage
db = lancedb.connect("./local_db")

# Object-storage usage — same API, different URI
db = lancedb.connect("s3://my-bucket/lancedb")

# Managed cloud — same API, add an API key and region
db = lancedb.connect(
    uri="db://my-database",
    api_key="sk_...",
    region="us-east-1",
)
```

```typescript
import * as lancedb from "@lancedb/lancedb";

const db = await lancedb.connect("./local_db");
const table = await db.openTable("documents");
```

### Query Engine: Arrow + DataFusion

LanceDB uses **Apache Arrow** as its in-memory representation and **Apache DataFusion** as its query engine. When you issue a search with filters and projections, LanceDB:

1. Parses the request (vector query, filter predicate, columns to select).
2. Uses **scalar indexes** and **fragment statistics** to prune data that cannot match.
3. Uses the **vector index** (e.g., IVF_PQ) to find candidate rows.
4. Reads only the needed columns from only the needed fragments (column + fragment pruning).
5. Re-ranks and returns Arrow record batches.

This pushdown architecture means a filtered vector search reads a tiny fraction of the dataset.

### Asynchronous and Synchronous Clients

The Python SDK offers both a **synchronous** and an **asynchronous** client. The async client (`lancedb.connect_async`) is recommended for high-throughput services and is the more actively developed surface.

```python
import lancedb

async def main():
    db = await lancedb.connect_async("./local_db")
    table = await db.open_table("documents")
    results = await table.search([0.1, 0.2, 0.3]).limit(5).to_pandas()
    return results
```

### Deployment Topologies

| Topology | Storage | Compute | Best for |
|----------|---------|---------|----------|
| **Local embedded** | Local disk | Your app process | Prototyping, single-node apps |
| **Embedded on object store** | S3 / GCS / Azure | Your app / workers | Scalable self-managed deployments |
| **LanceDB Cloud** | Managed object store | Managed serverless | Hands-off production |
| **LanceDB Enterprise** | Your cloud / VPC | Dedicated managed | Large-scale, compliance-sensitive |

### Concurrency and Consistency

Because Lance uses **multi-version concurrency control (MVCC)**, each write produces a new immutable version referenced by a manifest. Readers always see a consistent snapshot. Concurrent writers are coordinated through atomic manifest commits; conflicting commits can be retried. On object stores like S3 that historically lacked atomic operations, a commit-coordination mechanism (e.g., a manifest store or DynamoDB-based locking) ensures correctness.

### Key Takeaways

- LanceDB is **embedded** (runs in your process) and **storage/compute separated**.
- Data persists as **Lance files** on local disk or object storage; compute scales to zero.
- A shared **Rust core** powers Python, JS/TS, and Rust SDKs with identical semantics.
- **Arrow + DataFusion** enable aggressive filter and column pushdown.
- **MVCC** provides snapshot-consistent reads and safe concurrent writes.

### References

- Architecture overview: https://docs.lancedb.com/
- DeepWiki overview: https://deepwiki.com/lancedb/lancedb/1-overview
