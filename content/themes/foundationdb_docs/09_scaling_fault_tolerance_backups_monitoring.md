# FoundationDB
## 9. Scaling, Fault Tolerance, Backups, and Monitoring

A production FoundationDB cluster must grow with load, survive machine and zone failures, be backed
up and restorable, and be observable. This chapter covers each of those operational pillars with the
concrete commands and configuration you will actually use.

### Scaling the Cluster

Recall the two independent scaling paths from Chapter 2:

- **Reads scale with storage servers.** More storage processes → more read throughput and capacity.
- **Writes scale with the transaction system.** More commit proxies, resolvers, GRV proxies, and
  transaction logs → more commit throughput (up to the ~30-log practical ceiling).

#### Adding Capacity

To scale out, install `foundationdb-server` on new machines, give them the shared `fdb.cluster`
file, and define processes (one per core) in `foundationdb.conf`. The new processes join
automatically and the **data distributor** rebalances shards onto them over time — no manual data
movement required.

#### Tuning Transaction-System Roles

By default FoundationDB auto-recruits roles, but you can set explicit counts to scale writes:

```bash
fdbcli
fdb> configure proxies=8
fdb> configure commit_proxies=6
fdb> configure grv_proxies=2
fdb> configure resolvers=4
fdb> configure logs=8
```

Increase these when `status details` shows the transaction system saturated (e.g., high commit
latency, ratekeeper throttling on the proxy/log path). Add storage processes when read latency or
disk space is the constraint.

### Fault Tolerance and Redundancy

Redundancy mode (set in Chapter 3) determines how many failures the cluster survives:

| Mode      | Tolerates                       |
|-----------|---------------------------------|
| `single`  | nothing (dev only)              |
| `double`  | one machine/zone failure        |
| `triple`  | two machine/zone failures       |
| `three_data_hall` | loss of one of three data halls |

Fault tolerance only works if replicas land in **distinct fault domains**. Set `locality-zoneid`
(and `locality-dcid` for multi-DC) so FoundationDB never places all replicas of a shard in the same
rack or host. After a failure the data distributor automatically **re-replicates** lost shards to
restore the configured redundancy.

#### Multi-Region / DR Configuration

For cross-datacenter resilience, FoundationDB supports **regions** (synchronous multi-DC) and
**fdbdr** (asynchronous database-to-database replication). Region configuration lets a cluster span
two datacenters with automatic failover; `fdbdr` continuously replicates one cluster to a remote
standby for disaster recovery.

### Backup and Restore

FoundationDB provides a consistent, online backup system that does not block transactions.

#### Backup

The `fdbbackup` tool controls backup jobs; the actual work is done by **`backup_agent`** processes
(started by default on each server). A backup writes a **snapshot** plus a continuous **mutation
log**, giving point-in-time restore.

```bash
# Start a continuous backup to a blob store or local path
fdbbackup start -d 'blobstore://key:secret@s3.example.com/my-backup?bucket=fdb' -t mytag

# Check progress (LogBytes / RangeBytes written)
fdbbackup status -t mytag

# Pause / resume / discontinue
fdbbackup discontinue -t mytag
```

`fdbbackup status` reports snapshot size (RangeBytes) and mutation-log size (LogBytes); comparing two
consecutive readings estimates backup throughput.

#### Restore

```bash
fdbrestore start \
  -r 'blobstore://key:secret@s3.example.com/my-backup?bucket=fdb' \
  --dest-cluster-file /etc/foundationdb/fdb.cluster \
  -t mytag

fdbrestore status -t mytag
```

You can restore to a specific version for point-in-time recovery. Always practice restores — an
untested backup is not a backup.

#### Disaster Recovery with fdbdr

```bash
# Continuously replicate primary -> secondary cluster
fdbdr start \
  -s /etc/foundationdb/primary.cluster \
  -d /etc/foundationdb/secondary.cluster

fdbdr status -d /etc/foundationdb/secondary.cluster
```

`dr_agent` processes perform the ongoing replication, mirroring backup's snapshot+mutation-log
mechanism between two live clusters.

### Monitoring

#### status and status json

The primary observability tool is the `status` command:

```bash
fdbcli --exec "status"          # human-readable health summary
fdbcli --exec "status details"  # per-process roles, latencies, disk usage
fdbcli --exec "status json"     # full machine-readable document
```

The **status json** document is the canonical source for dashboards and alerting. Important sections
include:

- `cluster.recovery_state` — is the transaction system healthy?
- `cluster.data.state` — replication health, data movement in progress, free space.
- `cluster.qos` — ratekeeper / performance limits and *why* the cluster is throttling.
- `cluster.workload` — read/write/transaction rates.
- `cluster.processes` — per-process roles, CPU, memory, disk, network.
- `cluster.layers` — backup and DR status.

```bash
# Example: extract the limiting QoS reason with jq
fdbcli --exec "status json" | jq '.cluster.qos.performance_limited_by'
```

#### What to Alert On

| Signal                                         | Why it matters                          |
|------------------------------------------------|-----------------------------------------|
| `recovery_state` not `fully_recovered`         | transaction system is rebuilding        |
| Replication health degraded / data movement    | a failure occurred; redundancy at risk  |
| Low free space (storage or log)                | cluster will throttle then stop writes  |
| Ratekeeper limiting (`qos.performance_limited_by`) | writes are being throttled; find cause |
| Storage server lag / TLog queue growth         | storage can't keep up with writes       |
| Coordinator unreachable                        | a coordinator failure; quorum at risk   |

#### Trace Logs

Each `fdbserver` writes structured **trace logs** (XML/JSON) to `logdir`. These contain detailed
events for forensic analysis and are invaluable when diagnosing recoveries or performance cliffs.

### Capacity Planning Notes

- Keep storage servers comfortably below capacity; the data distributor needs headroom to rebalance.
- Watch the **~30 transaction-log** practical ceiling on the write path; beyond it, write scaling
  flattens because all logs must persist every commit.
- Provision coordinators in odd numbers (3/5/7) across fault domains for quorum.

### Key Takeaways

- **Scale reads** by adding storage servers; **scale writes** by adding/tuning proxies, resolvers,
  and logs (`configure logs=N`, `commit_proxies=N`, ...).
- **Redundancy** (`double`/`triple`/`three_data_hall`) plus correct **locality** delivers fault
  tolerance; the data distributor **re-replicates** automatically after failures.
- Use **`fdbbackup`/`fdbrestore`** for consistent online backup and point-in-time restore, and
  **`fdbdr`** for cross-cluster disaster recovery — and test restores.
- Monitor with **`status json`**, especially `recovery_state`, replication health, free space, and
  `qos.performance_limited_by`; alert on degradation and throttling.
