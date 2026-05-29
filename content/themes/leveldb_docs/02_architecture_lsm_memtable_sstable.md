# LevelDB
## 2. Architecture: LSM Tree, MemTable, SSTable, Log, MANIFEST

LevelDB's architecture is a textbook implementation of the **Log-Structured Merge tree (LSM tree)**. This chapter explains every moving part: how a write travels from your call into memory, onto disk, and down the level hierarchy, and which files implement each role.

### The Write Path

When you call `Put` (or `Write` with a batch), two things happen atomically from the caller's view:

1. The mutation is appended to the current **Write-Ahead Log (WAL)** file (`*.log`) on disk.
2. The mutation is inserted into the active **MemTable** in RAM.

```
Put(key, value)
      |
      v
  [ WAL .log file ]  <-- sequential append (durability)
      |
      v
  [ MemTable ]       <-- skip list in RAM (fast, sorted)
```

Because the WAL is written first, a crash can be recovered by replaying the log to rebuild the MemTable.

### The MemTable

The **MemTable** is an in-memory, sorted container implemented as a **skip list**. It supports fast ordered insert and lookup. Each entry carries an internal key composed of the user key, a monotonically increasing **sequence number**, and a value type (put or deletion). The sequence number is what enables snapshots and MVCC-style visibility (see chapter 7).

When the MemTable reaches `write_buffer_size` (default **4 MB**), it is frozen into an **immutable MemTable**. A fresh MemTable and a fresh WAL are created to absorb new writes, so writers are not blocked while the old one is flushed.

### From MemTable to SSTable

A background thread converts the immutable MemTable into a **Level-0 SSTable** (a process called a **minor compaction**). The SSTable is written once, sequentially, and is **immutable** forever after.

```
[ Active MemTable ] --full--> [ Immutable MemTable ] --flush--> [ L0 SSTable .ldb ]
```

### The SSTable (Sorted String Table)

An **SSTable** is an immutable file of key/value pairs sorted by internal key. Internally it is divided into blocks:

| Section | Purpose |
|---|---|
| Data blocks | The actual sorted key/value entries (~4 KB each, prefix-compressed) |
| Filter block | Optional **Bloom filter** to skip blocks that cannot contain a key |
| Metaindex block | Points to the filter block |
| Index block | One entry per data block: the largest key + block offset/size |
| Footer | Fixed-size trailer with offsets to the index and metaindex blocks + magic number |

To find a key, LevelDB reads the footer, then the index block (binary search), then loads the one data block that may contain the key — optionally consulting the Bloom filter first to avoid the read entirely.

### The Level Hierarchy

On-disk SSTables are organized into **levels** numbered 0 through 6.

- **Level-0** is special: it is filled directly by MemTable flushes, so its files may have **overlapping key ranges**. A lookup at L0 may have to check every L0 file.
- **Levels 1 through 6**: within a single level, files have **non-overlapping** key ranges and are globally sorted, so a lookup checks at most one file per level (via binary search on the level's file list).

Each level has a size budget. Level-1 holds about **10 MB**, and each deeper level is **10x** larger (L2 ~100 MB, L3 ~1 GB, and so on). When a level exceeds its budget, compaction moves data downward.

```
MemTable (RAM)          ~4 MB
   |
Level-0  (overlapping)  triggered at 4 files
   |
Level-1  (sorted)       ~10 MB
   |
Level-2  (sorted)       ~100 MB
   |
...                     each level 10x the previous
Level-6  (sorted)       largest
```

### The Read Path

A `Get` consults sources from newest to oldest, stopping at the first match (including deletion markers):

1. The active **MemTable**.
2. The **immutable MemTable** (if a flush is in progress).
3. **Level-0** SSTables, newest first (all of them, since they overlap).
4. **Level-1**, then Level-2, ... Level-6 — at most one file each.

The first entry found for a key wins, because newer data always sits in a newer source or carries a higher sequence number.

### On-Disk File Inventory

A LevelDB directory contains:

| File | Role |
|---|---|
| `CURRENT` | Text file naming the active MANIFEST file |
| `MANIFEST-NNNNNN` | The **version log**: which SSTables exist per level, their key ranges, sequence numbers |
| `*.log` | Write-ahead log for the current MemTable |
| `*.ldb` | SSTable data files (older builds: `*.sst`) |
| `LOCK` | Filesystem lock enforcing single-process access |
| `LOG`, `LOG.old` | Human-readable informational logs |

### The MANIFEST and Versions

The **MANIFEST** is the authoritative record of database state. Each change to the set of SSTables (a flush or a compaction) produces a **VersionEdit** that is appended to the MANIFEST. Applying all edits yields the current **Version** — the exact list of live SSTables at each level. The **CURRENT** file points to the active MANIFEST, so recovery starts there.

### Recovery After a Crash

On open, LevelDB:

1. Reads `CURRENT` to find the latest MANIFEST.
2. Replays the MANIFEST to reconstruct the level layout.
3. Replays any `*.log` files into new Level-0 SSTables (recovering writes that were logged but not yet flushed).
4. Deletes obsolete files and opens a fresh log for new writes.

This guarantees that any write whose `Status` returned `ok()` (and especially any sync write) survives a crash.

### Key Takeaways

- The LSM write path is **WAL append + MemTable insert**; the MemTable is a sorted **skip list**.
- A full MemTable becomes an **immutable** MemTable, then flushes to an immutable **Level-0 SSTable**.
- **SSTables** are immutable, block-structured, sorted files with index, filter (Bloom), and footer sections.
- **Level-0 files overlap**; Levels 1-6 are internally non-overlapping and ~10x larger each level down.
- Reads check MemTable → immutable MemTable → L0 (all) → L1..L6 (one file each), newest wins.
- `CURRENT` → `MANIFEST` records the live SSTable set; recovery replays the MANIFEST then the WAL.
