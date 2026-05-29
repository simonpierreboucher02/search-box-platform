# FoundationDB
## 7. Client API and Language Bindings

All FoundationDB clients are built on a single native C library, **`libfdb_c`**. Every language
binding — Python, Java, Go, Ruby, C, and others — wraps this library and exposes the same core
concepts: open a database, run a transaction with a retry loop, read/write keys, and scan ranges.
This chapter covers the common API surface and the major bindings with real code.

### The Client Architecture

```
+-------------------+
|  Your application |
+-------------------+
| Language binding  |  (Python/Java/Go/...)  -- ergonomic API, retry loops
+-------------------+
|  libfdb_c (C lib) |  -- network thread, futures, cluster connection
+-------------------+
        |  reads to storage servers / commits to proxies
        v
   FoundationDB cluster
```

The C library runs a **single dedicated network thread** per process. All API calls are
asynchronous and return **futures**; bindings either block on them or integrate with the language's
async model.

### API Versioning

You must declare the **API version** your code targets. This pins behavior so future client upgrades
never silently change semantics:

```python
import fdb
fdb.api_version(740)   # targets the 7.4 API
```

```java
FDB fdb = FDB.selectAPIVersion(740);
```

The number is the major/minor version times 100 (7.4 → 740). You can run a newer client library
against code written for an older API version, but never the reverse.

### Opening a Database

```python
db = fdb.open()                       # uses default cluster file location
db = fdb.open("/etc/foundationdb/fdb.cluster")
```

```java
Database db = fdb.open();             // default cluster file
Database db = fdb.open("/path/fdb.cluster");
```

A `Database` is a long-lived, thread-safe handle. Create it once and share it.

### Python Binding

The Python binding is the most concise. The `@fdb.transactional` decorator provides the retry loop;
the transaction object supports dict-like access.

```python
import fdb
fdb.api_version(740)
db = fdb.open()

@fdb.transactional
def get_set(tr):
    tr[b'counter'] = b'1'      # set
    value = tr[b'counter']     # get -> a future, resolved on use
    return bytes(value)

@fdb.transactional
def scan(tr):
    # get_range returns (key, value) pairs; here a Python slice works too
    return [(k, v) for k, v in tr[b'a':b'z']]

# Atomic add, clear, and range clear
@fdb.transactional
def mutate(tr):
    import struct
    tr.add(b'hits', struct.pack('<q', 1))   # atomic increment
    del tr[b'temp']                          # clear a single key
    del tr[b'log/':b'log0']                  # clear a range
```

### Java Binding

The Java binding uses `CompletableFuture` throughout and `Database.run` for the retry loop.

```java
import com.apple.foundationdb.*;
import java.nio.charset.StandardCharsets;

FDB fdb = FDB.selectAPIVersion(740);
try (Database db = fdb.open()) {

    // Write inside a managed retry loop
    db.run(tr -> {
        tr.set("hello".getBytes(), "world".getBytes());
        return null;
    });

    // Read
    String value = db.run(tr -> {
        byte[] v = tr.get("hello".getBytes()).join();
        return v == null ? null : new String(v, StandardCharsets.UTF_8);
    });

    // Range read
    db.run(tr -> {
        for (KeyValue kv : tr.getRange("a".getBytes(), "z".getBytes())) {
            System.out.println(new String(kv.getKey()) + "=" + new String(kv.getValue()));
        }
        return null;
    });
}
```

`getRange` accepts raw keys or **KeySelectors** and streams results in batches to balance latency
and bandwidth.

### Go Binding

```go
package main

import (
    "fmt"
    "github.com/apple/foundationdb/bindings/go/src/fdb"
)

func main() {
    fdb.MustAPIVersion(740)
    db := fdb.MustOpenDefault()

    _, err := db.Transact(func(tr fdb.Transaction) (interface{}, error) {
        tr.Set(fdb.Key("hello"), []byte("world"))
        return nil, nil
    })
    if err != nil { panic(err) }

    val, _ := db.ReadTransact(func(tr fdb.ReadTransaction) (interface{}, error) {
        return tr.Get(fdb.Key("hello")).MustGet(), nil
    })
    fmt.Printf("%s\n", val)
}
```

`db.Transact` (read-write) and `db.ReadTransact` (read-only) provide Go's retry loops.

### Key Selectors

Reads can address keys *relatively* using **key selectors**, e.g., "the first key greater than or
equal to X" or "the last key less than Y." These power range boundaries and iteration:

```python
# first key >= b'user/' and < first key >= b'user0'
begin = fdb.KeySelector.first_greater_or_equal(b'user/')
end   = fdb.KeySelector.first_greater_or_equal(b'user0')
@fdb.transactional
def users(tr):
    return list(tr.get_range(begin, end))
```

### Transaction Options

Bindings expose options that tune individual transactions:

```python
@fdb.transactional
def with_options(tr):
    tr.options.set_timeout(2000)          # 2s client-side timeout (ms)
    tr.options.set_retry_limit(5)         # cap automatic retries
    tr.options.set_priority_batch()       # lower priority (e.g., bulk work)
    return tr[b'k']
```

```java
tr.options().setTimeout(2000);
tr.options().setRetryLimit(5);
```

### Read-Only and Snapshot Transactions

For pure reads, use a read transaction (cheaper, never conflicts on commit). For weaker isolation on
specific reads, use the snapshot interface:

```python
@fdb.transactional
def snap(tr):
    return tr.snapshot[b'gauge']   # snapshot read, no read-conflict range
```

### Connecting Many Clients

A single `libfdb_c` per process is recommended; share one `Database` across threads. For very high
client counts, the **multi-version client** feature lets one process load multiple client library
versions to ease rolling upgrades, configured via `FDB_NETWORK_OPTION_EXTERNAL_CLIENT_*` /
the network options.

### Key Takeaways

- All bindings wrap **`libfdb_c`**, which runs one async **network thread**; API calls return
  **futures**.
- Always call **`api_version` / `selectAPIVersion`** to pin behavior, then open a long-lived,
  thread-safe **`Database`**.
- Use the binding's retry loop — **`@fdb.transactional`** (Python), **`Database.run`** (Java),
  **`Transact`/`ReadTransact`** (Go).
- **Key selectors** address keys relatively; **transaction options** set timeouts, retry limits,
  and priority; the **snapshot** interface relaxes conflict checking per read.
