# RocksDB
## 4. Basic Operations (Get, Put, Delete, Iterators, WriteBatch)

This chapter covers the fundamental CRUD operations and the read constructs you use every day: **Put**, **Get**, **Delete**, **DeleteRange**, **Merge**, multi-get, **iterators**, and **WriteBatch** for atomic multi-key writes.

### Slices: How Keys and Values Are Passed

RocksDB uses **`rocksdb::Slice`**, a lightweight non-owning wrapper around a pointer and a length. A `Slice` can be constructed from a `std::string`, a C string, or a raw buffer without copying. Because a `Slice` does not own its memory, the underlying bytes must stay valid for the duration of the call.

```cpp
std::string key = "user:42";
rocksdb::Slice k(key);                 // no copy
rocksdb::Slice raw(buf, len);          // from raw buffer
```

### Put: Writing a Key

```cpp
rocksdb::WriteOptions wo;
rocksdb::Status s = db->Put(wo, "user:42", "Alice");
if (!s.ok()) { /* handle error */ }
```

`WriteOptions` controls durability. The most important field is **`sync`**:

```cpp
wo.sync = true;            // fsync the WAL before returning (durable, slower)
wo.disableWAL = false;     // keep WAL on (default); true = faster but unsafe
```

### Get: Reading a Key

```cpp
std::string value;
rocksdb::Status s = db->Get(rocksdb::ReadOptions(), "user:42", &value);
if (s.ok())          { /* found: value holds the data */ }
else if (s.IsNotFound()) { /* key absent */ }
else                 { /* real error: s.ToString() */ }
```

`Status::IsNotFound()` distinguishes a missing key from an actual I/O error — always check it explicitly rather than treating any non-OK status as "not found".

### MultiGet: Batched Reads

`MultiGet` fetches many keys in one call, which is more efficient than looping over `Get` because it amortizes lookups and can read in parallel:

```cpp
std::vector<rocksdb::Slice> keys = {"user:1", "user:2", "user:3"};
std::vector<std::string> values;
std::vector<rocksdb::Status> statuses =
    db->MultiGet(rocksdb::ReadOptions(), keys, &values);
```

### Delete and DeleteRange

```cpp
db->Delete(rocksdb::WriteOptions(), "user:42");  // writes a tombstone

// Delete a contiguous key range [begin, end) efficiently
db->DeleteRange(rocksdb::WriteOptions(),
                db->DefaultColumnFamily(),
                "user:1000",   // inclusive begin
                "user:2000");  // exclusive end
```

A `Delete` writes a **tombstone**; the data is physically removed only during a later compaction. **`DeleteRange`** writes a single **range tombstone** instead of one tombstone per key, making bulk deletion far cheaper.

### Merge: Read-Modify-Write Without Reading

The **Merge** operator lets you express incremental updates (counters, append-to-list, etc.) without a read before write. You register a **`MergeOperator`** in the options, then call `Merge` instead of `Put`:

```cpp
options.merge_operator = rocksdb::MergeOperators::CreateUInt64AddOperator();
// ... open db ...
db->Merge(rocksdb::WriteOptions(), "page:views", "1");  // increment by 1
db->Merge(rocksdb::WriteOptions(), "page:views", "1");
std::string v;
db->Get(rocksdb::ReadOptions(), "page:views", &v);      // "2"
```

RocksDB stores the merge operands and applies the operator lazily at read or compaction time, avoiding the cost of a synchronous read-modify-write cycle.

### WriteBatch: Atomic Multi-Key Writes

A **`WriteBatch`** groups multiple `Put`/`Delete`/`Merge` operations into a single **atomic** unit. Either all operations are applied or none are, and the whole batch is committed with one WAL append — which is also much faster than many individual writes.

```cpp
rocksdb::WriteBatch batch;
batch.Put("user:42", "Alice");
batch.Put("user:43", "Bob");
batch.Delete("user:99");
batch.Merge("page:views", "1");

rocksdb::Status s = db->Write(rocksdb::WriteOptions(), &batch);
```

Atomicity covers **all column families** touched by the batch, because they share one WAL (see chapter 5). `WriteBatch` also supports **`SetSavePoint()`** / **`RollbackToSavePoint()`** to undo operations appended since a marker.

### Iterators: Ordered Scans

An **iterator** provides an ordered view of the key space and is the primary tool for range scans and prefix queries.

```cpp
rocksdb::ReadOptions ropts;
std::unique_ptr<rocksdb::Iterator> it(db->NewIterator(ropts));

// Full scan in key order
for (it->SeekToFirst(); it->Valid(); it->Next()) {
  rocksdb::Slice key = it->key();
  rocksdb::Slice val = it->value();
  // use key, val ...
}
if (!it->status().ok()) { /* iteration error */ }
```

Common iterator methods:

| Method                    | Effect                                         |
|---------------------------|------------------------------------------------|
| `SeekToFirst()`           | Position at smallest key                        |
| `SeekToLast()`            | Position at largest key                         |
| `Seek(target)`            | First key `>= target`                           |
| `SeekForPrev(target)`     | Last key `<= target`                            |
| `Next()` / `Prev()`       | Move forward / backward                         |
| `Valid()`                 | True while positioned on a key                  |
| `key()` / `value()`       | Current key / value as `Slice`                  |
| `status()`                | Error status after iteration                    |

**Prefix scan** example (iterate all keys starting with `"user:"`):

```cpp
for (it->Seek("user:"); it->Valid() && it->key().starts_with("user:"); it->Next()) {
  // process it->key(), it->value()
}
```

> The iterator pins a consistent view of the data from the moment it is created (similar to a snapshot). **Delete the iterator promptly**; long-lived iterators pin SST files and memory, blocking their reclamation.

### Bounded Iteration

For efficiency, set explicit lower/upper bounds so the iterator never scans past them:

```cpp
rocksdb::Slice upper("user:9999");
ropts.iterate_upper_bound = &upper;   // the Slice must outlive the iterator
auto it = db->NewIterator(ropts);
```

### Java Equivalents

```java
db.put("user:42".getBytes(), "Alice".getBytes());
byte[] v = db.get("user:42".getBytes());
db.delete("user:42".getBytes());

try (WriteBatch batch = new WriteBatch();
     WriteOptions wo = new WriteOptions()) {
  batch.put("a".getBytes(), "1".getBytes());
  batch.put("b".getBytes(), "2".getBytes());
  db.write(wo, batch);
}

try (RocksIterator it = db.newIterator()) {
  for (it.seekToFirst(); it.isValid(); it.next()) {
    System.out.println(new String(it.key()) + " = " + new String(it.value()));
  }
}
```

### Key Takeaways

- Keys/values are passed as **`Slice`** (non-owning byte views); keep backing memory alive during the call.
- `Get` returns a **`Status`**; use **`IsNotFound()`** to distinguish a missing key from an error.
- Use **`MultiGet`** for batched reads and **`DeleteRange`** for efficient bulk deletes.
- **`Merge`** enables read-free incremental updates via a registered `MergeOperator`.
- **`WriteBatch`** makes multiple writes **atomic** across column families and improves throughput.
- **Iterators** give ordered scans; use `Seek`, bounds, and **delete them promptly** to free resources.
- Set **`WriteOptions::sync`** for durability and `iterate_upper_bound` for efficient bounded scans.
