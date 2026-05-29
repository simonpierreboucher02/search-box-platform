# InfluxDB
## 6. Writing Data: APIs and Tools

### The Many Paths to Ingest

InfluxDB accepts writes through several channels, all ultimately consuming **line protocol**:

- **CLI** (`influxdb3 write` / `influx write`)
- **HTTP API** (`/api/v3/write_lp`, v2-compatible `/api/v2/write`)
- **Client libraries** (Python, Go, JavaScript, Java, C#, etc.)
- **Telegraf** (collection agent — see the Telegraf chapter)
- **Third-party integrations** that speak line protocol

### The InfluxDB 3 HTTP Write API

The native v3 write endpoint is `/api/v3/write_lp`:

```bash
curl -X POST "http://localhost:8181/api/v3/write_lp?db=sensors&precision=ns" \
  -H "Authorization: Bearer $INFLUXDB3_AUTH_TOKEN" \
  -H "Content-Type: text/plain; charset=utf-8" \
  --data-binary @batch.lp
```

Useful query parameters:

| Parameter | Purpose |
|-----------|---------|
| `db` | Target database (required) |
| `precision` | Timestamp precision (`ns`, `us`, `ms`, `s`) |
| `accept_partial` | If `true`, accept valid lines even when some lines fail |
| `no_sync` | If `true`, acknowledge before WAL fsync (faster, less durable) |

### Response Codes

| Status | Meaning |
|--------|---------|
| `204 No Content` | Write succeeded |
| `400 Bad Request` | Malformed line protocol or schema conflict |
| `401 Unauthorized` | Missing/invalid token |
| `422` | Partial failure detail (when applicable) |
| `503` | Server overloaded / not ready |

### Durability vs. Throughput

The `no_sync=true` option acknowledges the write **before** the WAL is fsynced to the object store. This increases throughput but risks losing the most recent unflushed data on a crash. Use it only when slight data-loss risk is acceptable (for example, high-volume metrics where occasional gaps are tolerable).

### Writing with the Python Client (InfluxDB 3)

InfluxDB 3 ships the **`influxdb3-python`** client, which uses Arrow Flight for queries and the HTTP API for writes.

```python
from influxdb_client_3 import InfluxDBClient3, Point

client = InfluxDBClient3(
    host="http://localhost:8181",
    token="apiv3_your_token",
    database="sensors",
)

# Write with the Point builder
point = (
    Point("home")
    .tag("room", "kitchen")
    .field("temp", 21.5)
    .field("hum", 45.0)
)
client.write(record=point)

# Write raw line protocol
client.write("home,room=lab temp=20.1,hum=40.0")

# Write a pandas DataFrame
import pandas as pd
df = pd.DataFrame(
    {"temp": [21.0, 22.0]},
    index=pd.to_datetime(["2026-01-01T00:00:00Z", "2026-01-01T00:01:00Z"]),
)
df["room"] = "kitchen"
client.write(
    record=df,
    data_frame_measurement_name="home",
    data_frame_tag_columns=["room"],
)
client.close()
```

### Writing with the Go Client

InfluxDB 3 provides `influxdb3-go`:

```go
package main

import (
    "context"
    "github.com/InfluxCommunity/influxdb3-go/v2/influxdb3"
)

func main() {
    client, _ := influxdb3.New(influxdb3.ClientConfig{
        Host:     "http://localhost:8181",
        Token:    "apiv3_your_token",
        Database: "sensors",
    })
    defer client.Close()

    point := influxdb3.NewPointWithMeasurement("home").
        SetTag("room", "kitchen").
        SetField("temp", 21.5)

    client.WritePoints(context.Background(),
        []*influxdb3.Point{point})
}
```

### Writing from the v2 Client (compatibility)

Because InfluxDB 3 exposes a v2-compatible write endpoint, existing v2 client code can often write to v3 with minimal change — point the client at the v3 host and use a v3 token, mapping `bucket` → `db`.

```python
# influxdb-client (v2 library) writing to a v3 server's /api/v2/write
from influxdb_client import InfluxDBClient
from influxdb_client.client.write_api import SYNCHRONOUS

with InfluxDBClient(url="http://localhost:8181",
                    token="apiv3_your_token", org="-") as client:
    write_api = client.write_api(write_options=SYNCHRONOUS)
    write_api.write(bucket="sensors", record="home,room=lab temp=20.0")
```

### Bulk Loading Files

For one-off backfills, stream large line-protocol files:

```bash
# gzip and POST a large file
gzip -c huge.lp > huge.lp.gz
curl -X POST "http://localhost:8181/api/v3/write_lp?db=sensors&precision=ns" \
  -H "Authorization: Bearer $INFLUXDB3_AUTH_TOKEN" \
  -H "Content-Encoding: gzip" \
  --data-binary @huge.lp.gz
```

### Write Best Practices Summary

- **Batch** thousands of points per request; avoid one-point writes.
- **Compress** request bodies with gzip for large payloads.
- **Sort** by series and time when feasible to aid compression and compaction.
- Send **explicit timestamps** at the correct precision.
- Handle **429/503** with exponential backoff and retries.
- Use **idempotent** writes — re-sending the same point (same series + timestamp + fields) overwrites rather than duplicates.

### Key Takeaways

- Writes flow through CLI, HTTP API, client libraries, or Telegraf — all using line protocol.
- The native v3 endpoint is `/api/v3/write_lp`; a v2-compatible endpoint eases migration.
- Tune durability vs. throughput with `no_sync`, and always batch and compress.
- Client libraries exist for Python, Go, JS, Java, and more, with DataFrame and Point-builder helpers.
