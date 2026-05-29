# Greenplum
## 5. Storage: Heap vs Append-Optimized, Row vs Column

Greenplum offers **polymorphic storage**: you choose, per table (and even per partition), the storage model, orientation, and compression that best fit the access pattern. The right choice can shrink a 60 GB table to under 1 GB and turn a full scan into a column-only read. This chapter covers heap vs append-optimized storage, row vs column orientation, and compression.

### The Two Storage Models

| Model | Orientation | Updates/Deletes | Best for |
|-------|-------------|------------------|----------|
| **Heap** (default) | Row only | Frequent UPDATE/DELETE, OLTP-style | Small dimension tables, tables that change row-by-row |
| **Append-Optimized (AO)** | Row or Column | Bulk load + read-mostly | Large fact tables loaded in batches |

**Heap** tables are standard PostgreSQL row storage with MVCC visibility info per row — about **20 extra bytes per row**. They handle arbitrary updates and deletes well.

**Append-optimized (AO)** tables drop per-row visibility overhead and are optimized for **bulk loading and read-heavy analytics**. They support `INSERT` and `COPY` efficiently; `UPDATE`/`DELETE` are allowed but less efficient and create logical deletes. AO is the only model that supports **column orientation** and rich compression.

### Choosing the Storage Model

```sql
-- Heap (default) — good for a small, frequently updated dimension
CREATE TABLE dim_product (product_id int, name text, price numeric)
DISTRIBUTED BY (product_id);

-- Append-optimized, ROW orientation
CREATE TABLE fact_orders (
    order_id bigint, order_date date, customer_id int, amount numeric
)
WITH (appendoptimized=true, orientation=row)
DISTRIBUTED BY (customer_id);

-- Append-optimized, COLUMN orientation (columnar)
CREATE TABLE fact_events (
    event_id bigint, event_ts timestamptz, user_id int, kind text, value numeric
)
WITH (appendoptimized=true, orientation=column)
DISTRIBUTED BY (user_id);
```

> In Greenplum 7 the table option is `appendoptimized=true`. The older alias `appendonly=true` is still accepted for compatibility.

### Row vs Column Orientation

Both orientations require append-optimized storage. The difference is on disk:

- **Row-oriented (AO row):** all columns of a row stored together. Good when queries read **most columns** of selected rows, or do many narrow inserts.
- **Column-oriented (columnar):** each column stored in its own segment file. Good when queries read **few columns of many rows** (typical aggregation), because only the needed columns are scanned — and same-type values compress extremely well.

```text
Row-oriented page:        [id|ts|user|kind|val][id|ts|user|kind|val]...
Column-oriented files:    id:   [id id id id ...]
                          ts:   [ts ts ts ts ...]
                          val:  [val val val val ...]   <- scan only this for SUM(val)
```

**Rule of thumb:** narrow analytical scans over wide tables → **column**. Frequent access to whole rows or many columns → **row** (or heap if updated often).

### Compression

AO tables support **table-level** and, for columnar tables, **column-level** compression. Reported real-world results are dramatic: a 61 GB heap table compressed to ~3.2 GB as AO row+zlib, and to ~706 MB as columnar+zlib.

| Algorithm | Notes |
|-----------|-------|
| **zstd** | Excellent ratio + speed; common default choice in modern Greenplum |
| **zlib** | Good ratio; levels 1–9 |
| **RLE_TYPE** | Run-length encoding; columnar only; superb on low-cardinality/sorted columns |
| **none** | No compression |

```sql
-- Table-level zstd compression on a columnar fact table
CREATE TABLE fact_events_c (
    event_id bigint, event_ts timestamptz, user_id int, kind text, value numeric
)
WITH (appendoptimized=true, orientation=column,
      compresstype=zstd, compresslevel=5)
DISTRIBUTED BY (user_id);
```

### Per-Column Compression and Encoding

Columnar tables let you tune compression **per column** with `ENCODING`, and set defaults with `DEFAULT COLUMN ENCODING`.

```sql
CREATE TABLE metrics (
    ts          timestamptz ENCODING (compresstype=zstd, compresslevel=3),
    sensor_id   int         ENCODING (compresstype=rle_type),  -- sorted/low-card
    status      text        ENCODING (compresstype=rle_type),
    reading     numeric     ENCODING (compresstype=zstd, compresslevel=9, blocksize=65536)
)
WITH (appendoptimized=true, orientation=column)
DISTRIBUTED BY (sensor_id);
```

### Block Size and Other AO Options

```sql
CREATE TABLE big_ao (a int, b text)
WITH (
  appendoptimized=true,
  orientation=column,
  compresstype=zstd,
  compresslevel=5,
  blocksize=2097152,   -- larger blocks can improve scan throughput (default 32 KB)
  checksum=true        -- detect on-disk corruption
)
DISTRIBUTED BY (a);
```

### Combining With Partitioning

Storage settings can vary **per partition** — common pattern: keep recent "hot" partitions as heap or AO row for updates, and compress old "cold" partitions as columnar.

```sql
CREATE TABLE sales (id bigint, sale_date date, amount numeric)
DISTRIBUTED BY (id)
PARTITION BY RANGE (sale_date)
( PARTITION p2026q1 START ('2026-01-01') END ('2026-04-01')
    WITH (appendoptimized=true, orientation=column, compresstype=zstd),
  PARTITION p2026q2 START ('2026-04-01') END ('2026-07-01')
    WITH (appendoptimized=true, orientation=row) );
```

### Inspecting Storage and Compression

```sql
-- gp_toolkit views report compression ratio and AO stats
SELECT * FROM gp_toolkit.gp_param_setting('block_size');

-- Compression ratio for an AO table
SELECT get_ao_compression_ratio('fact_events_c');

-- Logical vs on-disk size
SELECT pg_size_pretty(pg_total_relation_size('fact_events_c')) AS on_disk;
```

### Maintenance Notes for AO Tables

- AO `UPDATE`/`DELETE` mark rows as logically deleted; periodically run **`VACUUM`** to compact and reclaim space.
- AO tables are not subject to traditional MVCC bloat the same way heaps are, but heavy updates still warrant `VACUUM`.

```sql
VACUUM fact_orders;            -- compact AO segment files
ANALYZE fact_orders;           -- refresh planner statistics after big loads
```

### Decision Cheat Sheet

| Access pattern | Recommended storage |
|----------------|---------------------|
| Small, frequently updated | **Heap** (row) |
| Large fact, batch-loaded, wide-row reads | **AO row** + zstd |
| Large fact, aggregation over few columns | **AO column** + zstd / rle_type |
| Cold historical partitions | **AO column** + high compression |

### Key Takeaways

- **Heap** (default, row, full MVCC) suits small, frequently **updated** tables; **append-optimized** suits large, **batch-loaded, read-mostly** facts.
- Only **AO** tables can be **column-oriented**; choose **column** for aggregations over few columns of many rows, **row** for whole-row access.
- Compression (**zstd**, **zlib**, **RLE_TYPE**) can cut storage by 10–80x; columnar tables support **per-column `ENCODING`**.
- Storage settings can vary **per partition** — keep hot data writable, compress cold data heavily.
- Run **`VACUUM`** to compact AO tables after updates/deletes and **`ANALYZE`** after large loads to keep the optimizer accurate.
