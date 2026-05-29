# Apache Cassandra
## 9. Operations: Repair, Backups, Security & Monitoring

Running Cassandra in production is mostly about disciplined operations. This topic covers the four pillars day-to-day operators care about: **anti-entropy repair**, **backups and restore**, **security (auth, RBAC, encryption)**, and **monitoring**. The primary tool throughout is **`nodetool`**, which talks to the local node over JMX.

### nodetool: The Operator's Swiss Army Knife

`nodetool` connects to the local Cassandra process via **JMX (port 7199)**, which by default binds to localhost. Run it **locally on each node**.

```bash
nodetool status            # ring health: UN/DN, ownership, load
nodetool info              # heap, uptime, cache stats for this node
nodetool tpstats           # thread pool stats; find dropped messages
nodetool tablestats ks.tbl # read/write latency, SSTable count, partition size
nodetool describecluster   # schema versions (must agree)
nodetool netstats          # streaming / repair progress
nodetool -u admin -pw secret status   # with JMX auth
```

### Repair: Anti-Entropy

Because Cassandra allows low-consistency reads/writes and tolerates downed nodes, replicas drift. **Repair** reconciles them using **Merkle trees** to find and fix differences. **Repair is mandatory**, not optional — and it has a hard deadline.

> **You must run repair on every node at least once every `gc_grace_seconds`** (default 10 days). Otherwise deleted data can resurrect when a tombstone is purged before a lagging replica learned about the delete.

```bash
# Full repair of a keyspace on the local node's ranges
nodetool repair ecommerce

# Incremental repair (only un-repaired data) — faster, default in modern versions
nodetool repair -inc ecommerce

# Primary-range repair (run on every node to cover the ring efficiently)
nodetool repair -pr ecommerce

# Repair a specific table
nodetool repair ecommerce orders
```

**Best practice:** schedule repairs during low-traffic windows and stagger them across nodes so you do not repair the whole cluster at once. In real deployments, use **Cassandra Reaper** to orchestrate continuous, segmented, throttled repairs rather than raw cron — it avoids overload and tracks progress.

### Other Anti-Entropy Mechanisms

- **Read repair** — automatic during reads when replicas disagree.
- **Hinted handoff** — coordinator stores hints for down replicas and replays them within `max_hint_window_in_ms` (default 3 hours). For longer outages, hints expire and **repair** is the safety net.

### Backups and Restore

Cassandra backups use **snapshots**, which are **hard links to immutable SSTables** — instant and space-cheap until the underlying SSTables get compacted away.

```bash
# Snapshot all keyspaces (or one)
nodetool snapshot                       # everything
nodetool snapshot -t nightly ecommerce  # named snapshot of one keyspace

# List and clear
nodetool listsnapshots
nodetool clearsnapshot -t nightly

# Incremental backups: hard-link each new SSTable as it is flushed
# (enable in cassandra.yaml)  incremental_backups: true
```

**Important:** snapshots back up data only — **schema is NOT included**. Back up your schema separately:

```bash
cqlsh -e "DESCRIBE SCHEMA" > schema_backup.cql
```

#### Restore Outline

1. Stop the node (or use `sstableloader` while running).
2. Recreate the schema from `schema_backup.cql`.
3. Copy snapshot SSTables into the table's data directory **or** stream them in:

```bash
sstableloader -d 10.0.0.11 /backups/ecommerce/orders/snapshots/nightly/
```

4. Run `nodetool repair` afterward to ensure consistency.

For production, tools like **Medusa** (S3/GCS/Azure backends) and **K8ssandra** automate snapshot + offsite upload + restore.

### Security

By default Cassandra ships **wide open** (`AllowAllAuthenticator`). For production, enable authentication, authorization, and encryption.

#### Authentication and Authorization

```yaml
# cassandra.yaml
authenticator: PasswordAuthenticator
authorizer: CassandraAuthorizer
role_manager: CassandraRoleManager
```

After enabling, the default superuser is `cassandra` / `cassandra` — **change it immediately** and create real roles.

```sql
-- Create roles (RBAC)
CREATE ROLE app_writer WITH PASSWORD = 'strongpw' AND LOGIN = true;
CREATE ROLE readonly  WITH PASSWORD = 'strongpw2' AND LOGIN = true;

-- Grant least-privilege permissions
GRANT SELECT, MODIFY ON KEYSPACE ecommerce TO app_writer;
GRANT SELECT ON KEYSPACE ecommerce TO readonly;

-- Lock down the default superuser
ALTER ROLE cassandra WITH PASSWORD = 'a-very-long-random-secret';
```

#### Encryption

```yaml
# Client-to-node TLS (port 9042)
client_encryption_options:
  enabled: true
  keystore: /etc/cassandra/keystore.jks
  keystore_password: ****

# Node-to-node TLS (port 7001)
server_encryption_options:
  internode_encryption: all
  keystore: /etc/cassandra/keystore.jks
  truststore: /etc/cassandra/truststore.jks
```

Also encrypt data at rest (disk-level or Cassandra 5.0 transparent options), keep **JMX bound to localhost** (or secure it with auth + TLS), and firewall ports 7000/7001/7199 to the cluster only.

#### Dynamic Data Masking (5.0)

Cassandra 5.0 adds **dynamic data masking** to obscure sensitive columns from unprivileged roles:

```sql
ALTER TABLE users ALTER ssn MASKED WITH mask_inner(0, 0, '*');
GRANT UNMASK ON KEYSPACE app TO security_admin;
```

#### Audit Logging (4.x+)

```yaml
audit_logging_options:
  enabled: true
  logger:
    class_name: BinAuditLogger
```

### Monitoring

Cassandra exposes hundreds of **JMX metrics**. Standard practice is to export them (e.g., via the Prometheus JMX exporter or Cassandra's metrics) into **Prometheus + Grafana**, or use platforms like **AxonOps**, **DataStax OpsCenter**, or Instaclustr monitoring.

#### Metrics That Matter

| Area | Watch |
|------|-------|
| Latency | Read/write p99 latency per table |
| Errors | Dropped messages (`nodetool tpstats`), timeouts |
| Compaction | Pending compactions, SSTable count per read |
| Storage | Disk usage, partition max size |
| Tombstones | Tombstone scanned per read, `TombstoneOverwhelmingException` |
| GC/Heap | GC pause time, heap usage |
| Repair | Time since last repair per node |
| Hints | Hints in flight / total |

```bash
# Quick health pulse
nodetool tpstats        | grep -i dropped
nodetool tablestats ecommerce.orders | grep -E "latency|partition"
nodetool compactionstats
```

#### Virtual Tables (4.x+)

Query operational metrics directly via CQL:

```sql
SELECT * FROM system_views.clients;
SELECT * FROM system_views.sstable_tasks;
SELECT * FROM system_views.local_read_latency;
```

### Routine Operations Checklist

- **Daily:** check `nodetool status` (all `UN`), disk usage, dropped messages, alerts.
- **Weekly:** ensure repair completed on all nodes within `gc_grace_seconds`; verify backups.
- **Ongoing:** monitor p99 latency, pending compactions, tombstone rates, GC pauses.
- **On scale changes:** `cleanup` after adding nodes; rebalance/verify ownership.

### Key Takeaways

- **`nodetool`** (via local JMX) is the core operations tool: `status`, `repair`, `snapshot`, `tablestats`, `tpstats`, `compactionstats`.
- **Run repair on every node within `gc_grace_seconds`** to prevent data resurrection; use **incremental/primary-range** repair and **Reaper** to orchestrate.
- **Snapshots** are hard-linked SSTable backups — fast, but **schema must be backed up separately**; tools like **Medusa/K8ssandra** automate offsite backup/restore.
- Secure production: **PasswordAuthenticator + CassandraAuthorizer + RBAC**, TLS for client and internode, JMX on localhost, plus **dynamic data masking** and **audit logging** in newer versions.
- Monitor **latency, dropped messages, compaction backlog, tombstones, GC, and repair recency** via Prometheus/Grafana or platforms like AxonOps; **virtual tables** expose metrics through CQL.
