# OpenTSDB
## 6. UID Assignment And Management

To keep storage compact, OpenTSDB never writes raw metric/tag strings into the data table.
Instead, every distinct **metric**, **tag key**, and **tag value** is mapped to a small
binary **UID** (Unique IDentifier). Understanding UIDs is essential for capacity planning
and avoiding the dreaded UID exhaustion.

### Why UIDs Exist

A string like `sys.cpu.user` repeated across billions of rows would waste enormous space.
By assigning it a **3-byte UID** once, OpenTSDB stores only those 3 bytes per row. UIDs
also make row keys fixed-width, which keeps HBase scans fast and predictable.

### The Three UID Types

| Type | Maps | Example |
|------|------|---------|
| **metric** | metric name → UID | `sys.cpu.user` → `0x000001` |
| **tagk** | tag key → UID | `host` → `0x000001` |
| **tagv** | tag value → UID | `web01` → `0x000005` |

Each type has its **own independent UID space** — metric UID `0x000001` and tagk UID
`0x000001` are unrelated.

### UID Width And The 16-Million Limit

By default UIDs are **3 bytes** wide, giving **16,777,215** possible values **per type**.
That is 16M metrics, 16M tag keys, and 16M tag values. For most deployments this is plenty,
but exceeding it is catastrophic — you cannot widen UIDs on a live dataset without a full
migration. Plan tag-value cardinality accordingly.

You can change the width at **table-creation time** via environment variables
(`UID_WIDTH` / per-type widths), but **never** change it after data exists.

### How UIDs Are Assigned

When a data point arrives, the TSD:

1. Looks up each name in its in-memory **UID cache**.
2. On a cache miss, reads the `tsdb-uid` table.
3. On a table miss, **assigns a new UID** by atomically incrementing a counter row in
   `tsdb-uid`, then writes both forward (`name→id`) and reverse (`id→name`) mappings.

**tagk and tagv UIDs are auto-assigned by default.** Metric UIDs are auto-assigned **only
if** `tsd.core.auto_create_metrics = true`; otherwise unknown metrics are rejected.

### TSUIDs

The **TSUID** is the identifier for an entire **time series**: the concatenation of the
metric UID and the sorted `tagk+tagv` UID pairs. For `sys.cpu.user host=web01`:

```
[metric UID][tagk(host) UID][tagv(web01) UID]
000001       000001           000005
TSUID = 000001000001000005
```

TSUIDs are used in metadata, the tree, and certain API calls.

### Managing UIDs With The CLI

The `uid` CLI tool inspects and manipulates mappings:

```bash
# Look up the UID(s) for a name
tsdb uid metrics sys.cpu.user
tsdb uid tagk host
tsdb uid tagv web01

# Reverse: name for a UID
tsdb uid lookup 000001

# Pre-assign / create a metric explicitly
tsdb mkmetric sys.cpu.user sys.cpu.system

# Assign a new tagk or tagv
tsdb uid assign tagk rack
tsdb uid assign tagv lga,sjc,fra

# Rename (e.g., fix a typo) - keeps the same UID
tsdb uid rename metrics sys.cpu.usr sys.cpu.user

# Delete a UID mapping (2.2+; data orphaned, use with care)
tsdb uid delete tagv old_value
```

### Pre-Assignment

If you have a designed naming schema, **pre-assign** UIDs for known metrics, tag keys, and
common tag values. This avoids assignment latency and contention during traffic spikes and
gives deterministic UIDs. Use `mkmetric`, `uid assign`, or the HTTP API.

### The HTTP UID API

```bash
# Assign in bulk
curl -X POST http://tsd:4242/api/uid/assign -d '{
  "metric": ["sys.cpu.user","sys.cpu.system"],
  "tagk":   ["host","dc"],
  "tagv":   ["web01","lga"]
}'
```

The response reports each assigned UID or notes ones that already existed.

### UID Contention

Because assignment increments a shared counter row in HBase, a flood of **new** names from
many TSDs at once causes contention on that row. Mitigations: pre-assign, keep tag values
bounded, and use `tsd.uid.random` (random UID assignment, 2.2+) to spread writes when high
new-name churn is unavoidable.

### Monitoring UID Usage

```bash
curl http://tsd:4242/api/stats | grep uid
```

Watch the assigned-vs-available counts so you can react long before approaching 16M.

### Key Takeaways

- Every metric/tagk/tagv gets a **3-byte UID** (max ~16.7M per type) — plan cardinality.
- **TSUID** = metric UID + sorted tag UID pairs; identifies a full series.
- Use `uid` / `mkmetric` / `/api/uid/assign` to inspect, pre-assign, rename, or delete.
- Pre-assignment and bounded tag values prevent assignment **contention** and exhaustion.

### References

- UIDs and TSUIDs: https://opentsdb.net/docs/build/html/user_guide/uids.html
- uid CLI: https://opentsdb.net/docs/build/html/user_guide/cli/uid.html
