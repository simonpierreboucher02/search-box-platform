# FoundationDB
## 5. Transactions and Strict Serializability

Transactions are FoundationDB's headline feature. Every read and write happens inside a transaction
that is **fully ACID** and isolated at the strongest practical level: **strict serializability**.
This chapter explains the isolation model, the optimistic concurrency mechanism, the retry loop,
and the techniques (snapshot reads, conflict ranges, atomic ops) that let you write correct,
high-throughput code.

### What "Strictly Serializable" Means

**Serializability** means the result of executing transactions concurrently is equivalent to *some*
serial (one-at-a-time) order. **Strict serializability** adds a real-time constraint: if
transaction A commits before transaction B begins, then A must appear before B in that serial
order. FoundationDB achieves this with a single global version counter (the sequencer) plus
conflict detection at the resolvers.

In practice this means you can reason about your transactions as if they ran one at a time, in real
time. There are no dirty reads, non-repeatable reads, phantoms, or write skew anomalies.

### Read Versions and Snapshots

When a transaction starts, it obtains a **read version** from a GRV proxy. All reads in that
transaction observe the database **as of that version** — a consistent snapshot. Other transactions
committing afterward are invisible to it. This is multi-version concurrency control (MVCC): storage
servers keep recent versions of each key so any read version within the window can be served.

### Optimistic Concurrency Control

FoundationDB uses **optimistic concurrency control (OCC)**. Transactions never take locks. Instead:

1. Reads are recorded as **read conflict ranges**.
2. Writes are buffered locally as **write conflict ranges** plus the mutations.
3. At commit, the **resolvers** check: did any other transaction that committed after this
   transaction's read version write to a key this transaction read? If so → **conflict**, the
   commit is rejected with `not_committed`, and the client must retry.

This means write-heavy contention on the *same keys you read* causes retries. Designing keyspaces
and using atomic operations to minimize read-write overlap is the key to throughput.

### The Retry Loop

Because conflicts (and transient errors) are expected, **every transaction must be retryable**. The
bindings provide this for you. In Python, the `@fdb.transactional` decorator wraps your function in
a loop that retries on retryable errors and re-runs your code with a fresh transaction:

```python
@fdb.transactional
def transfer(tr, src, dst, amount):
    src_balance = int(tr[src] or b"0")
    if src_balance < amount:
        raise ValueError("insufficient funds")
    tr[src] = str(src_balance - amount).encode()
    tr[dst] = str(int(tr[dst] or b"0") + amount).encode()

transfer(db, b"acct/alice", b"acct/bob", 100)
```

If `transfer` is called with a database, the decorator creates a transaction, runs the body,
commits, and retries on conflict. If called with an existing transaction, it simply runs the body
inline (composability). **Never** assume your function body runs only once — make it idempotent
within a single logical attempt.

### Equivalent Java Retry Loop

```java
db.run(tr -> {
    byte[] raw = tr.get("acct/alice".getBytes()).join();
    long bal = raw == null ? 0 : Long.parseLong(new String(raw));
    tr.set("acct/alice".getBytes(), Long.toString(bal - 100).getBytes());
    return null;
});
```

`Database.run` is the Java analogue of `@fdb.transactional` — it handles the retry loop and commits.

### Snapshot Reads: Reducing Conflicts

A normal read adds a read conflict range. A **snapshot read** reads the same consistent version but
does **not** add a conflict range, so it will not cause the transaction to abort if that key is
later written by someone else. Use it when you read a value only for guidance, not for an invariant
you must enforce.

```python
@fdb.transactional
def counter_estimate(tr, key):
    # snapshot read: we don't need this to be conflict-checked
    return tr.snapshot[key]
```

Be careful: snapshot reads weaken isolation for that specific read. Use them deliberately where the
read does not participate in correctness.

### Manual Conflict Ranges

You can add or remove conflict ranges explicitly for fine-grained control:

```python
tr.add_read_conflict_key(key)     # force a conflict check on this key
tr.add_write_conflict_key(key)    # mark this key as written for conflict purposes
tr.add_read_conflict_range(begin, end)
```

A common pattern: do a snapshot read for speed, then `add_read_conflict_key` only on the specific
keys whose stability you actually depend on.

### Atomic Operations: Conflict-Free Mutations

Atomic operations transform a value server-side without a read, so concurrent atomic writes to the
same key **do not conflict**:

```python
import struct
@fdb.transactional
def bump_page_views(tr, page):
    tr.add(b"views/" + page, struct.pack("<q", 1))
```

This is the canonical way to build counters, min/max trackers, and bitsets at high contention.

### The Hard Limits

FoundationDB enforces limits that shape transaction design:

| Limit                         | Value                                   |
|-------------------------------|-----------------------------------------|
| Transaction duration          | **5 seconds** from first read           |
| Transaction size (affected)   | **10,000,000 bytes** (10 MB)            |
| Key size                      | **10,000 bytes**                        |
| Value size                    | **100,000 bytes** (100 KB)              |

- After ~5 seconds, reads raise `transaction_too_old` and commits raise `not_committed` /
  `transaction_too_old`. "Affected data" includes keys/values/ranges you **write** and keys/ranges
  you **read** (but not the *values* you read).
- These limits push you toward many small, fast transactions rather than few large ones — see
  Chapter 9 and Chapter 10 for techniques (continuations, indirection, batching).

### Idempotency and Commit Uncertainty

If a commit's network reply is lost, the client cannot always tell whether it succeeded
(`commit_unknown_result`). Design transactions to be **idempotent** or use a **versionstamp** /
unique commit marker so retries do not double-apply effects.

### Key Takeaways

- FoundationDB transactions are **strictly serializable** — reason about them as real-time,
  one-at-a-time execution.
- Concurrency is **optimistic**: reads create conflict ranges checked at commit; conflicts trigger
  **retries**.
- Always use the binding's **retry loop** (`@fdb.transactional`, `Database.run`) and make bodies
  idempotent.
- Use **snapshot reads** and **manual conflict ranges** to cut unnecessary conflicts, and **atomic
  operations** for contention-free counters.
- Respect the hard limits: **5 s**, **10 MB**, **10 KB keys**, **100 KB values** — design for many
  small transactions.
