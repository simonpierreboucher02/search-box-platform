# InfluxDB
## 13. Indexing and Cardinality Management

### What Is Cardinality?

**Series cardinality** is the number of unique series in a database — each unique combination of measurement + tag set is one series. Historically, this single metric determined whether an InfluxDB instance was healthy or doomed.

```
cpu,host=server01,region=us-east   ← series 1
cpu,host=server02,region=us-east   ← series 2
cpu,host=server01,region=us-west   ← series 3
```

Cardinality grows **multiplicatively** with the number of distinct values per tag: 1,000 hosts × 50 regions × 20 services = 1,000,000 series.

### The Cardinality Problem in TSM (1.x / 2.x)

In the **TSM** engine, the **Time Series Index (TSI)** mapped tags to series and lived partly in memory. Every new series consumed index resources. As a result:

- High-cardinality tags (user IDs, request IDs, UUIDs, timestamps-as-tags) caused **memory exhaustion** and instability.
- The cardinal rule was: **never put unbounded values in tags**.
- Operators monitored `SHOW SERIES CARDINALITY` obsessively.

```sql
-- v1/v2: measure the problem
SHOW SERIES CARDINALITY ON "telegraf"
SHOW TAG VALUES CARDINALITY ON "telegraf" WITH KEY = "host"
```

### The Paradigm Shift in InfluxDB 3

The **InfluxDB 3 columnar engine supports effectively infinite tag value and series cardinality**. Crucially, **tag value cardinality no longer affects overall database performance**. This is one of the most significant practical improvements of v3.

Why: v3 stores tags as **columns**, not as entries in a series index. Adding distinct tag values adds rows/dictionary entries, not index pressure. High-cardinality identifiers that would crash a TSM instance are fine in v3.

### What Still Matters in InfluxDB 3: Column Count and Schema Width

Cardinality is solved, but a new constraint takes precedence: **the number of columns per table**.

- A table has a **maximum number of columns** (tags + fields + time).
- Approaching that limit produces **wide schemas**, which hurt performance and resource use.
- The fix is to avoid encoding unbounded variety as **distinct field/tag keys** (column explosion), even though distinct *values* are fine.

| Concern | TSM (v1/v2) | InfluxDB 3 |
|---------|-------------|------------|
| Many distinct tag **values** | Severe (cardinality blowup) | Fine (unlimited) |
| Many distinct tag/field **keys** (columns) | Costly | Limited (column cap) — avoid |
| High-cardinality identifiers in tags | Avoid | Acceptable |

### What InfluxDB 3 Indexes

InfluxDB 3 (Clustered/Enterprise) **indexes metadata** — **tag keys, field keys, and other schema metadata** — to optimize query planning. It does **not** index individual tag values or field values; instead, **Parquet column statistics** and **time partitioning** drive query pruning.

### Anti-Patterns (Column Explosion)

Avoid designs that create unbounded **keys** (columns):

```
# BAD: each user becomes a distinct field key → column explosion
events user_alice=1,user_bob=1,user_carol=1 ...

# GOOD: user is a tag value (one column), action is the field
events,user=alice action=1i
events,user=bob   action=1i
```

In v3 the "GOOD" form scales to millions of users because tag-value cardinality is free; the "BAD" form fails because it grows columns without bound.

### Measuring and Monitoring

```sql
-- InfluxDB 3: inspect schema width
SHOW COLUMNS FROM home;   -- ensure column count stays well under the cap
```

In v3, focus monitoring on **column count per table**, **ingest throughput**, **query latency**, **object-store usage**, and **compaction lag** — not on series cardinality.

### Practical Guidance

1. **InfluxDB 3:** Put identifiers freely in tag *values*; do not create per-entity *keys*.
2. **Keep schemas narrow:** prefer many rows over many columns.
3. **Legacy TSM:** keep series cardinality bounded; never tag with UUIDs, timestamps, or unbounded IDs.
4. **Migrating to v3:** schemas previously contorted to limit cardinality can often be simplified — promote identifiers back into tags.

### Key Takeaways

- **Cardinality** = unique series; it crippled the TSM engine and dictated v1/v2 schema design.
- **InfluxDB 3 removes the cardinality penalty** — tag value cardinality is effectively unlimited and does not degrade performance.
- The replacement concern is **column count / schema width**; avoid creating unbounded **keys**, not unbounded **values**.
- v3 indexes schema metadata and prunes via time partitioning + Parquet statistics rather than a series index.
