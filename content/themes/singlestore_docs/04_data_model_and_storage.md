# SingleStore
## 4. Data Model and Storage: Rowstore, Columnstore, Universal Storage

SingleStore offers two physical storage engines under one SQL surface. Choosing correctly is the single most impactful schema decision you'll make. This chapter covers the **rowstore**, the **columnstore**, and how the columnstore evolved into **Universal Storage**.

### Rowstore (In-Memory)

A **rowstore** table keeps the entirety of its data **in RAM**, stored row-by-row with lock-free skip-list / hash indexes. It is durable: writes go to a transaction log on disk, and periodic snapshots persist the in-memory image, so data survives restarts.

```sql
CREATE ROWSTORE TABLE sessions (
    session_id  BIGINT,
    user_id     BIGINT,
    started_at  DATETIME(6),
    last_seen   DATETIME(6),
    PRIMARY KEY (session_id),
    SHARD KEY (session_id),
    KEY (user_id) USING HASH
);
```

**Strengths**: millisecond point reads/writes, very high concurrency, excellent for hot operational data, queues, and frequently-updated state.

**Costs**: RAM is expensive, so rowstore is bounded by memory. Large datasets in rowstore are costly; `maximum_table_memory` caps it.

Use rowstore for small-to-medium hot tables with heavy single-row update/delete rates.

### Columnstore (Disk-Based)

A **columnstore** table stores data column-by-column on disk in compressed **segments**. Each segment holds many rows (default ~1,024,000, internally organized in 4096-row blocks). Storing like values together yields **10:1 to 100:1 compression** and extremely fast analytical scans.

```sql
CREATE TABLE events (
    event_id    BIGINT,
    user_id     BIGINT,
    event_type  VARCHAR(40),
    event_ts    DATETIME(6),
    payload     JSON,
    SHARD KEY (user_id),
    SORT KEY (event_ts)        -- defines segment ordering
);
```

The **SORT KEY** orders rows within each partition into segments. Each segment stores **min/max metadata per column**, enabling **segment elimination**: at query time, segments whose min/max can't match a filter are skipped entirely without being read.

```sql
-- Only segments whose event_ts range overlaps Jan 2026 are scanned
SELECT COUNT(*) FROM events
WHERE event_ts >= '2026-01-01' AND event_ts < '2026-02-01';
```

### Universal Storage

Historically columnstores were analytics-only; updates and seeks were slow. **Universal Storage** is the evolution of the columnstore that adds transactional capabilities so a single columnstore table can serve OLTP *and* OLAP. Its key enhancements:

1. **Hash indexes on columnstore** — secondary hash indexes (optionally **UNIQUE**) for fast point lookups without scanning segments.
2. **Subsegment access** — read a single row from a segment without decompressing the whole segment.
3. **Row-level locking** — concurrent writers no longer block on segment-level locks.
4. **Upserts** — efficient `INSERT ... ON DUPLICATE KEY UPDATE` and `REPLACE`.
5. **Fast seeks via the sort key + hash indexes**.

```sql
CREATE TABLE products (
    sku         VARCHAR(40),
    name        VARCHAR(200),
    price       DECIMAL(10,2),
    updated_at  DATETIME(6),
    SHARD KEY (sku),
    SORT KEY (sku),
    UNIQUE KEY (sku) USING HASH      -- hash index enables unique + fast seek
);

-- Upsert works on a columnstore (Universal Storage) table
INSERT INTO products (sku, name, price, updated_at)
VALUES ('ABC-1', 'Widget', 9.99, NOW(6))
ON DUPLICATE KEY UPDATE price = VALUES(price), updated_at = VALUES(updated_at);
```

Because of Universal Storage, **columnstore is the default table type** (since v7.3). For most workloads, start with columnstore and only fall back to rowstore for the hottest, smallest, most update-heavy tables.

### Choosing the Right Engine

| Criterion | Rowstore | Columnstore / Universal Storage |
|-----------|----------|---------------------------------|
| Data location | RAM | Disk (+ object storage) |
| Compression | None (sized in RAM) | 10:1–100:1 |
| Best for | Hot OLTP, queues, small dims | Analytics, large tables, mixed HTAP |
| Point lookups | Excellent | Good (with hash index) |
| Large scans/aggregations | OK | Excellent (vectorized + segment elimination) |
| High update/delete rate | Best | Good |
| Cost per GB | High | Low |

### Data Types Worth Knowing

```sql
CREATE TABLE catalog (
    id        BIGINT,
    name      TEXT,
    attrs     JSON,                 -- native JSON with multi-value hash index
    embedding VECTOR(1536, F32),    -- native vector type for AI
    created   TIMESTAMP(6),
    SHARD KEY (id),
    SORT KEY (id)
);

-- Multi-value hash index: ~100x faster analytics over JSON arrays
ALTER TABLE catalog ADD INDEX idx_tags ((attrs::$tags)) USING HASH;
```

SingleStore supports the full MySQL type set plus `JSON`, `VECTOR`, `GEOGRAPHY`/`GEOGRAPHYPOINT` (spatial), and `BSON`.

### Converting Between Engines

You cannot toggle storage type in place; you recreate and migrate:

```sql
CREATE TABLE events_rs (
    event_id BIGINT, user_id BIGINT, event_ts DATETIME(6),
    PRIMARY KEY (event_id), SHARD KEY (event_id)
);  -- explicit rowstore via PRIMARY KEY w/o sort key in a rowstore db context

INSERT INTO events_cs SELECT * FROM events_rs;   -- migrate into columnstore
```

### Key Takeaways

- **Rowstore** = in-memory, row-oriented, best for hot, high-update OLTP; bounded by RAM.
- **Columnstore** = disk-based, column-oriented, highly compressed, fast analytical scans via **segment elimination** on the **sort key**.
- **Universal Storage** upgrades the columnstore with hash indexes, subsegment access, row-level locking, and upserts — so one columnstore table can do OLTP + OLAP.
- **Columnstore is the default**; reach for rowstore only for the smallest, hottest, most update-heavy tables.
- The **sort key** drives scan performance; the **shard key** drives distribution — they are independent and chosen for different reasons.
