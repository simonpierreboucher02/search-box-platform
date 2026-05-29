# OpenTSDB
## 28. CLI Tools And Administration

Beyond the HTTP API, OpenTSDB ships a suite of **command-line tools** invoked through the
`tsdb` wrapper. These are the workhorses for administration: creating metrics, managing
UIDs, bulk-importing data, scanning raw points, and operating the storage tables. This topic
is a practical reference.

### The `tsdb` Wrapper

Everything runs as `tsdb <command> [args]`. The wrapper sets the classpath and reads the
config:

```bash
tsdb <command> --config=/etc/opentsdb/opentsdb.conf [options]
```

Run `tsdb` with no arguments to list available commands.

### `tsdb tsd` — Run The Daemon

Starts the Time Series Daemon (covered in the setup topic):

```bash
tsdb tsd --config=/etc/opentsdb/opentsdb.conf --port=4242
```

### `tsdb mkmetric` — Pre-Create Metrics

Assigns metric UIDs ahead of time so ingestion never has to mint them:

```bash
tsdb mkmetric sys.cpu.user sys.cpu.system app.requests app.latency
```

### `tsdb uid` — Manage UIDs

The Swiss-army knife for name↔UID administration:

```bash
tsdb uid metrics app.requests          # show metric UID
tsdb uid tagk host                      # show tag-key UID
tsdb uid tagv web01                     # show tag-value UID
tsdb uid lookup 000001                  # reverse: UID -> name
tsdb uid assign tagk rack               # create a new tag key
tsdb uid assign tagv lga,sjc,fra        # create tag values in bulk
tsdb uid rename metrics old.name new.name   # fix a typo, keep the UID
tsdb uid delete tagv ephemeral_value    # remove an unused mapping (2.2+)
tsdb uid grep host                      # search names
tsdb uid fsck                           # check & repair UID inconsistencies
```

`uid fsck` is valuable for detecting and repairing forward/reverse mapping mismatches in
`tsdb-uid`.

### `tsdb import` — Bulk Load

Loads data from files of telnet-format lines — ideal for backfills and migrations:

```bash
tsdb import --config=/etc/opentsdb/opentsdb.conf dump1.txt dump2.txt
```

File format (one point per line, no `put` prefix):

```
sys.cpu.user 1465920000 42.5 host=web01 dc=lga
sys.cpu.user 1465920010 43.1 host=web01 dc=lga
```

Gzipped files are read transparently. Use large batches for throughput.

### `tsdb scan` — Read Raw Points

Dumps raw data points for a query window directly from HBase — invaluable for verifying what
is actually stored:

```bash
tsdb scan --config=/etc/opentsdb/opentsdb.conf \
  1h-ago sum sys.cpu.user host=web01
```

Output lists each resolved point with metric, timestamp, value, and tags.

### `tsdb fsck` — Check Data Integrity

Scans the `tsdb` data table for inconsistencies (bad rows, duplicate/overlapping data
points) and can repair them:

```bash
tsdb fsck --config=/etc/opentsdb/opentsdb.conf --fix \
  1d-ago now sum sys.cpu.user
```

Run with `--fix` (and optionally `--resolve-duplicates`) to clean up problems uncovered by a
read-only pass.

### `tsdb search` / `tsdb query` — Ad-Hoc Queries

`tsdb query` runs a query from the command line and prints results, mirroring the HTTP
query:

```bash
tsdb query --config=/etc/opentsdb/opentsdb.conf \
  1h-ago sum:1m-avg:sys.cpu.user host=web01
```

### Table Management Scripts

Shipped under `tools/`:

```bash
# Create all four tables (run once at install)
env COMPRESSION=SNAPPY HBASE_HOME=/opt/hbase \
    tools/create_table.sh

# Create rollup tables when rollups are enabled
tools/create_table.sh   # with rollup table names configured
```

### Common Administrative Workflows

**Onboarding a new schema:**

```bash
tsdb mkmetric app.requests app.latency
tsdb uid assign tagk service endpoint
tsdb uid assign tagv api web worker
```

**Investigating "missing" data:**

```bash
tsdb scan 1d-ago none app.requests service=api
```

**Repairing UID drift:**

```bash
tsdb uid fsck --fix
```

**Backfilling history:**

```bash
gzip -dc archive_2024.txt.gz | tsdb import /dev/stdin
```

### Safety Notes

- `uid delete` and `fsck --fix` modify storage — test on non-prod first and ensure backups.
- Bulk `import` can generate huge write load; run during low-traffic windows and watch HBase.
- All tools read the same config; point them at the correct `zk_quorum`.

### Key Takeaways

- The `tsdb` wrapper exposes `tsd`, `mkmetric`, `uid`, `import`, `scan`, `query`, and `fsck`.
- **`mkmetric` + `uid assign`** pre-create your schema; **`uid fsck`** repairs mapping drift.
- **`import`** backfills from telnet-format files; **`scan`** verifies what is truly stored.
- **`fsck`** finds and fixes data inconsistencies — use `--fix` carefully with backups.

### References

- CLI tools: https://opentsdb.net/docs/build/html/user_guide/cli/index.html
- import: https://opentsdb.net/docs/build/html/user_guide/cli/import.html
