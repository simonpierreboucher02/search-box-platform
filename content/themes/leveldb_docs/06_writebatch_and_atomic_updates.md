# LevelDB
## 6. WriteBatch & Atomic Updates

A single `Put` or `Delete` is atomic on its own, but applications frequently need **several mutations to apply together, all-or-nothing**. LevelDB provides this through `leveldb::WriteBatch`: a container of mutations that are written as one atomic unit. WriteBatch is also the key to high write throughput.

### The Atomicity Problem

Consider transferring a record from one key to another:

```cpp
db->Delete(leveldb::WriteOptions(), "key1");   // (1)
db->Put(leveldb::WriteOptions(), "key2", v);   // (2)
```

If the process crashes between (1) and (2), the data is lost: `key1` is gone and `key2` was never written. These two calls are independent and not atomic together.

### The WriteBatch Solution

```cpp
#include "leveldb/write_batch.h"

std::string value;
leveldb::Status s = db->Get(leveldb::ReadOptions(), "key1", &value);
if (s.ok()) {
  leveldb::WriteBatch batch;
  batch.Delete("key1");
  batch.Put("key2", value);
  s = db->Write(leveldb::WriteOptions(), &batch);
}
```

`db->Write` applies the entire batch **atomically**: after a crash, either both operations are present or neither is. The batch is recorded as a single record in the WAL.

### WriteBatch API

| Method | Effect |
|---|---|
| `Put(const Slice& key, const Slice& value)` | Queue a write |
| `Delete(const Slice& key)` | Queue a deletion |
| `Clear()` | Empty the batch for reuse |
| `ApproximateSize()` | Bytes the batch will occupy in the log |
| `Append(const WriteBatch& src)` | Merge another batch in |

```cpp
leveldb::WriteBatch batch;
batch.Put("a", "1");
batch.Put("b", "2");
batch.Delete("c");
std::cout << "batch ~ " << batch.ApproximateSize() << " bytes\n";

leveldb::Status s = db->Write(leveldb::WriteOptions(), &batch);
batch.Clear();   // ready to reuse
```

### Ordering Semantics

Operations within a batch are applied **in the order they were added**. If the same key is touched twice in one batch, the later operation wins:

```cpp
leveldb::WriteBatch batch;
batch.Put("k", "first");
batch.Put("k", "second");   // this is the value that survives
db->Write(leveldb::WriteOptions(), &batch);   // "k" == "second"
```

### WriteBatch for Throughput (Bulk Loading)

Beyond atomicity, batching is the single most effective write-performance technique in LevelDB. Each `db->Write` call has fixed overhead (WAL append, MemTable lock); folding thousands of mutations into one batch amortizes that overhead and turns many small WAL records into one large sequential append.

```cpp
leveldb::WriteBatch batch;
for (int i = 0; i < 100000; ++i) {
  batch.Put(make_key(i), make_value(i));
  if (batch.ApproximateSize() > 1 << 20) {   // flush every ~1 MB
    db->Write(leveldb::WriteOptions(), &batch);
    batch.Clear();
  }
}
db->Write(leveldb::WriteOptions(), &batch);   // final partial batch
batch.Clear();
```

Capping the batch size (e.g., ~1 MB) keeps memory bounded and avoids one gigantic WAL record.

### Combining With Synchronous Writes

The classic durability pattern: do many writes as **one synchronous batch** rather than many synchronous single writes. You pay the fsync cost once instead of N times, yet still get the data durably on disk.

```cpp
leveldb::WriteOptions sync_opts;
sync_opts.sync = true;            // one fsync for the whole batch

leveldb::WriteBatch batch;
for (const auto& [k, v] : pending) batch.Put(k, v);
db->Write(sync_opts, &batch);     // atomic AND durable, amortized cost
```

### How It Works Internally

A `WriteBatch` is serialized into a compact binary record: a header with a sequence number and an operation count, followed by tagged `Put`/`Delete` entries. `db->Write` appends that record to the WAL (one I/O), then iterates the batch to insert each operation into the MemTable. Because the WAL append is a single atomic write and recovery replays whole records, partial application is impossible — that is what gives the batch its all-or-nothing guarantee. Internally, even a plain single `Put` is implemented as a one-operation `WriteBatch`.

### Concurrency

Multiple threads may call `db->Write` concurrently with their own batches; LevelDB serializes them with an internal write queue and may **group** several pending batches into one WAL flush for efficiency. A `WriteBatch` object itself, however, is not thread-safe — build each batch on one thread.

### Limitations

- WriteBatch is **not** a general transaction: there is no read-your-writes within the batch before commit, no conditional/compare-and-swap, and no rollback after `Write` returns.
- It only contains `Put` and `Delete` operations.
- For optimistic or pessimistic transactions with conflict detection, you would need RocksDB's `TransactionDB`, which LevelDB does not provide.

### Key Takeaways

- `WriteBatch` groups multiple `Put`/`Delete` operations into a **single atomic** unit applied by `db->Write`.
- Atomicity comes from writing the batch as one WAL record — recovery replays whole records, never partial.
- Operations apply in insertion order; the last write to a key in a batch wins.
- Batching is the top write-throughput technique: it amortizes per-write overhead and fsync cost.
- Cap batch size (e.g., ~1 MB via `ApproximateSize()`) and `Clear()` to reuse the object.
- It is atomic, not transactional: no read-your-writes, no CAS, no rollback after commit.
