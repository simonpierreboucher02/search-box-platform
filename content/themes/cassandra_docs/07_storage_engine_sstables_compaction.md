# Apache Cassandra
## 7. Storage Engine: SSTables, Memtables & Compaction

Cassandra's storage engine is a **log-structured merge-tree (LSM-tree)**. Understanding it explains why writes are so fast, why deletes need care, and why **compaction** is the most important background process to tune. This topic covers the write path internals, on-disk structures, tombstones, and compaction strategies including the new **Unified Compaction Strategy (UCS)** in Cassandra 5.0.

### The Write Path Internals

A write to a single node follows three steps:

1. **Commit Log** — the mutation is appended to the on-disk commit log for **durability**. If the node crashes, the commit log is replayed on restart. Cassandra 5.0 compresses commit log segments to cut I/O.
2. **Memtable** — the mutation is also written to an in-memory, sorted structure (one memtable per table). This is what serves recent data fast. Cassandra 5.0 supports **trie-based memtables** for lower memory and faster lookups.
3. **Flush to SSTable** — when a memtable hits a threshold (size or time), it is flushed to disk as an immutable **SSTable**, and the corresponding commit log segments can be recycled.

Because writes are **append-only** with **no read-before-write** and **no in-place updates**, write throughput is extremely high and predictable.

```
write -> [Commit Log] (durability)
      -> [Memtable]   (in RAM, sorted)
            | threshold reached
            v
        [SSTable]     (immutable, on disk)
```

### SSTable Anatomy

An **SSTable** (Sorted String Table) is a set of immutable files written together. Key components:

| Component | Purpose |
|-----------|---------|
| **Data** | The actual rows, sorted by partition then clustering |
| **Partition Index** | Maps partition keys to offsets in the data file |
| **Partition Summary** | Sampled, in-memory index of the index |
| **Bloom Filter** | Probabilistic "is this key maybe here?" to skip SSTables on reads |
| **Compression Info / Statistics** | Compression chunks and metadata (min/max timestamps, etc.) |

Cassandra 5.0 introduced the **`BTI` (Big Trie-Indexed)** SSTable format, replacing/augmenting the legacy `BIG` format with trie-based indexes for faster lookups and smaller index files.

### Why Updates and Deletes Are Different Here

Since SSTables are **immutable**:

- An **update** does not modify an existing SSTable. It writes a **new version** of the cell with a newer timestamp. On read, Cassandra merges all SSTables and the memtable, and **last-write-wins by timestamp**.
- A **delete** writes a special marker called a **tombstone** with a timestamp. The data is not physically removed until compaction, and the tombstone itself must survive long enough for all replicas to learn about the delete.

### Tombstones and gc_grace_seconds

Tombstones are necessary to prevent **deleted data from resurrecting** (a replica that was down during the delete could otherwise re-propagate old data). A tombstone is kept for **`gc_grace_seconds`** (default **864000 = 10 days**) before compaction can purge it. The contract: **you must run `nodetool repair` within `gc_grace_seconds`** so all replicas see deletes before tombstones are removed.

```sql
ALTER TABLE events WITH gc_grace_seconds = 432000;  -- 5 days
```

Problems caused by too many tombstones:

- Slow reads — the engine scans past tombstones to find live data.
- `TombstoneOverwhelmingException` when a query crosses the tombstone failure threshold (default 100,000) — the query aborts.

**Mitigations:** avoid frequent deletes/overwrites; avoid inserting `null` (it writes a tombstone); use TTL thoughtfully; design append-mostly tables.

### The Read Path Internals

To read a partition, Cassandra must merge data from the memtable and potentially many SSTables:

1. Check the **memtable** for the partition.
2. For each SSTable, consult its **bloom filter** to skip ones that definitely lack the key.
3. Use the **partition summary → partition index** to seek to the data, served via the **row cache**/**key cache** when available.
4. **Merge** results across sources, applying **last-write-wins** and dropping tombstoned cells.

Fewer SSTables per partition = faster reads. This is exactly what **compaction** optimizes.

### Compaction

**Compaction** merges multiple SSTables into fewer, larger ones: it discards overwritten/expired data and purgeable tombstones, and reduces the number of files a read must touch. Compaction is the central tuning lever between **read amplification**, **write amplification**, and **space amplification**.

#### Legacy Strategies

| Strategy | Best for | Trade-off |
|----------|----------|-----------|
| **STCS** (SizeTieredCompactionStrategy) | Write-heavy | Low write amp, higher read amp & temporary space spikes |
| **LCS** (LeveledCompactionStrategy) | Read-heavy | Low read amp & space amp, higher write amp |
| **TWCS** (TimeWindowCompactionStrategy) | Time-series with TTL | Groups data by time window; entire windows expire cheaply |

```sql
-- Time-series example: one-day windows, good for TTL'd metrics
ALTER TABLE readings WITH compaction = {
  'class': 'TimeWindowCompactionStrategy',
  'compaction_window_unit': 'DAYS',
  'compaction_window_size': 1
};
```

#### Unified Compaction Strategy (UCS) — Cassandra 5.0

**UCS** (CEP-26) is the new, adaptive default-recommended strategy in 5.0. It generalizes tiered and leveled compaction into a single **density-based** framework: SSTables form exponentially growing levels by density, and compaction triggers when a level holds a threshold number of SSTables. A **scaling parameter** lets you tune the same strategy anywhere along the tiered↔leveled spectrum, and **sharding** splits data into shards for parallelism and bounded SSTable sizes.

```sql
-- Tiered-leaning (write-heavy)
ALTER TABLE t WITH compaction = {
  'class':'UnifiedCompactionStrategy', 'scaling_parameters':'T4'};

-- Leveled-leaning (read-heavy)
ALTER TABLE t WITH compaction = {
  'class':'UnifiedCompactionStrategy', 'scaling_parameters':'L4'};
```

UCS is suitable for read-heavy, write-heavy, mixed, and time-series workloads — you adjust one strategy instead of switching classes.

### Operating Compaction

```bash
nodetool compactionstats        # what is compacting now
nodetool compactionhistory      # past compactions
nodetool compact keyspace tbl   # force a major compaction (use carefully)
nodetool setcompactionthroughput 64   # MB/s throttle
nodetool getcompactionthroughput
```

A **major compaction** (`nodetool compact`) merges everything into one big SSTable; it reclaims space immediately but creates one huge file and a temporary I/O spike — generally avoid on STCS in production.

### Caching

| Cache | Caches | When to use |
|-------|--------|-------------|
| **Key cache** | Partition key → offset | On by default; cheap, broadly helpful |
| **Row cache** | Entire rows | Only for small, hot, read-mostly rows |
| **Chunk/page cache** | Compressed chunks (OS page cache) | Always benefits; give RAM to the OS |

### Key Takeaways

- Cassandra is an **LSM-tree**: writes go to **commit log + memtable**, then flush to **immutable SSTables** — no in-place updates.
- **Reads merge** memtable + SSTables using **bloom filters**, indexes, and **last-write-wins** timestamps.
- **Deletes create tombstones** kept for **`gc_grace_seconds`** (default 10 days); you **must repair within that window** to avoid data resurrection, and too many tombstones break reads.
- **Compaction** trades read/write/space amplification; pick **STCS/LCS/TWCS** by workload, or use the new **Unified Compaction Strategy (UCS)** in 5.0.
- Cassandra 5.0 adds **trie memtables**, the **BTI SSTable format**, and compressed commit logs for better performance.
- Tune compaction throughput and caches; avoid careless major compactions.
