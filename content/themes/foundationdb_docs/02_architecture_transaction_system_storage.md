# FoundationDB
## 2. Architecture: Transaction System, Storage Servers, Coordinators

FoundationDB's architecture is **unbundled**: the responsibilities of a traditional monolithic
database are split into specialized, independently scalable roles. A single physical machine runs
many `fdbserver` processes, and each process is assigned a **role** by the cluster controller. This
separation is what lets reads scale with storage servers while writes scale with the transaction
system.

### The Two Scaling Paths

A key insight: **client reads** and **transaction commits (writes)** scale separately.

- **Reads** are issued directly from clients to **storage servers**. Add more storage servers and
  read throughput grows roughly linearly.
- **Writes** flow through the **transaction system** (proxies, resolvers, transaction logs). Add
  more of those processes to grow write throughput.

```
                 +------------------- Clients -------------------+
                 |                       |                        |
            (read versions)        (direct reads)            (commits)
                 |                       |                        |
            GRV Proxies            Storage Servers          Commit Proxies
                 |                                                |
            Sequencer  <----------- ordering ---------->     Resolvers
                                                                 |
                                                          Transaction Logs
```

### Coordinators

**Coordinators** form a small Paxos-based group (typically 3, 5, 7, or 9 processes) that stores the
cluster's authoritative configuration: which process is the cluster controller, the current
"recovery" state, and how to reach the transaction system. They are the cluster's source of truth
for membership.

- The **cluster file** (`fdb.cluster`) lists the coordinator addresses. Clients read it to bootstrap.
- A cluster survives as long as a **majority of coordinators** are reachable.
- Coordinators do *not* store user data and are lightweight; they are consulted only during
  recoveries and configuration changes.

```
# Example fdb.cluster file
mycluster:Yj8minUS@10.0.4.1:4500,10.0.4.2:4500,10.0.4.3:4500
```

The format is `description:ID@host1:port,host2:port,host3:port`.

### The Cluster Controller

The **cluster controller** is a singleton role elected via the coordinators. It monitors the health
of all processes, recruits roles after a failure, and triggers **recoveries** when the transaction
system needs to be rebuilt. It is the brain that keeps role assignments correct.

### The Transaction System (Write Path)

The write subsystem is composed of several cooperating roles:

#### Sequencer (Master)

There is exactly **one Sequencer** (also historically called the master). It is the single point of
serialization that hands out **commit versions** — monotonically increasing 64-bit version numbers
that establish the global order of all transactions. The sequencer advances versions at a fixed
rate (about **one million versions per second**). This single global ordering is what makes strict
serializability possible, and it is also the system's fundamental coordination bottleneck.

#### GRV Proxies

**GRV (Get Read Version) proxies** serve clients a **read version** when a transaction begins. The
read version is a recent committed version that defines the consistent snapshot the transaction will
read from. GRV proxies batch these requests and consult the sequencer/logs to guarantee causal
consistency.

#### Commit Proxies

**Commit proxies** receive a client's complete transaction (its read conflict ranges and its
writes) at commit time. They:

1. Request a commit version from the sequencer.
2. Forward conflict information to the resolvers.
3. If no conflict, send the mutations to the transaction logs for persistence.
4. Track which storage servers own each key range (the shard map) and reply to the client.

#### Resolvers

**Resolvers** implement FoundationDB's **optimistic concurrency control**. The keyspace is
range-partitioned across resolvers. Each resolver checks whether any key a transaction *read* was
*written* by another transaction that committed at a version after this transaction's read version.
If a conflict is found on any resolver, the transaction is rejected with `not_committed` and the
client retries. If all resolvers agree there is no conflict, the commit proceeds.

#### Transaction Logs (TLogs)

**Transaction logs** durably persist committed mutations. A transaction is considered **committed
only after all designated transaction logs** acknowledge the write. TLogs hold mutations until the
relevant storage servers have pulled and applied them, after which the data can be popped. The
all-replica persistence requirement simplifies recovery but practically caps the transaction system
at roughly 30 log servers.

### Storage Servers (Read Path)

**Storage servers** hold the actual data, divided into **shards** (contiguous key ranges). Each
shard is replicated to multiple storage servers according to the redundancy mode (e.g., `double` =
3 replicas in modern builds, `triple` = 3 with stronger placement). Storage servers:

- **Pull mutations** from the transaction logs and apply them to their local storage engine.
- **Serve reads** directly to clients at the requested read version (MVCC keeps recent versions).
- Use a pluggable storage engine: `ssd-2` (B-tree on SQLite), `ssd-redwood-1` (the modern Redwood
  B-tree engine), or `memory`.

### Data Distribution and Ratekeeper

Two background roles keep the cluster healthy:

- **Data Distributor**: monitors shard sizes and storage server load, splitting/merging shards and
  moving them to balance the cluster and to restore replication after failures.
- **Ratekeeper**: throttles incoming transactions when the system is overloaded (e.g., TLog queues
  growing, storage servers lagging), protecting the cluster from collapse. When you see
  transactions slowing down, ratekeeper is often the reason.

### Recovery

When a critical role (sequencer, a TLog, etc.) fails, the cluster controller initiates a
**recovery**: it stops the old transaction system, reads the last committed state from the old
TLogs, recruits a fresh set of transaction-system roles, and resumes. Recoveries are fast
(typically sub-second to a few seconds) and are intentionally exercised constantly in simulation.

### Putting It Together: Lifecycle of a Transaction

1. Client asks a **GRV proxy** for a read version.
2. Client reads directly from **storage servers** at that version.
3. At commit, client sends reads + writes to a **commit proxy**.
4. Commit proxy gets a commit version from the **sequencer**.
5. **Resolvers** check for read-write conflicts.
6. If clean, mutations go to the **transaction logs**; once all ack, the commit is durable.
7. **Storage servers** asynchronously pull and apply the new mutations.

### Key Takeaways

- FoundationDB is **unbundled**: roles (coordinators, sequencer, proxies, resolvers, TLogs, storage
  servers) scale independently.
- **Reads** scale with storage servers; **writes** scale with the transaction system.
- A single **sequencer** provides the global ordering behind strict serializability — and is the
  central coordination bottleneck.
- **Resolvers** enforce optimistic concurrency control; **TLogs** provide durability; **storage
  servers** serve reads.
- **Coordinators** hold configuration via Paxos; **cluster controller**, **data distributor**, and
  **ratekeeper** keep the cluster healthy.
