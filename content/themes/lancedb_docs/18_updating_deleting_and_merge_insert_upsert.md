# LanceDB
## 18. Updating, Deleting, and Merge-Insert (Upsert)

Beyond appending data, LanceDB supports **updates**, **deletes**, and the powerful **merge-insert** operation for upserts and conditional writes. Because the underlying format is versioned, these mutations are safe and reversible. This topic covers each mutation API and when to use it.

### Updating Rows

`update` applies a SQL-expression change to rows matching a predicate. Use it for simple, targeted edits.

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

# Set a column value where a condition holds
table.update(
    where="category = 'draft'",
    values={"category": "published"},
)

# Use SQL expressions referencing existing columns
table.update(
    where="price > 100",
    values_sql={"price": "price * 0.9"},   # 10% discount
)
```

### Deleting Rows

`delete` removes rows matching a SQL predicate. Deletes are **soft** at first — rows are marked deleted and excluded from queries — and physically removed later by compaction/cleanup.

```python
table.delete("status = 'archived'")
table.delete("created_at < '2023-01-01'")
```

Because deletes are versioned, the deleted rows remain restorable by checking out an earlier version until cleanup runs (default 30-day retention on Cloud).

### Merge-Insert: The Flexible Upsert API

`merge_insert` is a single, expressive API that combines **insert**, **update**, and **delete** based on a match key. It powers three common patterns: **upsert**, **insert-if-not-exists**, and **replace-range**.

#### Upsert (update existing, insert new)

```python
new_rows = [
    {"id": 1, "text": "updated text", "vector": [0.1, 0.2, 0.3]},
    {"id": 99, "text": "brand new",   "vector": [0.9, 0.9, 0.9]},
]

(table.merge_insert("id")               # match on the "id" column
      .when_matched_update_all()        # if id exists -> update the row
      .when_not_matched_insert_all()    # if id is new  -> insert the row
      .execute(new_rows))
```

#### Insert-if-not-exists (skip existing)

```python
(table.merge_insert("id")
      .when_not_matched_insert_all()    # only insert genuinely new ids
      .execute(new_rows))
```

#### Replace-range (sync a subset)

Delete rows not present in the new batch within a scope, then insert/update — useful for re-syncing a partition.

```python
(table.merge_insert("id")
      .when_matched_update_all()
      .when_not_matched_insert_all()
      .when_not_matched_by_source_delete("source = 'feedA'")  # remove stale feedA rows
      .execute(new_rows))
```

### Builder Methods Summary

| Method | Effect |
|--------|--------|
| `when_matched_update_all()` | Update rows whose key matches the new data |
| `when_not_matched_insert_all()` | Insert new rows whose key is absent |
| `when_not_matched_by_source_delete(filter?)` | Delete existing rows not in the new batch (optionally scoped) |
| `.execute(data)` | Run the operation atomically, producing a new version |

### Concurrency and Conflicts

Mutations commit atomically as new versions. If two writers commit conflicting changes to the same data, one may hit a **commit conflict** and need to retry. Design writers to retry on conflict, and prefer **batched** mutations over many tiny ones to reduce contention and version churn.

### Idempotent Ingestion

To make re-ingestion safe (no duplicates), always prefer `merge_insert` keyed on a stable primary column over plain `add`. This is the standard pattern for syncing an upstream source into LanceDB.

```python
(table.merge_insert("doc_id")
      .when_matched_update_all()
      .when_not_matched_insert_all()
      .execute(batch))
```

### Performance Considerations

- Updates/deletes mark data in existing fragments; many such operations create overhead that **compaction** later resolves (Topic 22).
- After heavy delete/update workloads, run compaction to **materialize deletions** and merge fragments.
- Batch mutations; avoid row-at-a-time loops.
- Rebuild/optimize indexes so changed rows are reflected (automatic on Cloud/Enterprise).

### Key Takeaways

- `update(where, values/values_sql)` edits matching rows with SQL expressions.
- `delete(predicate)` **soft-deletes** rows (restorable until cleanup).
- `merge_insert(key)` is the flexible **upsert** API: combine `when_matched_update_all`, `when_not_matched_insert_all`, and `when_not_matched_by_source_delete`.
- Use **merge_insert for idempotent ingestion**; batch mutations and compact afterward.

### References

- Merge-insert API: https://docs.lancedb.com/api-reference/data/merge-insert-upsert-data
- Data update guide: https://lancedb.com/docs/tables/update/
