# OpenTSDB
## 5. Data Model: Metrics, Tags, And Time Series

OpenTSDB's data model is small but consequential. Every design decision about cardinality,
query speed, and storage cost flows from how you structure **metrics** and **tags**. This
topic defines each element precisely.

### The Anatomy Of A Data Point

A data point is a tuple:

```
(metric, timestamp, value, { tagk1=tagv1, tagk2=tagv2, ... })
```

For example:

```
sys.cpu.user  1465920000  42.5  host=web01 dc=lga
```

- **metric** — `sys.cpu.user`: what is being measured.
- **timestamp** — `1465920000`: Unix epoch in **seconds** (10 digits) or
  **milliseconds** (13 digits).
- **value** — `42.5`: an integer, float, or scientific notation.
- **tags** — `host=web01 dc=lga`: at least **one** tag is required.

### Metrics

A **metric** is a string name for a class of measurement. Good metrics are **broad and
reusable**: `sys.cpu.user`, `http.requests`, `jvm.gc.pause`. They describe *what*, never
*where* — the *where* belongs in tags.

Anti-pattern (do not do this):

```
sys.cpu.user.web01.lga   # host & dc baked into the name — un-aggregatable
```

### Tags

A **tag** is a `key=value` pair. The **tag key** (`tagk`) names a dimension (`host`,
`dc`, `rack`); the **tag value** (`tagv`) is the specific value (`web01`, `lga`, `r12`).

- **Every data point must have at least one tag.**
- The default maximum is **8 tags per data point** (`tsd.storage.max_tags`).
- Tags turn one metric into many independently queryable series.

### What Defines A Unique Time Series

A **time series** is the unique combination of **a metric plus the complete, exact set of
tag key/value pairs**:

```
sys.cpu.user host=web01 dc=lga      <- series A
sys.cpu.user host=web02 dc=lga      <- series B (different host)
sys.cpu.user host=web01 dc=sjc      <- series C (different dc)
sys.cpu.user host=web01             <- series D (different tag set entirely)
```

Series A and D are **different series** even though both mention `web01`, because the tag
set differs. This is critical: adding or removing a tag creates a brand-new series, not a
variant of an existing one.

### Cardinality

**Cardinality** = the number of distinct time series. It is the product of the distinct
values of each tag:

```
metric × |host values| × |dc values| × |other tag values| ...
```

A metric with 10,000 hosts and 5 datacenters and 20 disks per host can explode into
millions of series. **High cardinality is the number-one cause of slow queries and storage
bloat.** Keep tag values **bounded and low-cardinality**; never put unbounded values (user
IDs, request IDs, timestamps, full URLs) in tags.

### Valid Characters

Metric names, tag keys, and tag values may contain:

```
a-z A-Z 0-9 - _ . / and Unicode letters/digits
```

No spaces, no `=`, no `{`/`}`. The HTTP `/api/put` path handles UTF-8 correctly; the telnet
protocol may mishandle non-ASCII, so prefer HTTP for Unicode tags.

### Values And Data Types

| Value style | Example | Stored as |
|-------------|---------|-----------|
| Integer | `42` | Variable-length integer |
| Float | `42.5` | 4- or 8-byte float |
| Scientific | `1.23e4` | Float |

OpenTSDB stores whichever is most compact. Counters (ever-increasing values) are stored
raw; you convert them to rates at **query** time, not write time.

### Designing A Naming Schema

Plan names and tag keys **before** ingesting at scale:

- Use dotted, hierarchical metric names: `app.subsystem.measurement`.
- Standardize a small, fixed set of tag keys (`host`, `dc`, `env`, `service`).
- Keep tag values enumerable and stable.
- Document the schema so all producers agree.

### Example: A Coherent Schema

```
proc.stat.cpu        type=user|system|idle  host=...  cpu=0..N
net.bytes            direction=in|out       host=...  iface=eth0
http.requests        status=2xx|4xx|5xx     host=...  endpoint=/api
```

### Key Takeaways

- A data point is **metric + timestamp + value + ≥1 tag**.
- A **time series** is uniquely defined by metric **plus the entire tag set**.
- **Cardinality** is the product of tag-value counts — keep tags bounded.
- Metrics describe *what*; tags describe *where/which*. Never bake dimensions into names.

### References

- Writing data: https://opentsdb.net/docs/build/html/user_guide/writing/index.html
- Time series: https://opentsdb.net/docs/build/html/user_guide/query/timeseries.html
