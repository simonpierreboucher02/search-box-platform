# ScyllaDB
## 6. Storage Engine & Compaction Strategies

ScyllaDB is a **log-structured merge-tree (LSM)** database. Writes are fast because they are append-only, but the trade-off is that data accumulates across many immutable files that must be merged. **Compaction** is the background process that does this merging, and choosing the right **compaction strategy** is one of the most impactful tuning decisions you make.

### The LSM Storage Path

```
WRITE ──► commitlog (durability) ──► memtable (RAM, sorted)
                                          │ flush when full
                                          ▼
                                     SSTable (immutable, on disk)
                                          │
                                     compaction merges SSTables
```

An **SSTable** (Sorted String Table) bundles several files:

- `Data.db` — the actual rows.
- `Index.db` — partition index into the data file (newer **trie-based** format in 2025.4).
- `Summary.db` — sampled index held in memory.
- `Filter.db` — a **bloom filter** to skip SSTables that cannot contain a key.
- `Statistics.db`, `CompressionInfo.db`, etc.

### Why Compaction Exists

Because SSTables are immutable, an update or delete creates a **new** version in a newer SSTable. Over time a single row may be spread across many SSTables, and deletes leave **tombstones**. Compaction:

- Merges SSTables, keeping the latest cell per column.
- Purges expired (TTL) data and evicts tombstones past `gc_grace_seconds`.
- Reduces the number of SSTables a read must consult.

The three amplifications compaction must balance:

- **Read amplification** — SSTables touched per read.
- **Write amplification** — times data is rewritten.
- **Space amplification** — extra disk used by obsolete/duplicate data.

### Compaction Strategies

ScyllaDB ships four strategies. Choose based on workload shape.

#### Size-Tiered Compaction Strategy (STCS)

Merges SSTables of **similar size** into larger ones. Low and logarithmic write amplification; the default for **write-heavy** workloads.

- Pros: cheap writes, few merges.
- Cons: high **space** amplification (up to ~2x during compaction of large tables) and higher **read** amplification for overwrite-heavy data.

```cql
ALTER TABLE store.events
  WITH compaction = { 'class': 'SizeTieredCompactionStrategy' };
```

#### Leveled Compaction Strategy (LCS)

Organizes data into **levels** of small, fixed-size SSTables (default **160 MB**) with **non-overlapping** key ranges within a level. Best for **read-heavy** workloads (rule of thumb: at least 2x reads vs. writes).

- Pros: a read usually touches **one SSTable per level**; low space amplification.
- Cons: high **write** amplification (worst case ~11x vs. STCS); can be overwhelmed by very high write rates.

```cql
ALTER TABLE store.user_profiles
  WITH compaction = {
    'class': 'LeveledCompactionStrategy',
    'sstable_size_in_mb': 160
  };
```

#### Incremental Compaction Strategy (ICS)

ScyllaDB's improvement over STCS. It keeps STCS's low read/write amplification but breaks huge SSTables into **SSTable runs** of smaller (default **1 GB**), non-overlapping fragments — eliminating STCS's 2x temporary space spike. With a **Space Amplification Goal (SAG)** it bounds space usage, making it ideal for **overwrite-heavy** workloads that also care about disk.

```cql
ALTER TABLE store.inventory
  WITH compaction = {
    'class': 'IncrementalCompactionStrategy',
    'space_amplification_goal': 1.5
  };
```

#### Time-Window Compaction Strategy (TWCS)

Designed for **time-series** data with TTL. SSTables are grouped into **time windows**; once a window closes it is compacted once and never touched again, so expired data is dropped efficiently by simply discarding whole SSTables.

- Pros: excellent for append-only, TTL'd, time-ordered data; cheap expiry.
- Cons: bad for out-of-order writes or updates to old data.

```cql
ALTER TABLE store.sensor_readings
  WITH compaction = {
    'class': 'TimeWindowCompactionStrategy',
    'compaction_window_unit': 'DAYS',
    'compaction_window_size': 1
  }
  AND default_time_to_live = 2592000;   -- 30 days
```

### Choosing a Strategy

| Workload                                  | Recommended Strategy |
|-------------------------------------------|----------------------|
| Write-heavy, simple                       | STCS                 |
| Read-heavy (≥2x reads vs writes)          | LCS                  |
| Overwrite-heavy, disk-conscious           | ICS (with SAG)       |
| Time-series with TTL, append-mostly       | TWCS                 |

### Tombstones and gc_grace_seconds

A delete writes a **tombstone** that must propagate to all replicas before removal, governed by `gc_grace_seconds` (default 864000 = 10 days). Running **repair** within this window prevents **deleted data from resurrecting**. Excessive tombstones slow reads:

```cql
ALTER TABLE store.orders WITH gc_grace_seconds = 432000;  -- 5 days
```

```bash
# Tombstone warnings/aborts surface in logs; inspect with:
nodetool tablestats store.orders | grep -i tombstone
```

### SSTable Format & Compression

```cql
-- Default compression is good; tune chunk size per workload
ALTER TABLE store.events
  WITH compression = { 'sstable_compression': 'LZ4Compressor',
                       'chunk_length_in_kb': 16 };
```

ScyllaDB **2025.4** introduces a **trie-based SSTable index format** (`ms`), improving lookup speed and lowering index memory. It is opt-in (default remains `me`) and applies only to **newly written** SSTables:

```yaml
# scylla.yaml
sstable_format: ms
```

### Triggering and Observing Compaction

```bash
# Force a major compaction (use sparingly; STCS merges everything)
nodetool compact store

# Watch active compactions and progress
nodetool compactionstats

# Per-table SSTable counts and read/write stats
nodetool tablestats store.orders
```

### Key Takeaways

- ScyllaDB is an **LSM-tree**: writes go commitlog → memtable → immutable **SSTable**, and **compaction** merges them.
- Match the strategy to the workload: **STCS** (write-heavy), **LCS** (read-heavy), **ICS** (overwrite-heavy, disk-aware), **TWCS** (time-series + TTL).
- Manage **tombstones** with `gc_grace_seconds` and **run repair within that window** to avoid data resurrection.
- Use compression (LZ4 default) and, in 2025.4, the new **trie-based `ms` index format** for faster lookups and less index memory.
- Monitor with `nodetool compactionstats` and `tablestats`.
