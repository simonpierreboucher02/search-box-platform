# InfluxDB
## 20. Telegraf Integration

### What Is Telegraf?

**Telegraf** is InfluxData's open source, plugin-driven **metrics collection agent**, written in Go. It is the "T" in the historic TICK stack and the standard way to feed data into InfluxDB. Telegraf has **300+ plugins** for collecting, processing, and outputting metrics and events, with a tiny memory footprint and no external dependencies.

### Plugin Architecture

Telegraf pipelines have four plugin categories:

| Plugin type | Role | Examples |
|-------------|------|----------|
| **Input** | Collect data | `cpu`, `mem`, `disk`, `docker`, `mqtt_consumer`, `prometheus`, `snmp`, `postgresql` |
| **Processor** | Transform in flight | `rename`, `regex`, `enum`, `converter` |
| **Aggregator** | Aggregate over windows | `mean`, `minmax`, `histogram` |
| **Output** | Send data out | `influxdb_v2`, `file`, `kafka`, `prometheus_client` |

### Configuration Basics

Telegraf is configured via a TOML file. Generate a starter config:

```bash
telegraf config > telegraf.conf
# Or only the plugins you want:
telegraf --input-filter cpu:mem:disk --output-filter influxdb_v2 config > telegraf.conf
```

### Writing to InfluxDB 3

InfluxDB 3 accepts writes through its **v2-compatible** endpoint, so the **`influxdb_v2` output plugin** works for v3. Point it at the v3 host and use a v3 token; the v2 `bucket` maps to the v3 database.

```toml
[agent]
  interval = "10s"
  flush_interval = "10s"
  hostname = "server01"

# Collect system metrics
[[inputs.cpu]]
  percpu = true
  totalcpu = true

[[inputs.mem]]
[[inputs.disk]]
[[inputs.diskio]]
[[inputs.net]]

# Write to InfluxDB 3 (v2-compatible endpoint)
[[outputs.influxdb_v2]]
  urls = ["http://localhost:8181"]
  token = "apiv3_your_token"
  organization = ""          # ignored by v3; can be left empty
  bucket = "telegraf"        # maps to the v3 database
```

### Writing to InfluxDB 2.x

```toml
[[outputs.influxdb_v2]]
  urls = ["http://localhost:8086"]
  token = "$INFLUX_TOKEN"
  organization = "my-org"
  bucket = "telegraf"
```

### Writing to InfluxDB 1.x

```toml
[[outputs.influxdb]]
  urls = ["http://localhost:8086"]
  database = "telegraf"
  username = "telegraf"
  password = "secret"
```

### Useful Input Plugins for Real-World Pipelines

```toml
# Scrape Prometheus endpoints
[[inputs.prometheus]]
  urls = ["http://app:9090/metrics"]

# Consume from MQTT (IoT)
[[inputs.mqtt_consumer]]
  servers = ["tcp://broker:1883"]
  topics = ["sensors/#"]
  data_format = "json"

# Poll SNMP devices
[[inputs.snmp]]
  agents = ["udp://192.168.1.1:161"]
  version = 2
  community = "public"

# Database stats
[[inputs.postgresql]]
  address = "host=db user=telegraf dbname=app sslmode=disable"
```

### Processors and Aggregators

```toml
# Add a static tag and rename a field
[[processors.starlark]]
  source = '''
def apply(metric):
    metric.tags["env"] = "prod"
    return metric
'''

# Aggregate into 1-minute means
[[aggregators.basicstats]]
  period = "60s"
  drop_original = false
  stats = ["mean", "max", "min"]
```

### Running Telegraf

```bash
# Test a config (prints metrics, does not write)
telegraf --config telegraf.conf --test

# Run as a service
sudo systemctl enable --now telegraf
journalctl -u telegraf -f
```

### Tuning for Throughput and Reliability

| Setting | Purpose |
|---------|---------|
| `metric_batch_size` | Points per write request (e.g., 5000) |
| `metric_buffer_limit` | Buffer to survive output downtime |
| `flush_interval` | How often to flush to the output |
| `flush_jitter` | Spread flushes to avoid thundering herd |
| `collection_jitter` | Stagger input collection |

```toml
[agent]
  metric_batch_size = 5000
  metric_buffer_limit = 50000
  flush_interval = "10s"
  flush_jitter = "2s"
```

Telegraf **buffers metrics** when the output is unavailable and retries, providing resilience against transient InfluxDB outages.

### Telegraf Enterprise (2026)

InfluxData has introduced a **Telegraf Enterprise** offering comprising a **Telegraf Controller** (a control plane with UI + API to centrally manage Telegraf configurations across fleets) and **Enterprise Support** — useful when operating many agents.

### Key Takeaways

- **Telegraf** is the standard, plugin-driven agent for feeding InfluxDB; 300+ input/processor/aggregator/output plugins.
- Use the **`influxdb_v2` output** for both v2 and v3 (v3 via its v2-compatible endpoint; `bucket` = database).
- Tune `metric_batch_size`, buffering, and flush intervals for throughput and resilience.
- **Telegraf Enterprise** adds centralized fleet configuration management.
