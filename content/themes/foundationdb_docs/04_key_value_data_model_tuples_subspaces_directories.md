# FoundationDB
## 4. The Key-Value Data Model: Tuples, Subspaces, Directories

FoundationDB stores raw bytes: keys are byte strings sorted lexicographically, and values are byte
strings. Everything richer is built by **designing your keyspace**. The bindings ship three
client-side tools that make this safe and ergonomic: the **tuple layer**, **subspaces**, and the
**directory layer**. Mastering them is the heart of effective data modeling.

### The Raw Key-Value Space

```python
import fdb
fdb.api_version(740)
db = fdb.open()

@fdb.transactional
def basics(tr):
    tr[b'fruit/apple']  = b'red'
    tr[b'fruit/banana'] = b'yellow'
    # Range read: everything under 'fruit/'
    return list(tr[b'fruit/' : b'fruit0'])  # '0' is the byte after '/'

print(basics(db))
# [(b'fruit/apple', b'red'), (b'fruit/banana', b'yellow')]
```

Range reads rely on sort order. Choosing the right end key (the byte just past your prefix) is
error-prone by hand — which is exactly why subspaces exist.

### The Tuple Layer

The **tuple layer** encodes structured tuples of typed elements into byte strings that **preserve
the sort order** of the original tuple, element by element. This single property is what makes the
whole ecosystem work: you can compose keys from integers, strings, floats, booleans, UUIDs, and
nested tuples, and they sort sensibly.

```python
import fdb.tuple

key = fdb.tuple.pack(("users", 42, "email"))
# -> a byte string that sorts after ("users", 41, ...) and before ("users", 43, ...)

fdb.tuple.unpack(key)
# ('users', 42, 'email')
```

Supported element types include `None`, byte strings, unicode strings, integers (arbitrary
precision), floats/doubles, booleans, UUIDs, nested tuples, and **versionstamps**. The encoding is
type-tagged so `unpack` round-trips faithfully.

```python
# Range over all keys for user 42, regardless of the trailing element
begin, end = fdb.tuple.range(("users", 42))
@fdb.transactional
def fields_of_42(tr):
    return list(tr[begin:end])
```

`fdb.tuple.range(t)` returns the `(begin, end)` pair that covers every key prefixed by tuple `t` —
no manual `\x00`/`\xff` arithmetic required.

### Subspaces

A **subspace** bundles a fixed prefix with the tuple layer so a whole category of data lives under
a namespace. The subspace prepends its prefix when packing and strips it when unpacking.

```python
users = fdb.Subspace(("app", "users"))

@fdb.transactional
def write_user(tr, uid, name, email):
    tr[users.pack((uid, "name"))]  = name.encode()
    tr[users.pack((uid, "email"))] = email.encode()

@fdb.transactional
def read_user(tr, uid):
    result = {}
    for k, v in tr[users.range((uid,))]:
        field = users.unpack(k)[-1]   # strips the subspace prefix automatically
        result[field] = v.decode()
    return result

write_user(db, 42, "Alice", "alice@example.com")
print(read_user(db, 42))   # {'name': 'Alice', 'email': 'alice@example.com'}
```

`subspace.range((uid,))` gives the begin/end for everything under that user. Subspaces are the
**recommended way** to partition different categories of data and to avoid accidental key
collisions between modules.

### The Directory Layer

Subspaces still embed their full prefix string in every key. The **directory layer** goes further:
it manages a hierarchy of named paths (like a filesystem) and maps each path to a **short,
auto-allocated integer prefix**. This keeps keys compact and lets you rename/move whole subtrees.

```python
# fdb.directory is the default DirectoryLayer
@fdb.transactional
def setup(tr):
    # Paths are tuples of strings; returns a DirectorySubspace
    return fdb.directory.create_or_open(tr, ("app", "tenants", "acme", "orders"))

orders = setup(db)   # a subspace backed by a short prefix like \x15\x01

@fdb.transactional
def add_order(tr, order_id, total):
    tr[orders.pack((order_id,))] = fdb.tuple.pack((total,))
```

Key directory operations:

- `create_or_open(tr, path)` — open an existing directory or create it.
- `list(tr, path)` — list child directory names.
- `move(tr, old_path, new_path)` — move a subtree (its prefix is preserved, so existing data
  follows along instantly).
- `remove(tr, path)` — delete a directory and its contents.

Because the directory layer assigns short prefixes, it is ideal for **multi-tenant** designs:
thousands of tenants each get a compact namespace.

### Putting It Together: A Modeling Pattern

A common production pattern combines all three: a directory per tenant, subspaces inside for each
entity type, and tuples for the record structure.

```python
@fdb.transactional
def tenant_space(tr, tenant):
    root = fdb.directory.create_or_open(tr, ("tenants", tenant))
    return {
        "users":  root.subspace(("u",)),
        "orders": root.subspace(("o",)),
    }
```

### Atomic Operations and Counters

Because writes do not conflict with each other on the same key, **atomic operations** are the right
tool for high-contention counters:

```python
import struct

@fdb.transactional
def increment(tr, key):
    # little-endian 64-bit add; concurrent increments do NOT conflict
    tr.add(key, struct.pack("<q", 1))
```

FoundationDB supports atomic `add`, `min`, `max`, `bit_and`, `bit_or`, `bit_xor`,
`append_if_fits`, and `set_versionstamped_key/value`.

### Versionstamps

A **versionstamp** is a 10-byte, monotonically increasing, globally unique value assigned by the
database at commit time. It is perfect for ordered logs and queues:

```python
@fdb.transactional
def append_event(tr, log, payload):
    # the incomplete versionstamp is filled in atomically at commit
    key = log.pack_with_versionstamp((fdb.tuple.Versionstamp(),))
    tr.set_versionstamped_key(key, payload)
```

Versionstamped keys work with the tuple/subspace/directory layers in Python, Java, and Go.

### Key Takeaways

- FoundationDB stores **sorted byte keys**; rich models come from **keyspace design**.
- The **tuple layer** encodes typed tuples while preserving sort order — the basis of everything.
- **Subspaces** attach a prefix and the tuple layer to namespace a category of data.
- The **directory layer** maps named hierarchical paths to short prefixes, ideal for multi-tenancy
  and movable subtrees.
- Use **atomic operations** for contention-free counters and **versionstamps** for globally ordered
  unique keys.
