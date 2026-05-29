# Chroma
## 30. Production Best Practices

This final topic consolidates the curriculum into a checklist of **production best practices** for running Chroma reliably, securely, and performantly. Treat it as a deployment readiness review.

### 1. Choose the Right Deployment Mode

| Stage | Mode |
|-------|------|
| Tests / CI | Ephemeral |
| Local dev / single-node prod | Persistent |
| Multi-client / self-managed prod | Client/server (`HttpClient`) |
| Elastic, zero-ops, large scale | Chroma Cloud / distributed |

Develop against one mode and rely on **API symmetry** to promote to another without rewriting application logic.

### 2. Pin Versions and Stay Current

- Pin `chromadb` in your requirements for reproducibility.
- Track releases; adopt the **1.x Rust core** for ~4x performance.
- Read **migration notes** before major upgrades; back up first; run `chroma utils vacuum` after upgrading older stores.

```text
chromadb==1.5.9   # pin, then upgrade deliberately
```

### 3. Get the Embedding Strategy Right

- Use **one embedding model per collection**; never mix models.
- Set the distance space to **`cosine`** for typical text embeddings at creation.
- Pick the **smallest dimensionality** that meets quality goals to save RAM and latency.
- For privacy/cost control, bring your own embeddings or use local models (Sentence Transformers / Ollama).

```python
collection = client.create_collection(
    name="kb",
    embedding_function=ef,
    metadata={"hnsw:space": "cosine"},
)
```

### 4. Design Metadata for Filtering

- Define a **consistent metadata schema** with stable types (don't mix `2025` and `"2025"`).
- Store filterable attributes (source, tenant, date, access level) on every record.
- Precompute boolean/categorical markers into metadata instead of relying on heavy regex at query time.

### 5. Make Ingestion Idempotent and Batched

- Use **stable, deterministic IDs** + **`upsert`** so re-runs don't duplicate.
- **Batch** writes below `get_max_batch_size()`.
- Reuse stored `embeddings` on migration to avoid re-embedding costs.

### 6. Secure Everything

- Never expose an **unauthenticated** server. Enable **token** or **basic** auth.
- Terminate **TLS** at a reverse proxy; restrict network access by firewall/security group.
- Store tokens in a **secrets manager**, rotate them, keep them out of code.
- Use separate **tenants/databases** per customer for isolation; enforce authorization in your app.

### 7. Size for Memory First

- Ensure the **HNSW index fits in RAM** for hot collections — this is the dominant performance factor.
- Monitor RAM headroom; split data across collections so only active ones are hot.
- Scale vertically, then move to **Chroma Cloud / distributed** to remove the single-node ceiling.

### 8. Tune Queries Deliberately

- Set `n_results` to what you actually need.
- Trim `include` (drop `embeddings`) to shrink payloads.
- Adjust `ef_search` to trade recall vs latency; **benchmark on your own data**.
- Batch multiple queries per call.

### 9. Back Up and Test Restores

- Automate **consistent** backups (quiesce writers or use atomic volume/disk snapshots).
- Keep multiple generations off-site; **encrypt** sensitive backups.
- Periodically **restore to a scratch instance** and validate `count()` and sample queries.
- For Cloud, leverage managed durability and (enterprise) PITR/replication.

### 10. Observe and Alert

- Disable anonymized telemetry where required (`ANONYMIZED_TELEMETRY=FALSE`).
- Export **OpenTelemetry traces** to your collector for latency breakdowns.
- Health-check the **heartbeat** endpoint (liveness/readiness probes).
- Alert on latency p95/p99, error rate, RAM/disk pressure, and unexpected `count()` changes.

### 11. Guard Destructive Operations

- Keep `allow_reset=False` in production.
- Require explicit `ids`/filters on `delete`.
- Wrap `delete_collection` and `reset` behind confirmations and access controls.

### 12. Build Quality RAG

- Chunk on semantic boundaries with slight overlap.
- Use metadata filters and `where_document` keyword guards for precision.
- Consider re-ranking the top-k before the LLM.
- Instruct the LLM to answer **only from retrieved context** and surface citations.
- Measure **recall@k** and answer **faithfulness**.

### Production Readiness Checklist

| Area | Ready when... |
|------|---------------|
| Mode | Correct mode chosen; code is mode-agnostic |
| Versions | Pinned; upgrade path tested with backups |
| Embeddings | One model/collection; `cosine`; right dimensionality |
| Metadata | Consistent schema; filterable fields present |
| Ingestion | Idempotent (stable IDs + upsert), batched |
| Security | Auth + TLS + network limits + secrets mgmt |
| Memory | Index fits in RAM; monitored |
| Backups | Automated, consistent, restore-tested |
| Observability | Traces, health checks, alerts in place |
| Safety | Reset disabled; destructive ops guarded |

### Key Takeaways

- Pick the right mode and rely on **API symmetry** to scale; pin and upgrade versions deliberately.
- **One embedding model per collection**, `cosine` space, smallest viable dimensionality.
- Make ingestion **idempotent and batched**; design a consistent **metadata schema**.
- **Secure** with auth + TLS + tenant isolation; **size for RAM**; **tune** queries on real data.
- **Back up and test restores**, **observe** with traces/health checks/alerts, and **guard destructive operations**.
