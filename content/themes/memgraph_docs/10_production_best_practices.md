# Memgraph
## 10. Production Best Practices

This final chapter consolidates the operational guidance from the previous chapters into a checklist-driven playbook for running Memgraph reliably in production: capacity planning, schema governance, durability, deployment topology, observability, and an upgrade path.

### Capacity Planning (RAM First)

Memgraph keeps the graph in RAM, so **memory is your primary capacity constraint**.

- Estimate memory from node/edge counts, property sizes, and index sizes; add headroom for query execution and (if used) vector embeddings.
- Always set a hard ceiling so allocations fail cleanly instead of OOM-killing the process:

```bash
--memory-limit=24576     # MB; size below physical RAM, leaving OS headroom
```

- Use the 3.x **per-database memory tracking** to attribute usage to **graph storage**, **vector index**, and **query execution**, and to size **Tenant Profiles** in multi-tenant setups.
- For datasets larger than RAM, evaluate vertical scaling or read replicas before reaching for the experimental on-disk mode.

### Schema and Modeling Discipline

- Document **label** and **relationship-type** naming conventions; nouns for labels, verbs for relationships.
- Enforce identity with **uniqueness constraints** and mandatory fields with **existence constraints**.
- **Promote shared values to nodes** to enable traversals instead of property scans.
- Avoid **supernodes**; if unavoidable, bucket or partition their edges and rely on the 3.x concurrent edge-write improvements for ingestion.
- Remember constraints **do not** create indexes — add both deliberately.

### Indexing Policy

```cypher
-- Bootstrap before serving traffic
CREATE CONSTRAINT ON (u:User) ASSERT u.id IS UNIQUE;
CREATE INDEX ON :User(id);
CREATE INDEX ON :Product(sku);
CREATE EDGE INDEX ON :PURCHASED;
ANALYZE GRAPH;
```

- Index **high-cardinality** properties used in filters, pattern keys, and `MERGE` keys.
- Re-run **`ANALYZE GRAPH`** after large data changes.
- Periodically audit with `SHOW INDEX INFO` / `SHOW CONSTRAINT INFO` and drop unused indexes (they cost memory and write time).

### Query Hygiene

- **Always parameterize** queries so plans are cached and to prevent injection.
- Bound variable-length traversals (`*1..4`, never bare `*`).
- Inspect plans with **`EXPLAIN`/`PROFILE`**; ensure index-backed scans, not full label scans.
- Set per-query memory limits for deep analytics: `QUERY MEMORY LIMIT 4GB`.
- Set a sensible **`--query-execution-timeout-sec`** to kill runaway queries.

### Durability and Backup

```bash
--storage-snapshot-interval-sec=300
--storage-snapshot-on-exit=true
--storage-wal-enabled=true
--storage-snapshot-retention-count=3
--data-directory=/var/lib/memgraph
```

- Keep **WAL enabled** and snapshots on a regular cadence in transactional mode.
- **Back up the data directory** (snapshots + WAL) on a schedule; test restores regularly.
- For bulk loads, switch to **`IN_MEMORY_ANALYTICAL`**, `CREATE SNAPSHOT`, then return to transactional.

### Deployment Topology

- Use **Docker Compose** (or Kubernetes) with **separate containers** for Memgraph+MAGE and Memgraph Lab; the all-in-one platform image is deprecated.
- Persist data with **named volumes** for `/var/lib`, `/var/log`, `/etc/memgraph`.
- Pass tuning via the container **command** for clarity and reproducibility.
- For HA, run a **Raft-coordinated cluster** (MAIN + REPLICAs + coordinators) and choose **SYNC** vs **ASYNC** per your consistency/availability needs; offload analytics to read replicas.

```yaml
services:
  memgraph:
    image: memgraph/memgraph-mage
    ports: ["7687:7687", "7444:7444"]
    command:
      - "--memory-limit=24576"
      - "--log-level=WARNING"
      - "--storage-snapshot-interval-sec=300"
      - "--query-execution-timeout-sec=600"
      - "--telemetry-enabled=false"
    volumes:
      - mg_lib:/var/lib/memgraph
      - mg_log:/var/log/memgraph
      - mg_etc:/etc/memgraph
    restart: unless-stopped
  lab:
    image: memgraph/lab
    ports: ["3000:3000"]
    depends_on: [memgraph]
    restart: unless-stopped
volumes: { mg_lib: {}, mg_log: {}, mg_etc: {} }
```

### Security Hardening

- **Enable authentication**; create least-privilege **roles** with RBAC and label-level permissions.
- Integrate **LDAP/SSO (SAML/OIDC)** with your identity provider (Enterprise).
- Terminate **TLS on Bolt** with proper certificates.
- Turn on **audit logging** where compliance requires it.
- Use **multi-tenancy** to isolate workloads/customers on one host.

### Observability and SLOs

- Scrape **Prometheus metrics** (sessions, transactions, queries, snapshots, streams, memory) into Grafana; alert on memory approaching `--memory-limit`, query latency, and replica lag.
- Stream **logs on port 7444** to Lab or your log pipeline.
- Track storage health with `SHOW STORAGE INFO` and `SHOW METRICS INFO`.

### Streaming in Production

- Keep transformation modules **simple and idempotent** (use `MERGE`).
- Validate with **`CHECK STREAM`** before `START`.
- Tune **`BATCH_SIZE`/`BATCH_INTERVAL`** for the latency/throughput balance.
- Pair streams with **dynamic MAGE algorithms** (`pagerank_online`, `community_detection_online`) for live analytics.

### Upgrades and Versioning

- Since the 3.x line, **MAGE version tracks Memgraph version** — upgrade them together.
- Read **release notes** before upgrading; recent releases brought vector search (3.0), edge vector search (3.4), and parallel runtime / supernode write improvements (3.8).
- Take a **snapshot before upgrading**, validate in staging, then roll forward; keep the previous snapshot for rollback.

### Pre-Production Go-Live Checklist

- [ ] `--memory-limit` set with OS headroom; capacity validated under load
- [ ] Constraints + indexes created; `ANALYZE GRAPH` run
- [ ] Queries parameterized, plans profiled, traversals bounded
- [ ] Snapshots + WAL enabled; backups scheduled and **restore tested**
- [ ] HA cluster (if required) with chosen SYNC/ASYNC mode and failover tested
- [ ] Auth enabled, RBAC roles defined, TLS on Bolt, audit logging where needed
- [ ] Prometheus + Grafana dashboards and alerts wired up
- [ ] Stream transformations idempotent and validated with `CHECK STREAM`
- [ ] Runbook for upgrades with snapshot-before-upgrade step

### Key Takeaways

- Plan for **RAM first**: set `--memory-limit`, track per-category memory, size tenants.
- Enforce **schema discipline** with constraints, naming conventions, and value-to-node promotion; avoid supernodes.
- Maintain an **indexing policy** with `ANALYZE GRAPH`; keep queries **parameterized, bounded, and profiled**.
- Guarantee durability with **snapshots + WAL** and **tested backups**; bulk-load in analytical mode.
- Deploy as **separate containers** with named volumes; run **Raft HA** with the right SYNC/ASYNC mode.
- **Harden security** (auth, RBAC, TLS, audit, multi-tenancy) and **observe** via Prometheus/Grafana and logs.
- **Upgrade Memgraph and MAGE together**, snapshot first, and validate in staging.
