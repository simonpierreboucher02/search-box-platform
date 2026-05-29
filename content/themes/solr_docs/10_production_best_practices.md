# Apache Solr
## 10. Production Best Practices

This final chapter consolidates the operational disciplines that separate a healthy production Solr deployment from a fragile one: configuration management, commit strategy, monitoring, backups, upgrades, schema evolution, and an operational runbook. It assumes SolrCloud on ZooKeeper as covered in earlier chapters.

### Treat Configuration as Code

Store **configsets** (`solrconfig.xml`, `managed-schema.xml`, stopwords, synonyms) in version control and deploy them to ZooKeeper through automation—never edit live config in ZooKeeper by hand.

```bash
# CI/CD step: upload a versioned configset, then reload affected collections
bin/solr zk upconfig -n products_config -d ./configsets/products/conf -z $ZK_HOST
curl "http://localhost:8983/solr/admin/collections?action=RELOAD&name=products"
```

Keep `security.json` and `solr.in.sh` in the same versioned, reviewed pipeline. Use distinct configsets per environment (dev/stage/prod) or parameterize with `${...}` properties.

### Commit Strategy (Recap and Rules)

Commits cause more production incidents than any other setting. Standard policy:

```xml
<autoCommit>
  <maxTime>15000</maxTime>
  <openSearcher>false</openSearcher>   <!-- durability only -->
</autoCommit>
<autoSoftCommit>
  <maxTime>1000</maxTime>              <!-- NRT visibility -->
</autoSoftCommit>
```

Rules:

- **Never** send `commit=true` per document in production; let auto-commit manage timing.
- Don't soft-commit faster than your relevance/NRT requirement actually needs—frequent soft commits churn caches and searchers.
- Avoid the legacy `optimize`/forced merge except in rare, planned maintenance windows; let the merge policy handle segments. Solr 10's `MergeOnFlushMergePolicy` improves indexing throughput by merging during flush.

### Indexing Discipline

- Batch (hundreds to low thousands of docs per request) and parallelize across multiple client threads.
- Use **`CloudHttp2SolrClient`** (ZooKeeper-aware) so SolrJ routes directly to shard leaders.
- For full reindexes, consider **index aliasing**: build into a new collection, then atomically swap the alias—zero-downtime reindex.

```bash
# Blue/green reindex via collection aliases
curl "http://localhost:8983/solr/admin/collections?action=CREATEALIAS&name=products&collections=products_v2"
```

### Monitoring and Observability

Expose and watch metrics continuously. Solr publishes rich metrics via its **Metrics API** and a **Prometheus exporter**.

```bash
# Built-in metrics endpoint
curl 'http://localhost:8983/solr/admin/metrics?group=core&prefix=QUERY'

# Health/liveness for load balancers and orchestration
curl 'http://localhost:8983/solr/admin/info/health'
```

Key signals to alert on:

| Area | Watch |
|------|-------|
| Latency | p95/p99 query time per collection; slow-query log. |
| Cache | filterCache/queryResultCache hit ratios (low ratio → resize or query change). |
| JVM/GC | heap usage, GC pause time/frequency (analyze GC logs). |
| Indexing | update rate, commit duration, tlog size. |
| Cluster | replica state (active vs. recovering/down), ZooKeeper connectivity, leader churn. |
| Disk | free space (segment merges need headroom—keep well under capacity). |

Run the **Prometheus exporter** and visualize with Grafana for dashboards and alerting.

### Backups and Disaster Recovery

Use the Collections API **BACKUP**/**RESTORE** against a shared filesystem or cloud object store (S3/GCS/HDFS via repository config).

```bash
curl 'http://localhost:8983/solr/admin/collections?action=BACKUP&name=nightly&collection=products&location=/mnt/solr-backups'

curl 'http://localhost:8983/solr/admin/collections?action=RESTORE&name=nightly&collection=products_restored&location=/mnt/solr-backups'
```

Also back up **ZooKeeper** (config, security.json, cluster state) and store backups off-host. Test **restores** regularly—an untested backup is not a backup. Because Solr is rebuildable from your source of truth, document the **full reindex** procedure as an additional recovery path.

### Upgrades

- **Read the release notes** for breaking changes before any major upgrade. Example: **Solr 10** standardized on Jetty's HttpClient internally (dropping Apache HttpClient), requires **Java 21**, and removed several modules (e.g. `jaegertracer-configurator`, `analytics`, `hadoop-auth`).
- Lucene generally reads indexes from **one** major version back; crossing two majors typically requires a **reindex**.
- Upgrade in a **staging environment** first; in SolrCloud perform **rolling restarts** one node at a time, confirming replicas return to `active` before proceeding.
- Pin and track your **Java version**; Solr 10 needs Java 21 for the server.

### Schema Evolution

- Adding a new field is safe and online via the Schema API.
- **Changing a field's type or analyzer requires reindexing** existing documents—analysis changes only affect docs indexed afterward.
- Prefer **dynamic fields** and a catch-all `_text_` field to absorb new attributes without schema churn.
- For risky changes, build into a new collection and **swap an alias** rather than mutating a live index.

### High Availability Posture

- Replication factor **≥ 2** for every shard, with replicas spread across nodes and availability zones via placement rules.
- A **3- or 5-node ZooKeeper ensemble**, monitored independently—Solr cannot function if ZooKeeper loses quorum.
- A load balancer in front of Solr nodes using the **health endpoint**; clients (SolrJ) should be ZooKeeper-aware for leader-routing.
- Practice **failure drills**: kill a leader and confirm automatic re-election and recovery.

### Operational Runbook (Condensed)

1. **Deploy config**: version → `upconfig` → `RELOAD`.
2. **Index**: batched, parallel, auto-commit; alias-swap for full reindex.
3. **Monitor**: dashboards for latency, cache hit ratios, GC, replica health, disk.
4. **Back up**: nightly BACKUP + ZooKeeper export; test RESTORE periodically.
5. **Scale**: ADDREPLICA (PULL) for reads, SPLITSHARD for data growth.
6. **Upgrade**: staging → release notes → rolling restart → verify active replicas.
7. **Recover**: restore from backup or full reindex from source of truth.

### Anti-Patterns to Avoid

- Per-document `commit=true` or aggressive `optimize` in production.
- Giving 100% of RAM to the JVM heap (starves the OS page cache).
- Faceting/sorting on tokenized text fields, or without `docValues`.
- Running an unsecured Solr reachable from untrusted networks.
- Editing live ZooKeeper config by hand instead of through CI/CD.
- Skipping load tests and restore tests before go-live.

### Key Takeaways

- Manage **configsets and security.json as versioned code**; deploy via `upconfig` + `RELOAD`, and use **alias swaps** for zero-downtime reindexing.
- Keep the **commit policy** disciplined (durability via `autoCommit` `openSearcher=false`, visibility via `autoSoftCommit`); avoid per-doc commits and routine `optimize`.
- **Monitor** latency, cache hit ratios, GC, replica state, and disk via the Metrics API / Prometheus exporter, and alert on them.
- **Back up** collections *and* ZooKeeper, test restores, and document a full-reindex recovery path.
- Upgrade carefully (Solr 10 → **Java 21**, Jetty HttpClient, removed modules; reindex across major Lucene jumps) using **staging + rolling restarts**.
- Run **RF ≥ 2**, a healthy **ZooKeeper ensemble**, and rehearse **failover drills** for true high availability.
