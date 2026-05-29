# Aerospike
## 6. Client APIs and Operations

Aerospike provides cluster-aware **native clients** for Java, Go, Python, C, C#/.NET, Node.js, Rust, and a REST gateway. They route each request directly to the correct node in one hop. This chapter covers the core operations: reads, writes, batch, atomic multi-op transactions, expressions, and policies.

### 6.1 Connecting

The client takes a list of **seed hosts**, discovers the full cluster, and downloads the partition map.

```python
import aerospike

config = {
    "hosts": [("10.0.0.1", 3000), ("10.0.0.2", 3000)],
    "policies": {"timeout": 1000},   # default socket timeout in ms
}
client = aerospike.client(config).connect()
```

```java
// Java client
ClientPolicy policy = new ClientPolicy();
AerospikeClient client = new AerospikeClient(policy,
        new Host("10.0.0.1", 3000),
        new Host("10.0.0.2", 3000));
```

### 6.2 Single-Record Reads and Writes

```python
key = ("test", "users", "u1")

# Write (put) — full record upsert
client.put(key, {"name": "Alice", "age": 34, "balance": 100})

# Read (get) — returns (key, meta, bins)
(key, meta, bins) = client.get(key)
print(bins, "gen=", meta["gen"], "ttl=", meta["ttl"])

# Read selected bins only
(key, meta, bins) = client.select(key, ["name", "balance"])

# Existence check (metadata only, no bin transfer)
(key, meta) = client.exists(key)

# Delete
client.remove(key)
```

```java
Key key = new Key("test", "users", "u1");
client.put(null, key, new Bin("name", "Alice"), new Bin("age", 34));
Record rec = client.get(null, key);
System.out.println(rec.getString("name") + " gen=" + rec.generation);
client.delete(null, key);
```

### 6.3 Write Policies, TTL, and Generation (Optimistic Locking)

Policies control how a write behaves. Two important ones:

- **exists policy** — create-only, update-only, replace, or upsert.
- **gen policy** — succeed only if the record's generation matches (optimistic concurrency).

```python
from aerospike import POLICY_EXISTS_CREATE, POLICY_GEN_EQ

# Create only (fail if record exists)
client.put(key, {"name": "Bob"}, policy={"exists": POLICY_EXISTS_CREATE})

# Compare-and-set: only write if generation == 4
client.put(
    key, {"age": 35},
    meta={"gen": 4},
    policy={"gen": POLICY_GEN_EQ},
)

# Set a per-record TTL of 1 hour (3600 s)
client.put(key, {"session": "abc"}, meta={"ttl": 3600})
```

### 6.4 The operate() API: Atomic Multi-Operation Transactions

`operate()` runs an ordered list of operations on a **single record atomically** in one round trip — read, write, increment, append, and CDT operations together.

```python
from aerospike_helpers.operations import operations as ops
from aerospike_helpers.operations import list_operations as lops

result = client.operate(key, [
    ops.increment("balance", -25),     # atomic counter decrement
    lops.list_append("history", "txn-25"),
    ops.read("balance"),               # return the new balance
])
print(result)
```

This is how you implement atomic counters, append-only logs, and read-modify-write without races — all server-side on one record.

### 6.5 Batch Operations

Batch APIs read or write many records in parallel across the cluster in a single client call, dramatically reducing round trips.

```python
keys = [("test", "users", f"u{i}") for i in range(1, 6)]

# Batch read full records
records = client.get_many(keys)         # list of (key, meta, bins)

# Batch read selected bins
records = client.select_many(keys, ["name", "balance"])
```

```python
# Heterogeneous batch (read + write + operate) with batch_write
from aerospike_helpers.batch.records import BatchRecords, Write, Read
from aerospike_helpers.operations import operations as ops

batch = BatchRecords([
    Write(("test", "users", "u1"), [ops.write("flag", 1)]),
    Read(("test", "users", "u2"), ["name"]),
])
client.batch_write(batch)
for r in batch.batch_records:
    print(r.key, r.result, r.record)
```

### 6.6 Expressions (Filter Expressions)

**Expressions** evaluate server-side against record bins and metadata. As a **filter expression**, they let the server skip records that don't match — saving network and client CPU. They can also compute values within `operate()`.

```python
import aerospike_helpers.expressions as exp

# Only update if age >= 18 AND the 'status' bin equals "active"
filter_exp = exp.And(
    exp.GE(exp.IntBin("age"), 18),
    exp.Eq(exp.StrBin("status"), "active"),
).compile()

client.put(
    key, {"verified": True},
    policy={"expressions": filter_exp},   # write applied only if predicate is true
)
```

Expressions also work on reads, batch operations, scans, and queries to push filtering to the server.

### 6.7 Scans

A **scan** reads every record in a set or namespace (e.g., for export or background processing). Combine with expressions to filter, and use partition-based pagination for resumable scans.

```python
scan = client.scan("test", "users")
scan.select("name", "balance")

def handle(record):
    (key, meta, bins) = record
    print(bins)

scan.foreach(handle, policy={"expressions": filter_exp})
```

### 6.8 Common Policy Reference

| Policy | Applies to | Purpose |
| --- | --- | --- |
| **timeout / total_timeout** | all | Per-operation time budget (ms). |
| **max_retries** | all | Retry count on transient errors. |
| **key** | write | `SEND` to persist the original key. |
| **exists** | write | create / update / replace / upsert semantics. |
| **gen** | write | Optimistic concurrency via generation match. |
| **expressions** | read/write/batch/scan | Server-side filter predicate. |
| **durable_delete** | delete | Tombstone delete (required in SC mode). |
| **replica** | read | `MASTER`, `SEQUENCE`, or `PREFER_RACK` read routing. |

```python
from aerospike import POLICY_REPLICA_PREFER_RACK
(key, meta, bins) = client.get(
    key, policy={"replica": POLICY_REPLICA_PREFER_RACK}
)
```

### Key Takeaways

- Native clients are **cluster-aware** and route each request directly to the right node.
- Core ops: `put`, `get`/`select`, `exists`, `remove`; control behavior with **exists** and **gen** (optimistic-lock) policies and per-record **TTL**.
- **operate()** runs multiple operations on **one record atomically** in a single round trip — the basis for counters and read-modify-write.
- **Batch** APIs (`get_many`, `batch_write`) cut round trips; **expressions** push filtering server-side for reads, writes, batches, scans, and queries.
- Use **durable_delete** in Strong Consistency mode and **prefer-rack** read routing to reduce cross-AZ latency.
