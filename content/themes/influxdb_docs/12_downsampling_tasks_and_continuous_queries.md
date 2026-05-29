# InfluxDB
## 12. Downsampling, Tasks, and Continuous Queries

### Why Downsample?

**Downsampling** reduces data volume by aggregating high-resolution points into lower-resolution summaries (for example, 1-second readings into 5-minute averages). Benefits:

- Dramatically lower **storage cost** for long-term data.
- Faster **dashboards and historical queries** over coarse aggregates.
- A natural complement to **tiered retention** (keep raw briefly, aggregates for years).

### The Mechanism Varies by Version

| Version | Downsampling tool |
|---------|-------------------|
| 1.x | **Continuous Queries (CQ)** |
| 2.x | **Tasks** (Flux scripts) |
| 3.x | **Processing Engine** (Python plugins + scheduled triggers) and the official **Downsampler plugin** |

### InfluxDB 1.x: Continuous Queries

A **Continuous Query** runs automatically on a schedule, computing aggregates and writing them to another measurement/retention policy.

```sql
CREATE CONTINUOUS QUERY "cq_cpu_5m" ON "telegraf"
BEGIN
  SELECT mean("usage_user") AS "usage_user"
  INTO "telegraf"."downsampled"."cpu_5m"
  FROM "cpu"
  GROUP BY time(5m), *
END
```

Paired with two retention policies — short for raw, long for aggregates — this is the classic v1 downsampling pattern.

### InfluxDB 2.x: Tasks

In v2, **Tasks** are scheduled Flux scripts. They replace CQs and are far more flexible.

```flux
option task = {name: "downsample_cpu_5m", every: 5m}

from(bucket: "telegraf")
  |> range(start: -task.every)
  |> filter(fn: (r) => r._measurement == "cpu" and r._field == "usage_user")
  |> aggregateWindow(every: 5m, fn: mean, createEmpty: false)
  |> set(key: "_measurement", value: "cpu_5m")
  |> to(bucket: "downsampled")
```

Manage tasks with the CLI or UI:

```bash
influx task create --file downsample.flux --org my-org
influx task list --org my-org
```

### InfluxDB 3: The Processing Engine

InfluxDB 3 (Core and Enterprise) embeds a **Python Processing Engine** — a lightweight Python VM inside the database that runs **plugins** in response to **triggers**.

**Trigger types:**

| Trigger | Fires when... | Typical use |
|---------|---------------|-------------|
| **WAL Flush** | the WAL is flushed to object storage | real-time transformation/enrichment |
| **Scheduled** | a cron schedule elapses | periodic downsampling, cleanup, reports |
| **On Request** | an HTTP request hits a plugin endpoint | on-demand processing, custom APIs |

A **scheduled trigger** is the natural fit for downsampling.

### Creating a Scheduled Downsampling Trigger

```bash
# Install/enable the processing engine plugin directory at server start:
#   influxdb3 serve ... --plugin-dir /var/lib/influxdb3/plugins

# Create a scheduled trigger that runs a plugin every 10 minutes
influxdb3 create trigger \
  --database sensors \
  --plugin-filename downsample.py \
  --trigger-spec "every:10m" \
  downsample_10m
```

A minimal plugin sketch (scheduled): the engine calls a well-known entrypoint, passing the InfluxDB client and config so the plugin can query raw data, aggregate, and write back:

```python
# downsample.py
def process_scheduled_call(influxdb3_local, call_time, args=None):
    # Query recent raw data
    rows = influxdb3_local.query(
        "SELECT date_bin(INTERVAL '5 minutes', time) AS bucket, "
        "room, mean(temp) AS temp "
        "FROM home WHERE time >= now() - INTERVAL '10 minutes' "
        "GROUP BY bucket, room"
    )
    # Write aggregates into a downsampled table
    for r in rows:
        line = f"home_5m,room={r['room']} temp={r['temp']}"
        influxdb3_local.write(line)
```

### The Official Downsampler Plugin (Enterprise)

InfluxDB 3 Enterprise ships an official **Downsampler plugin** that performs time-based aggregation (`avg`, `sum`, `min`, `max`, etc.) over specified intervals. It supports both **scheduled batch** downsampling of historical data and **on-demand** downsampling via HTTP requests — without writing custom code.

### Designing a Downsampling Strategy

1. Define resolution tiers: raw → 1m → 5m → 1h.
2. Put each tier in its **own database/bucket** with appropriate retention.
3. Schedule aggregation jobs slightly **behind real time** to capture late-arriving data.
4. Make jobs **idempotent** (re-running the same window overwrites, not duplicates).
5. Monitor job execution and lag.

### Late Data and Overlap

Schedule windows with a small lookback overlap (for example, recompute the last 2 windows) so points that arrive slightly late are still aggregated. Idempotent writes (same series + timestamp) keep this safe.

### Key Takeaways

- Downsampling + tiered retention is the standard way to keep long-term time series affordable.
- v1 uses **Continuous Queries**, v2 uses **Flux Tasks**, and **v3 uses the Python Processing Engine** (scheduled triggers) plus the Enterprise **Downsampler plugin**.
- Schedule jobs with overlap to handle late data, and keep writes idempotent.
- Store each resolution tier in a separate container with its own retention.
