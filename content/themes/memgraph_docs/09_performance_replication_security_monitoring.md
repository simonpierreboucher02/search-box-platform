# Memgraph
## 9. Performance, Replication, Security and Monitoring

This chapter covers the operational pillars of running Memgraph well: tuning **query performance**, achieving **high availability** through replication, securing access with **authentication/authorization/encryption/auditing**, and observing the system with **metrics and logs**. Several capabilities here are **Enterprise** features.

### Query Performance

Memgraph uses a **cost-based planner**. The fastest wins come from indexing and from inspecting plans.

```cypher
EXPLAIN MATCH (u:User {email: $e}) RETURN u;   -- show the plan
PROFILE MATCH (u:User {email: $e}) RETURN u;   -- per-operator rows + cost
ANALYZE GRAPH;                                  -- refresh planner statistics
```

Performance checklist:

- **Index** the properties used in equality filters, pattern keys, and `MERGE` keys; prefer **high cardinality**.
- Run **`ANALYZE GRAPH`** after bulk changes so the planner chooses the most selective index.
- **Parameterize** queries so plans are cached and reused.
- Push filters into the pattern (**inline filtering**) and bound variable-length traversals (`*1..4`, not `*`).
- Use **`UNWIND`** to expand ranges instead of large `IN` lists.
- Limit memory for deep traversals — a common guideline is roughly 80% of available resources:

```cypher
MATCH p=(a)-[*..6]-(b) RETURN p QUERY MEMORY LIMIT 4GB;
```

The 3.x line added a **parallel runtime** and **concurrent edge writes on supernodes**, improving both analytical query throughput and ingestion on dense nodes.

### Storage-Mode Tuning

Run heavy ingestion or batch analytics in **`IN_MEMORY_ANALYTICAL`** (no MVCC/WAL overhead), then return to **`IN_MEMORY_TRANSACTIONAL`** for durable serving. Set a hard ceiling with `--memory-limit` to avoid OOM.

### High Availability and Replication (Enterprise)

Memgraph achieves HA with a **replicated cluster** coordinated by the **Raft consensus protocol**. One instance is the **MAIN** (accepts writes); others are **REPLICA** instances. Coordinators manage leadership and **automatic failover** so a replica is promoted if the main fails.

Two replication modes trade consistency against availability:

| Mode | Behavior | Tradeoff |
|------|----------|----------|
| **SYNC** | Write confirmed only after replica(s) acknowledge | Strong consistency; write availability impacted during a replica/network failure |
| **ASYNC** | Write committed on main; replicated with a delay | Higher availability; tolerates partitions; possible replica lag |

Register a replica from the main:

```cypher
-- On the REPLICA instance: set its role and listening socket
SET REPLICATION ROLE TO REPLICA WITH PORT 10000;

-- On the MAIN instance: register the replica
REGISTER REPLICA replica1 SYNC TO "replica-host:10000";

SHOW REPLICATION ROLE;
SHOW REPLICAS;
```

For full automatic failover, Enterprise deployments add **coordinator** instances running Raft; read replicas can also serve analytical read traffic to offload the main.

### Security: Authentication

Community supports local users; **Enterprise** adds external identity providers.

```cypher
-- Local users and password
CREATE USER admin IDENTIFIED BY 'strong-password';
SET PASSWORD FOR admin TO 'new-password';
SHOW USERS;
```

Enterprise authentication options include **LDAP** (basic username/password against a directory), **PAM**, and **single sign-on (SSO)** over **SAML** and **OIDC** with providers such as **EntraID** and **Okta**, configured via external auth modules.

### Security: Authorization (RBAC, Enterprise)

Role-based access control with **privileges** and fine-grained **label-based** (and even property-based) permissions:

```cypher
CREATE ROLE analyst;
GRANT MATCH, CREATE, MERGE TO analyst;     -- query privileges
GRANT ROLE analyst TO admin;

-- Fine-grained access by label
GRANT READ ON LABELS :Public TO analyst;
DENY READ  ON LABELS :Pii    FROM analyst;

SHOW PRIVILEGES FOR admin;
SHOW ROLE FOR admin;
```

**Multi-tenancy** lets a single Memgraph host multiple isolated databases with per-tenant access and (in the 3.x line) per-tenant memory **Tenant Profiles**.

### Security: Encryption and Auditing

- **Encryption in transit** — enable **SSL/TLS** on Bolt with cert and key flags:

```bash
--bolt-cert-file=/etc/memgraph/cert.pem
--bolt-key-file=/etc/memgraph/key.pem
```

- **Audit logging** (Enterprise) — record every query executed against the database for compliance:

```bash
--audit-enabled=true
--audit-buffer-size=100000
```

### Monitoring and Observability

Memgraph exposes operational telemetry several ways:

- **`SHOW STORAGE INFO`** — storage mode, vertex/edge counts, memory usage.
- **`SHOW CONFIG`** / **`SHOW VERSION`** — active flags and version.
- **Prometheus metrics** — real-time health and performance in Prometheus format, covering disk usage, sessions, snapshots, streams, transactions, query operators, and queries. Scrape from the monitoring endpoint and visualize in Grafana.
- **Logs** — streamed on port **7444** and viewable in Memgraph Lab, or written to `/var/log/memgraph`.

```cypher
SHOW STORAGE INFO;
SHOW METRICS INFO;     -- runtime metrics snapshot
```

A minimal Prometheus scrape config:

```yaml
scrape_configs:
  - job_name: memgraph
    static_configs:
      - targets: ['memgraph:9091']   # Memgraph metrics endpoint
```

### Backup and Recovery

Durability rests on **snapshots + WAL** in `/var/lib/memgraph`. Back up by copying the data directory (or the latest snapshot) on a schedule, and verify restores. On startup Memgraph recovers from the newest snapshot and replays the WAL.

```cypher
CREATE SNAPSHOT;   -- force an on-demand snapshot before backup
```

### Key Takeaways

- Tune queries with **indexes**, **`ANALYZE GRAPH`**, **EXPLAIN/PROFILE**, parameters, and bounded traversals; the 3.x **parallel runtime** boosts analytics.
- HA uses **Raft-coordinated replication** with **MAIN/REPLICA** roles; choose **SYNC** (consistency) or **ASYNC** (availability), with automatic failover in Enterprise.
- Secure with **local users** (Community) or **LDAP/PAM/SSO (SAML, OIDC)** plus **RBAC**, label-level permissions, and **multi-tenancy** (Enterprise).
- Enable **TLS on Bolt** and **audit logging** for compliance.
- Observe via **`SHOW STORAGE INFO`**, **Prometheus metrics**, and logs on port **7444** / Memgraph Lab.
- Back up the **snapshot + WAL** data directory regularly; recovery is automatic on restart.
