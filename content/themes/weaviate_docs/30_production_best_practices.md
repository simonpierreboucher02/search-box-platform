# Weaviate
## 30. Production Best Practices

This final topic consolidates the operational, architectural, and quality practices that separate a working prototype from a robust production Weaviate deployment. Treat it as a launch checklist that ties together every earlier topic.

### 1. Schema and Data Modeling

- **Define schemas explicitly**; disable auto-schema (`AUTOSCHEMA_ENABLED=false`).
- Set the **vectorizer and distance metric** deliberately and never change them on populated collections.
- Mark non-semantic fields with `skip_vectorization=True`; disable `index_searchable`/`index_filterable` on fields you never query.
- Chunk content into coherent passages with overlap (topic 29).
- Plan for additive-only schema changes — properties can be added but not removed.

### 2. Indexing and Memory

- Keep the **HNSW working set in RAM**; OOM is the most common production failure.
- Enable **quantization** (8-bit RQ by default) to fit more vectors per node.
- Use **dynamic indexes** for multi-tenant or highly variable shard sizes.
- Tune `ef`/`ef_construction`/`max_connections` against measured recall, not guesses.

```python
from weaviate.classes.config import Configure, VectorDistances

vector_config=Configure.Vectors.text2vec_openai(
    vector_index_config=Configure.VectorIndex.hnsw(
        distance_metric=VectorDistances.COSINE,
        ef=-1, ef_construction=256, max_connections=32,
        quantizer=Configure.VectorIndex.Quantizer.rq(bits=8),
    ),
)
```

### 3. High Availability and Scaling

- Run an **odd number of nodes** (3 or 5) for clean Raft/quorum majorities.
- Use **replication factor 3** with **QUORUM** reads/writes as a baseline.
- **Shard** for capacity, **replicate** for availability; combine both.
- Enable **async replication** for self-healing replicas.

```python
from weaviate.classes.config import Configure

client.collections.create(
    "Prod",
    vector_config=vector_config,
    sharding_config=Configure.sharding(desired_count=6),
    replication_config=Configure.replication(factor=3, async_enabled=True),
)
```

### 4. Security

- **Disable anonymous access** everywhere except local dev.
- Use **API keys** for services and **OIDC + RBAC** for teams (RBAC GA since v1.29).
- Apply **least privilege**; scope roles per collection and per tenant.
- Enforce **TLS** for REST/GraphQL and gRPC; rotate keys and certificates.
- Keep secrets in a secrets manager, never in code or schema.

### 5. Backups and Disaster Recovery

- Schedule **regular, automated backups** to S3/GCS/Azure (incremental + zstd).
- **Test restores** routinely; store copies in a separate account/region.
- Remember: replication protects against node failure, **backups** protect against deletion, corruption, and enable migration.

### 6. Observability

- Enable **Prometheus metrics** and import the official **Grafana dashboards**.
- Ship **JSON logs** to a central aggregator.
- Configure K8s **liveness/readiness** probes on `/v1/.well-known/live` and `/ready`.
- Alert on **memory, p99 latency, error rate, async-index lag, Raft stability, disk**.

### 7. Performance and Cost

- Use **gRPC clients** and **batch imports** (dynamic batching).
- Fetch only needed `return_properties`; avoid returning vectors unnecessarily.
- Use **cursor pagination** for large scans, not deep offsets.
- Reuse and properly **close** client connections.
- Right-size embedding models — larger isn't always better for cost/latency.

### 8. Search Quality

- Default to **hybrid search** (`alpha ~ 0.5`) and add a **reranker** for top-k precision.
- For RAG: hybrid retrieve → rerank → ground the LLM on provided context → return sources.
- Build a **labeled evaluation set** and measure recall/precision when changing models, `ef`, or quantization.
- Use `explain_score` to debug ranking.

### 9. Operational Discipline

- **Pin versions** (server and client); test upgrades in staging first.
- Use **deterministic UUIDs** for idempotent, re-runnable imports.
- Capacity-plan memory before scaling; leave 1.5–2x headroom.
- Automate provisioning (Helm/IaC) for reproducible clusters.
- Document runbooks for failover, restore, and scaling.

### 10. Version and Ecosystem Awareness (2026)

- Track **release notes** — defaults evolve (e.g., RQ became the default quantizer in v1.33).
- Leverage 2026 capabilities: **Weaviate Agents**, the built-in **MCP server**, **Agent Skills** for coding assistants, and the GA **C# client**.
- Consider **Weaviate Cloud** to offload ops, with managed backups, monitoring, and zero-downtime certificate rotation.

### Production Readiness Checklist

| Area | Done? |
|------|-------|
| Explicit schema, auto-schema disabled | [ ] |
| Vectorizer + distance metric fixed | [ ] |
| Quantization enabled, memory planned | [ ] |
| 3+ nodes, replication factor 3, QUORUM | [ ] |
| Anonymous access disabled, RBAC + TLS | [ ] |
| Automated backups + tested restore | [ ] |
| Prometheus + Grafana + alerts | [ ] |
| gRPC + batching, connections reused | [ ] |
| Hybrid + rerank, eval set in place | [ ] |
| Versions pinned, upgrades staged | [ ] |

### Key Takeaways

- Production readiness spans schema, indexing, HA, security, backups, and observability.
- Memory management and quantization are central — HNSW lives in RAM.
- Use replication + QUORUM for HA, RBAC + TLS for security, tested backups for DR.
- Default to hybrid + reranking and measure quality with a labeled eval set.
- Pin versions, automate ops, and track evolving defaults and 2026 features.

### References

- Performance: https://docs.weaviate.io/weaviate/more-resources/performance
- Production checklist: https://docs.weaviate.io/deploy/production
- Release notes: https://docs.weaviate.io/weaviate/release-notes
