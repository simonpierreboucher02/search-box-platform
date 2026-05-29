# RocksDB
## 2. LSM-Tree Architecture (Memtable, SST Files, Levels)

RocksDB's storage engine is a **Log-Structured Merge-tree (LSM-tree)**. This section walks through every structural component data passes through — from an in-memory write buffer to a multi-level hierarchy of immutable files on disk — and explains how reads, writes, and background merging interact.

### The Big Picture

Data moves through three logical stages:

```
        write
          |
          v
   +--------------+       +------------------+
   |   MemTable   | ----> | Immutable        |   (in memory)
   |  (mutable)   |       | MemTables        |
   +--------------+       +------------------+
          |                        |
       WAL append                  | flush
                                   v
   +-----------------------------------------------+
   | Level 0 SST files (may overlap key ranges)    |  (on disk)
   +-----------------------------------------------+
                       | compaction
                       v
   | Level 1 SST files (non-overlapping, sorted)   |
   | Level 2 ... 10x larger each level             |
   | ...                                           |
```

### MemTable: The In-Memory Write Buffer

Every write first goes into the **memtable**, an in-memory structure that holds recent writes in **sorted order**. The default implementation is a **skip list**, which gives `O(log n)` insertion and lookup and supports concurrent reads while writing.

- When the active memtable reaches **`write_buffer_size`** (default 64 MB), it becomes **immutable** and a fresh memtable is created for new writes.
- Up to **`max_write_buffer_number`** memtables (default 2) may exist at once: one mutable plus zero or more immutable awaiting flush.
- Immutable memtables are **flushed** to disk as Level-0 SST files by a background thread.
- Multiple immutable memtables can be merged before flush via **`min_write_buffer_number_to_merge`**.

Available memtable factories include the default **skip list**, **`HashSkipList`**, **`HashLinkList`**, and **`Vector`**, chosen by workload (e.g., hash-based for prefix-heavy point lookups).

```cpp
rocksdb::Options options;
options.write_buffer_size = 64 << 20;        // 64 MB per memtable
options.max_write_buffer_number = 3;          // allow up to 3 memtables
options.min_write_buffer_number_to_merge = 1; // flush each individually
```

### Write-Ahead Log (WAL)

Because the memtable lives in volatile memory, RocksDB writes each operation to the **Write-Ahead Log (WAL)** on disk *before* (or together with) updating the memtable. If the process crashes, the WAL is **replayed** on the next open to reconstruct memtable contents that had not yet been flushed. Once the corresponding memtable is flushed to an SST file, the WAL segment can be deleted or archived. The write path and WAL are covered in depth in chapter 6.

### SST Files: Sorted String Tables

When a memtable is flushed, its contents are written to a **Sorted String Table (SST)** file. SST files are **immutable** — once written they are never modified, only created or deleted. Each SST file contains:

| Section            | Purpose                                                            |
|--------------------|-------------------------------------------------------------------|
| **Data blocks**    | Sorted key-value pairs (default 4 KB blocks, often tuned to 16-64 KB) |
| **Index block**    | Maps key ranges to data blocks for binary search                  |
| **Filter block**   | Bloom filter to skip files/blocks not containing a key            |
| **Metadata/footer**| Properties, compression info, checksums, block handles            |

The default format is the **block-based table**. Blocks are individually compressed (e.g., **Snappy**, **LZ4**, **ZSTD**) and checksummed. A **block cache** keeps hot uncompressed blocks in memory.

### Levels: The Hierarchical Layout

Below the memtable, SST files are organized into **levels** numbered **L0** through **Lmax** (typically L6).

**Level 0 (L0)** is special:
- Files come directly from memtable flushes.
- Files in L0 **may have overlapping key ranges**, because each is an independent flush.
- A read may therefore need to check **every** L0 file, so L0 is kept small. When L0 accumulates **`level0_file_num_compaction_trigger`** files (default 4), compaction is triggered.

**Levels L1 and below**:
- SST files within a level are **sorted and non-overlapping** in key range.
- A given key exists in at most one file per level, so a point lookup checks at most one file per level (plus a bloom filter check first).
- Each level holds roughly **`max_bytes_for_level_multiplier`** (default 10×) more data than the level above. L1 might be 256 MB, L2 ~2.5 GB, L3 ~25 GB, and so on.

```cpp
options.level0_file_num_compaction_trigger = 4;
options.max_bytes_for_level_base = 256 << 20;  // L1 target size = 256 MB
options.max_bytes_for_level_multiplier = 10;   // each level ~10x larger
options.target_file_size_base = 64 << 20;      // ~64 MB per SST file in L1
```

### The Read Path Through the LSM-Tree

A `Get(key)` consults sources in order from newest to oldest data, stopping at the first match:

1. **Active memtable** (newest writes).
2. **Immutable memtables** (not yet flushed).
3. **L0 SST files**, newest to oldest (all may need checking due to overlap).
4. **L1, L2, ... Lmax**: at most one file per level, located via the level's sorted file list.

For each SST file, a **bloom filter** is checked first; if it says the key is absent, the file is skipped entirely without reading data blocks. This dramatically reduces read amplification. A **block cache** and the OS **page cache** absorb repeated reads of hot blocks.

### Deletes and Tombstones

RocksDB never modifies SST files in place, so a **Delete** writes a special marker called a **tombstone** rather than removing data immediately. The tombstone shadows older values during reads. The actual bytes are reclaimed later, when **compaction** merges the tombstone with the older versions it shadows and drops them both. This is why heavy delete workloads can temporarily increase space usage, and why **range deletes** (`DeleteRange`) use a more efficient single range tombstone.

### Sequence Numbers and MVCC

Every write is tagged with a monotonically increasing **sequence number**. This gives RocksDB a form of **multi-version concurrency control (MVCC)**: a **snapshot** simply records a sequence number, and reads at that snapshot ignore any data with a higher sequence number. Compaction preserves versions still visible to live snapshots and discards the rest.

### Putting It Together: The Write/Flush/Compact Cycle

1. Write → WAL + active memtable.
2. Memtable full → becomes immutable → flushed to a new **L0 SST file**.
3. L0 reaches trigger → **compaction** merges L0 into L1.
4. A level exceeds its size target → compaction pushes data down to the next level, dropping overwritten and deleted keys.

This cycle keeps recent data cheap to write and older data densely packed and efficient to read. Compaction strategies (leveled, universal, FIFO) are detailed in chapter 7.

### Key Takeaways

- The LSM-tree has three tiers: **memtable** (RAM), **WAL** (durability), and **leveled SST files** (disk).
- The **memtable** is a sorted skip list; when full it becomes immutable and is **flushed** to an L0 SST file.
- **SST files are immutable** and contain data blocks, an index, a bloom filter, and metadata.
- **L0 files may overlap**; **L1+ files are non-overlapping and sorted**, so lookups touch at most one file per level.
- Each level is ~**10× larger** than the one above (`max_bytes_for_level_multiplier`).
- Reads check memtable → L0 → each level, using **bloom filters** to skip files.
- **Deletes write tombstones**; space is reclaimed during compaction.
- **Sequence numbers** provide MVCC, powering snapshots and isolation.
