# JanusGraph
## 4. Storage Backends

The **storage backend** is where JanusGraph persists the actual graph: vertices, edges, and properties. JanusGraph supplies a storage-adapter interface and ships standard adapters for **Apache Cassandra (CQL)**, **Apache HBase**, **Google Cloud Bigtable**, **ScyllaDB**, and **Oracle BerkeleyDB Java Edition**. This chapter compares them and shows how to configure each.

### The Common Data Model

All distributed backends here share the **BigTable-style ordered key/column model**: each vertex is a row, its edges and properties are sorted columns. JanusGraph relies on this ordering to make a vertex-plus-edges read a single sequential scan. BerkeleyDB provides the same logical model on a single node via an ordered B-tree.

### Choosing a Backend (CAP Trade-offs)

| Backend       | Topology            | CAP lean                          | Best for                                        |
|---------------|---------------------|-----------------------------------|-------------------------------------------------|
| **Cassandra** | Distributed, P2P    | **AP** (availability + partition) | Large clusters, high write availability         |
| **ScyllaDB**  | Distributed, P2P    | AP, Cassandra-compatible          | Same as Cassandra but much higher throughput    |
| **HBase**     | Distributed, master | **CP** (consistency + partition)  | Hadoop ecosystems, strong consistency           |
| **BigTable**  | Managed (GCP)       | CP, fully managed                 | GCP-native, no ops overhead                      |
| **BerkeleyDB**| Single node, embedded | **ACID**, local                 | Development, testing, small embedded graphs      |

> Reported benchmarks have shown **ScyllaDB** delivering markedly higher insert throughput than Cassandra and HBase (multiples of Cassandra's edge-insert throughput in published comparisons), thanks to its C++ shard-per-core engine. Validate on your own workload.

### Apache Cassandra (CQL Adapter)

The **`cql`** backend is the standard distributed choice. It connects over the native CQL protocol.

```properties
storage.backend=cql
storage.hostname=10.0.0.1,10.0.0.2,10.0.0.3
storage.port=9042
storage.cql.keyspace=janusgraph
storage.cql.local-datacenter=dc1
# Authentication
storage.username=cassandra
storage.password=secret
# Replication (applied at keyspace creation)
storage.cql.replication-factor=3
storage.cql.read-consistency-level=QUORUM
storage.cql.write-consistency-level=QUORUM
```

Notes:
- `local-datacenter` is **required** for the modern driver's load-balancing policy.
- Use **`QUORUM`** read/write for strong-enough consistency across replicas.
- Cassandra 3.11 and 4.0 are verified for the 1.x line.

### ScyllaDB

ScyllaDB is **API-compatible with Cassandra**, so it works with the `cql` backend; JanusGraph also ships a dedicated **`scylla`** backend that is better optimized (e.g., shard-aware routing).

```properties
# Option A: generic CQL adapter
storage.backend=cql
storage.hostname=scylla1,scylla2,scylla3
storage.cql.keyspace=janusgraph
storage.cql.local-datacenter=dc1

# Option B: dedicated, optimized adapter
storage.backend=scylla
storage.hostname=scylla1,scylla2,scylla3
storage.scylla.keyspace=janusgraph
```

ScyllaDB 6.2 is verified for JanusGraph 1.1. Prefer the `scylla` backend to benefit from shard awareness and lower TCO at high throughput.

### Apache HBase

HBase favors **consistency** and integrates tightly with Hadoop/HDFS.

```properties
storage.backend=hbase
storage.hostname=zk1,zk2,zk3          # ZooKeeper quorum
storage.hbase.table=janusgraph
storage.hbase.ext.zookeeper.znode.parent=/hbase
# Region pre-splitting for bulk load
storage.hbase.region-count=20
```

HBase 2.6 is verified for JanusGraph 1.1. HBase reads JVM/cluster settings from `hbase-site.xml` on the classpath; `storage.hbase.ext.*` passes through arbitrary HBase config keys.

### Google Cloud Bigtable

Bigtable is a fully managed, HBase-API-compatible service on GCP. JanusGraph uses the HBase adapter with the Bigtable HBase client.

```properties
storage.backend=hbase
storage.hbase.ext.google.bigtable.project.id=my-gcp-project
storage.hbase.ext.google.bigtable.instance.id=my-bigtable-instance
storage.hbase.ext.hbase.client.connection.impl=com.google.cloud.bigtable.hbase2_x.BigtableConnection
storage.hbase.table=janusgraph
```

Bigtable removes cluster operations entirely and scales horizontally on demand — a strong fit for GCP-native deployments.

### Oracle BerkeleyDB Java Edition

BerkeleyDB (`berkeleyje`) is an **embedded, single-node, ACID** store — ideal for development, tests, and small graphs. It is not for multi-node deployments.

```properties
storage.backend=berkeleyje
storage.directory=/var/lib/janusgraph/bdb
# Cache for the BDB environment
storage.berkeleyje.cache-percentage=65
# 1.1+ : override arbitrary BerkeleyJE EnvironmentConfig settings
storage.berkeleyje.ext.je.cleaner.threads=4
```

BerkeleyJE 7.5 is verified. JanusGraph 1.1 added the ability to override arbitrary BerkeleyJE settings via `storage.berkeleyje.ext.*`.

### Bulk Loading

For large initial ingests, enable **batch loading** to relax consistency checks and improve throughput, then turn it off:

```properties
storage.batch-loading=true
# Increase the buffer/queue sizes during bulk load
storage.buffer-size=20480
ids.block-size=10000000   # larger ID block reduces ID-allocation round trips
```

> With `storage.batch-loading=true`, JanusGraph **skips uniqueness checks**. Ensure your data is clean (or pre-deduplicated) before enabling it.

### ID Allocation

JanusGraph allocates vertex IDs in **blocks** from the storage backend to avoid per-write coordination. Tune `ids.block-size` upward for write-heavy bulk loads, and tune `ids.renew-timeout` if you see ID-pool exhaustion under heavy concurrency.

### Key Takeaways

- Standard storage backends are **Cassandra (cql)**, **ScyllaDB (cql/scylla)**, **HBase**, **Bigtable (via HBase adapter)**, and **BerkeleyDB (berkeleyje)**.
- **Cassandra/ScyllaDB** lean **AP** (availability); **HBase/Bigtable** lean **CP** (consistency); **BerkeleyDB** is single-node **ACID**.
- All distributed backends share an **ordered key/column model**, making vertex-plus-edges a single row read.
- Configure consistency with `storage.cql.read/write-consistency-level=QUORUM`; always set `local-datacenter` for CQL.
- Use **`storage.batch-loading=true`** plus a larger **`ids.block-size`** for bulk ingest — but only with clean data, since uniqueness checks are skipped.
- Prefer the dedicated **`scylla`** backend for shard-aware, high-throughput ScyllaDB clusters; use **Bigtable** for managed GCP deployments.
