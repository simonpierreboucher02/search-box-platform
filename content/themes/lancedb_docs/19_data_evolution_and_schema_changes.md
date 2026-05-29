# LanceDB
## 19. Data Evolution and Schema Changes

Real datasets evolve: you add new columns (a second embedding, a new metadata field), rename or drop columns, or backfill computed values. LanceDB supports **schema evolution** efficiently thanks to the Lance format's columnar, fragment-based design — many changes are **metadata-only** and do not require rewriting all the data. This topic covers adding, altering, and dropping columns, plus backfilling.

### Why Schema Evolution Is Cheap in Lance

Because Lance stores each column independently within fragments and tracks schema in the manifest, operations like adding a column or dropping a column can often be performed by updating metadata and writing only the affected column data — not by rewriting the entire dataset. New versions are created, preserving history.

### Adding Columns

You can add columns and populate them with constant values or **SQL expressions** computed from existing columns.

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

# Add a column defined by a SQL expression over existing data
table.add_columns({
    "text_length": "length(text)",
    "is_recent": "created_at >= '2025-01-01'",
})
```

You can also add an empty column and backfill it later (e.g., a new embedding produced by a batch job).

### Backfilling a New Embedding Column

A common evolution is adding a **second vector column** from a new model, then backfilling and indexing it.

```python
import pyarrow as pa

# 1) Add a new fixed-size vector column (initially null/empty)
table.add_columns({"vector_v2": "CAST(NULL AS list<float>)"})  # or use merge to fill

# 2) Backfill via merge_insert keyed on id with computed vectors
rows = compute_new_vectors(table)   # your batch job -> [{"id":..., "vector_v2":[...]}, ...]
(table.merge_insert("id")
      .when_matched_update_all()
      .execute(rows))

# 3) Build an index on the new column
table.create_index(vector_column_name="vector_v2", metric="cosine")
```

Now the table has **two searchable embeddings**; choose at query time via `vector_column_name` (Topic 8).

### Altering Columns (Rename / Cast)

LanceDB supports altering column names and, in supported cases, data types.

```python
# Rename a column
table.alter_columns({"path": "old_name", "rename": "new_name"})

# Change a column's data type (where a safe cast exists)
table.alter_columns({"path": "score", "data_type": pa.float64()})
```

(API shape varies slightly by SDK version; consult your installed version's reference.)

### Dropping Columns

Dropping a column is typically a fast metadata operation; the underlying data is reclaimed on the next compaction.

```python
table.drop_columns(["temporary_flag", "debug_notes"])
```

### Evolving Vector Dimensions or Models

You generally cannot change a vector column's dimension in place — embeddings of a different size belong in a **new column**. The migration pattern is:

1. Add a new vector column of the new dimension.
2. Backfill it with the new model's embeddings (BYOV or embedding API).
3. Build an index on the new column.
4. Switch query code to the new column.
5. Drop the old column when fully migrated.

This lets you migrate to a better embedding model with **zero downtime**, validating the new column before removing the old.

### Schema Validation on Write

When you `add` data, it must conform to the table schema (types and vector dimensions). Mismatches raise errors. Using a **Pydantic `LanceModel`** catches many issues before they reach the table.

### Versioning Interplay

Every schema change creates a new **version** (Topic 17), so evolutions are auditable and reversible:

```python
table.add_columns({"new_col": "0"})
print(table.version)      # incremented
# If the change was wrong:
table.checkout(table.version - 1)
table.restore()
```

### Best Practices

- Add new embedding models as **new columns**, then migrate and drop the old.
- Use **SQL expressions** in `add_columns` to backfill computed metadata cheaply.
- Run **compaction** after dropping columns or large alterations to reclaim space.
- Keep a stable **primary key** so backfills via `merge_insert` are reliable.
- Tag the version before a major migration so you can `restore` if needed.

### Key Takeaways

- Lance's columnar/fragment design makes many schema changes **metadata-only** and fast.
- Add columns with constants or **SQL expressions**; drop, rename, and cast as needed.
- Migrate embedding models by **adding a new vector column**, backfilling, indexing, then switching.
- Every schema change is a new **version** — fully auditable and reversible.

### References

- Schema evolution / table management: https://deepwiki.com/lancedb/lancedb/4.1-table-management
- LanceDB docs: https://docs.lancedb.com/
