# InfluxDB
## 26. Schema Design Best Practices

### Schema Design Still Matters in v3

Even though InfluxDB 3 removes the cardinality constraint, **schema design remains critical** for query performance, storage efficiency, and maintainability. The rules simply shifted from "control cardinality" to "keep schemas narrow and well-typed."

### Foundational Rules

**1. Use unique names for tags and fields within a table.** InfluxDB 3 stores tags and fields as **unique columns**; a tag and field cannot share a name. Violations cause a **column conflict** and the write fails.

**2. Keep field types consistent.** A column's type is fixed on first write. Writing a string to a float column causes a **type conflict** and the write fails. Decide types up front.

**3. Keep schemas narrow.** There is a **maximum number of columns per table**. Wide schemas hurt performance. Prefer **more rows, fewer columns**.

### Tags vs. Fields Decision

| Put it in a **tag** if... | Put it in a **field** if... |
|---------------------------|------------------------------|
| You `WHERE`/`GROUP BY` on it | You aggregate it (mean/sum/etc.) |
| It is a category/identifier | It is a measured numeric value |
| It is a string label | It is the data you analyze |

In v3, do not fear high-cardinality **tag values** — identifiers like `device_id`, `user_id`, even `request_id` are acceptable as tag values, because cardinality no longer degrades performance.

### Avoid Column Explosion (the new anti-pattern)

The danger in v3 is unbounded **keys** (columns), not unbounded **values**.

```
# BAD: one field key per entity → unbounded columns
usage host_a=10,host_b=20,host_c=30 ...

# GOOD: entity is a tag value (one column), value is one field
usage,host=a value=10i
usage,host=b value=20i
usage,host=c value=30i
```

### Measurement (Table) Naming

- Group **logically related** measurements that share a schema into one table.
- Don't encode variable data in the measurement name; use tags instead.

```
# BAD: data encoded in measurement name → many tables
temperature_kitchen value=21.5
temperature_bedroom value=20.1

# GOOD: location as a tag → one table
temperature,room=kitchen value=21.5
temperature,room=bedroom value=20.1
```

### Naming Conventions

| Element | Convention |
|---------|------------|
| Measurements/tables | lowercase, snake_case, plural or domain term (`http_requests`) |
| Tag/field keys | lowercase, snake_case, descriptive (`status_code`) |
| Avoid | reserved words, spaces, special characters, `time` as a custom key |

Avoid using keywords like `time` for your own columns (`time` is the reserved timestamp column).

### One Field per Measurement vs. Multiple

You can store multiple related fields in one measurement (a "wide" point) or one field per measurement (narrow). For v3:

- **Group related fields** that are written together into one table (e.g., `temp`, `hum`, `pressure` in `weather`). This is efficient and natural.
- Don't split tightly related fields into separate tables — it complicates joins.

```
weather,station=A temp=21.5,hum=45.0,pressure=1013.2
```

### Designing for Query Patterns

Design schemas around how you'll **query**:

- Make frequent filter/group dimensions **tags**.
- Co-locate fields that are read together in the **same table**.
- Plan **downsampled tables** for long-range dashboards from day one.

### Time Precision and Timestamps

- Send **explicit timestamps** at the **coarsest precision** your data needs (seconds for minute-level metrics). Coarser precision compresses better.
- Ensure consistent **UTC** timestamps; avoid clock skew.

### Legacy TSM Schema Rules (v1/v2)

For TSM deployments, the cardinal rules differ:

- **Bound series cardinality** — never tag with UUIDs, timestamps, emails, or unbounded IDs.
- Estimate cardinality = product of distinct tag values across all tag keys.
- Move unbounded identifiers to **fields** (un-indexed) instead of tags.

### Schema Design Checklist

| Check | v3 |
|-------|-----|
| Tag/field names unique within table | Required |
| Consistent field types | Required |
| Column count well under the cap | Important |
| High-cardinality values in tag *values* | Fine |
| No data encoded in measurement names | Recommended |
| Related fields grouped per table | Recommended |
| Downsampled tables planned | Recommended |

### Key Takeaways

- In v3, schema design shifts from **cardinality control** to **narrow schemas, unique names, and consistent types**.
- Put filter/group dimensions in **tags** (high-cardinality values are fine); put measured values in **fields**.
- Avoid **column explosion** — encode variety in tag **values**, not new keys/measurements.
- For legacy TSM, the old rule still holds: **bound series cardinality** by keeping unbounded identifiers out of tags.
