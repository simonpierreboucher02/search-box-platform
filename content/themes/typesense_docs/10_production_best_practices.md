# Typesense
## 10. Production Best Practices

This final chapter consolidates operational guidance for running Typesense reliably at scale: capacity planning, deployment topology, schema and relevance hygiene, ingestion discipline, security, observability, backups, and upgrades.

### Capacity Planning

- **RAM is the binding constraint** — the whole index lives in memory. Budget **~2–3× raw data size**, more when using heavy faceting or high-dimensional vector fields (HNSW indexes are memory-intensive).
- **CPU** governs query concurrency and ingestion throughput. Use `--thread-pool-size` to match cores.
- Set `--max-memory-ratio` to cap the fraction of system RAM the index may consume, leaving headroom for the OS and request buffers.
- Load-test with production-shaped data and query mix before launch; watch p95/p99 `search_time_ms`, not just averages.

### Deployment Topology

- Run a **3-node Raft cluster** for high availability (tolerates 1 node loss); use **5 nodes** only when you must tolerate 2 failures (accepting higher write latency).
- Keep the **peering port 8107 private** and the **API port 8108** behind TLS + a load balancer.
- On Kubernetes, use a **StatefulSet** with per-pod PVCs and stable DNS for the nodes file.
- Point SDK clients at **all nodes** with `numRetries` so failover is transparent.

### Schema & Relevance Hygiene

- Mark `facet: true` and `sort: true` **only** where needed — each adds memory/compute cost.
- Set `index: false` for store-only fields you never search (e.g. image URLs) to shrink the index.
- Use `default_sorting_field` and explicit `query_by_weights` to encode business relevance.
- Apply `stem` and `locale` for the right languages; use `optional: true` for sparse fields.
- Maintain **synonyms** and **curation/overrides** as first-class, version-controlled assets (top-level, shareable in v30).
- Continuously evaluate relevance with a labeled query set; tune `query_by_weights`, typo thresholds, and (for hybrid) `alpha`.

### Ingestion Discipline

- Prefer **bulk import (JSONL)** over many single writes; **parse the per-line response** and retry only failed documents.
- Keep concurrent imports **≤ N − 2 cores**; batch client-side for very large datasets.
- Choose the right action: `emplace` for resilient mixed batches, `update`/`PATCH` for partial changes, `upsert` for full replace.
- For full reindexes, build a new collection and **swap a collection alias atomically** — zero downtime.
- Drive freshness with CDC/upserts; run periodic full rebuilds for correctness (hybrid sync).

### Security Checklist

- Never expose the **admin/bootstrap key**; issue **least-privilege keys** per service.
- Use **scoped search keys** with embedded `filter_by` for multi-tenant isolation; generate them server-side from a search-only parent.
- Enforce **HTTPS/TLS** everywhere; restrict **CORS** to known origins.
- Set short `expires_at` and **rotate keys** regularly; revoking a parent invalidates its scoped children.
- Rate-limit and/or front public search endpoints with a WAF.

### Observability & Monitoring

Expose metrics to your monitoring stack (Prometheus, Datadog, etc.).

```bash
# Aggregate stats: requests/s, latency, write queue, pending writes
curl http://localhost:8108/stats.json \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"

# System metrics: memory, CPU, disk usage
curl http://localhost:8108/metrics.json \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"

# Cluster/node role and health
curl http://localhost:8108/health
curl http://localhost:8108/debug -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

**Alert on:** memory utilization near `max_memory_ratio`, growing write/search queue, rising p99 latency, lost quorum (a node not in `LEADER`/`FOLLOWER` state), and disk filling in `--data-dir`.

#### Search Analytics

Enable Typesense's analytics features to capture popular queries and **no-results queries** — the highest-signal input for improving synonyms, curation, and content gaps.

```bash
# Example: register a popular-queries analytics rule
curl -X POST "http://localhost:8108/analytics/rules" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -d '{
    "name": "popular_queries",
    "type": "popular_queries",
    "params": {
      "source": {"collections": ["products"]},
      "destination": {"collection": "product_queries"},
      "limit": 1000
    }
  }'
```

### Backups & Disaster Recovery

- Take periodic **snapshots** of the data directory:

```bash
curl "http://localhost:8108/operations/snapshot?snapshot_path=/backups/ts-$(date +%F)" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" -X POST
```

- Copy snapshots to durable off-host storage (e.g. object storage); test **restore** regularly.
- Keep an independent source of truth (your primary DB) so you can fully rebuild collections if needed.
- Document a recovery runbook: restore snapshot → start node → verify counts → repoint alias.

### Upgrades

- **Snapshot first.**
- Roll upgrades **one node at a time**: upgrade followers, let each re-sync and rejoin quorum, upgrade the **leader last**.
- Pin exact image tags (e.g. `typesense/typesense:30.2`) — avoid `latest` in production.
- Review release notes for breaking changes (e.g. v30 moved synonyms & curations to top-level resources).

### Performance Tuning Quick Reference

| Lever | Effect |
|-------|--------|
| `query_by_weights`, `sort_by` | Relevance shaping |
| `num_typos`, `*_tokens_threshold` | Recall vs precision |
| `exclude_fields` (esp. vectors) | Smaller, faster responses |
| `per_page` / pagination | Response size & latency |
| `alpha` (hybrid) | Keyword vs semantic balance |
| `batch_size`, import concurrency | Ingestion throughput |
| `max_facet_values` | Facet response cost |
| `cache_ttl` (search caching) | Repeat-query latency |

### Go-Live Checklist

- [ ] 3-node HA cluster, TLS enabled, port 8107 private
- [ ] RAM sized to 2–3× data; `max_memory_ratio` set; load-tested p99
- [ ] Least-privilege keys; scoped search keys for multi-tenancy; admin key never client-side
- [ ] Bulk ingestion with response parsing; alias-based reindexing
- [ ] Monitoring + alerts on memory, queue, latency, quorum, disk
- [ ] Search analytics capturing no-results queries
- [ ] Automated, tested snapshot backups off-host
- [ ] Rolling-upgrade + recovery runbooks documented; image tags pinned

### Key Takeaways

- Size **RAM to 2–3× data**, cap with `max_memory_ratio`, and load-test **p95/p99** before launch.
- Default to a **3-node HA cluster** with TLS, private peering, and clients pointed at all nodes.
- Keep the index lean (`facet`/`sort`/`index` only where needed) and treat relevance, synonyms, and curation as tuned, versioned assets.
- Ingest via **bulk JSONL** with per-line error handling and **alias-based zero-downtime reindexing**.
- Monitor `stats.json`/`metrics.json`, alert on memory/queue/latency/quorum, and mine **no-results analytics**.
- Take **tested snapshot backups**, perform **rolling one-node-at-a-time upgrades** (leader last), and pin image tags.
