# FoundationDB
## 10. Production Best Practices

This final chapter distills hard-won operational and design wisdom into actionable rules. The
recurring theme: FoundationDB rewards designs that embrace **many small, fast, idempotent
transactions** and a carefully structured keyspace, while respecting the system's deliberate limits.

### Transaction Design

#### Keep Transactions Short

The single most common source of production trouble is **long transactions**. A transaction that
takes 4.5 seconds is exposed to every concurrent write on every key it read, dramatically increasing
conflict probability — and after **5 seconds** it fails outright with `transaction_too_old`.

Strategies to keep transactions fast:

- **Parallelize reads.** Issue all reads concurrently (futures) instead of serially, then await
  them, so the transaction finishes well inside the window.

```python
@fdb.transactional
def read_many(tr, keys):
    futures = [tr.get(k) for k in keys]   # fire all reads at once
    return [bytes(f) for f in futures]    # then resolve
```

- **Split work.** When full atomicity is not required, break a large job into many independent small
  transactions.
- **Use continuations.** For large scans/updates, checkpoint progress with a continuation token and
  resume in a fresh transaction (the Record Layer does this for you).

#### Respect the Hard Limits

| Limit                       | Value         | Implication                                  |
|-----------------------------|---------------|----------------------------------------------|
| Transaction duration        | 5 s           | finish reads+commit quickly                  |
| Transaction size (affected) | 10 MB         | batch writes; chunk bulk loads               |
| Key size                    | 10 KB         | keep keys compact (use the directory layer)  |
| Value size                  | 100 KB        | split large blobs across multiple keys       |

For large values, **shard the blob** across multiple keys (e.g., `blob/<id>/<chunk>`); for bulk
inserts, use **indirection** — load into a staging subspace, then atomically swap a pointer.

#### Make Transactions Idempotent

A lost commit reply yields `commit_unknown_result` — you cannot tell if it succeeded. Design so a
retry is safe: prefer **atomic operations** and **versionstamps**, or embed a unique idempotency
token you can check before applying.

#### Minimize Conflicts

- Use **atomic operations** for counters and aggregates so writers never conflict.
- Use **snapshot reads** for values that inform but do not gate correctness, adding back
  `add_read_conflict_key` only where stability truly matters.
- Avoid hot keys: spread contention (e.g., sharded counters summed on read).

### Keyspace and Data Modeling

- **Always use tuples, subspaces, and the directory layer** — never hand-build prefixes. This keeps
  keys compact, collision-free, and movable.
- **Use the directory layer for multi-tenancy**: a directory per tenant gives a short prefix and
  cheap isolation for millions of tenants.
- **Maintain indexes in the same transaction** as their data so they can never drift out of sync.
- **Avoid sequential hot ranges** for write-heavy workloads (e.g., monotonically increasing keys can
  hot-spot a single storage server). Prefix-shard or hash where appropriate.
- **Keep values small**; FoundationDB is optimized for many small key-value pairs, not large blobs.

### Cluster Configuration

- Run **one `fdbserver` process per CPU core** for full utilization.
- Use **`triple`** redundancy and **`ssd-redwood-1`** for new production clusters; `double` for
  smaller deployments.
- Set **`locality-zoneid`/`locality-dcid`** so replicas span fault domains.
- Use an **odd number of coordinators** (3/5/7) across distinct fault domains; prefer
  `coordinators auto`.
- Separate **storage** and **transaction-log** processes onto fast disks; logs are latency-critical.
- Leave **disk headroom** (target well under capacity) so the data distributor can rebalance and
  re-replicate after failures.

### Operations

- **Monitor `status json`** continuously — alert on `recovery_state`, replication health, free
  space, and `qos.performance_limited_by`.
- **Understand ratekeeper.** When transactions slow down, check *why* the cluster is throttling
  (storage lag, log queue, low space) rather than just retrying harder.
- **Back up continuously** with `fdbbackup` and **test restores** regularly; keep an `fdbdr` standby
  for disaster recovery if your RPO/RTO demands it.
- **Upgrade carefully.** Use the multi-version client to roll client upgrades; follow the official
  version-upgrade guide for server upgrades, which often require matching protocol versions
  cluster-wide.
- **Pin the API version** in application code and bump it deliberately, reading the upgrade notes for
  behavior changes.

### Client Practices

- Create **one `Database` handle** per process and share it across threads.
- Always use the binding's **retry loop** (`@fdb.transactional`, `Database.run`, `Transact`); never
  hand-roll commit logic unless you fully understand conflict and error handling.
- Set sensible **transaction timeouts and retry limits** so a pathological transaction fails fast
  instead of hammering the cluster.
- Tag bulk/background work with **batch priority** so it yields to user-facing traffic.

### Anti-Patterns to Avoid

| Anti-pattern                                    | Better approach                               |
|-------------------------------------------------|-----------------------------------------------|
| One giant transaction for a bulk job            | Many small transactions / continuations       |
| Serial reads inside a transaction               | Parallel reads via futures                    |
| Read-modify-write counter under contention      | Atomic `add`                                  |
| Storing large blobs as single values            | Chunk across multiple keys                     |
| Monotonic keys on a write-hot path              | Hash/prefix-shard to spread load              |
| Hand-built key prefixes                         | Tuple / subspace / directory layers           |
| Ignoring `commit_unknown_result`                | Idempotent design + versionstamps             |
| Untested backups                                | Routine restore drills                        |

### A Production Readiness Checklist

1. Redundancy `triple` (or `double`), correct `locality`, odd coordinators across fault domains.
2. One process per core; storage and logs on fast disks with disk headroom.
3. Continuous backups + tested restores; DR standby if required.
4. `status json` monitoring with alerts on health, space, and QoS.
5. Application uses retry loops, parallel reads, atomic ops, idempotency, and respects limits.
6. Keyspace built on tuples/subspaces/directories with transactional indexes.
7. Documented upgrade procedure; API version pinned.

### Key Takeaways

- Favor **many short, small, idempotent transactions**; parallelize reads and use continuations to
  stay within the **5 s / 10 MB** limits.
- Minimize conflicts with **atomic operations** and **snapshot reads**; avoid hot keys and large
  values.
- Model the keyspace with **tuples/subspaces/directories**, keep **indexes transactional**, and use
  the directory layer for **multi-tenancy**.
- Configure for fault tolerance (**redundancy + locality + odd coordinators**), back up and test
  restores, and **monitor `status json`** including ratekeeper/QoS.
- Operate the client correctly: shared `Database`, binding retry loops, timeouts, batch priority,
  and a deliberate upgrade process.
