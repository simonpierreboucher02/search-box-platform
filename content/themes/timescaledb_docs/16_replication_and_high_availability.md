# TimescaleDB
## 16. Replication and High Availability

### TimescaleDB Inherits PostgreSQL HA

Because TimescaleDB is a PostgreSQL extension, it uses **PostgreSQL's native replication and HA tooling** unchanged: streaming (physical) replication, logical replication, WAL archiving, and orchestrators like Patroni or repmgr. The TimescaleDB extension simply needs to be installed on every node.

### Physical (Streaming) Replication

The primary ships WAL to one or more standbys, which replay it to stay in sync. This is the standard HA mechanism.

```ini
# primary postgresql.conf
wal_level = replica
max_wal_senders = 10
wal_keep_size = 1GB
hot_standby = on
```

```ini
# standby postgresql.conf / connection
primary_conninfo = 'host=primary-host port=5432 user=replicator application_name=standby1'
# create standby.signal in the data directory
```

Standbys serve **read-only** queries (hot standby), useful for analytics offload.

### Synchronous vs Asynchronous

| Mode | Durability | Latency |
|------|-----------|---------|
| Asynchronous (default) | Possible small data loss on failover | Lowest write latency |
| Synchronous | No committed-data loss | Higher write latency |

```ini
synchronous_standby_names = 'ANY 1 (standby1, standby2)'
```

Choose synchronous for zero-data-loss requirements; asynchronous when throughput matters more.

### Automated Failover With Patroni

For production HA, use an orchestrator. **Patroni** manages leader election (via etcd/Consul/Kubernetes), promotes a standby on primary failure, and reconfigures replication, while a load balancer (HAProxy) routes clients to the current leader.

```yaml
# patroni.yml (excerpt)
bootstrap:
  dcs:
    postgresql:
      parameters:
        wal_level: replica
        max_wal_senders: 10
postgresql:
  parameters:
    shared_preload_libraries: timescaledb
```

Ensure `shared_preload_libraries` includes `timescaledb` on every node so the extension loads after failover.

### Logical Replication

Logical replication copies row-level changes per table/publication and works across major PostgreSQL versions, useful for migrations, selective replication, and zero-downtime upgrades. Note that DDL is not replicated, and some TimescaleDB internals require care (replicate the hypertable data while recreating hypertables on the target).

```sql
-- on source
CREATE PUBLICATION ts_pub FOR TABLE conditions;
-- on target (hypertable already created)
CREATE SUBSCRIPTION ts_sub
  CONNECTION 'host=source dbname=tsdb user=repl'
  PUBLICATION ts_pub;
```

### Read Replicas for Workload Isolation

Run heavy analytical queries on a standby to keep the primary responsive for ingest and OLTP. On **Tiger Cloud**, read replicas are managed and can read shared tiered storage without inflating cost.

### High Availability on Tiger Cloud

Tiger Cloud provides **managed HA**: multi-replica configurations with automatic failover, continuous backups, and point-in-time recovery, removing the need to operate Patroni yourself.

### Operational Checklist

- Install the TimescaleDB extension and matching version on **all** nodes.
- Monitor replication lag (`pg_stat_replication`).
- Test failover regularly; verify the extension loads on the promoted node.
- Combine with backups, replication is not a backup.

```sql
SELECT client_addr, state, sent_lsn, replay_lsn,
       (sent_lsn - replay_lsn) AS lag_bytes
FROM pg_stat_replication;
```

### Key Takeaways

- HA uses native PostgreSQL streaming/logical replication; the extension must be on every node.
- Choose sync replication for zero data loss, async for lower latency.
- Use Patroni + HAProxy for automated failover, or Tiger Cloud's managed HA.
- Read replicas isolate analytics from ingest.
- Replication is not a backup, monitor lag and test failover.
