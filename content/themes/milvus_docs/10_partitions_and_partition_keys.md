# Milvus
## 10. Partitions and Partition Keys

**Partitions** subdivide a collection into independently addressable segments of data. They let Milvus **prune** the search space and isolate data, which improves performance and supports multi-tenancy.

### What Is a Partition?

A partition is a named logical slice of a collection. Every collection has a default partition (`_default`). You can create more and direct inserts/searches to specific ones.

```python
from pymilvus import MilvusClient

client = MilvusClient("http://localhost:19530")

# Create explicit partitions
client.create_partition(collection_name="logs", partition_name="2026_q1")
client.create_partition(collection_name="logs", partition_name="2026_q2")

client.list_partitions("logs")          # ['_default', '2026_q1', '2026_q2']
client.has_partition("logs", "2026_q1")
```

### Inserting Into and Searching Specific Partitions

```python
# Route an insert to a partition
client.insert(collection_name="logs",
              data=[{"id": 1, "vector": [...], "msg": "..."}],
              partition_name="2026_q1")

# Restrict a search to one or more partitions (prunes the rest)
client.search(
    collection_name="logs",
    data=[[...]],
    limit=10,
    partition_names=["2026_q1"],
)
```

Searching a subset of partitions skips unrelated data entirely — a major speedup when queries naturally target a slice (e.g., a date range or tenant).

### Loading and Releasing Partitions

You can load only the partitions you need into memory, saving query-node RAM:

```python
client.load_partitions("logs", partition_names=["2026_q2"])
client.release_partitions("logs", partition_names=["2026_q1"])
```

### Partition Keys: Automatic Partitioning

Manually managing partitions does not scale to thousands of tenants. The **partition key** solves this: designate a scalar field as the partition key and Milvus **automatically routes** each entity to a partition based on a hash of that field's value.

```python
from pymilvus import MilvusClient, DataType

schema = client.create_schema()
schema.add_field("id", DataType.INT64, is_primary=True)
schema.add_field("vector", DataType.FLOAT_VECTOR, dim=768)
schema.add_field("tenant_id", DataType.VARCHAR, max_length=64,
                 is_partition_key=True)          # <-- partition key

client.create_collection(
    collection_name="saas_docs",
    schema=schema,
    num_partitions=64,        # number of physical partitions to hash into
)
```

At search time, you filter by the partition-key field and Milvus prunes to only the relevant partition automatically:

```python
client.search(
    collection_name="saas_docs",
    data=[[...]],
    limit=10,
    filter='tenant_id == "acme-corp"',     # Milvus searches only acme's partition
)
```

### Partitions vs Partition Key

| Aspect | Manual partitions | Partition key |
|--------|-------------------|---------------|
| Management | You create/route explicitly | Automatic by field hash |
| Cardinality | Tens of partitions | Thousands of logical tenants |
| Search targeting | `partition_names=[...]` | `filter` on the key field |
| Best for | Coarse buckets (e.g., by quarter) | Partition-based multi-tenancy |

### Rules and Limits

- A collection can have **one** partition key field.
- You cannot use `partition_names` *and* a partition key on the same collection.
- The default maximum number of partitions per collection is bounded (configurable, e.g., 1024); choose `num_partitions` to balance pruning vs overhead.
- The partition-key field must be `INT64` or `VARCHAR`.

### Key Takeaways

- Partitions are named slices that let Milvus prune searches and isolate data.
- Manually target partitions with `partition_names`; load/release them to save memory.
- The **partition key** auto-routes entities by a field's hash — ideal for multi-tenancy at scale.
- Use `filter` on the partition-key field; Milvus prunes to the matching partition automatically.
