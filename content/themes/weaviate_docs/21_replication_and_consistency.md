# Weaviate
## 21. Replication and Consistency

**Replication** stores multiple copies of data across cluster nodes to improve **availability**, **read throughput**, and **fault tolerance**. Weaviate separates two replication concerns: **schema/metadata** (strongly consistent via Raft) and **object data** (a leaderless model with **tunable consistency**).

### Two Replication Planes

| Plane | Mechanism | Consistency |
|-------|-----------|-------------|
| Schema / metadata | **Raft** consensus (since v1.25) | Strong, leader-coordinated |
| Object data | Leaderless replication | **Tunable** (ONE / QUORUM / ALL) |

### Schema Replication with Raft

Since v1.25, Weaviate uses the **Raft** consensus algorithm to replicate the schema. An elected **leader** coordinates schema changes via a replicated log, guaranteeing all nodes agree on the schema even during failures. This eliminates earlier schema-consistency edge cases.

### Object Replication

When a collection's **replication factor** is greater than 1, each object's shard has copies on multiple nodes. Writes and reads use **tunable consistency levels** to balance reliability against latency. Weaviate also uses **repair-on-read** and **async replication** to converge replicas over time.

### Configuring Replication

Set the replication factor at collection creation (it cannot exceed the number of nodes).

```python
import weaviate
from weaviate.classes.config import Configure

client = weaviate.connect_to_local()

client.collections.create(
    "Doc",
    vector_config=Configure.Vectors.text2vec_openai(),
    replication_config=Configure.replication(
        factor=3,
        async_enabled=True,                  # background replica repair
        deletion_strategy=Configure.replication_deletion_strategy
            .time_based_resolution() if hasattr(Configure, "replication_deletion_strategy")
            else None,
    ),
)
client.close()
```

### Tunable Consistency Levels

| Level | Read/Write behavior | Trade-off |
|-------|---------------------|-----------|
| `ONE` | Acknowledge from a single replica. | Fastest, weakest guarantee. |
| `QUORUM` | Majority of replicas (`n/2 + 1`). | Balanced (recommended). |
| `ALL` | Every replica must respond. | Strongest, slowest, least available. |

Choose per operation:

```python
from weaviate.classes.config import ConsistencyLevel

docs = client.collections.use("Doc").with_consistency_level(ConsistencyLevel.QUORUM)

docs.data.insert({"title": "Replicated write"})
res = docs.query.fetch_objects(limit=5)
```

### Consistency Guarantees

- Writing and reading at `QUORUM` (on both) gives **read-your-writes** consistency in a majority-available cluster.
- `ONE/ONE` favors availability and speed but may read stale data.
- `ALL` provides the strongest guarantee but fails if any replica is down.

### Async Replication and Repair-on-Read

- **Repair-on-read**: when a read at QUORUM/ALL detects divergent replicas, Weaviate reconciles them on the fly.
- **Async replication**: a background process continuously compares nodes (using an efficient hash-tree comparison) and repairs missing or stale objects, keeping replicas converged without blocking writes.

### Replication vs. Sharding

- **Replication** = copies of the same shard (availability, read scaling).
- **Sharding** = splitting data across shards (capacity, write scaling).
- They combine: a collection can be both sharded and replicated (topic 22).

```python
from weaviate.classes.config import Configure

client.collections.create(
    "BigDoc",
    vector_config=Configure.Vectors.text2vec_openai(),
    sharding_config=Configure.sharding(desired_count=6),
    replication_config=Configure.replication(factor=3),
)
```

### Operational Guidance

- Use an **odd** number of nodes (3, 5) so Raft and quorum reads have clear majorities.
- A replication factor of **3** is a common production baseline.
- Default to **QUORUM** reads and writes for the best consistency/availability balance.
- Enable **async replication** for resilient, self-healing clusters.

### Key Takeaways

- Schema is replicated via Raft (strong); objects via a tunable leaderless model.
- Replication factor sets the number of object copies (≤ node count).
- Consistency levels ONE/QUORUM/ALL trade speed for guarantees; QUORUM is recommended.
- Repair-on-read and async replication keep replicas converged.

### References

- Replication: https://docs.weaviate.io/deploy/configuration/replication
- Consistency: https://docs.weaviate.io/weaviate/concepts/replication-architecture/consistency
