# OpenTSDB
## 25. Migration And Alternatives

OpenTSDB pioneered scalable time series storage, but the landscape in 2026 is crowded. This
topic compares OpenTSDB to modern alternatives, explains when migration makes sense, and
lays out practical migration paths into and out of OpenTSDB.

### OpenTSDB's Position In 2026

OpenTSDB is **mature and in maintenance mode**. Yahoo maintained it through 2021; the stable
line is **2.4.x** (with 2.5.0 RCs), and **3.0** has been in long development. It remains a
strong fit where a large **HBase/Hadoop** investment already exists, but it sees few
greenfield deployments because newer systems are easier to operate.

### The Main Alternatives

| System | Storage model | Strengths | Trade-offs |
|--------|---------------|-----------|------------|
| **Prometheus** | Local TSDB, pull-based | De facto standard; great ecosystem; PromQL | Single-node storage; needs remote-write for long-term/HA |
| **VictoriaMetrics** | Custom, columnar | Very efficient; OpenTSDB+Prometheus protocols; clustered | Newer ecosystem than Prometheus |
| **InfluxDB** | TSM / IOx | Easy single binary; Flux/SQL | Clustering historically commercial |
| **TimescaleDB** | PostgreSQL extension | Full SQL, joins, relational | Vertical scaling limits vs. distributed stores |
| **Cortex / Mimir / Thanos** | Object storage + Prometheus | Horizontally scalable Prometheus long-term | Operational complexity |
| **Graphite** | Whisper files | Simple, mature | Limited dimensionality, scaling |

### When To Stay On OpenTSDB

- You already run a healthy, well-tuned HBase cluster.
- You need **multi-million-series, raw-resolution** retention at very high write rates.
- Existing tcollector/Bosun/Grafana pipelines work well.

### When To Migrate Away

- Operating HBase + ZooKeeper + HDFS is too costly for your team.
- You want a single-binary or cloud-managed TSDB.
- You need a richer query language (PromQL, SQL) or native alerting.
- You want lower storage cost per series than OpenTSDB's HBase footprint.

### Migrating INTO OpenTSDB

Because the ingest protocol is simple, getting data in is easy:

- Point any OpenTSDB-compatible agent (Telegraf `outputs.opentsdb`, collectd `write_tsdb`,
  tcollector) at the TSD.
- Bulk-load historical data via batched `/api/put` (with `?details` for verification) or via
  the **`import`** CLI tool which reads files of telnet-format lines:

```bash
tsdb import --config=/etc/opentsdb/opentsdb.conf data_dump.txt
```

Each line in `data_dump.txt`:

```
sys.cpu.user 1465920000 42.5 host=web01 dc=lga
```

### Migrating OUT Of OpenTSDB

The general approach is **export → transform → import**, plus a **dual-write** window for
zero data loss.

**1. Export historical data.** Query OpenTSDB in time slices and serialize:

```bash
curl 'http://tsd:4242/api/query?start=2024/01/01-00:00:00\
&end=2024/01/02-00:00:00&m=none:sys.cpu.user&arrays=true' > slice.json
```

Iterate over metrics and time windows; `m=none` avoids cross-series aggregation so raw
per-series points are returned.

**2. Transform** the OpenTSDB JSON into the target's ingest format (Prometheus remote-write,
InfluxDB line protocol, VictoriaMetrics import, etc.). Map metric+tags to the target's
labels.

**3. Dual-write** during cutover: configure collectors to send to **both** OpenTSDB and the
new system so no live data is missed while history backfills.

**4. Backfill** the historical export into the new system, then validate query parity before
decommissioning OpenTSDB.

### The VictoriaMetrics Shortcut

VictoriaMetrics accepts the **OpenTSDB telnet and HTTP `/api/put` protocols natively**, so
you can:

- Repoint existing OpenTSDB writers at VictoriaMetrics with no agent changes.
- Use VictoriaMetrics' OpenTSDB-import tooling to pull historical data directly from an
  OpenTSDB cluster.

This makes VM one of the lowest-friction migration targets.

### Data Model Mapping Gotchas

- OpenTSDB **tags** map to Prometheus/VM **labels** and Influx **tags** — mostly 1:1.
- OpenTSDB requires **≥1 tag**; some systems allow zero labels.
- OpenTSDB's 16M-per-type UID limit has no analog elsewhere — high-cardinality data may
  behave differently after migration.
- Rate/counter semantics differ (OpenTSDB computes rates at query time; PromQL uses
  `rate()`/`irate()`).

### Key Takeaways

- OpenTSDB is **maintenance-mode**; alternatives include Prometheus, **VictoriaMetrics**,
  InfluxDB, TimescaleDB, and Mimir/Thanos.
- **Stay** if HBase is already in place and you need huge raw retention; **migrate** to
  reduce ops burden or gain richer queries.
- Migrate in via agents or the **`import`** CLI; migrate out via **export → transform →
  dual-write → backfill**.
- **VictoriaMetrics** speaks the OpenTSDB protocol natively, making it the easiest target.

### References

- import CLI: https://opentsdb.net/docs/build/html/user_guide/cli/import.html
- VictoriaMetrics OpenTSDB: https://docs.victoriametrics.com/victoriametrics/integrations/opentsdb/
