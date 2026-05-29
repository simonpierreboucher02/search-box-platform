# InfluxDB
## 4. Data Model: Measurements, Tags, Fields, and Series

### The Building Blocks

InfluxDB's data model is consistent in spirit across versions, though terminology shifts in v3. Every piece of data is a **point** consisting of four elements:

1. **Measurement** (a.k.a. **table** in v3) — the logical name grouping related points.
2. **Tag set** — zero or more indexed key/value pairs (always strings).
3. **Field set** — one or more key/value pairs holding the actual values.
4. **Timestamp** — when the point occurred.

### Anatomy of a Point

```
measurement,tag1=val1,tag2=val2 field1=10i,field2="ok" 1700000000000000000
└────┬────┘ └──────┬───────────┘ └────────┬──────────┘ └────────┬────────┘
 measurement      tag set            field set            timestamp (ns)
```

### Tags

**Tags** are **indexed metadata** used for filtering (`WHERE`) and grouping (`GROUP BY`). Key properties:

- Tag **keys and values are always strings**.
- Tags are optional but are the primary dimension for slicing data.
- In InfluxDB 3, tags are stored as **columns**, and **tag value cardinality is no longer a performance concern** — a major change from TSM-based 1.x/2.x.

Use tags for values you will filter or group by: `host`, `region`, `sensor_id`, `status`, `environment`.

### Fields

**Fields** hold the **measured data**. Key properties:

- Field values can be **float**, **integer** (`i` suffix), **unsigned integer** (`u` suffix), **string** (quoted), or **boolean**.
- Fields are **not indexed** in the traditional tag sense (though v3 indexes column metadata).
- Every point must have **at least one field**.

```
cpu,host=server01 usage_user=23.5,usage_system=12.1,cores=8i,online=true
```

| Field type | Line protocol example | Notes |
|------------|----------------------|-------|
| Float | `temp=21.5` | Default numeric type |
| Integer | `count=42i` | `i` suffix |
| Unsigned | `bytes=100u` | `u` suffix |
| String | `state="active"` | Double quotes |
| Boolean | `online=true` | `t`/`true`/`f`/`false` |

### Tags vs. Fields: The Critical Decision

Choosing tag vs. field is the most important schema decision:

| Use a **tag** when... | Use a **field** when... |
|------------------------|--------------------------|
| You filter or group by the value | You aggregate the value (mean, sum) |
| The value is a category/identifier | The value is a measurement |
| The value is a string label | The value is numeric and changing |

Note: you cannot perform mathematical aggregation directly on tags (they are strings), and you cannot efficiently `GROUP BY` arbitrary high-churn field values in older engines.

### Series

A **series** is a unique combination of **measurement + tag set** (in v1/v2 the series key also implicitly includes field keys for storage purposes). For example:

```
cpu,host=server01,region=us-east
cpu,host=server02,region=us-east
cpu,host=server01,region=us-west
```

These are three distinct series. **Series cardinality** is the total number of unique series in a database.

- In **TSM (v1/v2)**, high series cardinality consumed index RAM and could destabilize the database — schema design centered on keeping cardinality bounded.
- In **InfluxDB 3**, the columnar engine supports **effectively unlimited series cardinality**, removing this as a primary constraint (though wide schemas with too many columns still matter).

### The v3 Terminology Shift

| Concept | v1/v2 term | v3 term |
|---------|-----------|---------|
| Container | bucket / database | database |
| Grouping | measurement | table (measurement) |
| Indexed metadata | tag | tag (column) |
| Value | field | field (column) |

In v3, a measurement maps to a **table**, and tags/fields map to **columns**. A row corresponds to a single point. This relational framing is why v3 supports native SQL naturally.

### Timestamps and Precision

- Default precision is **nanoseconds** (UTC).
- If no timestamp is supplied, the **server's system time** is used.
- You can write at lower precision (seconds, milliseconds, microseconds) and specify it at write time.

```bash
influxdb3 write --database sensors --precision s "home,room=lab temp=20.1 1700000000"
```

### Schema Rules in InfluxDB 3

- **Tag and field keys must be unique within a table** — you cannot have a tag and a field with the same name (column conflict → write fails).
- A **column's type is fixed** once established; writing a different type to the same column fails (a *type conflict*).
- There is a **maximum number of columns per table** to keep schemas from becoming unmanageably wide.

### Key Takeaways

- A point = **measurement + tags + fields + timestamp**.
- **Tags** are indexed strings for filtering/grouping; **fields** hold the measured values you aggregate.
- A **series** is a unique measurement+tag-set combination; cardinality was a hard limit in TSM but is **effectively unlimited in InfluxDB 3**.
- In v3, measurements are **tables** and tags/fields are **columns**, enabling native SQL.
