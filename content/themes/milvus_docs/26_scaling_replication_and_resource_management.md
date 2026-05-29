# Milvus
## 26. Scaling, Replication, and Resource Management

Milvus's stateless-compute design makes it **horizontally scalable** and **highly available**. This topic covers scaling query/data/index nodes, multi-replica for HA and throughput, load balancing, and resource groups.

### Horizontal vs Vertical Scaling

- **Horizontal (scale out)**: add more node replicas — the primary way to grow a distributed cluster.
- **Vertical (scale up)**: give nodes more CPU/RAM — the only option for Standalone.

Because compute is decoupled from storage, you scale each component **independently** based on its bottleneck.

```bash
# Operator: edit replicas in the Milvus CR
kubectl patch milvus my-milvus -n milvus --type merge \
  -p '{"spec":{"components":{"queryNode":{"replicas":6}}}}'

# Helm
helm upgrade my-release milvus/milvus --reuse-values \
  --set queryNode.replicas=6
```

### Scaling Each Component

| Bottleneck | Scale | Why |
|------------|-------|-----|
| High QPS / search latency | Query nodes | More parallel segment search |
| Slow ingestion | Data nodes (or streaming nodes 2.6) | More write/flush throughput |
| Index build backlog | Index nodes | Faster, parallel index builds |
| Client connection limits | Proxies | More concurrent connections |

### Multi-Replica (In-Memory Replicas)

Loading a collection with **multiple replicas** keeps several in-memory copies across different query nodes. This provides:

- **High availability** — if one query node fails, replicas keep serving.
- **Higher read throughput** — queries spread across replicas.

```python
client.load_collection(
    collection_name="articles",
    replica_number=3,        # three in-memory replicas
)
```

Each replica is served by a **query group** (a set of query nodes via shard leaders). More replicas need proportionally more query-node memory (the data is loaded N times).

### Load Balancing

The query coordinator continuously **balances segments** across query nodes so no single node is overloaded. Newly added query nodes automatically receive segments; failed nodes' segments are reassigned. Balancing considers segment count, memory, and request load.

### Resource Groups

**Resource groups** partition query nodes into isolated pools, letting you dedicate hardware to specific collections or tenants (workload isolation / multi-tenancy).

```python
from pymilvus import utility

utility.create_resource_group("tenant_a")
utility.transfer_node(source="__default_resource_group",
                      target="tenant_a", num_node=2)

# Load a collection into a specific resource group
client.load_collection("tenant_a_docs",
                       replica_number=2,
                       _resource_groups=["tenant_a"])
```

This prevents a noisy tenant from starving others and enables predictable performance per workload.

### Memory Planning

Query nodes hold loaded segments (and indexes) in RAM. Estimate memory as:

```text
loaded_memory ≈ (raw_vector_bytes + index_overhead) × replica_number
```

| Lever to reduce memory | Effect |
|------------------------|--------|
| Quantized index (IVF_PQ, RaBitQ) | Smaller in-memory footprint |
| DiskANN | Most data on SSD, little RAM |
| Load only needed partitions | Skip cold data |
| Fewer replicas | Less duplication (trade HA/throughput) |
| FLOAT16/INT8 vectors | Halve/quarter vector size |

### Autoscaling

With the Operator on Kubernetes, you can drive scaling via the CR and pair it with HPA-style policies on metrics (QPS, CPU, memory) for elastic clusters that grow and shrink with load.

### Key Takeaways

- Scale query/data/index/proxy nodes independently to match the actual bottleneck.
- Multi-replica (`replica_number`) gives HA and higher read throughput at the cost of more memory.
- The query coordinator auto-balances segments; resource groups isolate workloads/tenants.
- Plan query-node memory for loaded data × replicas; quantization, DiskANN, and partition loading reduce it.
