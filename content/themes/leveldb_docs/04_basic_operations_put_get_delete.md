# LevelDB
## 4. Basic Operations: Put, Get, Delete

The heart of the LevelDB API is three methods on the `DB` object — `Put`, `Get`, and `Delete` — plus the supporting `Slice` and `Status` types. This chapter covers each in detail, along with error handling and the `WriteOptions`/`ReadOptions` that tune their behavior.

### The Slice Type

Almost every key and value is passed as a `leveldb::Slice`: a small struct holding a pointer and a length. It does **not** own its data, so the underlying buffer must outlive the call.

```cpp
leveldb::Slice s1 = "hello";          // from a string literal
std::string str("world");
leveldb::Slice s2 = str;              // from a std::string (no copy)
std::string back = s1.ToString();     // copy out to a std::string
```

Because slices carry an explicit length, **keys and values may contain `\0` bytes** — they are not C strings. This makes LevelDB safe for binary data.

### The Status Type

Every operation that can fail returns a `leveldb::Status`. Always check it.

```cpp
leveldb::Status s = db->Put(leveldb::WriteOptions(), key, value);
if (!s.ok()) {
  std::cerr << "write error: " << s.ToString() << std::endl;
}
```

`Status` exposes helpers like `s.ok()`, `s.IsNotFound()`, `s.IsCorruption()`, `s.IsIOError()`, and `s.ToString()`. The `IsNotFound()` check is essential for `Get`.

### Put

```cpp
// Signature:
// Status DB::Put(const WriteOptions& options,
//                const Slice& key, const Slice& value);

leveldb::Status s = db->Put(leveldb::WriteOptions(), "user:42", "Ada");
```

`Put` inserts or overwrites the value for a key. There is no separate "insert vs update" — writing an existing key simply shadows the old value (the old version is reclaimed later during compaction).

### Get

```cpp
// Signature:
// Status DB::Get(const ReadOptions& options,
//                const Slice& key, std::string* value);

std::string value;
leveldb::Status s = db->Get(leveldb::ReadOptions(), "user:42", &value);

if (s.ok()) {
  std::cout << "found: " << value << std::endl;
} else if (s.IsNotFound()) {
  std::cout << "no such key" << std::endl;
} else {
  std::cerr << "error: " << s.ToString() << std::endl;
}
```

`Get` writes the result into the provided `std::string`. A missing key is **not** an error in the I/O sense — it returns a status for which `IsNotFound()` is true. Distinguish this from genuine errors (corruption, I/O failure).

### Delete

```cpp
// Signature:
// Status DB::Delete(const WriteOptions& options, const Slice& key);

leveldb::Status s = db->Delete(leveldb::WriteOptions(), "user:42");
```

`Delete` does not erase data immediately. It writes a **deletion marker** (a "tombstone") that shadows any earlier value. The space is reclaimed during a later compaction once the tombstone has propagated past all older versions. Deleting a non-existent key still succeeds (it writes a tombstone that matches nothing).

### Write Options

`WriteOptions` controls durability for `Put`, `Delete`, and `Write`.

| Field | Default | Meaning |
|---|---|---|
| `sync` | `false` | If `true`, the write is flushed to persistent storage (fsync) before returning |

```cpp
leveldb::WriteOptions wopts;
wopts.sync = true;                      // durable but slower
db->Put(wopts, "ledger:tx1", payload);
```

With `sync = false` (the default), a write is buffered and may be lost if the **machine** crashes (e.g., power loss) before the OS flushes — though it survives a mere **process** crash because the WAL is in the OS buffer cache. With `sync = true`, the data is guaranteed on disk before the call returns, at the cost of a disk flush per write. Chapter 6 shows how `WriteBatch` amortizes this cost.

### Read Options

`ReadOptions` controls how `Get` and iterators behave.

| Field | Default | Meaning |
|---|---|---|
| `verify_checksums` | `false` | Verify CRCs of blocks read from disk |
| `fill_cache` | `true` | Insert read blocks into the block cache |
| `snapshot` | `nullptr` | Read from a specific snapshot (chapter 7) |

```cpp
leveldb::ReadOptions ropts;
ropts.verify_checksums = true;          // stronger integrity at a small cost
std::string v;
db->Get(ropts, "user:42", &v);
```

### Thread Safety

A single `leveldb::DB` object is **safe to share across threads** without external locking for `Put`, `Get`, `Delete`, and `Write`. LevelDB serializes writes internally and allows concurrent reads. Per-thread objects like iterators are **not** thread-safe and must not be shared.

### A Complete CRUD Cycle

```cpp
leveldb::WriteOptions w;
leveldb::ReadOptions  r;
std::string out;

db->Put(w, "k", "v1");                  // create
db->Get(r, "k", &out);                  // read -> "v1"
db->Put(w, "k", "v2");                  // update (overwrite)
db->Get(r, "k", &out);                  // read -> "v2"
db->Delete(w, "k");                     // delete (tombstone)

leveldb::Status s = db->Get(r, "k", &out);
assert(s.IsNotFound());                 // gone
```

### Key Takeaways

- Keys and values are `Slice` byte arrays — binary-safe, may contain `\0`, and do not own their buffers.
- Every fallible call returns a `Status`; always check `ok()`, and use `IsNotFound()` for missing keys.
- `Put` overwrites in place (logically); `Delete` writes a **tombstone** reclaimed later by compaction.
- `WriteOptions.sync = true` forces durability per write; the default buffers for speed.
- `ReadOptions` toggles checksum verification, cache filling, and snapshot reads.
- A single `DB` object is thread-safe for reads and writes; iterators are not.
