# JanusGraph
## 9. Scaling, Performance, Security, and Monitoring

Once a JanusGraph deployment leaves development, four concerns dominate: **scaling** the cluster, **tuning performance**, **securing** the data path, and **observing** the system. This chapter covers each with concrete configuration.

### Scaling Model

JanusGraph scales along three independent axes, because its tiers are decoupled:

1. **Storage tier** (Cassandra/ScyllaDB/HBase/Bigtable) — scale out for capacity and write throughput. The graph is partitioned across nodes by the backend.
2. **Index tier** (Elasticsearch/Solr) — scale shards/replicas for search throughput.
3. **JanusGraph compute tier** (server nodes) — add stateless JanusGraph Server instances behind a load balancer for query concurrency.

```
            Load balancer
                 |
   +------+------+------+         (stateless JanusGraph Server nodes)
   | JG1  | JG2  | JG3  |
   +------+------+------+
         |        |
   Storage cluster   Index cluster
   (C*/Scylla/HBase) (ES/Solr)
```

Because JanusGraph Server nodes are **stateless** (state lives in the backends), you scale read/write concurrency simply by adding nodes.

### Graph Partitioning

For very large graphs, enable **explicit partitioning** to control data locality and reduce cross-partition traversals:

```properties
cluster.max-partitions=32          # power of two; set at graph creation
```

- Use **partitioned vertex labels** (`mgmt.makeVertexLabel('x').partition()`) to spread **super-nodes** across partitions.
- Co-locating frequently traversed subgraphs reduces cross-node reads.

### Caching for Performance

JanusGraph has multiple cache layers; the **database-level cache** is most impactful for read-heavy workloads:

```properties
# Database-level (cross-transaction) cache
cache.db-cache=true
cache.db-cache-size=0.25            # fraction of heap (or absolute bytes)
cache.db-cache-time=180000          # ms; tolerated staleness
cache.db-cache-clean-wait=20        # ms
```

Best practices that improve cache hit rates:
- Use **consistent, repeated query shapes**; avoid highly dynamic/ad-hoc query structures.
- **Reuse traversals** and bind parameters rather than string-building queries.
- Note: the db-cache assumes a **single writer per JanusGraph instance** view; tune `db-cache-time` to your tolerance for stale reads on multi-instance setups.

### Backend and JVM Tuning

- **SSD/NVMe storage** on the backend for low read latency.
- **Right-size replication** (e.g., RF=3) and use `QUORUM` consistency for the C*/Scylla CQL backend.
- **Avoid undersized clusters**; monitor read amplification and p99 latency.
- **JVM heap**: size the JanusGraph node heap for cache + working set; use a low-pause collector (e.g., **G1GC**, or **ZGC** on Java 11) and keep GC pauses small for OLTP latency.
- Enable **batch loading** only for bulk ingest, then disable it.

### OLAP / Analytics Scaling

Run heavy whole-graph analytics **offline** with Gremlin OLAP rather than as OLTP:

```groovy
graph = GraphFactory.open('conf/hadoop-graph/read-cql.properties')
g = graph.traversal().withComputer(SparkGraphComputer)
g.V().pageRank().by('rank').values('rank')   // executed on Spark
```

Keep OLAP off the OLTP-serving nodes to protect latency-sensitive traffic.

### Security: Transport Encryption (TLS/SSL)

Secure the client-to-server channel on JanusGraph Server (`gremlin-server.yaml`):

```yaml
ssl:
  enabled: true
  keyStore: server.jks
  keyStorePassword: changeit
  sslEnabledProtocols: [TLSv1.2, TLSv1.3]
```

Secure the JanusGraph-to-backend channels too:

```properties
# Cassandra/CQL SSL
storage.cql.ssl.enabled=true
storage.cql.ssl.truststore.location=/etc/janusgraph/truststore.jks
storage.cql.ssl.truststore.password=changeit

# Elasticsearch over HTTPS with auth
index.search.elasticsearch.ssl.enabled=true
index.search.elasticsearch.http.auth.type=basic
index.search.elasticsearch.http.auth.basic.username=elastic
index.search.elasticsearch.http.auth.basic.password=secret
```

### Security: Authentication and Authorization

JanusGraph Server supports pluggable authentication via TinkerPop's authenticator:

```yaml
authentication:
  authenticator: org.apache.tinkerpop.gremlin.server.auth.SimpleAuthenticator
  config:
    credentialsDb: conf/tinkergraph-credentials.properties
```

- Use the **`SimpleAuthenticator`** (credentials graph) or integrate an external IdP via a custom authenticator.
- Apply **backend-level authentication** (Cassandra `storage.username/password`, ES basic auth) as defense in depth.
- Restrict the **WebSocket port (8182)** with network policies / security groups; never expose it openly.

### Monitoring with Metrics

JanusGraph integrates **Dropwizard Metrics**. Enable globally:

```properties
metrics.enabled=true

# Console reporter (debug)
metrics.console.interval=60000

# CSV reporter
metrics.csv.interval=60000
metrics.csv.directory=/var/log/janusgraph/metrics

# JMX reporter (for Prometheus JMX exporter / VisualVM)
metrics.jmx.enabled=true

# Graphite reporter
metrics.graphite.hostname=graphite.internal
metrics.graphite.interval=60000
```

JanusGraph metrics include:
- Transactions **begun / committed / rolled back**.
- Per-operation **attempts and failures** for each storage backend operation type.
- **Response-time distributions** for each storage backend operation.

You can run **JMX and Slf4j (or Graphite) reporters simultaneously**. Pair the JMX reporter with the **Prometheus JMX exporter** to scrape into Prometheus and visualize in Grafana, alongside backend metrics (Cassandra, Elasticsearch).

### What to Alert On

| Signal                              | Why it matters                          |
|-------------------------------------|-----------------------------------------|
| Transaction rollback/failure rate   | Conflicts, lock contention, backend errors |
| Storage op p99 latency               | Backend saturation / undersizing        |
| JVM GC pause time / heap usage       | Latency spikes, OOM risk                 |
| Cache hit ratio                      | Query-shape churn, cold caches          |
| Backend cluster health (C*/ES)       | Underlying availability                  |

### Key Takeaways

- Scale the **storage**, **index**, and **stateless JanusGraph Server** tiers **independently**; add server nodes behind a load balancer for concurrency.
- Tune the **database cache** (`cache.db-cache*`), use **consistent query shapes**, **SSD backends**, `QUORUM` consistency, and a **low-pause GC** for OLTP latency.
- Run heavy analytics with **Gremlin OLAP / SparkGraphComputer offline**, not on OLTP nodes.
- Secure **all three channels** (client↔server, server↔storage, server↔index) with **TLS**, enable an **authenticator**, and lock down port **8182**.
- Enable **`metrics.enabled=true`** with **JMX/Graphite/CSV reporters**; track transaction outcomes, storage op latency, GC, and cache hit ratio, and alert on rollback rate and p99 latency.
