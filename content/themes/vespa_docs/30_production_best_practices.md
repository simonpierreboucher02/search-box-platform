# Vespa
## 30. Production Best Practices

This final chapter consolidates the operational, modeling, and relevance lessons from the preceding topics into a checklist for running Vespa reliably at scale. The themes are recurring: model data for the operations you actually perform, keep ranking phased and bounded, plan capacity around memory, secure everything, and treat the application package as code.

### Schema And Data Modeling

- **Match field types to operations**: `index` for text relevance, `attribute` for filter/sort/group/rank and **frequent partial updates**, `summary` only for fields you return.
- **Add `fast-search`** to selective filter attributes; skip it on low-cardinality post-filter fields.
- **Keep summaries lean** — define a minimal `document-summary` for list views and fetch heavy fields only when needed.
- **Quantize vectors** (`bfloat16`/`int8`, binarization + hamming) when precision allows — memory is the dominant vector cost.
- **Use references/imported fields** instead of denormalizing data that changes independently.
- **Chunk thoughtfully** for RAG: chunk size affects both retrieval precision and LLM context quality.

### Ranking Discipline

- **Phase your ranking**: cheap first-phase over all matches → moderate second-phase per node → expensive global-phase on the merged top-K.
- **Bound `rerank-count`** at every stage; tune it against a labeled eval set (nDCG/recall), not intuition.
- **Push cross-encoders / big ONNX models to global-phase** only.
- **Normalize/fuse hybrid signals** with `reciprocal_rank_fusion` or `normalize_linear` rather than raw sums.
- **Expose tuning as query inputs** (`query(alpha)`) so you can A/B test without redeploying.
- **Instrument relevance** with `match-features`/`summary-features` and keep an offline evaluation harness.

### Query Efficiency

- Use **`weakAnd`** for multi-term text retrieval; add **selective filters** to shrink the candidate set early.
- Mark filter-only terms **`{ranked:false}`** so they don't distort BM25.
- Set realistic **`timeout`** and enable **soft timeout** so latency stays bounded under load.
- For very large corpora, cap work with **match-phase** limits.
- Right-size **threads-per-search** for your latency/throughput point.

### Capacity And Scaling

- **Plan RAM first**: attributes + HNSW are memory-resident; size `docs × (attr_bytes + dims × cell_bytes × searchable_copies)` plus overhead and failure headroom.
- **Scale the right tier**: nodes-per-group for corpus/latency, groups for QPS, container nodes for request CPU.
- **Respect feed-block limits**; scale before hitting them — blocking is a safety valve, not steady state.
- **Use auto-scaling ranges** on Vespa Cloud with sensible floors and ceilings.
- **Benchmark with production-like queries, corpus, and ranking** before sizing decisions.

### Reliability

- Set **`redundancy >= 2`** in production; choose **`searchable-copies`** balancing failover speed vs. cost.
- Run **3 config servers** (self-hosted) for quorum; Vespa Cloud manages this.
- Rely on **graceful degradation**: read `coverage`/`degraded` in responses and decide retry/caveat behavior.
- Test **node-loss recovery** and rebalancing under load before you need it.
- Use **conditional (test-and-set)** writes for correctness on concurrent mutations.

### Deployment Hygiene

- Treat the **application package as code**: version it in Git, review changes, deploy through CI/CD.
- Use **`vespa deploy --dry-run`** / staging zones before production.
- Gate destructive changes with **`validation-overrides.xml`** and document why.
- On Vespa Cloud, use **`deployment.xml`** with **block windows** and **canary delays** for safe, region-by-region rollouts.
- Keep **schema migrations** incremental; add fields before populating, remove only after backfill.

### Security

- **mTLS everywhere**; on Cloud it's default. Self-hosted: configure `VESPA_TLS_CONFIG_FILE` with capability-based peer auth.
- **Separate identities** for feed vs. query; scope clients to **read** or **write**.
- Keep **private keys out of the package** and off content nodes; rotate certs/tokens on schedule.
- For sensitive RAG data, prefer **local LLMs** so data never leaves the network.

### Observability

- Export to **Prometheus/Grafana, Datadog, or CloudWatch**; build dashboards for **p95/p99 latency, QPS, feed throughput, resource usage, coverage/degraded, and rebalancing**.
- **Alert before feed-block** (memory/disk) and on **node-down / coverage < 100%**.
- Use **`trace.level`** + access logs to diagnose specific slow queries.
- Correlate Vespa retrieval latency with **LLM-call latency** for RAG.

### Pre-Launch Checklist

| Area | Checked |
|------|---------|
| Field types match operations; summaries lean | ☐ |
| Ranking phased with bounded rerank-count; eval harness in place | ☐ |
| Selective filters + weakAnd; timeouts set | ☐ |
| RAM sized for attributes/HNSW + headroom; benchmarked | ☐ |
| Redundancy ≥ 2; node-loss recovery tested | ☐ |
| Package in Git; CI/CD with staging; validation-overrides reviewed | ☐ |
| mTLS configured; identities scoped; keys secured | ☐ |
| Dashboards + alerts live (latency, resources, coverage) | ☐ |

### Key Takeaways

- **Model data for the operations you perform**; attributes for filter/sort/group/update, lean summaries, quantized vectors.
- **Keep ranking phased and bounded**; tune with eval data and expose query-time tuning.
- **Plan capacity around memory**, scale the correct tier, and respect feed-block limits; always benchmark realistically.
- **Secure with mTLS, deploy via versioned CI/CD, lean on graceful degradation, and monitor latency/resources/coverage** continuously.

### References

- Performance & sizing: https://docs.vespa.ai/en/performance/
- Operations: https://docs.vespa.ai/en/operations/
- Security whitepaper: https://docs.vespa.ai/en/security/whitepaper.html
- Phased ranking: https://docs.vespa.ai/en/ranking/phased-ranking.html
