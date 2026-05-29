# RocksDB
## 9. Transactions, Snapshots, Backups, and Checkpoints

Beyond simple `Put`/`Get`, RocksDB provides **ACID transactions** (pessimistic and optimistic), **snapshots** for consistent reads, and two durability/copy mechanisms — **checkpoints** and the **BackupEngine**. This chapter covers each and when to use it.

### Snapshots: Consistent Point-in-Time Reads

A **snapshot** captures a consistent view of the database at a specific **sequence number**. Reads against the snapshot see exactly the data that existed at creation time, ignoring all later writes — no copying occurs; RocksDB simply preserves the versions a snapshot needs.

```cpp
const rocksdb::Snapshot* snap = db->GetSnapshot();

rocksdb::ReadOptions ropts;
ropts.snapshot = snap;                       // all reads use this view

std::string v;
db->Get(ropts, "key", &v);                    // sees data as of snapshot time
auto it = db->NewIterator(ropts);             // consistent iteration

db->ReleaseSnapshot(snap);                     // ALWAYS release when done
```

> A held snapshot **pins old versions** so compaction cannot drop them — long-lived snapshots increase space usage. Release them promptly. Snapshots are in-memory and do **not** survive process restart.

### Transactions Overview

RocksDB offers two transaction database types, both layered over the core engine. Each provides **BEGIN / COMMIT / ROLLBACK** and **SNAPSHOT isolation**, but they detect conflicts differently:

| Type                       | Concurrency control | Conflict detection                  | Best for                          |
|----------------------------|---------------------|-------------------------------------|-----------------------------------|
| **`TransactionDB`**        | Pessimistic         | Locks keys as they are written      | High-contention workloads         |
| **`OptimisticTransactionDB`** | Optimistic       | Checks for conflicts at commit time | Low-contention workloads          |

### Pessimistic Transactions (TransactionDB)

A **`TransactionDB`** **locks every key it writes**, detecting conflicts immediately. If a key cannot be locked (another transaction holds it), the write returns an error. Once you reach `Commit()`, success is essentially guaranteed (barring I/O failure).

```cpp
#include <rocksdb/utilities/transaction_db.h>

rocksdb::TransactionDB* txn_db;
rocksdb::TransactionDBOptions txn_db_opts;
rocksdb::Options options; options.create_if_missing = true;

rocksdb::Status s =
    rocksdb::TransactionDB::Open(options, txn_db_opts, "/tmp/txndb", &txn_db);

rocksdb::WriteOptions wo;
rocksdb::Transaction* txn = txn_db->BeginTransaction(wo);

// Reads inside a txn can take a lock to prevent others modifying the key:
std::string val;
txn->GetForUpdate(rocksdb::ReadOptions(), "balance:A", &val);  // locks "balance:A"
txn->Put("balance:A", "90");
txn->Put("balance:B", "110");

s = txn->Commit();        // atomic; releases locks
// or: txn->Rollback();

delete txn;
delete txn_db;
```

- **`GetForUpdate`** reads a key *and* acquires its write lock, the building block for read-modify-write.
- Locks are released on `Commit()` or `Rollback()`.
- Configure lock waiting/timeouts with `TransactionOptions` / `TransactionDBOptions` (e.g., `transaction_lock_timeout`).
- Supports **two write policies** — `WRITE_COMMITTED` (default), `WRITE_PREPARED`, and `WRITE_UNPREPARED` — trading memory vs. latency for large transactions and 2PC.

### Optimistic Transactions (OptimisticTransactionDB)

An **`OptimisticTransactionDB`** takes **no locks during the transaction**. Instead, at **commit time** it verifies that no key it read or wrote was modified by another transaction since it began (using the in-memory write buffers / sequence numbers). If a conflict is found, the commit fails and you retry.

```cpp
#include <rocksdb/utilities/optimistic_transaction_db.h>

rocksdb::OptimisticTransactionDB* otxn_db;
rocksdb::OptimisticTransactionDB::Open(options, "/tmp/otxndb", &otxn_db);

rocksdb::Transaction* txn = otxn_db->BeginTransaction(rocksdb::WriteOptions());

std::string val;
txn->GetForUpdate(rocksdb::ReadOptions(), "counter", &val);  // tracked, not locked
txn->Put("counter", std::to_string(std::stoi(val) + 1));

rocksdb::Status s = txn->Commit();
if (s.IsBusy()) {
  // Conflict detected at commit: retry the whole transaction.
}
delete txn;
```

Use optimistic transactions when conflicts are **rare**: you avoid lock overhead entirely but must handle **commit-time conflict retries**. Use pessimistic when contention is **high** so you fail fast and avoid wasted work.

### Two-Phase Commit (2PC)

`TransactionDB` supports **distributed two-phase commit** via `SetName()`, `Prepare()`, and `Commit()`, allowing RocksDB to participate in larger atomic protocols. Prepared transactions survive a crash and can be recovered on restart with `GetAllPreparedTransactions()`.

### Checkpoints: Cheap On-Disk Snapshots

A **`Checkpoint`** creates a consistent **physical copy** of the database in a new directory. On the same filesystem it uses **hard links** for SST files, so it is nearly instantaneous and space-efficient (only changed/new files consume extra space later). Checkpoints are the foundation for backups and for spinning up read replicas.

```cpp
#include <rocksdb/utilities/checkpoint.h>

rocksdb::Checkpoint* checkpoint;
rocksdb::Checkpoint::Create(db, &checkpoint);
rocksdb::Status s = checkpoint->CreateCheckpoint("/backups/db-2026-05-29");
delete checkpoint;
// Open the checkpoint directory later as a normal, fully independent DB.
```

> The checkpoint directory should be on the **same filesystem** as the source DB to benefit from hard links; otherwise files are copied.

### BackupEngine: Managed Incremental Backups

The **`BackupEngine`** manages a directory of **versioned, incremental backups**, deduplicating shared SST files across backups and supporting restore, verification, and retention.

```cpp
#include <rocksdb/utilities/backup_engine.h>

rocksdb::BackupEngine* backup_engine;
rocksdb::BackupEngineOptions be_opts("/backups/myapp");
rocksdb::BackupEngine::Open(rocksdb::Env::Default(), be_opts, &backup_engine);

// Create a new (incremental) backup of the live DB.
backup_engine->CreateNewBackup(db, /*flush_before_backup=*/true);

// Inspect available backups.
std::vector<rocksdb::BackupInfo> info;
backup_engine->GetBackupInfo(&info);

// Restore the latest backup into a fresh DB directory.
backup_engine->RestoreDBFromLatestBackup("/restore/db", "/restore/wal");

// Retention: keep only the 7 most recent backups.
backup_engine->PurgeOldBackups(7);

delete backup_engine;
```

- **Incremental**: only new SST files since the last backup are copied; unchanged files are shared.
- **`flush_before_backup=true`** flushes memtables so the backup includes the very latest writes.
- `VerifyBackup()` validates checksums; backups can be restored to a different machine.

### Checkpoint vs. BackupEngine

| Feature              | Checkpoint                      | BackupEngine                         |
|----------------------|---------------------------------|--------------------------------------|
| Speed (same FS)      | Near-instant (hard links)       | Copies new files                     |
| Incremental tracking | No (each is full, hard-linked)  | Yes (managed, deduplicated)          |
| Cross-filesystem     | Copies files                    | Designed for it                      |
| Metadata/retention   | You manage directories          | Built-in versioning & purge          |
| Typical use          | Fast local snapshot / replica   | Scheduled, retained backups          |

### Java Example (Transaction)

```java
try (Options opts = new Options().setCreateIfMissing(true);
     TransactionDB txnDb = TransactionDB.open(
         opts, new TransactionDBOptions(), "/tmp/jtxndb");
     WriteOptions wo = new WriteOptions();
     Transaction txn = txnDb.beginTransaction(wo)) {

  byte[] bal = txn.getForUpdate(new ReadOptions(), "balance:A".getBytes(), true);
  txn.put("balance:A".getBytes(), "90".getBytes());
  txn.commit();
}
```

### Key Takeaways

- A **snapshot** gives consistent point-in-time reads via a sequence number; **release it promptly** (it pins versions and is not persistent).
- **`TransactionDB`** (pessimistic) **locks written keys** for immediate conflict detection — best under high contention; use **`GetForUpdate`** for read-modify-write.
- **`OptimisticTransactionDB`** takes **no locks** and detects conflicts at **commit time** — best under low contention; handle `IsBusy()` retries.
- `TransactionDB` supports **two-phase commit** and crash-recoverable prepared transactions.
- A **`Checkpoint`** is a near-instant hard-linked physical copy on the same filesystem.
- The **`BackupEngine`** manages **incremental, deduplicated, versioned** backups with restore, verify, and purge.
- Use checkpoints for fast local copies/replicas; use the BackupEngine for scheduled, retained backups.
