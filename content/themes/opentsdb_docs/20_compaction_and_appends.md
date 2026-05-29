# OpenTSDB
## 20. Compaction And Appends

OpenTSDB writes each data point as its own HBase column, which is efficient to write but
wasteful to store and read. **Compaction** and **appends** are the two mechanisms that
collapse an hour's many small columns into one compact column — improving storage density
and query speed. Understanding the trade-off between them is central to write-path tuning.

### The Problem: Many Tiny Columns

Recall the schema: one HBase row holds one hour of one series, and each data point is a
separate column keyed by its offset within the hour. A series sampled every 10 seconds
produces **360 columns per row per hour**. Each column carries HBase overhead (key, version,
type bytes), so storage and scan cost balloon.

### Solution 1: TSD Compaction

When **`tsd.storage.enable_compaction = true`**, the TSD rewrites a row after its base hour
has passed (or when a query reads the row), squashing all the individual columns into a
**single compacted column** whose value concatenates every offset+value pair.

```properties
tsd.storage.enable_compaction = true
```

Effects:

- **Storage:** drastically reduced per-cell overhead.
- **Reads:** one column read instead of hundreds — faster scans.
- **Writes:** a background read-modify-write per row after the hour, adding HBase load and
  network traffic at compaction time.

Compaction is triggered lazily — by the passage of the hour or by a query touching the row —
so freshly written rows remain uncompacted briefly.

### Solution 2: Appends

When **`tsd.storage.enable_appends = true`**, the TSD instead writes **all data points for an
hour into a single column from the start**, appending each new point into that one column as
it arrives:

```properties
tsd.storage.enable_appends = true
tsd.storage.enable_compaction = false   # appends replace compaction
```

Effects:

- **No separate TSD compaction pass needed** — the row is already "compacted."
- **Reduced query-time network traffic** — one column to read.
- **Write cost:** each append is an HBase read-modify-write on that column, which can be
  heavier per point than a plain put, depending on HBase version and configuration.

### Compaction Vs. Appends: Choosing

| Aspect | Compaction | Appends |
|--------|-----------|---------|
| When columns are merged | After the hour / on read | Continuously, at write |
| Separate compaction pass | Yes (background RMW) | No |
| Per-write cost | Low (plain puts) | Higher (RMW per append) |
| Read cost | Low after compaction | Low always |
| Best for | Write-heavy, read-light | Read-heavy, moderate writes |

A rough rule: if you write far more than you read and want minimal per-write cost, use
**compaction**; if you read often and want rows always compact without background passes,
consider **appends**. Never enable both.

### What Compacted Data Looks Like

Before compaction, a row's columns:

```
t:[off=0]  -> 41
t:[off=10] -> 42
t:[off=20] -> 42
... (360 columns)
```

After compaction (or with appends):

```
t:[compacted] -> [off0,val0][off10,val10][off20,val20]...   (one column)
```

OpenTSDB reads both forms transparently, so old and new data coexist.

### Operational Considerations

- **Compaction load spikes:** Because compaction runs as the hour rolls over, a synchronized
  fleet can produce hourly HBase write spikes. Salting and a healthy cluster absorb this.
- **Mixed mode migration:** Switching modes is safe going forward — old rows stay in their
  prior form and are read correctly.
- **Interaction with HBase compaction:** TSD compaction reduces columns within rows; HBase
  compaction merges HFiles. Both run; size memstore/compaction settings to handle the
  combined write amplification.

### Monitoring Compaction

`/api/stats` exposes compaction counters:

```bash
curl http://tsd:4242/api/stats | grep compaction
```

Watch the count of rows compacted and any compaction errors; a growing backlog signals the
TSD or HBase is under-provisioned.

### Key Takeaways

- Each point is a separate column; **compaction** or **appends** collapse them into one.
- **Compaction** merges columns after the hour (cheap writes, background RMW).
- **Appends** write into one column continuously (no compaction pass, heavier per-write).
- Enable **exactly one** mode; choose based on your read/write ratio and watch
  `/api/stats`.

### References

- Writing data / compaction: https://opentsdb.net/docs/build/html/user_guide/writing/index.html
- What's new (appends): https://opentsdb.net/docs/build/html/new.html
