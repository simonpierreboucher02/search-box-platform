# LevelDB
## 8. Compaction & the File Format

Compaction is the engine that keeps an LSM tree healthy: it merges SSTables, discards overwritten values and tombstones, and migrates data down the level hierarchy so reads stay efficient. This chapter explains the level layout, the on-disk SSTable format, and exactly when and how compaction runs.

### Why Compaction Exists

Every write produces a new version; old versions and deletions accumulate. Without cleanup, the database would grow without bound and reads would have to consult ever more files. Compaction continuously rewrites overlapping/redundant data into fewer, larger, non-overlapping files, bounding both **space amplification** and **read amplification**.

### Minor Compaction (MemTable Flush)

The first kind of compaction simply flushes a full immutable MemTable to a new **Level-0 SSTable**. It is fast and frequent. Because each flush is independent, Level-0 files can have **overlapping key ranges**.

### Major Compaction (Level Merge)

The second kind merges SSTables across levels. It is triggered by two conditions:

1. **Size-triggered** — a level exceeds its byte budget.
2. **Seek-triggered** — a single file has accumulated too many wasted seeks (it was repeatedly read without satisfying lookups, suggesting it should be merged down).

### The Level Layout

| Level | Files overlap? | Approx. size budget | Trigger |
|---|---|---|---|
| L0 | **Yes** | n/a | **4 files** triggers compaction |
| L1 | No | ~10 MB | exceeds 10 MB |
| L2 | No | ~100 MB | 10x L1 |
| L3 | No | ~1 GB | 10x L2 |
| ... | No | 10x previous | ... |
| L6 | No | largest | bottom level |

Level-0 is special because it is fed directly by flushes. To bound read cost from overlapping L0 files, LevelDB also uses write **slowdown** at ~8 L0 files and a write **stop** at ~12 L0 files until compaction catches up.

### How a Compaction Picks Files

For a size-triggered compaction at level L:

1. Pick one file from level L (rotating through the key space — LevelDB remembers the ending key of the last compaction at each level and starts after it).
2. Add **all** files in level L+1 whose key ranges overlap the chosen file.
3. Merge-sort the inputs, dropping:
   - Entries shadowed by a newer version of the same key.
   - **Deletion markers** (tombstones), once no older level can still contain that key.
   - Values not needed by any live snapshot.
4. Write the merged output as new level-(L+1) SSTables.

Level-0 compactions are broadened to include all overlapping L0 files (since they overlap each other) plus the overlapping L1 files.

### Output File Sizing

- A new output file is closed and a fresh one started once it reaches the target size of about **2 MB**.
- An output file is also cut early if its key range would overlap **more than ten** files in level L+2 — this keeps any future compaction of that file bounded in work.

### The SSTable File Format

An SSTable (`.ldb`, formerly `.sst`) is laid out as a sequence of blocks followed by metadata and a fixed footer:

```
+-----------------------------+
|  Data block 0               |  sorted key/value entries (~4 KB)
|  Data block 1               |
|  ...                        |
|  Data block N               |
+-----------------------------+
|  Filter (meta) block        |  optional Bloom filter
+-----------------------------+
|  Metaindex block            |  -> points to filter block
+-----------------------------+
|  Index block                |  one entry per data block:
|                             |    largest key + (offset, size)
+-----------------------------+
|  Footer (fixed 48 bytes)    |  offsets to metaindex & index + magic
+-----------------------------+
```

**Data blocks** store entries with **prefix compression**: consecutive keys share a common prefix, and a **restart point** every ~16 keys stores a full key to allow binary search within the block. Each block is independently compressed (Snappy by default) and protected by a CRC32C checksum.

**To look up a key in an SSTable:** read the footer → read the index block → binary-search it to find the one data block that could hold the key → (optionally) consult the Bloom filter to skip the read if the key is provably absent → read and scan that single data block.

### Directory File Types (recap)

| File | Role in the format |
|---|---|
| `*.ldb` | SSTable data files |
| `*.log` | Write-ahead log (record format with CRCs, 32 KB physical blocks) |
| `MANIFEST-*` | Log of `VersionEdit`s describing live SSTables per level |
| `CURRENT` | Names the active MANIFEST |
| `LOCK` | Single-process lock |

### Manual Compaction

LevelDB normally compacts automatically in a background thread, but you can force compaction of a key range — useful after a large bulk delete to reclaim space immediately:

```cpp
// Compact the entire key space.
db->CompactRange(nullptr, nullptr);

// Compact a specific range [begin, end].
leveldb::Slice begin = "user:1000";
leveldb::Slice end   = "user:9999";
db->CompactRange(&begin, &end);
```

Passing `nullptr` for begin or end means "from the very start" / "to the very end."

### Estimating On-Disk Size

```cpp
leveldb::Range ranges[2];
ranges[0] = leveldb::Range("a", "k");
ranges[1] = leveldb::Range("k", "z");
uint64_t sizes[2];
db->GetApproximateSizes(ranges, 2, sizes);
// sizes[i] ~ bytes of SSTable storage for that key range
```

### Compaction Trade-offs

Compaction is the cost LevelDB pays for keeping data sorted and compact. It causes **write amplification** (data is rewritten multiple times as it descends levels) and periodic background I/O that can compete with foreground reads/writes. The leveled design keeps this bounded — roughly logarithmic read cost and a fixed per-level size ratio — which is the central engineering trade-off of LevelDB.

### Key Takeaways

- **Minor compaction** flushes a MemTable to an overlapping **L0 SSTable**; **major compaction** merges levels.
- Compaction is **size-triggered** (level over budget) or **seek-triggered** (too many wasted seeks).
- L0 triggers at **4 files** (slowdown ~8, stop ~12); L1 is ~10 MB and each level is **10x** larger.
- A compaction merges one L-file with all overlapping L+1 files, dropping shadowed entries, tombstones, and snapshot-unneeded versions; output files are cut at ~**2 MB**.
- An SSTable is data blocks + Bloom filter + index + footer, with prefix-compressed, checksummed, individually compressed blocks.
- Use `CompactRange` to force cleanup and `GetApproximateSizes` to estimate storage.
