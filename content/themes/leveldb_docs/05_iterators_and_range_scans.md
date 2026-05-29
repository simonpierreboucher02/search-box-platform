# LevelDB
## 5. Iterators & Range Scans

Because LevelDB keeps keys **sorted**, it can do far more than point lookups: it can scan ranges, iterate in order (forward or backward), seek to arbitrary positions, and process key prefixes efficiently. All of this is exposed through the `leveldb::Iterator` interface.

### Creating an Iterator

```cpp
leveldb::Iterator* it = db->NewIterator(leveldb::ReadOptions());
// ... use it ...
delete it;   // ALWAYS delete the iterator when done
```

An iterator is a heap-allocated object you own. You **must** `delete` it; leaking iterators pins SSTables and memory, preventing files from being reclaimed by compaction. An iterator is **not** thread-safe — use one per thread.

### The Iterator Interface

| Method | Purpose |
|---|---|
| `SeekToFirst()` | Position at the smallest key |
| `SeekToLast()` | Position at the largest key |
| `Seek(target)` | Position at the first key `>= target` |
| `Next()` | Advance forward |
| `Prev()` | Move backward |
| `Valid()` | True while positioned on a real entry |
| `key()` | Current key as a `Slice` |
| `value()` | Current value as a `Slice` |
| `status()` | Error status accumulated during iteration |

### Full Forward Scan

```cpp
leveldb::Iterator* it = db->NewIterator(leveldb::ReadOptions());
for (it->SeekToFirst(); it->Valid(); it->Next()) {
  std::cout << it->key().ToString() << " => "
            << it->value().ToString() << std::endl;
}
assert(it->status().ok());   // check for read errors after the loop
delete it;
```

Note the `status()` check **after** the loop: iteration errors (e.g., a corrupt block) surface there, not as exceptions.

### Reverse Scan

```cpp
leveldb::Iterator* it = db->NewIterator(leveldb::ReadOptions());
for (it->SeekToLast(); it->Valid(); it->Prev()) {
  std::cout << it->key().ToString() << std::endl;
}
delete it;
```

Reverse iteration is supported but is somewhat **slower** than forward iteration because of how the LSM merge step is structured.

### Range Scan ([start, limit))

To scan a half-open key range, seek to the start and stop when the key reaches the limit:

```cpp
leveldb::Slice start = "user:1000";
leveldb::Slice limit = "user:2000";

leveldb::Iterator* it = db->NewIterator(leveldb::ReadOptions());
for (it->Seek(start);
     it->Valid() && it->key().ToString() < limit.ToString();
     it->Next()) {
  process(it->key(), it->value());
}
delete it;
```

`Seek` lands on the first key **greater than or equal to** `start`, exactly what you want for an inclusive lower bound.

### Prefix Scan

LevelDB has no built-in prefix iterator, but the sorted order makes prefix scans trivial: seek to the prefix and stop when a key no longer starts with it.

```cpp
std::string prefix = "session:";
leveldb::Iterator* it = db->NewIterator(leveldb::ReadOptions());
for (it->Seek(prefix); it->Valid(); it->Next()) {
  leveldb::Slice key = it->key();
  if (!key.starts_with(prefix)) break;   // Slice::starts_with
  process(key, it->value());
}
delete it;
```

`Slice::starts_with(const Slice&)` is a built-in helper that makes the boundary check clean and copy-free.

### Bulk Scans and the Cache

When scanning large ranges that you will not revisit, disable cache filling so the scan does not evict hot blocks from the block cache:

```cpp
leveldb::ReadOptions ropts;
ropts.fill_cache = false;             // don't pollute the cache
leveldb::Iterator* it = db->NewIterator(ropts);
for (it->SeekToFirst(); it->Valid(); it->Next()) { /* ... */ }
delete it;
```

### Iterators and Consistency

An iterator observes a **consistent point-in-time view** of the database as it existed when the iterator was created (or, if you pass one, when the snapshot was taken). Writes made after the iterator is created are **not** visible to it. This makes iterators safe for long scans even while other threads keep writing. Pairing an iterator with an explicit snapshot (chapter 7) lets multiple iterators share the exact same view.

```cpp
leveldb::ReadOptions ropts;
ropts.snapshot = db->GetSnapshot();
leveldb::Iterator* it = db->NewIterator(ropts);
// ... stable view, immune to concurrent writes ...
delete it;
db->ReleaseSnapshot(ropts.snapshot);
```

### Performance Notes

- A `Seek` is a logarithmic search across each relevant level plus a merge; sequential `Next()` calls after a seek are cheap.
- Forward iteration is faster than reverse iteration.
- Long-lived iterators **pin** the SSTables they reference, deferring compaction's file cleanup — delete them promptly.
- Keep the underlying buffers for any `Slice` you pass to `Seek` alive for the duration of the call.

### Common Pitfalls

- **Forgetting `delete it;`** — leaks memory and pins files.
- **Checking `status()` too late or never** — read errors go unnoticed.
- **Holding `key()`/`value()` slices after `Next()`** — they point into iterator-owned buffers that change on each move; copy with `ToString()` if you need to keep them.

### Key Takeaways

- Sorted storage enables ordered scans: `SeekToFirst`, `SeekToLast`, `Seek`, `Next`, `Prev`.
- Drive iteration with the `Valid()` guard and check `status()` after the loop for errors.
- Range scans use `Seek(start)` + a `< limit` test; prefix scans use `Seek(prefix)` + `starts_with`.
- Use `fill_cache = false` for one-shot bulk scans to protect the block cache.
- Iterators see a **point-in-time snapshot**; pair with `GetSnapshot()` for a shared stable view.
- Always `delete` iterators promptly — leaks pin SSTables and block file reclamation.
