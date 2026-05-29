# ArangoDB
## 9. Clustering, Replication, Security, and Monitoring

This chapter covers operating ArangoDB at scale: deployment topologies, replication and failover, the full security model (authentication, TLS, encryption, auditing), backups, and monitoring.

### Deployment Topologies

| Topology | High availability | Scale-out | Notes |
|----------|-------------------|-----------|-------|
| **Single server** | No | No | Dev / small workloads |
| **Active Failover** | Yes (leader/follower) | No | One writable leader + hot standbys |
| **Cluster** | Yes | Yes | Coordinators + DB-Servers + Agents |
| **OneShard cluster** | Yes | Limited | HA + single-server semantics (Enterprise) |
| **Datacenter-to-Datacenter** | Cross-DC DR | Yes | ArangoSync (Enterprise) |

### Replication

ArangoDB replicates at two levels:

- **Synchronous replication** (cluster): each shard has a **leader** and `replicationFactor - 1` **followers** on other DB-Servers. Writes are acknowledged only after `writeConcern` in-sync replicas confirm them. If a leader fails, the Agency promotes an in-sync follower automatically.
- **Asynchronous replication** (single server / active failover): followers tail the leader's write-ahead log. Lower latency on the leader but can lag.

```js
// Set replication factor and write concern on a collection
db._create("payments", {
  numberOfShards: 6,
  replicationFactor: 3,   // 1 leader + 2 followers
  writeConcern: 2         // ack after 2 replicas in sync
});

// Increase replication later
db.payments.properties({ replicationFactor: 3, writeConcern: 2 });
```

### Datacenter-to-Datacenter Replication (Enterprise)

**ArangoSync** replicates an entire cluster to another datacenter for disaster recovery and geo-distribution. All connections use **TLS**, and the source cluster remains writable while the target is read-only until promoted.

### Authentication

Enable authentication in `arangod.conf` and create scoped users:

```ini
[server]
authentication = true
```

Within a cluster, servers authenticate to each other with a shared **JWT secret** (HMAC SHA-256). Generate it and pass it to every node:

```bash
# Generate a JWT secret file
openssl rand -base64 32 > /etc/arangodb3/jwtsecret
chmod 400 /etc/arangodb3/jwtsecret
```

```ini
[server]
jwt-secret-keyfile = /etc/arangodb3/jwtsecret
```

Clients obtain a user JWT to call the API without sending the password each time:

```bash
curl -X POST http://localhost:8529/_open/auth \
  -d '{"username":"app_user","password":"strongPassword!"}'
# -> {"jwt":"eyJ..."}  then send: Authorization: Bearer eyJ...
```

For superuser/internal access, a JWT signed with the cluster secret grants full access — protect that secret carefully. ArangoDB also supports **LDAP** authentication in the Enterprise Edition.

### Users and Access Control

```js
const users = require("@arangodb/users");
users.save("reporter", "pw");
users.grantDatabase("reporter", "shop", "ro");        // read-only db
users.grantCollection("reporter", "shop", "orders", "ro");
users.grantDatabase("reporter", "_system", "none");   // lock out _system
```

Levels are `rw`, `ro`, `none`, applied at the **database** and **collection** granularity. Follow least-privilege: applications get the narrowest grants they need.

### TLS / Encryption in Transit

Run all endpoints over TLS so traffic is encrypted:

```ini
[ssl]
keyfile = /etc/arangodb3/server.pem   # cert + private key, PEM format
```

```ini
[server]
endpoint = ssl://0.0.0.0:8529
```

The arangodb starter can auto-generate a CA and per-node certificates (`--ssl.auto-key`, `arangodb create tls ...`).

### Encryption at Rest (Enterprise)

The Enterprise Edition encrypts the on-disk RocksDB data using AES with a key you supply:

```ini
[rocksdb]
encryption-keyfile = /etc/arangodb3/encryption.key   # 32-byte AES key
```

Key rotation and external key-store integration are supported.

### Auditing (Enterprise)

Enterprise auditing logs authentication, authorization, and data-access events to a file or syslog for compliance:

```ini
[audit]
output = file:///var/log/arangodb3/audit.log
```

### Backups

**arangodump / arangorestore** produce logical backups (single server or cluster):

```bash
# Dump all collections of a database
arangodump --server.database shop --output-directory /backups/shop-$(date +%F) \
  --server.password openSesame

# Restore
arangorestore --server.database shop --input-directory /backups/shop-2026-05-29 \
  --server.password openSesame --create-database true
```

Enterprise clusters additionally support **hot backups** (`arangobackup`) — consistent, near-instant, point-in-time snapshots taken without stopping the cluster.

### Monitoring

ArangoDB exposes a **Prometheus-compatible metrics** endpoint:

```bash
curl -u root:openSesame http://localhost:8529/_admin/metrics/v2
```

Key things to watch:

- **Replication health** — follower lag, in-sync follower counts, leader changes.
- **RocksDB** — block-cache hit rate, write-buffer usage, compaction backlog.
- **Query performance** — slow-query log, AQL queries currently running.
- **Resources** — memory, disk usage per DB-Server, connection counts on coordinators.
- **Cluster health** — Agency status, DB-Server/Coordinator availability.

```bash
# Cluster health (coordinator)
curl -u root:pw http://localhost:8529/_admin/cluster/health

# Currently running and slow AQL queries
curl -u root:pw http://localhost:8529/_api/query/current
curl -u root:pw http://localhost:8529/_api/query/slow
```

Wire the metrics endpoint into **Prometheus + Grafana** (ArangoDB publishes a reference Grafana dashboard) and alert on follower lag, low cache hit rates, and node unavailability.

### Key Takeaways

- Choose a topology by need: **single server**, **active failover**, **cluster**, **OneShard**, or cross-DC **ArangoSync**.
- Cluster shards use **synchronous replication** with `replicationFactor` and `writeConcern`; failover is automatic via the Agency.
- Secure with **`authentication = true`**, a protected **JWT secret**, **TLS** in transit, and (Enterprise) **encryption at rest**, **LDAP**, and **auditing**.
- Apply **least-privilege** user grants at database and collection level.
- Back up with **arangodump/arangorestore** (or Enterprise **hot backups**) and monitor via the **Prometheus metrics** endpoint and cluster health APIs.
