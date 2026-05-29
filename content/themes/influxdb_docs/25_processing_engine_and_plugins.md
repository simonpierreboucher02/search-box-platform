# InfluxDB
## 25. Processing Engine and Plugins

### Computation Inside the Database

The **InfluxDB 3 Processing Engine** is an **embedded Python virtual machine** built into the database (Core and Enterprise). It dynamically loads and runs **Python plugins** in response to **triggers** — database events or schedules. This brings transformation, enrichment, downsampling, alerting, and custom APIs **into the database itself**, replacing the v2 Flux-based Tasks model with general-purpose Python.

### Why It Replaced Flux Tasks

InfluxDB 2.x used **Flux** for in-database computation (Tasks). v3 dropped Flux and instead embeds Python — a familiar, general-purpose language with a vast ecosystem (pandas, requests, etc.). The Processing Engine is more flexible: it can call external APIs, run arbitrary logic, and serve HTTP endpoints, not just transform query results.

### Triggers: How Plugins Run

A **trigger** associates a database event with a plugin. When the event occurs, the trigger passes configuration, optional arguments, and event data to the plugin.

| Trigger type | Fires when... | Use cases |
|--------------|---------------|-----------|
| **WAL Flush** | the Write-Ahead Log is flushed to object storage | real-time transform/enrichment of just-written data, streaming alerts |
| **Scheduled** | a cron/interval schedule elapses | periodic downsampling, rollups, cleanup, reports |
| **On Request** | an HTTP request hits the plugin's endpoint | custom APIs, on-demand processing, webhooks |

### Enabling the Processing Engine

Start the server with a plugin directory:

```bash
influxdb3 serve \
  --node-id host01 \
  --object-store file --data-dir ~/.influxdb3 \
  --plugin-dir /var/lib/influxdb3/plugins
```

### Creating Triggers

```bash
# WAL flush trigger on a table
influxdb3 create trigger \
  --database sensors \
  --plugin-filename enrich.py \
  --trigger-spec "table:home" \
  enrich_home

# Scheduled trigger (cron)
influxdb3 create trigger \
  --database sensors \
  --plugin-filename rollup.py \
  --trigger-spec "every:1h" \
  hourly_rollup

# On-request trigger (custom HTTP endpoint)
influxdb3 create trigger \
  --database sensors \
  --plugin-filename api.py \
  --trigger-spec "request:report" \
  report_api
```

### Plugin Entry Points

Plugins define functions the engine calls for each trigger type. The engine injects a local API object (`influxdb3_local`) for querying and writing.

```python
# WAL flush plugin: enrich each written batch
def process_writes(influxdb3_local, table_batches, args=None):
    for batch in table_batches:
        for row in batch["rows"]:
            # Compute a derived field and write it back
            if "temp_f" in row:
                temp_c = (row["temp_f"] - 32) * 5 / 9
                line = f'home_metric,room={row["room"]} temp_c={temp_c}'
                influxdb3_local.write(line)
```

```python
# Scheduled plugin: hourly rollup
def process_scheduled_call(influxdb3_local, call_time, args=None):
    rows = influxdb3_local.query(
        "SELECT date_bin(INTERVAL '1 hour', time) AS h, room, "
        "mean(temp) AS temp FROM home "
        "WHERE time >= now() - INTERVAL '1 hour' GROUP BY h, room"
    )
    for r in rows:
        influxdb3_local.write(f'home_1h,room={r["room"]} temp={r["temp"]}')
```

```python
# On-request plugin: custom HTTP endpoint returning JSON
def process_request(influxdb3_local, query_params, request_body, args=None):
    room = query_params.get("room", "kitchen")
    rows = influxdb3_local.query(
        f"SELECT last(temp) AS temp FROM home WHERE room = '{room}'"
    )
    return {"status": 200, "body": {"room": room, "rows": rows}}
```

### Using External Python Libraries

The Processing Engine can use third-party packages, letting plugins call external services, run ML inference, or use pandas. Manage the plugin environment per the server's plugin configuration so dependencies are available to the embedded VM.

### Official Plugin Library

InfluxDB 3 ships an **official plugin library** with ready-made plugins. The **Downsampler plugin** (Enterprise) performs time-based aggregation (`avg`, `sum`, `min`, `max`, etc.) over intervals, supporting both scheduled batch and on-demand (HTTP) downsampling — no custom code required.

### Common Use Cases

| Use case | Trigger | Idea |
|----------|---------|------|
| Downsampling | Scheduled | Aggregate raw → rollup tables |
| Alerting | WAL Flush | Check thresholds on new data; notify Slack/PagerDuty |
| Enrichment | WAL Flush | Add derived fields, unit conversions, lookups |
| Data cleanup | Scheduled | Delete/expire stale data, dedupe |
| Custom API | On Request | Expose computed metrics as an HTTP endpoint |
| Forwarding | WAL Flush | Push selected data to another system |

### Managing Triggers

```bash
influxdb3 show triggers --database sensors
influxdb3 disable trigger --database sensors hourly_rollup
influxdb3 enable  trigger --database sensors hourly_rollup
influxdb3 delete  trigger --database sensors hourly_rollup
```

### Key Takeaways

- The **Processing Engine** embeds a **Python VM** in InfluxDB 3, running **plugins** on **WAL-flush, scheduled, or on-request triggers**.
- It replaces v2 **Flux Tasks** with general-purpose Python — enabling transform, enrichment, downsampling, alerting, and custom APIs in-database.
- Plugins use the injected `influxdb3_local` API to **query and write**; an **official library** (including the **Downsampler**) provides prebuilt functionality.
- Enable it with `--plugin-dir` and manage units of work with `create/show/enable/disable/delete trigger`.
