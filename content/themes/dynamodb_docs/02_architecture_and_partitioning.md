# DynamoDB
## 2. Architecture and Partitioning

Understanding how DynamoDB stores and distributes data is the single most important prerequisite for designing tables that scale smoothly and cost-effectively. At its heart, DynamoDB is a **distributed hash table** spread across many physical storage nodes called **partitions**.

### The Storage Architecture

When you create a table, DynamoDB allocates physical storage in units called **partitions**. Each partition:

- Is a chunk of SSD-backed storage that can hold up to **10 GB** of data.
- Can serve up to **3,000 read capacity units (RCU)** and **1,000 write capacity units (WCU)** per second.
- Is automatically **replicated across three Availability Zones** for durability and availability.

A table starts with enough partitions to satisfy its initial throughput and grows partitions automatically as data size or throughput requirements increase. This management is fully transparent — your table stays online and your provisioned throughput is honored throughout any split.

### How the Partition Key Maps to a Partition

Every write must specify a **partition key** (also called the *hash key*). DynamoDB feeds that value into an internal hash function (an MD5/SHA-style hash) whose output determines which physical partition stores the item:

```
partition = hash(partition_key_value)  ->  physical partition
```

Because the hash spreads even very similar key values across the whole keyspace, well-chosen partition keys distribute load evenly. This is why DynamoDB can keep latency flat: a `GetItem` computes the hash, jumps directly to the owning partition, and reads the item — no table scan, no index tree traversal across the whole dataset.

### Composite Keys and Item Collections

When a table uses a **composite primary key** (partition key + sort key), all items sharing the same partition key value are stored **together on the same partition, physically sorted by the sort key**. This group is called an **item collection**.

```
Partition "ORG#acme"
  ├── SK = "USER#001"
  ├── SK = "USER#002"
  ├── SK = "USER#003"
  └── SK = "INVOICE#2026-01"   (sorted lexicographically by sort key)
```

Item collections are the foundation of the **Query** operation, which efficiently retrieves a contiguous range of items within one partition key (covered in topics 6 and 7).

### Adaptive Capacity and Hot Partitions

A **hot partition** occurs when traffic concentrates on a single partition key value or a narrow range, exceeding the per-partition limits while other partitions sit idle. DynamoDB mitigates this with two automatic mechanisms:

- **Adaptive capacity** — the service automatically reallocates throughput toward partitions that are receiving disproportionate traffic, in real time, without you doing anything.
- **Automatic partition splitting by throughput** — if a single partition key consistently drives heavy traffic, DynamoDB can isolate it onto its own partition.

Despite these protections, **no single partition key value can ever exceed 3,000 RCU / 1,000 WCU**, because one item collection lives on one partition. The fix for true hot keys is good key design, not service magic.

### Avoiding Hot Keys: Write Sharding

If you genuinely must write more than 1,000 WCU to logically related data, **shard the partition key** by appending a calculated or random suffix:

```python
import random

def sharded_pk(base_key, shard_count=10):
    return f"{base_key}#{random.randint(0, shard_count - 1)}"

# Writes for "EVENT#superbowl" spread across 10 partitions
pk = sharded_pk("EVENT#superbowl")   # e.g. "EVENT#superbowl#7"
```

To read all shards back, issue a `Query` against each suffix (in parallel) and merge the results. Choose between **random suffixes** (best write distribution, requires fan-out reads) and **calculated suffixes** derived from another attribute (deterministic, allows targeted reads).

### Choosing a Good Partition Key

Three principles guide partition key selection:

1. **High cardinality** — many distinct values (e.g., `UserId`, `DeviceId`, `OrderId`), not a low-cardinality field like `Status` or `Country`.
2. **Uniform access** — values should be requested at roughly even rates over time. A monotonically increasing key (like a timestamp) creates a hot partition at the "end."
3. **Alignment with access patterns** — the key should match how you actually look items up.

| Partition key | Cardinality | Verdict |
|---------------|-------------|---------|
| `OrderId` (UUID) | Very high | Excellent |
| `CustomerId` | High | Good |
| `OrderDate` (YYYY-MM-DD) | Low, increasing | Hot partition risk |
| `Status` (active/closed) | Very low | Poor |

### Storage and Item Size Limits

- Maximum **item size**: 400 KB (attribute names + values combined).
- Maximum **partition size**: 10 GB of data per partition.
- For an **LSI**, the total size of all items sharing one partition key value cannot exceed 10 GB.
- No practical limit on total table size or item count.

Store large blobs (images, documents, video) in **Amazon S3** and keep only the S3 object key plus metadata in DynamoDB.

### Request Routing Internally

A DynamoDB request flows through a fleet of **request routers** that authenticate the caller, look up the partition metadata, and forward the operation to the correct storage node. Writes are committed to a leader replica and synchronously propagated; eventually consistent reads may be served from any of the three replicas, while strongly consistent reads always go to the leader.

### Key Takeaways

- DynamoDB physically splits data into **partitions** of up to **10 GB** each, serving **3,000 RCU / 1,000 WCU** apiece.
- The **partition key is hashed** to pick a partition, giving constant-time, direct-access reads.
- Items sharing a partition key form a sorted **item collection** on one partition — the basis of efficient `Query`.
- **Adaptive capacity** and **automatic splitting** smooth out uneven traffic, but one key value still caps at one partition's throughput.
- Design partition keys for **high cardinality and uniform access**; use **write sharding** for unavoidable hot keys.
