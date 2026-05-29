# Milvus
## 25. Segments, Compaction, and Storage

**Segments** are the physical unit of data management in Milvus — how data is written, indexed, loaded, and searched. Understanding segments and **compaction** is essential for performance and capacity planning.

### What Is a Segment?

A segment is a chunk of a collection's data (a set of entities) stored as binlog files in object storage. Milvus manages two kinds:

| Segment type | State | Searchable | Indexed |
|--------------|-------|------------|---------|
| **Growing** | In-memory, mutable, accepting inserts | Yes (when loaded) | No (brute-force scan) |
| **Sealed** | Immutable, flushed to object storage | Yes (when loaded) | Yes (index built) |

When a growing segment reaches a size threshold (or is flushed), it is **sealed**. Index nodes then build the configured index on sealed segments.

### The Segment Lifecycle

```text
insert → growing segment (memory)
       → seal (size limit / flush)
       → sealed segment (object storage, binlogs)
       → index node builds index
       → query node loads sealed + indexed segment for fast search
```

### Why Compaction Is Needed

Over time you accumulate:

- **Many small segments** (frequent flushes, small batches) → search must touch many files → slower.
- **Deleted/expired entities** → soft-deleted rows still occupy space until purged.

**Compaction** is the background process (run by data nodes) that **merges small segments** into larger ones and **physically removes deleted data**, restoring efficiency.

### Manual Compaction

Compaction is automatic, but you can trigger it explicitly:

```python
from pymilvus import MilvusClient
client = MilvusClient("http://localhost:19530")

job_id = client.compact(collection_name="articles")
state = client.get_compaction_state(job_id)
print(state)
```

### Tuning Segment Behavior

Key server-side configuration (`milvus.yaml`):

```yaml
dataCoord:
  segment:
    maxSize: 1024            # max sealed segment size in MB
    sealProportion: 0.12     # seal when this fraction of maxSize is reached
  compaction:
    enableAutoCompaction: true
    # thresholds controlling when small segments are merged
```

| Lever | Effect |
|-------|--------|
| Larger `maxSize` | Fewer, larger segments → faster search, slower per-build |
| Auto-compaction on | Keeps segment count healthy automatically |
| Avoid frequent manual flush | Prevents proliferation of tiny segments |

### Delete Handling and Garbage Collection

Deletes are recorded as delete logs; the data is logically hidden immediately but physically removed during compaction. A background **garbage collector** then reclaims orphaned files in object storage.

### Storage Layout

In object storage you'll see binlogs organized under the configured `rootPath`:

```text
files/
  insert_log/<collection>/<partition>/<segment>/<field>/...
  delta_log/...        # deletes
  index_files/...      # built indexes
  stats_log/...        # statistics
```

### Tiered Storage (2.6)

Milvus 2.6 adds **tiered storage**: hot data stays in high-performance memory/SSD while cold, infrequently accessed data moves to cheaper object storage automatically, cutting storage costs by up to ~50% based on access patterns.

### Operational Guidance

- Insert in **reasonable batches** (1k–10k) and let auto-flush/auto-compaction work.
- Monitor **segment count** and compaction backlog; many tiny segments signal a flushing problem.
- Run **manual compaction** after large bulk deletes to reclaim space promptly.
- Size `maxSize` for your search-latency vs build-cost balance.

### Key Takeaways

- Segments are the physical storage/search unit: growing (mutable) seal into sealed (immutable, indexed).
- Compaction merges small segments and purges deleted data to keep search fast and storage lean.
- Avoid excessive flushing; rely on auto-compaction and trigger manual compaction after big deletes.
- 2.6's tiered storage moves cold data to cheaper tiers automatically, reducing cost.
