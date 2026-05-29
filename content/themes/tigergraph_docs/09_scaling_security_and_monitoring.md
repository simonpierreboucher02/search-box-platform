# TigerGraph
## 9. Scaling, Security, and Monitoring

Running TigerGraph in production means operating a distributed cluster reliably and securely. This chapter covers **horizontal vs. vertical scaling**, **high availability**, **role-based security**, and **monitoring**.

### Scaling Up vs. Scaling Out

| Approach | What it changes | When to use |
|----------|-----------------|-------------|
| **Scale up (vertical)** | Bigger machines (more cores/RAM) | Single-server workloads, latency-bound queries that fit on one node |
| **Scale out (horizontal)** | More machines in the cluster | Datasets too large for one node; higher throughput / concurrency |

Because TigerGraph stores edges with their endpoint vertices and processes partitions locally, **scaling out** improves both storage capacity and parallel compute. As a rule of thumb, scale **up** first to a well-provisioned node, then scale **out** when data exceeds a single machine's memory/disk budget.

### Partitioning and Replication

Two cluster parameters govern distribution and HA:

- **Partitioning factor**: how many machines one copy of the graph is spread across. Set automatically based on data size, or chosen at provisioning. Larger partition factors increase parallelism for big graphs.
- **Replication factor**: number of full copies of the data, typically **2 or 3**, for **High Availability** and read load-balancing.

Total machines = partitioning factor x replication factor. Example: partition 3, replicate 2 -> 6 machines; each of the 2 copies is spread across 3 machines.

```text
Replica A:  [m1] [m2] [m3]   <- one full copy, 3-way partitioned
Replica B:  [m4] [m5] [m6]   <- second full copy (HA + read scaling)
```

### High Availability and Failover

With a replication factor >= 2, TigerGraph maintains redundant copies so the cluster tolerates node failure:

- **Automatic failover**: if a machine hosting a partition replica goes down, requests are served from another replica.
- **No single point of failure** for data when replicated; coordination services (ZooKeeper) are also run redundantly.
- **Rebalancing**: when adding nodes, data is redistributed to maintain even partitioning.

### Elastic Scaling (Cluster Expansion)

Self-managed clusters can be expanded/shrunk and have their replication changed:

```bash
# Add a new node to the cluster (conceptual gadmin cluster workflow)
gadmin cluster add <new_host_ip>
gadmin cluster status
gadmin config apply -y && gadmin restart all -y
```

In **TigerGraph Savanna**, scaling is point-and-click or scheduled: resize compute, add/remove nodes, adjust disk, and set **scheduled scaling** to match predictable load patterns. Compute and storage scale **independently**, and workspaces can be **paused** to save cost.

### Backup and Restore

```bash
# Configure and run a full backup (self-managed)
gadmin backup config            # set destination (local/S3)
gbar backup -t <backup_tag>     # take a backup
gbar list                       # list available backups
gbar restore <backup_tag>       # restore from a backup
```

In Savanna, backups are **enabled by default** with daily/weekly/monthly/ad-hoc schedules and one-click restore.

### Security: Authentication

- **Token-based auth**: applications authenticate to RESTPP using bearer **tokens** generated from a **secret**.

```sql
USE GRAPH Social
CREATE SECRET myapp            # returns a secret string
```

```bash
# Exchange a secret for a time-limited token
curl -s -X POST "https://host:9000/requesttoken" \
  -d '{"secret":"<SECRET>","lifetime":3600}'
```

- **User accounts**: created and managed in GSQL; passwords can be enforced with policies. SSO/LDAP and OIDC integration are available for enterprise deployments.

### Security: Role-Based Access Control (RBAC)

TigerGraph enforces **fine-grained RBAC**. Privileges are bundled into **roles** and granted to users, scoped **per graph**.

```sql
# Create users
CREATE USER                     # interactive, prompts for name/password

# Built-in roles include: superuser, globaldesigner, admin,
# designer, querywriter, queryreader, observer
GRANT ROLE queryreader ON GRAPH Social TO analyst1
GRANT ROLE designer    ON GRAPH Social TO modeler1
REVOKE ROLE designer   ON GRAPH Social FROM modeler1

SHOW USER                        # list users and their roles
SHOW PRIVILEGE ROLE designer     # inspect a role's privileges
```

Custom roles can be defined to grant specific privileges (e.g., read a query but not modify schema). **Multi-graph** deployments isolate tenants by granting roles only on the graphs they should access.

### Security: Encryption and Hardening

- **Encryption in transit**: enable **TLS/SSL** on RESTPP, GSQL, and the GUI.
- **Encryption at rest**: provided by the underlying storage / cloud volumes (Savanna encrypts by default).
- **Network hardening**: restrict ports (RESTPP `9000`, GUI `14240`) via firewall/security groups; place the cluster in a private subnet.
- **Least privilege**: avoid using `superuser` for application accounts; grant the minimum role needed.

```bash
gadmin config set Nginx.SSL.Enable true
gadmin config set Nginx.SSL.Cert.Path /path/to/cert.pem
gadmin config apply -y && gadmin restart nginx -y
```

### Monitoring and Observability

| Tool | What it shows |
|------|---------------|
| `gadmin status` | Health of every service (GPE, GSE, RESTPP, ...) |
| `gadmin log` | Locate and tail component log files |
| **Admin Portal / Insights** | CPU, memory, disk, query latency, QPS dashboards |
| **Savanna monitoring** | Real-time performance, usage, health with custom alerts |
| REST `/statistics`, `/builtins` | Programmatic metrics and counts |

```bash
gadmin status -v                 # verbose service status
gadmin log gpe                   # show GPE log path; then tail it
```

Set **custom alerts** (Savanna) for performance degradation, resource-utilization thresholds, and system errors. For self-managed clusters, scrape metrics/log output into your existing observability stack (e.g., Prometheus/Grafana, ELK).

### Key Takeaways

- **Scale up** for single-node latency, **scale out** for large datasets and concurrency; TigerGraph's local-partition processing makes horizontal scaling effective.
- **Partitioning factor** controls data spread/parallelism; **replication factor (2-3)** provides **HA, automatic failover, and read load-balancing**.
- Back up with `gbar` (self-managed) or scheduled backups (Savanna); restore is one command/click.
- Security combines **token auth (secrets)**, **per-graph RBAC** with built-in and custom roles, **TLS in transit**, **encryption at rest**, and **network hardening** under least-privilege.
- Monitor with `gadmin status`/logs, the **Admin Portal/Insights** dashboards, and **Savanna alerts**; export metrics to your observability stack.
