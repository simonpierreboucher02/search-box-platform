# ScyllaDB
## 9. Operations: Repair, Backups, Security & Monitoring

Running ScyllaDB in production means keeping replicas consistent, protecting against data loss, locking down access, and watching the cluster. This chapter covers the day-2 operations toolkit: **nodetool**, **ScyllaDB Manager**, the **Monitoring Stack**, and security.

### Anti-Entropy Repair

Replicas drift over time (a node was down, hints expired, etc.). **Repair** reconciles them so all replicas agree. Repair must run **at least once per `gc_grace_seconds`** window to prevent deleted data from resurrecting.

```bash
# Repair all keyspaces on this node's ranges
nodetool repair

# Repair a specific keyspace/table, primary ranges only (efficient cluster-wide)
nodetool repair -pr store orders

# Check repair / streaming progress
nodetool netstats
```

In modern ScyllaDB, repair is also the mechanism behind **tablet migration** and node operations, and the scheduler keeps it from starving foreground traffic.

### ScyllaDB Manager (Scheduled Repair & Backup)

**ScyllaDB Manager** is the cluster-management service that automates **repair** and **backup** across nodes, with scheduling, parallelism control, and retries. It is the recommended way to run repairs in production rather than cron-driving `nodetool` by hand.

```bash
# Register a cluster with Manager (run on the Manager host)
sctool cluster add --host 10.0.0.1 --auth-token <token> --name prod

# Schedule a weekly repair with bounded intensity
sctool repair --cluster prod --intensity 2 --interval 7d

# Watch task progress
sctool task list --cluster prod
sctool task progress --cluster prod repair/<task-id>
```

### Backups

ScyllaDB backups are based on **SSTable snapshots** — hard links to immutable SSTables, so snapshots are instant and cheap. Manager streams them to object storage (S3/GCS/Azure).

```bash
# Manual snapshot of a keyspace
nodetool snapshot store -t before_migration

# List snapshots and their disk usage
nodetool listsnapshots

# Clear an old snapshot to reclaim space
nodetool clearsnapshot -t before_migration
```

With ScyllaDB Manager:

```bash
# Schedule daily backups to S3, retaining 7 days
sctool backup --cluster prod \
  --location s3:my-scylla-backups \
  --interval 1d --retention 7
```

Restore is performed by copying SSTables back and running `nodetool refresh`, or via Manager's restore command. Always **test restores** periodically.

### Security

Production clusters should enable all four layers:

**1. Authentication** — verify identity.

```yaml
# scylla.yaml
authenticator: PasswordAuthenticator
```

```cql
CREATE ROLE app_user WITH PASSWORD = 'strong-secret' AND LOGIN = true;
ALTER ROLE cassandra WITH PASSWORD = 'change-this';   -- rotate default!
```

**2. Authorization (RBAC)** — control what each role may do.

```yaml
authorizer: CassandraAuthorizer
```

```cql
GRANT SELECT ON KEYSPACE store TO app_user;
GRANT MODIFY ON store.orders TO app_user;
REVOKE MODIFY ON store.orders FROM app_user;
LIST ALL PERMISSIONS OF app_user;
```

**3. Encryption in transit** — TLS for client and inter-node traffic.

```yaml
# scylla.yaml
client_encryption_options:
  enabled: true
  certificate: /etc/scylla/db.crt
  keyfile: /etc/scylla/db.key

server_encryption_options:
  internode_encryption: all
  certificate: /etc/scylla/db.crt
  keyfile: /etc/scylla/db.key
```

**4. Encryption at rest** — transparently encrypt SSTables, commitlog, and other on-disk data (configure encryption-at-rest options and a key provider).

Also restrict network access with firewalls/security groups, exposing only required ports (9042 CQL, 8000/8043 Alternator, 7000/7001 internode, 9180/9100 metrics).

### The ScyllaDB Monitoring Stack

The **ScyllaDB Monitoring Stack** is the official observability solution, built on **Prometheus** (metrics) and **Grafana** (dashboards), with **scylla-manager** integration and the **ScyllaDB Advisor** that flags likely problems (large partitions, hot shards, repair gaps).

```bash
# Clone and launch the dockerized monitoring stack
git clone https://github.com/scylladb/scylla-monitoring.git
cd scylla-monitoring
./start-all.sh -d prometheus-data \
  -s prometheus/scylla_servers.yml \
  -v <scylla-version>
# Grafana is then available on http://localhost:3000
```

Each ScyllaDB node exposes Prometheus metrics on port **9180**. Key things to watch:

| Signal                  | Why It Matters                              |
|-------------------------|---------------------------------------------|
| Read/Write p99/p999     | User-facing latency / tail latency          |
| Cache hit ratio         | Read efficiency                             |
| Pending compactions     | Storage falling behind writes               |
| Per-shard load skew     | Hot partitions / imbalance                  |
| Coordinator timeouts    | Overload or replica problems                |
| Disk utilization        | Capacity planning, compaction headroom      |
| Repair/streaming status | Consistency health                          |

### Rolling Upgrades and Maintenance

Upgrade **one node at a time**, draining and restarting each:

```bash
# Flush memtables and stop accepting writes before restart
nodetool drain
sudo systemctl restart scylla-server
nodetool status      # confirm UN before moving to the next node
```

### Key Takeaways

- Run **`nodetool repair`** within every `gc_grace_seconds` window; prefer **ScyllaDB Manager** (`sctool`) for scheduled, parallel repairs.
- Backups use cheap **SSTable snapshots**; Manager ships them to object storage — and you must **test restores**.
- Secure all four layers: **authentication**, **RBAC authorization**, **TLS in transit**, and **encryption at rest**; rotate the default `cassandra` role.
- Deploy the **ScyllaDB Monitoring Stack** (Prometheus + Grafana + Advisor); watch p99 latency, cache hit ratio, pending compactions, and shard skew.
- Perform **rolling upgrades** one node at a time with `nodetool drain`.
