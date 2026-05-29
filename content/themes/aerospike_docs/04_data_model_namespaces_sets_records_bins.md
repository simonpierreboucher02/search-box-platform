# Aerospike
## 4. Data Model: Namespaces, Sets, Records, and Bins

Aerospike's data model is **schemaless** and built from four nested concepts. Understanding them — and how keys, digests, metadata, and data types work — is essential before designing an application.

### 4.1 The Hierarchy

```
Namespace (storage + policies, e.g. "users_ns")
   └── Set (logical group, e.g. "profiles")   [optional]
         └── Record (one entity, keyed)
               ├── Bin: name = "Alice"
               ├── Bin: age  = 34
               └── Bin: tags = ["vip", "ca"]   (a list CDT)
```

| Concept | Description | Relational analogy |
| --- | --- | --- |
| **Namespace** | Top-level container; defines storage engine, replication, retention, and policies. | Database / tablespace |
| **Set** | Optional logical grouping of records, created implicitly. | Table |
| **Record** | The unit of storage, identified by a key/digest. | Row |
| **Bin** | A name/value pair within a record; type comes from the value. | Column |

### 4.2 Namespaces

A namespace is more than a name — it binds records to a **storage engine**, a **replication factor**, **data retention** rules, and other policies. You can define multiple namespaces, each tuned differently (e.g., one in-memory for sessions, one SSD-backed for profiles). Namespaces are defined in `aerospike.conf` and **cannot** be created at runtime.

```ini
namespace profiles {
    replication-factor 2
    default-ttl 30d           # records expire after 30 days unless overridden
    nsup-period 120           # expiration/eviction scan cadence (seconds)
    storage-engine device {
        device /dev/nvme0n1
    }
}
```

### 4.3 Sets

A **set** logically groups related records within a namespace (e.g., `profiles`, `sessions`). Sets are **created implicitly** by the first inserted record — there is no `CREATE SET`. You can apply per-set controls such as size limits and disabling secondary-index eviction.

```sql
-- Insert into namespace 'test', set 'profiles'
INSERT INTO test.profiles (PK, name, age) VALUES ('u1', 'Alice', 34);

-- Query a specific set
SELECT * FROM test.profiles;
```

Per-set configuration and limits can be managed with asadm:

```bash
# Limit a set to roughly 1,000,000 records (stop-writes)
asadm -e "manage config namespace test set profiles param stop-writes-count to 1000000"

# Inspect sets
asinfo -v "sets/test"
```

Records that do **not** belong to a set are sometimes called the "null set."

### 4.4 Records, Keys, and Digests

A **record** is uniquely identified within a set by its **key**. The client hashes the namespace, set, and user key into a **20-byte digest** (RIPEMD-160). The digest — not the original key — is what the server stores and uses for distribution.

Important: by default Aerospike stores **only the digest**, not the original key bytes. Set the **send-key** policy if you need the original key persisted alongside the record.

```python
import aerospike
from aerospike import POLICY_KEY_SEND

client = aerospike.client({"hosts": [("127.0.0.1", 3000)]}).connect()

key = ("test", "profiles", "u1")
client.put(
    key,
    {"name": "Alice", "age": 34},
    policy={"key": POLICY_KEY_SEND},   # store the original key
)
```

#### Record Metadata

Every record carries metadata independent of its bins:

| Metadata | Meaning |
| --- | --- |
| **generation** | Version counter, incremented on every write (used for optimistic locking). |
| **TTL / void time** | When the record expires (0 = namespace default, -1 = never). |
| **last-update-time** | Timestamp of last modification (LUT). |

```sql
-- AQL can show metadata
SET OUTPUT JSON;
SET KEY_SEND true;
SELECT * FROM test.profiles WHERE PK = 'u1';
-- generation and ttl are returned with the record
```

### 4.5 Bins and Data Types

A **bin** is a name/value pair. Records are schemaless: different records in the same set can have different bins. Bin types are determined by their stored values.

| Type | Example |
| --- | --- |
| **Integer** | `age = 34` (64-bit signed) |
| **Double** | `score = 9.81` |
| **String** | `name = "Alice"` |
| **Bytes (blob)** | binary payloads |
| **Boolean** | `active = true` |
| **List (CDT)** | `tags = ["vip", "ca"]` |
| **Map (CDT)** | `prefs = {"theme": "dark"}` |
| **GeoJSON** | points/regions for geospatial queries |
| **HyperLogLog** | approximate cardinality counts |

> Bin names have a length limit (historically short — keep them under ~15 bytes for older versions; modern versions relax this but short names still save space). Plan bin names deliberately.

### 4.6 Collection Data Types (CDTs)

**Lists** and **Maps** make Aerospike a document-style store. The server can operate on them **in place** without reading the whole record back — append to a list, increment a map value, fetch a range — all atomically.

```python
from aerospike_helpers.operations import list_operations as lops
from aerospike_helpers.operations import map_operations as mops

ops = [
    lops.list_append("tags", "premium"),      # add to a list
    mops.map_put("prefs", "theme", "dark"),    # set a map entry
]
client.operate(key, ops)
```

### 4.7 Modeling Guidance

- Use **namespaces** to separate data with different storage/retention needs.
- Use **sets** to group records you'll query or manage together.
- Prefer **fewer, well-chosen bins**; use CDTs for nested/structured data instead of many flat bins.
- Choose stable, well-distributed **keys**; enable **send-key** only when you truly need the original key back.
- Set sensible **TTLs** per namespace/record to control storage growth.

### Key Takeaways

- The hierarchy is **Namespace > Set > Record > Bin**, and the model is **schemaless**.
- **Namespaces** are config-defined storage/policy containers and cannot be created at runtime; **sets** are created implicitly.
- A record is identified by a **20-byte RIPEMD-160 digest**; the original key is stored only with the **send-key** policy.
- Records carry metadata: **generation**, **TTL/void time**, and **last-update-time**.
- Bins hold typed values including **Lists and Maps (CDTs)**, GeoJSON, and HyperLogLog, enabling document-style modeling with atomic in-place operations.
