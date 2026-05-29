# Couchbase
## 1. Introduction & Fundamentals

Couchbase is a distributed, **memory-first NoSQL document database** that stores data as JSON documents and queries it with **SQL++ (formerly N1QL)**, a SQL dialect for JSON. It combines the flexibility of a document store, the familiarity of SQL, the speed of an in-memory cache, and—since version 8.0—**billion-scale vector search** for AI applications, all in a single platform.

### Why Couchbase Exists

Traditional relational databases enforce rigid schemas and scale vertically. Pure key-value caches are fast but lack query power. Document stores are flexible but often weak on querying and consistency. Couchbase was created to unify these worlds:

- **Document flexibility** — store schemaless JSON, evolve your model freely.
- **SQL familiarity** — query with SQL++ instead of learning a proprietary API.
- **Cache-grade latency** — a managed object cache sits in front of storage by design.
- **Horizontal scale** — add nodes to grow throughput and capacity linearly.
- **Multi-model** — key-value, query, search, analytics, eventing, and vector search in one cluster.

### Editions and Deployment Options

| Option | Description | Best For |
|--------|-------------|----------|
| **Couchbase Capella** | Fully managed DBaaS on AWS, GCP, and Azure | Teams wanting zero ops |
| **Couchbase Server (Enterprise)** | Self-managed, licensed, full feature set | On-prem / private cloud |
| **Couchbase Server (Community)** | Free, open subset of features | Learning, small projects |
| **Couchbase Autonomous Operator** | Kubernetes-native deployment | Containerized platforms |
| **Couchbase Mobile (Lite + Sync Gateway)** | Embedded DB + sync for edge/offline | Mobile and IoT apps |

> Note: Couchbase 8.0 (released October 2025) is the current major line, centered on a unified data platform for high-performance AI applications.

### Core Concepts at a Glance

- **Cluster** — one or more nodes acting as a single logical system.
- **Node** — a single server running Couchbase, hosting one or more **Services**.
- **Service** — a deployable function: Data, Query, Index, Search, Analytics, Eventing, Backup.
- **Bucket** — top-level data container (like a database/keyspace).
- **Scope** — a namespace grouping related collections inside a bucket.
- **Collection** — the smallest container holding documents.
- **Document** — a JSON value identified by a unique **key (document ID)**.

### Your First Document

A document is just JSON with a key. Conceptually:

```json
{
  "type": "airline",
  "id": 10,
  "name": "40-Mile Air",
  "iata": "Q5",
  "icao": "MLA",
  "country": "United States"
}
```

Stored under key `airline_10` in a collection such as `travel-sample.inventory.airline`.

### A First SQL++ Query

SQL++ feels like SQL but operates on JSON. The example below queries the bundled `travel-sample` dataset:

```sql
SELECT name, country
FROM `travel-sample`.inventory.airline
WHERE country = "United States"
LIMIT 5;
```

You can run this in the **Query Workbench** (Web Console), via the `cbq` shell, or from any SDK.

### A First Key-Value Operation (Python SDK)

For lowest latency, access documents directly by key—no query engine involved:

```python
from datetime import timedelta
from couchbase.cluster import Cluster
from couchbase.options import ClusterOptions
from couchbase.auth import PasswordAuthenticator

auth = PasswordAuthenticator("Administrator", "password")
cluster = Cluster("couchbase://localhost", ClusterOptions(auth))
cluster.wait_until_ready(timedelta(seconds=5))

bucket = cluster.bucket("travel-sample")
collection = bucket.scope("inventory").collection("airline")

# Read a document by its key
result = collection.get("airline_10")
print(result.content_as[dict])

# Write a document
collection.upsert("airline_99999", {"type": "airline", "name": "Demo Air"})
```

### When to Choose Couchbase

**Great fit:**
- User profiles, sessions, catalogs, and content with sub-millisecond reads.
- Applications needing both fast key-value access *and* ad-hoc SQL queries.
- AI/RAG workloads needing vector search co-located with operational data.
- Globally distributed apps requiring cross-datacenter replication (XDCR).
- Offline-first mobile/edge apps via Couchbase Mobile.

**Reconsider when:**
- You need rigid relational integrity with many-table foreign-key constraints.
- Heavy analytical OLAP across petabytes is the only use case (though the Analytics/Columnar service helps).

### Consistency Model

Couchbase offers **strong consistency for key-value operations** on a single document (reads/writes go to the active vBucket copy). Query consistency is tunable per request via **scan consistency**:

- `not_bounded` — fastest, may read stale index data (default).
- `request_plus` — waits for indexes to catch up to the moment of the query.
- `at_plus` — waits for indexes to reflect specified mutations.

### Key Takeaways

- Couchbase is a **memory-first, distributed JSON document database** queried with **SQL++**.
- It unifies **key-value, query, search, analytics, eventing, and vector search** in one platform.
- Data is organized as **Bucket → Scope → Collection → Document (JSON)**.
- Deploy as fully managed **Capella**, self-managed **Server**, on **Kubernetes**, or embedded via **Couchbase Mobile**.
- **Couchbase 8.0** (Oct 2025) targets hyperscale AI with billion-scale vector indexing.
- Choose Couchbase when you need both cache-grade latency and rich SQL querying over flexible JSON.
