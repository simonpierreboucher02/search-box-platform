# Apache Cassandra
## 6. Consistency Levels & Tunable Consistency

Cassandra's defining feature is **tunable consistency**: for every read and write, you choose how many replicas must respond before the operation is considered successful. This lets you trade **latency and availability** against **consistency** on a per-query basis.

### Replication Factor (RF) Recap

The **replication factor** is set per keyspace and per data center — it is how many copies of each partition exist. The **consistency level (CL)** is set per query and is how many of those copies must acknowledge.

```sql
CREATE KEYSPACE app WITH replication =
  {'class':'NetworkTopologyStrategy','dc1':3,'dc2':3};
```

With RF=3 in `dc1`, every partition has 3 copies in that DC.

### Consistency Levels

| Level | Meaning |
|-------|---------|
| `ANY` | (writes only) At least one node, including a hint. Weakest durability. |
| `ONE` / `TWO` / `THREE` | That many replicas must respond. |
| `QUORUM` | A majority of **all** replicas across **all** DCs: `floor(RF_total/2)+1`. |
| `LOCAL_QUORUM` | A majority of replicas **in the local DC** only. No cross-DC latency. |
| `EACH_QUORUM` | (writes) A quorum in **every** DC. |
| `LOCAL_ONE` | One replica in the local DC. |
| `SERIAL` / `LOCAL_SERIAL` | Linearizable reads of in-flight LWT (Paxos) state. |
| `ALL` | Every replica must respond. Strongest, least available. |

### Calculating QUORUM

`QUORUM = floor(RF / 2) + 1`.

| RF (total) | QUORUM |
|-----------|--------|
| 3 | 2 |
| 5 | 3 |
| 6 (3+3 across 2 DCs) | 4 |

For `LOCAL_QUORUM`, compute it from the **local DC's RF only**: with `dc1:3`, `LOCAL_QUORUM = 2`.

### The Strong Consistency Rule: R + W > RF

You get **strong (read-your-writes) consistency** when the read CL plus the write CL exceeds the replication factor:

```
R + W > RF
```

If reads and writes must overlap on at least one common up-to-date replica, the latest write is guaranteed to be seen.

| Write CL | Read CL | RF | R + W > RF? | Strongly consistent? |
|----------|---------|----|-----|----|
| QUORUM (2) | QUORUM (2) | 3 | 4 > 3 | **Yes** |
| ONE (1) | ONE (1) | 3 | 2 > 3 | No (eventual) |
| ALL (3) | ONE (1) | 3 | 4 > 3 | Yes (slow writes) |
| ONE (1) | ALL (3) | 3 | 4 > 3 | Yes (slow reads) |

The most common production choice is **`QUORUM` (or `LOCAL_QUORUM`) for both reads and writes** with **RF=3**, which gives strong consistency while tolerating one replica being down.

### Setting Consistency

#### Per session in cqlsh

```sql
CONSISTENCY LOCAL_QUORUM;
SELECT * FROM app.users WHERE id = ...;
```

#### Per statement in a driver (Python example)

```python
from cassandra.cluster import Cluster
from cassandra import ConsistencyLevel
from cassandra.query import SimpleStatement

session = Cluster(['10.0.0.11']).connect('app')

stmt = SimpleStatement(
    "SELECT * FROM users WHERE id=%s",
    consistency_level=ConsistencyLevel.LOCAL_QUORUM)
rows = session.execute(stmt, [user_id])

write = SimpleStatement(
    "INSERT INTO users (id, name) VALUES (%s, %s)",
    consistency_level=ConsistencyLevel.LOCAL_QUORUM)
session.execute(write, [user_id, 'alice'])
```

### Multi-Data-Center Consistency

In multi-DC deployments, **prefer `LOCAL_QUORUM`** for both reads and writes. This keeps every operation inside the local DC — low latency — while data still replicates asynchronously to remote DCs.

- `QUORUM` across DCs forces cross-region round trips → high latency. Avoid for online traffic.
- `EACH_QUORUM` (writes) guarantees a quorum in every DC — strongest cross-DC durability, highest cost.
- `LOCAL_ONE` is fine for latency-tolerant analytics reads.

```
RF: dc1=3, dc2=3
App in dc1 -> writes LOCAL_QUORUM (2 of dc1) -> ack fast
            -> async replication to dc2
App in dc1 -> reads  LOCAL_QUORUM (2 of dc1)
```

### How Consistency Is Maintained Behind the Scenes

Even when you read at low CL, Cassandra continuously converges replicas through three mechanisms:

- **Read repair** — when replicas disagree on a read, the coordinator pushes the newest value (by timestamp) to stale replicas.
- **Hinted handoff** — if a replica is down during a write, the coordinator stores a **hint** and replays it when the node returns (within `max_hint_window`).
- **Anti-entropy repair** — `nodetool repair` (topic 9) reconciles all replicas using Merkle trees. Run it regularly within `gc_grace_seconds`.

### Conflict Resolution: Last-Write-Wins

Cassandra resolves conflicts with **last-write-wins (LWW)** based on the cell's **timestamp**. This is why **clock synchronization (NTP)** across nodes is mandatory — skewed clocks cause the "wrong" write to win or even data loss on concurrent updates.

### Linearizable Operations

For true serializability (e.g., "create user only if username free"), normal CL is not enough; use **lightweight transactions** with `SERIAL`/`LOCAL_SERIAL` consistency, which run Paxos to provide linearizable compare-and-set within a partition.

```sql
INSERT INTO users (username) VALUES ('alice') IF NOT EXISTS;
-- internally coordinated at SERIAL consistency
```

### Choosing CL: Practical Guidance

| Goal | Write CL | Read CL |
|------|----------|---------|
| Strong consistency, single DC | QUORUM | QUORUM |
| Strong consistency, multi-DC, low latency | LOCAL_QUORUM | LOCAL_QUORUM |
| Max availability, eventual ok | ONE / LOCAL_ONE | ONE / LOCAL_ONE |
| Strongest cross-DC durability | EACH_QUORUM | LOCAL_QUORUM |
| Linearizable CAS | LWT (`IF`) | SERIAL |

### Key Takeaways

- **RF** (per keyspace, copies) and **CL** (per query, acks required) are independent knobs — that is **tunable consistency**.
- `QUORUM = floor(RF/2)+1`; **strong consistency** holds when **R + W > RF**.
- The production sweet spot is **RF=3 with QUORUM/LOCAL_QUORUM** on both reads and writes.
- In multi-DC, use **`LOCAL_QUORUM`** to avoid cross-region latency.
- Convergence happens via **read repair**, **hinted handoff**, and **anti-entropy repair**; conflicts resolve by **last-write-wins timestamps** (run NTP).
- Use **LWT + SERIAL** only when you truly need linearizable compare-and-set.
