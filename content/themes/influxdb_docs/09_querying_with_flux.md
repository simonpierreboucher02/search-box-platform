# InfluxDB
## 9. Querying with Flux

### What Is Flux?

**Flux** is a functional data scripting and query language created by InfluxData and introduced as the flagship language of **InfluxDB 2.x**. Unlike SQL or InfluxQL, Flux is built around **piped function composition** and treats data as **streams of tables**. It supports querying, transformation, joining, alerting, and writing back results.

> **Version note (2026):** Flux is the primary language of **InfluxDB 2.x** and is supported in **InfluxDB 1.8+** (with the Flux engine enabled). **InfluxDB 3 does NOT support Flux** — v3 uses **SQL and InfluxQL**. If your future is on v3, plan to migrate Flux logic to SQL or the Processing Engine. This chapter is essential for the large installed base of v2 users.

### The Pipe-Forward Model

Flux scripts chain functions with the pipe-forward operator `|>`. Each function takes a stream of tables, transforms it, and passes it on.

```flux
from(bucket: "telegraf")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "cpu" and r._field == "usage_user")
  |> mean()
```

### Core Building Blocks

| Function | Purpose |
|----------|---------|
| `from(bucket: ...)` | Source data from a bucket |
| `range(start:, stop:)` | Bound the time window (required) |
| `filter(fn:)` | Keep rows matching a predicate |
| `aggregateWindow()` | Window + aggregate over time |
| `group()` | Regroup tables by columns |
| `map(fn:)` | Transform each row |
| `pivot()` | Reshape long to wide |
| `join()` / `union()` | Combine streams |
| `to()` | Write results back to a bucket |
| `yield()` | Emit a named result |

### Time-Windowed Aggregation

The Flux equivalent of `GROUP BY time()`:

```flux
from(bucket: "telegraf")
  |> range(start: -24h)
  |> filter(fn: (r) => r._measurement == "home" and r._field == "temp")
  |> aggregateWindow(every: 5m, fn: mean, createEmpty: false)
  |> yield(name: "avg_temp")
```

### Mapping and Computed Columns

```flux
from(bucket: "telegraf")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "weather" and r._field == "temp_f")
  |> map(fn: (r) => ({ r with temp_c: (r._value - 32.0) * 5.0 / 9.0 }))
```

### Pivot: From Long to Wide

InfluxDB stores one field per row internally; `pivot` reconstructs a wide row with multiple fields as columns:

```flux
from(bucket: "telegraf")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "home")
  |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")
```

### Joins

```flux
temps = from(bucket: "telegraf")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "temperature")

hums = from(bucket: "telegraf")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "humidity")

join(tables: {t: temps, h: hums}, on: ["_time", "room"])
```

### Variables, Functions, and Imports

Flux is a real scripting language with variables, custom functions, and a standard library:

```flux
import "math"
import "strings"

threshold = 80.0

from(bucket: "telegraf")
  |> range(start: -1h)
  |> filter(fn: (r) => r._field == "temp" and r._value > threshold)
  |> map(fn: (r) => ({ r with level: "high" }))
```

### Writing Results Back

```flux
from(bucket: "raw")
  |> range(start: -1h)
  |> filter(fn: (r) => r._measurement == "cpu")
  |> aggregateWindow(every: 5m, fn: mean)
  |> to(bucket: "downsampled")
```

### Running Flux

```bash
# InfluxDB 2.x CLI
influx query 'from(bucket:"telegraf") |> range(start:-1h) |> mean()'
```

```bash
# HTTP API (v2)
curl -X POST "http://localhost:8086/api/v2/query?org=my-org" \
  -H "Authorization: Token $INFLUX_TOKEN" \
  -H "Content-Type: application/vnd.flux" \
  -H "Accept: application/csv" \
  --data 'from(bucket:"telegraf") |> range(start:-1h) |> mean()'
```

### Flux for Tasks and Alerting

In v2, Flux underpins **Tasks** (scheduled scripts) for downsampling and alerting:

```flux
option task = {name: "downsample_cpu", every: 1h}

from(bucket: "telegraf")
  |> range(start: -task.every)
  |> filter(fn: (r) => r._measurement == "cpu")
  |> aggregateWindow(every: 5m, fn: mean)
  |> to(bucket: "cpu_downsampled")
```

### The Strategic Picture

InfluxData has de-emphasized Flux going forward. **InfluxDB 3 dropped Flux entirely** in favor of SQL, InfluxQL, and the Python **Processing Engine**. For new development on v3, do not write Flux. For existing v2 deployments, Flux remains fully supported.

### Key Takeaways

- **Flux** is the functional, pipe-forward language of **InfluxDB 2.x** (and 1.8+ optional); it is **not in v3**.
- Build queries by piping `from |> range |> filter |> aggregateWindow |> yield`.
- Flux handles transformation, joins, pivots, alerting, and writing back via `to()`.
- Plan migration of Flux logic to **SQL / InfluxQL / Processing Engine** if moving to InfluxDB 3.
