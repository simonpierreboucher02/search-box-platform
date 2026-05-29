# Aerospike
## 1. Introduction and Fundamentals

Aerospike is a distributed, high-performance NoSQL database designed for real-time, mission-critical applications that demand **sub-millisecond latency** at **massive scale**. It combines a key-value and document store with a patented **Hybrid Memory Architecture (HMA)** that keeps the primary index in RAM while persisting data on flash (SSD/NVMe), delivering in-memory speed at a fraction of the cost of pure-RAM systems.

### 1.1 What Is Aerospike?

Aerospike is built around a few core ideas:

- **Real-time performance**: predictable, low-latency reads (typically one I/O per read) and high write throughput, scaling to millions of operations per second.
- **Hybrid Memory Architecture**: indexes in memory, data on SSD — combining the performance profile of in-memory databases with the persistence and cost profile of flash.
- **Linear horizontal scaling**: add nodes to grow capacity and throughput; the cluster self-balances automatically.
- **Strong reliability**: replication, automatic failover, optional **Strong Consistency (SC)** mode, and **Cross Datacenter Replication (XDR)** for geo-distribution.

Aerospike is **schemaless**: records can have different sets of fields (bins), and data types are determined by the values stored, not by a predefined schema.

### 1.2 Editions

| Edition | Description |
| --- | --- |
| **Aerospike Community Edition (CE)** | Free, open-source core database with single-node and small-cluster support. |
| **Aerospike Enterprise Edition (EE)** | Adds XDR, Strong Consistency, rack awareness, fast restart, compression, encryption-at-rest, RBAC security, and enterprise support. |
| **Aerospike Cloud / Database as a Service** | Managed offerings and Kubernetes operator deployments. |

Many enterprise features require a **feature key file** (`features.conf`) that unlocks licensed capabilities.

### 1.3 Use Cases

Aerospike excels where high throughput meets strict latency budgets:

- **AdTech / RTB** — real-time bidding profile stores answering in milliseconds.
- **Fraud detection** — feature stores and decisioning at transaction time.
- **Recommendation & personalization** — user profile and session stores.
- **Financial services** — ledger caches, risk, and digital payments.
- **AI / ML feature stores and Vector Search** — embeddings and similarity search via Aerospike Vector Search (AVS).

### 1.4 Core Terminology

Aerospike's data model maps loosely onto relational concepts but is schemaless:

| Aerospike Concept | Relational Analogy | Notes |
| --- | --- | --- |
| **Namespace** | Database / tablespace | Top-level container with its own storage and policies. |
| **Set** | Table | Optional logical grouping of records. Created implicitly. |
| **Record** | Row | Basic unit of storage, identified by a key. |
| **Bin** | Column | Name/value pair; type is defined by the value. |
| **Key** | Primary key | Hashed into a 20-byte **digest** (RIPEMD-160). |

### 1.5 A First Look at Operations

Aerospike ships with **AQL** (Aerospike Quick Look), a SQL-like CLI for ad-hoc data access, and **asadm** for administration. Here is a minimal AQL session inserting and reading a record:

```sql
-- Connect:  aql -h 127.0.0.1 -p 3000
-- Insert a record into namespace 'test', set 'users', key 'u1'
INSERT INTO test.users (PK, name, age, city)
VALUES ('u1', 'Alice', 34, 'Montreal');

-- Read it back by primary key
SELECT * FROM test.users WHERE PK = 'u1';

-- Update a single bin
INSERT INTO test.users (PK, age) VALUES ('u1', 35);

-- Delete the record
DELETE FROM test.users WHERE PK = 'u1';
```

> Note: As of Tools 8.3.0, AQL is in maintenance mode (security patches only). It remains fully usable for exploration and administration, but production access should use a native client library.

A quick equivalent using the **Python client**:

```python
import aerospike

config = {"hosts": [("127.0.0.1", 3000)]}
client = aerospike.client(config).connect()

key = ("test", "users", "u1")
client.put(key, {"name": "Alice", "age": 34, "city": "Montreal"})

(key, meta, bins) = client.get(key)
print(bins)  # {'name': 'Alice', 'age': 34, 'city': 'Montreal'}

client.close()
```

### 1.6 How Aerospike Differs from Other NoSQL Stores

- **vs. Redis**: Aerospike persists to SSD with automatic clustering and replication, scaling far beyond RAM-limited footprints while keeping low latency.
- **vs. Cassandra / ScyllaDB**: Aerospike's Smart Partitions and Paxos-on-membership design avoid consensus on the read/write hot path, yielding more predictable single-digit-millisecond latencies; it also offers a strong-consistency mode.
- **vs. MongoDB**: Aerospike is optimized for key-value access patterns and operational simplicity at extreme scale, though it supports document-style **Collection Data Types (CDTs)** (lists and maps) with rich server-side operations.

### 1.7 The Aerospike Stack

A typical deployment consists of:

1. **asd** — the Aerospike database server daemon running on each node.
2. **Client libraries** — native, cluster-aware clients (Java, Go, Python, C, C#, Node.js, Rust, REST gateway).
3. **Tools** — `aql`, `asadm` (admin), `asinfo` (info protocol), `asbackup`/`asrestore`.
4. **Optional services** — XDR for replication, Aerospike Vector Search (AVS), Kubernetes Operator, Prometheus exporter.

### Key Takeaways

- Aerospike is a **distributed, shared-nothing NoSQL key-value/document database** built for real-time workloads at scale.
- Its defining feature is the **Hybrid Memory Architecture**: index in RAM, data on SSD, for in-memory speed at flash cost.
- The data model is **schemaless**: namespaces > sets > records > bins, with keys hashed to 20-byte digests.
- Community and Enterprise editions exist; enterprise features (XDR, SC, security, compression) require a **feature key**.
- AQL and native clients provide the developer interface; AQL is now maintenance-only, so prefer native clients for production.
