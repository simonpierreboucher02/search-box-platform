# Meilisearch
## 10. Production Best Practices

This final chapter consolidates the operational, security, relevancy, and reliability practices that
turn a fast demo into a robust production search service handling real traffic at low latency.

### 1. Deployment & Configuration

- **Pin a version tag** (e.g. `getmeili/meilisearch:v1.41`) — never deploy `latest`.
- Run in **`MEILI_ENV=production`**, which enforces a strong master key and disables the preview UI.
- Always **persist the data volume** (`/meili_data`) and put it on **SSD/NVMe** storage.
- Run behind a **reverse proxy** (Nginx/Caddy/Traefik) for **TLS termination** and rate limiting.
- Manage configuration via a **TOML config file** or environment variables checked into your
  infrastructure-as-code, not ad-hoc CLI flags.

```yaml
# docker-compose.yml (production)
services:
  meilisearch:
    image: getmeili/meilisearch:v1.41
    environment:
      MEILI_ENV: production
      MEILI_MASTER_KEY: ${MEILI_MASTER_KEY}
      MEILI_NO_ANALYTICS: "true"
    volumes:
      - meili_data:/meili_data
    restart: unless-stopped
volumes:
  meili_data:
```

### 2. Security Hardening

- Set a **strong master key** (≥16 bytes, high entropy) and store it in a secrets manager.
- **Never** ship the master key or admin keys to clients. Frontends use **search-only API keys**.
- Use **tenant tokens** generated on the backend (with short expiries) for per-user data isolation.
- Apply **least privilege** to every API key (scoped actions + indexes + expiry).
- Terminate **TLS**, restrict network access (firewall/security groups), and rotate keys regularly.

### 3. Data Modeling & Settings

- Keep **`searchableAttributes`** to the fields users actually search; order them by importance.
- Declare only the **`filterableAttributes`** and **`sortableAttributes`** you need — each adds index
  size and indexing time.
- Configure all settings **before** the first bulk import to avoid extra reindexing.
- Use **`distinctAttribute`** to deduplicate result variants (e.g. one row per product).
- Curate **synonyms** and **stopWords** for your domain to lift relevancy.

```bash
# Apply all settings in one atomic request before importing
curl -X PATCH 'http://localhost:7700/indexes/products/settings' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "searchableAttributes": ["name", "description", "brand"],
    "filterableAttributes": ["brand", "price", "category", "in_stock"],
    "sortableAttributes": ["price", "rating"],
    "distinctAttribute": "product_group_id",
    "rankingRules": ["words","typo","proximity","attribute","sort","exactness","rating:desc"]
  }'
```

### 4. Indexing Operations

- **Batch** writes (large NDJSON payloads) rather than per-document requests.
- Treat all writes as **asynchronous tasks** — poll `/tasks/{uid}` and handle the `failed` status.
- Use the **swap-indexes** pattern for zero-downtime full reindexes: build a new index, then
  atomically swap it with the live one.

```bash
# Zero-downtime reindex: build movies_new, then swap with movies
curl -X POST 'http://localhost:7700/swap-indexes' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '[{ "indexes": ["movies", "movies_new"] }]'
```

### 5. Relevancy Tuning Workflow

1. Start with **defaults** — they are strong out of the box.
2. Collect **real queries** and identify poor results.
3. Adjust **`searchableAttributes` order**, add **synonyms**, and tune **typo tolerance** for
   identifiers (disable on SKUs/codes).
4. Add **custom ranking rules** (e.g. `popularity:desc`) to encode business priorities.
5. Use **`showRankingScore`** and **`rankingScoreThreshold`** to debug and prune weak matches.
6. Iterate; avoid over-tuning that hurts the common case.

### 6. Performance & Scaling

- Provision enough **RAM** for the working set to live in the page cache.
- Keep the **query cache** on and set a **`searchCutoffMs`** to bound tail latency.
- Scale **vertically** first; then add **replicas** for throughput/HA and **shards** for very large
  datasets (federated fan-out search).
- Use **multi-search / federated search** for cross-index experiences.

### 7. Reliability & Backups

- Take regular **snapshots** for fast disaster recovery (same-version restore).
- Take **dumps** before version upgrades and for migrations (portable, version-independent).
- Test your **restore** procedure — an untested backup is not a backup.
- Apply **version upgrades** deliberately: read the changelog, dump, upgrade, reimport/verify.

### 8. Observability

- Monitor **`/health`** for liveness and **`/stats`** for index sizes and document counts.
- Watch the **task queue** for backlog, failures, and processing time.
- On **Meilisearch Cloud**, use the Infrastructure dashboard and resource alerts (CPU/memory/storage).
- Self-hosted: ship logs and metrics to your observability stack; alert on error rates and latency.

### 9. Client-Side Best Practices

- Build search UIs with **InstantSearch** (or the official front-end libraries) for prefix,
  search-as-you-type behavior.
- **Debounce** keystrokes and request only needed fields (`attributesToRetrieve`).
- Handle **partial results** gracefully when `searchCutoffMs` triggers.
- Use **tenant tokens** client-side instead of embedding API keys.

### 10. Pre-Production Checklist

- [ ] Pinned version; production env; persistent SSD volume; TLS via proxy.
- [ ] Strong master key in a secrets manager; analytics disabled if required.
- [ ] Search-only keys in clients; tenant tokens for isolation; least-privilege keys.
- [ ] Settings applied before bulk import; minimal searchable/filterable/sortable attributes.
- [ ] Relevancy validated against real queries; synonyms/stop words/typo rules tuned.
- [ ] `searchCutoffMs` set; RAM sized for the working set; query cache verified.
- [ ] Scaling plan (replicas/shards) and load tested for target QPS/p95.
- [ ] Snapshot + dump schedule, and a tested restore runbook.
- [ ] Monitoring/alerting on health, latency, error rate, and task queue.
- [ ] Zero-downtime reindex flow (swap-indexes) documented and tested.

### Key Takeaways

- **Operate** with pinned versions, production mode, persistent SSD storage, and TLS behind a proxy.
- **Secure** with a strong master key, least-privilege scoped keys, and backend-generated tenant
  tokens.
- **Model** data with minimal searchable/filterable/sortable attributes and settings applied before
  import; reindex with **swap-indexes** for zero downtime.
- **Tune relevancy** iteratively against real queries; **scale** with replicas and shards; bound
  latency with `searchCutoffMs`.
- **Protect and observe**: regular snapshots/dumps with tested restores, plus monitoring on health,
  latency, and the task queue.
