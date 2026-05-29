# InfluxDB
## 5. Line Protocol and Ingestion

### What Is Line Protocol?

**Line protocol** is the text-based format used to write data into InfluxDB across all versions. Each line represents a single **point**. It is compact, human-readable, and the lingua franca for ingestion through the CLI, HTTP API, Telegraf, and client libraries.

### Syntax

```
<measurement>[,<tag_key>=<tag_value>...] <field_key>=<field_value>[,...] [<timestamp>]
```

The four elements and their separators:

- **Measurement** — required, first token.
- **Tag set** — optional, comma-separated, attached to the measurement with a comma, **no spaces**.
- A **single space** separates the tag set from the field set.
- **Field set** — required (at least one field), comma-separated.
- A **single space** separates the field set from the timestamp.
- **Timestamp** — optional integer (nanoseconds by default).

```
weather,location=us-midwest,station=A temperature=82.0,humidity=71.0 1700000000000000000
```

### Whitespace Rules (the #1 source of errors)

| Element | Separator before it |
|---------|---------------------|
| First tag | comma (no space) |
| Field set | exactly one space |
| Timestamp | exactly one space |

A misplaced space is interpreted as a structural boundary and will cause a parse error.

### Data Types in Fields

```
metrics,host=a load=1.23,count=10i,bytes=2048u,name="primary",up=true 1700000000000000000
```

- **Float**: bare number → `load=1.23`
- **Integer**: trailing `i` → `count=10i`
- **Unsigned integer**: trailing `u` → `bytes=2048u`
- **String**: double-quoted → `name="primary"`
- **Boolean**: `true`/`false`/`t`/`f` → `up=true`

### Special Characters and Escaping

Commas, equals signs, and spaces inside **measurement names, tag keys, tag values, and field keys** must be escaped with a backslash. Double quotes and backslashes inside **string field values** must be escaped.

```
# Tag value containing a space
weather,location=us\ midwest temperature=82.0

# String field with an embedded quote
log,host=a message="he said \"hi\"" 1700000000000000000
```

Tag keys/values and field keys should **not** be quoted; only **string field values** are double-quoted.

### Timestamps and Precision

If you omit the timestamp, InfluxDB uses the **host system time (UTC)**. Default precision is **nanoseconds**. To write at a coarser precision, declare it at write time.

```bash
# Seconds precision
influxdb3 write --database mydb --precision s "cpu,host=a usage=0.4 1700000000"

# Millisecond precision
influxdb3 write --database mydb --precision ms "cpu,host=a usage=0.4 1700000000000"
```

Supported precisions: `ns` (nanoseconds), `us`/`µs` (microseconds), `ms` (milliseconds), `s` (seconds).

### Writing via the CLI (InfluxDB 3)

```bash
# Single line inline
influxdb3 write --database sensors "home,room=kitchen temp=21.5,hum=45.0"

# From a file of line protocol
influxdb3 write --database sensors --file ./data.lp
```

### Writing via the HTTP API (InfluxDB 3)

```bash
curl -X POST "http://localhost:8181/api/v3/write_lp?db=sensors&precision=ns" \
  --header "Authorization: Bearer $INFLUXDB3_AUTH_TOKEN" \
  --data-binary 'home,room=kitchen temp=21.5,hum=45.0 1700000000000000000'
```

InfluxDB 3 also retains a **v2-compatible** write endpoint for tooling that targets v2:

```bash
curl -X POST "http://localhost:8181/api/v2/write?bucket=sensors&precision=ns" \
  --header "Authorization: Bearer $INFLUXDB3_AUTH_TOKEN" \
  --data-binary 'home,room=kitchen temp=21.5 1700000000000000000'
```

### Batching for Throughput

Sending one point per request is slow. **Batch many lines** (newline-separated) per request — thousands of points per write is typical:

```
cpu,host=a usage=0.40 1700000000000000000
cpu,host=a usage=0.42 1700000001000000000
cpu,host=a usage=0.39 1700000002000000000
cpu,host=b usage=0.55 1700000000000000000
```

Recommended practice: batch **5,000–10,000 points** per request, sort lines by series and time where practical, and use gzip compression on the HTTP request.

### Validation and Schema-on-Write

InfluxDB 3 validates each batch:

- **Type conflicts** (writing a string to a column previously typed as float) cause the write to fail.
- **Tag/field name collisions** within a table cause failure.
- New columns are created automatically (**schema-on-write**) — there is no need to pre-define a schema.

**InfluxDB Explorer 1.8+** offers a **line protocol preview** that shows the parsed schema and surfaces parse errors before data is committed.

### Automatic Timestamping Caveat

Letting the server assign timestamps is convenient but ties data ordering to ingestion time, not event time. For accurate time series, **always send explicit event timestamps** when the source has them.

### Key Takeaways

- Line protocol = `measurement,tags fields timestamp`, with strict **single-space** boundaries.
- Field types use suffixes (`i`, `u`), quotes for strings, and `true`/`false` for booleans.
- **Batch** writes (thousands of lines per request) and use explicit timestamps for correctness.
- InfluxDB 3 is **schema-on-write** but enforces type and name consistency, rejecting conflicting writes.
