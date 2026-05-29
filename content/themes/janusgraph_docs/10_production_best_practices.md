# JanusGraph
## 10. Production Best Practices

This final chapter consolidates everything into an actionable production playbook: choosing and sizing backends, schema discipline, safe data loading, query hygiene, operations, backup/DR, and a go-live checklist. Treat it as the distilled set of rules that keep a JanusGraph deployment healthy at scale.

### Choose the Right Backend Combination

| Workload profile                          | Storage              | Index           |
|-------------------------------------------|----------------------|-----------------|
| High write throughput, AP, on-prem/cloud  | **ScyllaDB** (or Cassandra) | **Elasticsearch** |
| Hadoop-centric, strong consistency        | **HBase**            | **Solr**        |
| Fully managed on GCP                       | **Bigtable**         | **Elasticsearch** |
| Dev / test / small embedded               | **BerkeleyDB**       | **Lucene**      |

- Prefer the dedicated **`scylla`** backend for ScyllaDB clusters.
- Use a **distributed** index backend (ES/Solr) for any multi-node JanusGraph deployment — **Lucene is single-node only**.
- Pin verified versions (1.x line: Cassandra 3.11/4.0, HBase 2.6, ScyllaDB 6.2, ES 7.17.8 bundled, Solr/Lucene 8.11).

### Schema Discipline

- Run with **`schema.default=none`** and **`schema.constraints=true`** so nothing is created implicitly.
- Define the **entire schema up front** — property keys, labels, multiplicities, connections, and indexes — ideally version-controlled (JanusGraph 1.1 **JSON schema** is ideal here).
- **Index every query entry point.** No production query should rely on a full `g.V()` scan.
- Set **`ConsistencyModifier.LOCK`** only on the few keys/indexes that genuinely need uniqueness.

```groovy
mgmt = graph.openManagement()
mgmt.buildIndex('userById', Vertex.class)
    .addKey(mgmt.getPropertyKey('userId'))
    .unique().buildCompositeIndex()
mgmt.setConsistency(mgmt.getGraphIndex('userById'), ConsistencyModifier.LOCK)
mgmt.commit()
```

### Safe Data Loading

- Use **`storage.batch-loading=true`** and a large **`ids.block-size`** for the initial bulk load, then **revert** for steady-state.
- **Pre-deduplicate** input, since batch loading skips uniqueness checks.
- **Commit in bounded batches** (1k–10k mutations) to cap memory and lock hold time.
- For parallel loaders, use **multi-threaded transactions** (`createThreadedTx()`).
- Reindex after adding any index to existing data:

```groovy
mgmt = graph.openManagement()
ManagementSystem.awaitGraphIndexStatus(graph, 'userById').status(SchemaStatus.REGISTERED).call()
mgmt.updateIndex(mgmt.getGraphIndex('userById'), SchemaAction.REINDEX).get()
mgmt.commit()
```

### Query Hygiene

- Start from **indexed `has()` or known ids**; put the **most selective filter first**.
- Always **`limit()`** exploratory queries; cap traversal depth with `times()`/`until()`.
- Use **`simplePath()`** in `repeat()` to avoid runaway cycles.
- Validate plans with **`profile()`** (index usage, timings) and **`explain()`** (applied strategies) before shipping a query.
- Reuse parameterized traversals to maximize **db-cache** hit rates; avoid string-built ad-hoc queries.

```groovy
g.V().has('user','userId', id).out('follows').limit(50).profile().next()
```

### Capacity Planning and Sizing

- Size the **storage cluster** for total graph bytes plus replication (RF=3 typical) and headroom for compaction.
- Size the **index cluster** for the subset of properties in mixed indexes (not the whole graph).
- Size JanusGraph node **heap** for cache + working set; keep GC pauses low (**G1GC/ZGC**).
- Run **at least 3** of each tier for HA; place replicas across availability zones/racks.

### High Availability and Resilience

- Replication and failover come from the **storage backend** — configure RF and rack/AZ awareness there.
- Run **multiple stateless JanusGraph Server** nodes behind a load balancer; a node loss only drops in-flight transactions.
- Clean up dead instance registrations after crashes:

```groovy
mgmt = graph.openManagement()
mgmt.getOpenInstances().each { println it }
mgmt.forceCloseInstance('deadhost:...')   // remove stale registration
mgmt.commit()
```

### Backup and Disaster Recovery

- **Back up at the storage-backend layer** (Cassandra/Scylla snapshots, HBase snapshots, Bigtable managed backups, BerkeleyDB file copies). JanusGraph has no separate data store.
- Back up the **index backend** too, or be prepared to **reindex from storage** after restore (mixed indexes can be rebuilt with `SchemaAction.REINDEX`).
- Keep **schema definitions in source control** (JSON/Groovy) so you can recreate them deterministically.
- Test **restore drills** regularly; a backup you have never restored is a hypothesis, not a backup.

### Observability and Operations

- Enable **`metrics.enabled=true`** with JMX → Prometheus → Grafana.
- Alert on **transaction rollback rate**, **storage op p99 latency**, **GC pause time**, **heap usage**, and **cache hit ratio**.
- Monitor backend health (C*/Scylla, ES/Solr) in the same dashboards.
- Automate schema migrations and run them in a **dedicated management window**; reindexing is I/O-heavy.

### Security Checklist

- TLS on **all three** channels: client↔server, server↔storage, server↔index.
- Enable an **authenticator** on JanusGraph Server; use backend auth as defense in depth.
- Restrict port **8182** to known networks; never expose it publicly.
- Rotate credentials and keystores; store secrets in a secrets manager, not in properties files committed to git.

### Go-Live Checklist

1. Verified backend versions pinned; `local-datacenter`/quorum set for CQL.
2. Explicit schema (`schema.default=none`, `schema.constraints=true`) loaded and version-controlled.
3. All query entry points indexed; `profile()` confirms index usage on critical paths.
4. Bulk load done with batch mode, then reverted; indexes reindexed.
5. db-cache tuned; GC configured for low pause; heap sized.
6. 3+ nodes per tier across AZs; load balancer in front of JanusGraph Server.
7. TLS + authentication enabled everywhere; 8182 locked down.
8. Metrics + alerts live; dashboards include backend health.
9. Backup jobs scheduled and a **restore drill** completed.
10. Runbooks for dead-instance cleanup, reindex, and schema migration written.

### Key Takeaways

- Match the **backend combination** to the workload (ScyllaDB/Cassandra+ES for write-heavy AP; HBase+Solr for Hadoop/CP; Bigtable for managed GCP; BerkeleyDB+Lucene for dev).
- Enforce **strict schema** up front, **index every entry point**, and use **`LOCK` sparingly**.
- Load data with **bounded, batched, multi-threaded** transactions; **reindex** after adding indexes, and revert batch mode afterward.
- Keep queries **indexed, bounded, and profiled**; protect latency with caching and low-pause GC.
- Run **3+ stateless server nodes**, back up at the **storage/index layer**, keep schema in source control, and complete a **restore drill** before go-live.
- Secure **all channels with TLS + auth**, lock down **port 8182**, and ship **metrics, alerts, and runbooks** as part of the deployment.
