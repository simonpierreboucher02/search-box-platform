# RocksDB
## 5. Column Families

**Column Families (CFs)** let a single RocksDB database hold multiple independent, logically-separated key spaces. Each column family has its **own memtables and SST files** but **shares a single Write-Ahead Log** with all other CFs in the database. This design gives you isolation of data and per-family tuning while preserving **atomic writes across families**.

### Why Column Families Exist

Without column families, you would either run multiple separate databases (losing cross-database atomicity and paying the overhead of multiple WALs and instances) or cram unrelated data into one key space with key prefixes (losing per-dataset configuration). Column families solve both problems:

- **Atomic cross-CF writes**: because all CFs share one WAL, a single `WriteBatch` can update several families atomically.
- **Independent configuration**: each CF has its own `ColumnFamilyOptions` — different compaction style, compression, comparator, memtable size, bloom filters, and merge operator.
- **Independent compaction/flush**: each CF's data is flushed and compacted on its own.
- **Efficient drop**: dropping a whole column family is cheap compared to deleting all its keys.

### The Default Column Family

Every database always has a column family named **`"default"`**. If you open a database without specifying any column families, all operations implicitly use the default CF. The API functions you saw in chapter 4 (`Put`, `Get`, etc.) without a CF argument operate on the default family.

### Opening a Database with Column Families

When opening, you **must list every column family** that exists in the database (including `"default"`), or the open fails. RocksDB returns a **handle** (`ColumnFamilyHandle*`) for each, which you pass to subsequent operations.

```cpp
#include <rocksdb/db.h>

rocksdb::DBOptions db_options;
db_options.create_if_missing = true;
db_options.create_missing_column_families = true;  // create CFs that don't exist

// Describe each column family and its per-CF options.
std::vector<rocksdb::ColumnFamilyDescriptor> cfs;
cfs.emplace_back(rocksdb::kDefaultColumnFamilyName, rocksdb::ColumnFamilyOptions());
cfs.emplace_back("users",   rocksdb::ColumnFamilyOptions());
cfs.emplace_back("metrics", rocksdb::ColumnFamilyOptions());

std::vector<rocksdb::ColumnFamilyHandle*> handles;
rocksdb::DB* db;
rocksdb::Status s = rocksdb::DB::Open(db_options, "/tmp/cfdb", cfs, &handles, &db);
// handles[0] = default, handles[1] = users, handles[2] = metrics
```

> Note `DB::Open` here takes **`DBOptions`** (database-wide settings like the WAL, threads, and statistics), while each descriptor carries **`ColumnFamilyOptions`** (per-CF settings). The single `Options` struct used in earlier chapters simply inherits from both.

### Listing Existing Column Families

Before opening, you can discover which families a database contains:

```cpp
std::vector<std::string> names;
rocksdb::DB::ListColumnFamilies(rocksdb::DBOptions(), "/tmp/cfdb", &names);
// names now contains every CF name; pass them all to DB::Open
```

### Creating and Dropping Column Families at Runtime

```cpp
rocksdb::ColumnFamilyHandle* cf;
db->CreateColumnFamily(rocksdb::ColumnFamilyOptions(), "sessions", &cf);

// ... use cf ...

db->DropColumnFamily(cf);          // mark family for deletion
db->DestroyColumnFamilyHandle(cf); // release the handle
```

Dropping a column family removes its data; you must still destroy the handle to free its resources.

### Per-CF Operations

All read/write operations have overloads that take a `ColumnFamilyHandle*`:

```cpp
rocksdb::ColumnFamilyHandle* users   = handles[1];
rocksdb::ColumnFamilyHandle* metrics = handles[2];

db->Put(rocksdb::WriteOptions(), users,   "u:1", "Alice");
db->Put(rocksdb::WriteOptions(), metrics, "m:1", "42");

std::string v;
db->Get(rocksdb::ReadOptions(), users, "u:1", &v);

// Iterator scoped to one column family
auto it = db->NewIterator(rocksdb::ReadOptions(), metrics);
```

### Atomic Writes Across Column Families

This is a defining capability: a single `WriteBatch` can mutate multiple families and commit atomically, thanks to the shared WAL.

```cpp
rocksdb::WriteBatch batch;
batch.Put(users,   "u:1", "Alice");      // family A
batch.Put(metrics, "m:1", "1");          // family B
batch.Delete(users, "u:99");             // family A
db->Write(rocksdb::WriteOptions(), &batch);   // all-or-nothing across A and B
```

### Per-CF Tuning Example

Different families often have different access patterns. You can configure each independently:

```cpp
// "users": point-lookup heavy -> leveled compaction + bloom filters
rocksdb::ColumnFamilyOptions users_opts;
users_opts.compaction_style = rocksdb::kCompactionStyleLevel;
users_opts.compression = rocksdb::kLZ4Compression;

// "metrics": time-series append -> universal or FIFO compaction
rocksdb::ColumnFamilyOptions metrics_opts;
metrics_opts.compaction_style = rocksdb::kCompactionStyleUniversal;
metrics_opts.compression = rocksdb::kZSTD;
```

### Column Families and the WAL

Understanding the shared WAL clarifies CF behavior:

- All CFs append to the **same WAL** file(s); this is what makes cross-CF batches atomic.
- When **one** CF is flushed, RocksDB may start a **new WAL**; new writes for all CFs go to it.
- A WAL file is deleted (or archived) only once **every** column family has flushed past the largest sequence number it contains.

A practical consequence: if one CF is written rarely, its un-flushed data can **pin old WAL files** even though other families flush often. RocksDB's `max_total_wal_size` and periodic flush options exist to bound this.

### Java Example

```java
List<ColumnFamilyDescriptor> descriptors = Arrays.asList(
    new ColumnFamilyDescriptor(RocksDB.DEFAULT_COLUMN_FAMILY, new ColumnFamilyOptions()),
    new ColumnFamilyDescriptor("users".getBytes(), new ColumnFamilyOptions()));
List<ColumnFamilyHandle> handles = new ArrayList<>();

try (DBOptions opts = new DBOptions()
        .setCreateIfMissing(true)
        .setCreateMissingColumnFamilies(true);
     RocksDB db = RocksDB.open(opts, "/tmp/cfdb", descriptors, handles)) {
  ColumnFamilyHandle users = handles.get(1);
  db.put(users, "u:1".getBytes(), "Alice".getBytes());
}
```

### When to Use Column Families

| Use a column family when...                          | Use key prefixes / separate DBs when... |
|------------------------------------------------------|-----------------------------------------|
| Datasets need different compaction/compression/comparator | Data is uniform and tiny             |
| You need atomic writes spanning datasets             | Datasets are truly independent and may move |
| You want cheap whole-dataset drop                    | You need separate failure domains       |
| You have a bounded number of families (tens-hundreds)| You would need thousands of families    |

> Avoid creating a very large number (thousands+) of column families: each carries memtable and metadata overhead.

### Key Takeaways

- A **column family** is an isolated key space sharing the database's **single WAL**.
- Every database has a **`"default"`** column family; you must list **all** CFs when opening.
- Each CF has independent **memtables, SST files, and `ColumnFamilyOptions`** (compaction, compression, comparator, bloom filters).
- The shared WAL enables **atomic `WriteBatch` writes across column families**.
- All read/write/iterator calls have CF-scoped overloads taking a `ColumnFamilyHandle*`.
- Dropping a CF is cheaper than deleting its keys; destroy the handle afterward.
- A rarely-flushed CF can **pin old WAL files** — bound this with `max_total_wal_size`.
