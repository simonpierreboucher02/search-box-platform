# OpenTSDB
## 26. Troubleshooting

Most OpenTSDB problems fall into a handful of categories: ingestion failures, slow or empty
queries, UID issues, and HBase-side trouble. This topic is a practical, symptom-driven
diagnostic guide.

### First-Line Diagnostics

```bash
# Is the TSD alive and which version?
curl http://tsd:4242/api/version

# What config is it actually running?
curl http://tsd:4242/api/config

# Internal health and counters
curl http://tsd:4242/api/stats

# Is HBase up and are the tables present?
echo "status" | hbase shell
echo "list"   | hbase shell
```

### Symptom: Writes Are Rejected

```
put: unknown metric: app.requests
```

Cause: `tsd.core.auto_create_metrics = false` and the metric has no UID.
Fix: pre-assign the metric or enable auto-create (carefully):

```bash
tsdb mkmetric app.requests
```

Other write rejections:

| Error | Cause | Fix |
|-------|-------|-----|
| `Invalid metric name` | Illegal characters | Use only `a-z A-Z 0-9 - _ . /`. |
| `No tags` | Point has zero tags | Every point needs ≥1 tag. |
| `Too many tags` | Exceeds `tsd.storage.max_tags` (default 8) | Reduce tags or raise limit. |
| `Unable to parse value` | Non-numeric value | Send a number. |

Use `POST /api/put?details` to get the exact per-point reason instead of silent telnet
failures.

### Symptom: Data Written But Query Returns Empty

Checklist:

1. **Time range** — is `start`/`end` actually covering the data? Try `start=1y-ago`.
2. **Exact tags** — querying `{host=web01}` only matches series that have *exactly* that tag
   set unless you use filters; a typo or missing tag yields nothing.
3. **Aggregator vs. grouping** — `m=sum:metric` collapses all series; verify you expect one
   combined line.
4. **Clock skew** — if the writer's clock is wrong, points land at the wrong time. Check NTP.
5. **Confirm storage** — query raw with `m=none:metric` and a wide range to see if *any*
   points exist.

```bash
curl 'http://tsd:4242/api/query?start=1y-ago&m=none:app.requests&show_query=true'
```

### Symptom: Queries Are Slow

Likely causes and fixes:

- **High cardinality scan** — the query matches millions of series. Add precise filters and
  `explicitTags`.
- **Unbounded range** — bound `start`/`end`.
- **No downsampling** over wide ranges — add a downsampler; consider rollups.
- **HBase latency** — check `tsd.hbase.latency_99pct`; the problem may be storage-side.

### Symptom: UID Exhaustion Warnings

```
No more available UIDs for kind ...
```

Cause: you've assigned ~16.7M UIDs of a type (usually tag values from unbounded cardinality).
This is severe — you cannot widen UIDs on live data.
Mitigations:

- Stop creating unbounded tag values immediately (fix the producer schema).
- Delete unused mappings (`tsdb uid delete tagv ...`).
- In the worst case, migrate to a freshly created table with wider UIDs.

Prevent it: monitor `tsd.uid.ids-available` and alert at 80% used.

### Symptom: Counter Rates Spike Or Go Negative

Cause: a counter reset/wrap with no rate options.
Fix: use rate options:

```
m=sum:rate{counter,,1000}:net.bytes.in
```

### Symptom: TSD Won't Start

| Log line | Cause | Fix |
|----------|-------|-----|
| `TableNotFoundException: tsdb` | Tables not created | Run `create_table.sh`. |
| `Cannot connect to ZooKeeper` | Wrong `zk_quorum` / ZK down | Fix quorum; check ZK health. |
| `OutOfMemoryError` | Heap too small / huge query | Raise `-Xmx`; set query limits. |
| `Address already in use` | Port 4242 taken | Free the port or change it. |

### Symptom: HBase Hotspot / Uneven Load

One RegionServer is hot while others idle.
Cause: no salting and/or single-region table.
Fix: enable salting (going forward) and **pre-split** the table; rebalance regions.

### Symptom: Hourly Write Spikes

Cause: synchronized TSD compactions at the top of each hour.
Fix: ensure salting spreads the load; verify HBase memstore/compaction headroom; consider
appends mode.

### Useful Read-Back Tools

```bash
# Scan a raw row in HBase (advanced)
echo "scan 'tsdb', {LIMIT => 5}" | hbase shell

# Dump UID mappings
tsdb uid metrics app.requests
tsdb uid grep host                # search tag keys

# Verify a series end-to-end
tsdb scan --config=/etc/opentsdb/opentsdb.conf 1h-ago sum app.requests
```

### General Methodology

1. Reproduce with the **simplest** possible query/put.
2. Use `?details` / `show_query` to see what the TSD actually did.
3. Check `/api/stats` to localize the layer (TSD vs. HBase).
4. Inspect TSD and RegionServer logs for the first error, not the cascade.

### Key Takeaways

- Start with `/api/version`, `/api/config`, `/api/stats`, and `hbase shell list`.
- **Empty queries** usually mean wrong time range, exact-tag mismatch, or clock skew — verify
  with `m=none` and a wide range.
- **Slow queries** = cardinality/range; fix with filters, `explicitTags`, downsampling,
  rollups.
- **UID exhaustion** is severe — monitor and prevent via bounded cardinality.

### References

- Troubleshooting: https://opentsdb.net/docs/build/html/user_guide/troubleshooting.html
