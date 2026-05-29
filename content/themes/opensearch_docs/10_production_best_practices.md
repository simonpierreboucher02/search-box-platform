# OpenSearch
## 10. Production Best Practices

Running OpenSearch in production means designing for **reliability, security, recoverability, and maintainability** — not just functionality. This chapter consolidates operational best practices into an actionable playbook.

### Cluster Topology

- **Dedicate cluster-manager nodes.** Run **3** (or 5) dedicated, manager-eligible nodes so cluster-state management is isolated from data load and a quorum survives one failure.
- **Separate node roles.** Split data, ingest, ML, and (where useful) dedicated search/coordinating nodes so heavy search does not starve indexing and vice versa.
- **Spread across failure domains.** Distribute nodes across availability zones/racks and use **shard allocation awareness** so primary and replica never share a zone.

```yaml
# Allocation awareness across zones
cluster.routing.allocation.awareness.attributes: zone
node.attr.zone: zone-a
cluster.routing.allocation.awareness.force.zone.values: zone-a,zone-b,zone-c
```

### Index Design

- **Always use explicit mappings.** Disable or constrain dynamic mapping (`"dynamic": "strict"`) to prevent mapping explosions and type surprises.
- **Use multi-fields** (`text` + `keyword`) to support both search and aggregation.
- **Use index templates** so every new time-series index gets consistent settings.
- **Use aliases for everything writers/readers touch** to enable zero-downtime reindexing and rollover.
- **Right-size shards** (10–50 GB) and avoid the over-sharding anti-pattern.

```json
PUT /_index_template/app-logs
{
  "index_patterns": ["app-logs-*"],
  "template": {
    "settings": {
      "number_of_shards": 3,
      "number_of_replicas": 1,
      "refresh_interval": "30s"
    },
    "mappings": { "dynamic": "strict", "properties": {
      "@timestamp": { "type": "date" },
      "service":    { "type": "keyword" },
      "level":      { "type": "keyword" },
      "message":    { "type": "text" }
    } }
  }
}
```

### Data Lifecycle

- **Automate with ISM.** Roll over by size/age, force-merge and reduce replicas on warm indices, migrate to cheaper tiers, and delete on schedule.
- **Use rollover with a write alias** so writers never need to know the current index name.
- **Use searchable snapshots** to keep cold data queryable at low cost.

### Resilience and High Availability

- **Run at least 1 replica** for every production index (`number_of_replicas >= 1`) so a node loss never loses data and reads stay available.
- **Keep clusters green.** Investigate yellow/red promptly; red means a primary is unavailable.
- **Test node-failure scenarios** and recovery times before they happen.

### Backups: Snapshots

Snapshots are the **only supported backup mechanism**. Register a repository (S3, GCS, Azure, shared FS) and schedule recurring snapshots.

```json
// Register an S3 repository
PUT /_snapshot/prod-backups
{
  "type": "s3",
  "settings": { "bucket": "my-os-snapshots", "region": "us-east-1", "base_path": "prod" }
}

// Take a snapshot
PUT /_snapshot/prod-backups/snap-2026-05-29?wait_for_completion=false
{ "indices": "app-logs-*,products", "include_global_state": false }

// Restore
POST /_snapshot/prod-backups/snap-2026-05-29/_restore
{ "indices": "products", "rename_pattern": "products", "rename_replacement": "products_restored" }
```

Automate snapshots with the **Snapshot Management (SM)** plugin:

```json
POST /_plugins/_sm/policies/daily-snapshots
{
  "description": "Daily snapshots, retain 30 days",
  "creation": { "schedule": { "cron": { "expression": "0 2 * * *", "timezone": "UTC" } } },
  "deletion": { "condition": { "max_age": "30d", "min_count": 7 } },
  "snapshot_config": { "repository": "prod-backups", "indices": "*" }
}
```

### Security Hardening (Recap)

- Remove **all demo certificates and demo users**; rotate the `admin` credential.
- Enforce **TLS** on transport and HTTP; verify hostnames.
- Integrate an enterprise IdP (OIDC/SAML/LDAP) for human users; use API keys/service users for apps.
- Apply **least-privilege roles**, with DLS/FLS for sensitive data.
- Enable **audit logging** and restrict access to the Security REST API.
- Keep OpenSearch updated within its supported version window.

### Capacity Planning and Upgrades

- **Benchmark with OpenSearch Benchmark** against realistic data and queries before launch and after major changes.
- **Plan for growth:** size for peak indexing plus search concurrency, with headroom for node failures.
- **Upgrade with rolling restarts.** Minor upgrades within a major line support rolling upgrades; disable shard allocation during the restart of each node:

```json
PUT /_cluster/settings
{ "persistent": { "cluster.routing.allocation.enable": "primaries" } }
// ... restart node, wait for it to rejoin ...
PUT /_cluster/settings
{ "persistent": { "cluster.routing.allocation.enable": "all" } }
```

- **Always snapshot before upgrading.** Read release notes for breaking changes (e.g., NMSLIB removed in 3.0, Lucene 10, JDK 21+).
- The **Kubernetes Operator** (3.x) supports quorum-safe rolling restarts, TLS hot reload, and multi-tenant deployments for orchestrated upgrades.

### Observability and Alerting

- Ship cluster metrics to **Prometheus/Grafana** (via the metrics endpoint) or use **Performance Analyzer**.
- Configure **alerts** on heap usage, disk watermarks, thread-pool rejections, cluster status, and indexing/search latency.
- Enable **slow logs** to catch pathological queries before users complain.

### Production Readiness Checklist

| Area | Check |
|------|-------|
| Topology | 3+ dedicated managers, role separation, multi-AZ awareness |
| Indexing | Explicit mappings, templates, right-sized shards, tuned refresh |
| Lifecycle | ISM policies, rollover with write alias |
| HA | >= 1 replica per index, green health |
| Backups | Snapshot repo + automated SM policy, tested restore |
| Security | No demo certs/users, TLS, IdP, least privilege, audit logs |
| Monitoring | Metrics + alerts on heap, disk, rejections, latency, status |
| Upgrades | Snapshot first, rolling restart, release-note review |

### Key Takeaways

- Design for failure: dedicated managers, role separation, replicas, and multi-zone allocation awareness keep the cluster green through outages.
- Use explicit mappings, templates, aliases, right-sized shards, and ISM-driven lifecycle automation for maintainable indices.
- Snapshots are the only backup mechanism — automate them with Snapshot Management and regularly test restores.
- Harden security (no demo certs/users, TLS, enterprise IdP, least privilege, audit logs) and keep the version supported.
- Benchmark, snapshot before rolling upgrades, and continuously monitor heap, disk watermarks, thread-pool rejections, latency, and cluster status with alerting.
