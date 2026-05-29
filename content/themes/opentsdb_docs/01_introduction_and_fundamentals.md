# OpenTSDB
## 1. Introduction And Fundamentals

OpenTSDB (the **Open Time Series Database**) is a distributed, scalable time series
database written in Java that runs on top of **Apache HBase** (and, optionally, Google
Cloud Bigtable). It was created to address a single hard problem: storing and serving
**billions to trillions of monitoring data points** with second-level (or millisecond)
resolution, indefinitely, without downsampling away the original fidelity.

### What Is A Time Series Database?

A **time series** is a sequence of `(timestamp, value)` observations for a single,
uniquely identified source — for example, the CPU usage of host `web01` in datacenter
`lga`. A **time series database (TSDB)** is optimized for:

- **High write throughput** — millions of small append-style writes per second.
- **Time-ranged reads** — "give me all points between T1 and T2."
- **Aggregation across many series** — "average CPU across 5,000 hosts."
- **Long retention** of compact numeric data.

General-purpose relational databases struggle here because every data point is tiny but
there are astronomically many of them, and queries almost always slice by time.

### Where OpenTSDB Fits

OpenTSDB pairs a stateless query/ingest daemon called the **TSD** with HBase's
horizontally scalable, sorted, column-oriented storage. The design philosophy is:

- **Never aggregate at write time** — store every raw point so you can re-query the past
  at full resolution.
- **Scale horizontally** — add HBase RegionServers and TSDs to grow.
- **Stay stateless at the edge** — TSDs hold no durable state, so any TSD can serve any
  request.

### Core Concepts At A Glance

| Term | Meaning |
|------|---------|
| **Metric** | The name of what you measure, e.g. `sys.cpu.user`. |
| **Tag** | A key/value pair that disambiguates a metric, e.g. `host=web01`. |
| **tagk / tagv** | A tag key (`host`) and a tag value (`web01`). |
| **Time series** | A unique metric + full set of tags. |
| **Data point** | A single `(metric, timestamp, value, tags)` tuple. |
| **UID** | A compact 3-byte binary identifier assigned to each metric/tagk/tagv. |
| **TSD** | The Time Series Daemon — the server process. |
| **HBase** | The underlying storage engine. |

### A First Data Point

Sending a point is intentionally trivial. Over the telnet protocol:

```
put sys.cpu.user 1465920000 42.5 host=web01 dc=lga
```

Over HTTP:

```bash
curl -X POST http://tsd:4242/api/put -H 'Content-Type: application/json' -d '{
  "metric": "sys.cpu.user",
  "timestamp": 1465920000,
  "value": 42.5,
  "tags": { "host": "web01", "dc": "lga" }
}'
```

Querying it back:

```bash
curl 'http://tsd:4242/api/query?start=1h-ago&m=avg:sys.cpu.user{host=web01}'
```

### Why Tags Matter

Instead of encoding everything into the metric name
(`sys.cpu.user.web01.lga`), OpenTSDB keeps the metric **broad** (`sys.cpu.user`) and uses
**tags** to slice it. This lets you ask cross-cutting questions cheaply: average across all
hosts, sum across a datacenter, group by rack. This dimensional model is the single most
important idea to internalize.

### Project Status (2026)

OpenTSDB is **mature and in maintenance mode**. The stable line is the **2.4.x** series
(2.4.1 released in 2021, with 2.5.0 release candidates available). **3.0** has been in
long-running development, introducing a redesigned query pipeline and pluggable storage,
but most production deployments run 2.4.x. Since the explosion of newer TSDBs
(VictoriaMetrics, Prometheus, TimescaleDB, InfluxDB), OpenTSDB sees fewer greenfield
deployments, but it remains in heavy use where massive HBase clusters already exist.

### When To Choose OpenTSDB

- You already operate a **Hadoop/HBase** cluster and want to reuse it.
- You need to retain **raw, high-cardinality** metrics for years.
- You require **horizontal write scaling** beyond what a single node can do.

### When To Look Elsewhere

- You want a self-contained, single-binary TSDB (consider VictoriaMetrics/Prometheus).
- You need a rich query language with joins and ad-hoc analytics.
- You lack the operational appetite for running HBase + ZooKeeper.

### Key Takeaways

- OpenTSDB = stateless **TSD** daemons + **HBase** storage.
- The data model is **metric + tags**, stored at full resolution forever.
- It scales horizontally and is battle-tested at trillion-point scale.
- It is mature/maintenance-mode; choose it when HBase is already part of your stack.

### References

- OpenTSDB overview: https://opentsdb.net/overview.html
- OpenTSDB docs (2.4): https://opentsdb.net/docs/build/html/index.html
