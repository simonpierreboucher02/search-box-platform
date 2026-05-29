# LevelDB
## 7. Snapshots & Consistency

LevelDB offers **snapshots**: consistent, immutable, point-in-time views of the entire key space. Snapshots are the mechanism behind LevelDB's MVCC-style read isolation, letting you read a stable view of the data even while other threads keep writing.

### What a Snapshot Is

A snapshot captures the database state at a precise moment, identified internally by a **sequence number**. Every write in LevelDB is tagged with a monotonically increasing sequence number; a snapshot simply remembers "ignore everything newer than sequence S." Reads against the snapshot therefore see exactly the data that existed when it was created — no later writes, no later deletes.

### Creating and Using a Snapshot

```cpp
// Take the snapshot.
leveldb::ReadOptions options;
options.snapshot = db->GetSnapshot();

// All reads through this ReadOptions see the snapshot's view.
std::string value;
db->Get(options, "key", &value);

leveldb::Iterator* it = db->NewIterator(options);
for (it->SeekToFirst(); it->Valid(); it->Next()) {
  // consistent view, immune to concurrent writes
}
delete it;

// Release it when done.
db->ReleaseSnapshot(options.snapshot);
```

`GetSnapshot()` returns a `const leveldb::Snapshot*`. You attach it to `ReadOptions.snapshot` and pass those options to `Get` or `NewIterator`. When finished, you **must** call `ReleaseSnapshot`.

### Why Release Matters

A live snapshot pins the sequence number S. Compaction cannot discard any value or tombstone that a snapshot might still need to read — that is, versions newer than the next-oldest snapshot must be retained. A long-lived or leaked snapshot therefore **blocks space reclamation**: overwritten and deleted data piles up, the database grows, and read amplification rises. Always release snapshots as soon as you are done.

```cpp
const leveldb::Snapshot* snap = db->GetSnapshot();
// ... use snap ...
db->ReleaseSnapshot(snap);   // free it promptly
```

### The Implicit Snapshot

If you do **not** set `ReadOptions.snapshot`, each `Get` reads against the **current** state of the database at the instant it executes. An iterator created without an explicit snapshot still gets a consistent view for the life of that iterator (it pins an implicit sequence number internally), but two separate iterators created at different times may see different data. Use an explicit snapshot when several reads or iterators must agree on **one** identical view.

### Consistency Model

LevelDB is a single-node store with the following guarantees:

| Aspect | Guarantee |
|---|---|
| Single write | Atomic |
| `WriteBatch` | Atomic across all its operations |
| Read isolation | Snapshot isolation via sequence numbers |
| Write ordering | Total order (writes are serialized internally) |
| Durability (`sync=false`) | Survives process crash (WAL in OS cache), risks loss on power loss |
| Durability (`sync=true`) | Survives power loss (fsynced) |

There is **no** notion of multi-statement transactions with rollback, no read-your-uncommitted-writes, and no cross-key conditional updates. Snapshots provide isolation for **reads**, not a transactional write boundary.

### A Consistent Multi-Read Example

Suppose you must read several related keys and need them to reflect the same moment, even under concurrent updates:

```cpp
leveldb::ReadOptions ropts;
ropts.snapshot = db->GetSnapshot();

std::string balance, history, status;
db->Get(ropts, "acct:42:balance", &balance);
db->Get(ropts, "acct:42:history", &history);
db->Get(ropts, "acct:42:status",  &status);
// All three reflect the exact same database state.

db->ReleaseSnapshot(ropts.snapshot);
```

Without the snapshot, a writer could modify `acct:42:balance` between the three `Get` calls, yielding an inconsistent combined view.

### Snapshots and Iterators Together

Attaching one snapshot to multiple iterators makes them share an identical view — useful for a multi-pass scan or for coordinating parallel reader threads over the same logical state:

```cpp
leveldb::ReadOptions ropts;
ropts.snapshot = db->GetSnapshot();

leveldb::Iterator* a = db->NewIterator(ropts);
leveldb::Iterator* b = db->NewIterator(ropts);   // identical view to 'a'
// ... two independent cursors over the same point-in-time data ...
delete a;
delete b;
db->ReleaseSnapshot(ropts.snapshot);
```

### Operational Cautions

- **Never leak a snapshot** — it permanently inflates the database by preventing compaction cleanup.
- **Snapshots do not persist across restarts** — they live only for the current `DB` open session.
- **Releasing a snapshot does not invalidate iterators already created with it**; the iterator keeps its own pin until deleted. Delete iterators before, or independently of, releasing the snapshot, and treat both as resources to free.

### Key Takeaways

- A **snapshot** is a consistent point-in-time view keyed by an internal **sequence number**.
- Create with `GetSnapshot()`, attach via `ReadOptions.snapshot`, read with `Get`/`NewIterator`, then `ReleaseSnapshot()`.
- Live snapshots **block compaction cleanup**; leaking them bloats the database — release promptly.
- Without an explicit snapshot, `Get` reads current state; iterators still get a self-consistent view.
- Use one snapshot across several reads or iterators to guarantee they observe the **same** state.
- LevelDB provides snapshot **read** isolation, not multi-statement write transactions.
