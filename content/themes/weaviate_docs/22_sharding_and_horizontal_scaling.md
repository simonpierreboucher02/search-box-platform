# Weaviate
## 22. Sharding and Horizontal Scaling

**Sharding** splits a collection's data into multiple **shards** that are distributed across cluster nodes. This is how Weaviate scales **horizontally**: as data and traffic grow, you add nodes and spread shards across them, increasing capacity, import speed, and query throughput.

### What Is a Shard?

A **shard** is a self-contained unit holding a subset of a collection's objects, along with its **own** object store, inverted index, and vector index. Because each shard indexes only part of the data, per-shard structures stay smaller and faster, and the cluster can search shards in parallel.

### How Objects Map to Shards

By default, Weaviate uses a **hash of the object UUID** to assign each object to a shard, distributing data evenly. In **multi-tenancy**, the mapping is different: **each tenant is its own shard**, which is why multi-tenancy scales to very high tenant counts.

### Configuring Sharding

```python
import weaviate
from weaviate.classes.config import Configure

client = weaviate.connect_to_local()

client.collections.create(
    "BigCollection",
    vector_config=Configure.Vectors.text2vec_openai(),
    sharding_config=Configure.sharding(
        desired_count=6,        # number of shards
        virtual_per_physical=128,
    ),
)
client.close()
```

| Parameter | Meaning |
|-----------|---------|
| `desired_count` | Number of shards for the collection. |
| `virtual_per_physical` | Virtual shards per physical shard (rebalancing granularity). |
| `actual_count` | Read-only: shards currently active. |

### Sharding + Replication

Sharding and replication are independent and combine: shards spread data for **capacity/throughput**; replication copies each shard for **availability**.

```
Nodes:    A          B          C
Shard 1:  primary    replica    replica
Shard 2:  replica    primary    replica
Shard 3:  replica    replica    primary
```

```python
client.collections.create(
    "Scaled",
    vector_config=Configure.Vectors.text2vec_openai(),
    sharding_config=Configure.sharding(desired_count=3),
    replication_config=Configure.replication(factor=3),
)
```

### Query Routing (Scatter-Gather)

A query is sent to all relevant shards (**scatter**), each returns its local top results, and the coordinator merges them (**gather**) into the final ranking. More shards = more parallelism but also more coordination overhead, so very high shard counts have diminishing returns.

### Vertical vs. Horizontal Scaling

| Approach | What you change | Best for |
|----------|-----------------|----------|
| **Vertical** | Bigger nodes (more RAM/CPU) | Single large collection, memory-bound HNSW |
| **Horizontal** | More nodes + shards | Capacity beyond one machine, higher QPS |

Because HNSW is memory-resident, **vertical scaling** (more RAM) is often the first lever; **horizontal scaling** addresses datasets and throughput that exceed a single node.

### Scaling a Cluster

On Kubernetes, scale the StatefulSet replica count; Weaviate's Raft layer manages cluster membership and the schema, while shards and replicas are distributed across the new nodes.

```bash
helm upgrade weaviate weaviate/weaviate -n weaviate --set replicas=5
```

### Capacity Planning

- Estimate memory per node from vector count, dimensions, quantization ratio, and HNSW overhead (see topic 3).
- Keep a node's working set comfortably within its RAM to avoid swapping.
- Add nodes when a collection's index no longer fits, or when QPS saturates CPU.
- Use **quantization** to fit more vectors per node before scaling out.

### Best Practices

- Plan `desired_count` up front; reshaping an existing collection is costly.
- Use multi-tenancy (one shard per tenant) for many-customer SaaS instead of manual sharding.
- Combine sharding with replication for both scale and availability.
- Prefer fewer, well-sized shards over many tiny ones to limit scatter-gather overhead.

### Key Takeaways

- Sharding splits a collection across nodes for horizontal scale.
- Each shard is self-contained with its own object/inverted/vector indexes.
- Sharding (capacity) and replication (availability) combine.
- Queries scatter to shards and gather merged results.
- Multi-tenancy maps each tenant to its own shard.

### References

- Horizontal scaling: https://docs.weaviate.io/weaviate/concepts/cluster
- Sharding config: https://docs.weaviate.io/weaviate/config-refs/collections
