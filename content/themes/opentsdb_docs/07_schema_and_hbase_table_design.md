# OpenTSDB
## 7. Schema And HBase Table Design

OpenTSDB's performance comes from a carefully engineered HBase **row-key and column
layout**. Knowing exactly how points are encoded into `tsdb` and how names map in
`tsdb-uid` demystifies query speed, compaction, and salting.

### The Tables

| Table | Column Family | Holds |
|-------|---------------|-------|
| `tsdb` | `t` | Time series data points. |
| `tsdb-uid` | `id`, `name` | name→UID and UID→name mappings. |
| `tsdb-meta` | `name` | Optional per-series/UID metadata. |
| `tsdb-tree` | `t` | Optional hierarchical browsing trees. |

### The `tsdb` Row Key

Each row in `tsdb` holds **one hour** of data for **one time series**. The row key is:

```
[salt?][metric UID][base timestamp][tagk1 UID][tagv1 UID][tagk2 UID][tagv2 UID]...
  0-N      3 bytes      4 bytes        3          3          3          3
```

- **salt** — optional leading byte(s) (see below) to spread writes.
- **metric UID** — 3 bytes.
- **base timestamp** — Unix epoch **rounded down to the hour**, 4 bytes.
- **tag pairs** — each tag contributes a 3-byte tagk UID + 3-byte tagv UID, sorted by tagk
  UID for canonical ordering.

Because metric UID leads the key (after salt), all data for one metric is **contiguous**,
and within it data is time-ordered by the base hour — ideal for time-range scans.

### The `tsdb` Column Qualifier

Within an hourly row, each data point is a **column**. The qualifier encodes the **offset
in seconds (or ms) from the base hour** plus flags for value type and length:

```
2-byte qualifier (seconds resolution):
  12 bits  -> offset within the hour (0..3599)
   4 bits  -> flags: value length & integer/float
```

Millisecond points use a 4-byte qualifier with a leading flag bit. The cell value is the
encoded number. So a row for hour H of series S looks like:

```
RowKey: [m=cpu][base=H][host=web01]
  t:[off=0]   -> 41
  t:[off=10]  -> 42
  t:[off=20]  -> 42
  ...
```

### Compaction Of A Row

After the hour passes, the TSD can **compact** the many small columns into one wide column
containing all offsets+values concatenated. This shrinks per-cell overhead and speeds
scans. (Covered in depth in the compaction topic.)

### Salting To Avoid Hot Regions

Without salting, all points for a popular metric write to adjacent row keys, hammering one
RegionServer. **Salting** prepends hash-derived byte(s) so writes for a metric spread
across buckets/regions:

```properties
tsd.storage.salt.width   = 1     # number of salt bytes
tsd.storage.salt.buckets = 20    # number of buckets
```

The TSD hashes the metric+tags into one of `buckets` and writes that bucket id into the
salt prefix. **Salting must be decided up front and kept identical across all TSDs forever**
— changing it makes existing data unreadable.

### The `tsdb-uid` Table

Bidirectional mappings live here:

```
Row "sys.cpu.user"  -> name:metrics column -> UID 000001   (forward)
Row 0x000001        -> id:metrics column   -> "sys.cpu.user" (reverse)
```

A special counter row holds the next available UID per type, incremented atomically on
assignment.

### Column Family Tuning

`create_table.sh` sets sensible defaults. Common production overrides on the `tsdb` table's
`t` family:

```
COMPRESSION = SNAPPY        # cut storage 2-4x
BLOOMFILTER = ROW           # speed point lookups
DATA_BLOCK_ENCODING = DIFF  # exploit similar adjacent keys
TTL = <seconds>             # automatic expiry (retention)
```

Example via the HBase shell:

```
hbase> alter 'tsdb', {NAME => 't', COMPRESSION => 'SNAPPY', \
       DATA_BLOCK_ENCODING => 'DIFF', BLOOMFILTER => 'ROW'}
```

### Pre-Splitting Regions

A fresh `tsdb` table is one region — a write bottleneck. **Pre-split** it (especially when
salting) so writes immediately spread across RegionServers from the first point.

### Why This Schema Is Fast

- **Fixed-width keys** → deterministic, sequential scans.
- **Hourly rows** → one seek covers an hour of a series.
- **Sparse columns** → no wasted space for missing samples.
- **Salting + UID prefixing** → balanced write distribution.

### Key Takeaways

- `tsdb` row key = `[salt][metric UID][hour][sorted tag UID pairs]`; columns are
  per-offset values.
- Each row holds **one hour of one series**; compaction collapses columns.
- **Salting** spreads writes but must be fixed permanently and decided before ingest.
- Tune the `t` family (Snappy, DIFF encoding, bloom, TTL) and **pre-split** for prod.

### References

- HBase schema: https://opentsdb.net/docs/build/html/user_guide/backends/hbase.html
- Schema overview: https://opentsdb.net/schema.html
