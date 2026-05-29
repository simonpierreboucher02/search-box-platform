# InfluxDB
## 21. Client Libraries

### The Client Landscape

InfluxData and the community provide official client libraries for major languages. The v3 clients use **Apache Flight (gRPC)** for queries (returning **Arrow**) and the **HTTP API** for writes. v2/v1 clients use HTTP with line protocol writes and Flux/InfluxQL queries.

| Language | v3 client | v2 client |
|----------|-----------|-----------|
| Python | `influxdb3-python` | `influxdb-client` |
| Go | `influxdb3-go` | `influxdb-client-go` |
| JavaScript/Node | `@influxdata/influxdb3-client` | `@influxdata/influxdb-client` |
| Java | `influxdb3-java` | `influxdb-client-java` |
| C#/.NET | `influxdb3-csharp` | `influxdb-client-csharp` |

### Python (InfluxDB 3)

```python
from influxdb_client_3 import InfluxDBClient3, Point

client = InfluxDBClient3(
    host="http://localhost:8181",
    token="apiv3_your_token",
    database="sensors",
)

# Write
client.write(Point("home").tag("room", "kitchen").field("temp", 21.5))
client.write("home,room=lab temp=20.1")

# Query (returns pyarrow.Table)
table = client.query("SELECT * FROM home WHERE time >= now() - INTERVAL '1 hour'")
df = table.to_pandas()
print(df)

client.close()
```

### Go (InfluxDB 3)

```go
package main

import (
    "context"
    "fmt"
    "github.com/InfluxCommunity/influxdb3-go/v2/influxdb3"
)

func main() {
    client, _ := influxdb3.New(influxdb3.ClientConfig{
        Host:     "http://localhost:8181",
        Token:    "apiv3_your_token",
        Database: "sensors",
    })
    defer client.Close()

    p := influxdb3.NewPointWithMeasurement("home").
        SetTag("room", "kitchen").SetField("temp", 21.5)
    client.WritePoints(context.Background(), []*influxdb3.Point{p})

    iterator, _ := client.Query(context.Background(),
        "SELECT * FROM home WHERE time >= now() - INTERVAL '1 hour'")
    for iterator.Next() {
        fmt.Println(iterator.Value())
    }
}
```

### JavaScript / Node.js (InfluxDB 3)

```javascript
import { InfluxDBClient, Point } from '@influxdata/influxdb3-client'

const client = new InfluxDBClient({
  host: 'http://localhost:8181',
  token: 'apiv3_your_token',
})

// Write
const point = Point.measurement('home')
  .setTag('room', 'kitchen')
  .setFloatField('temp', 21.5)
await client.write(point, 'sensors')

// Query
const query = `SELECT * FROM home WHERE time >= now() - INTERVAL '1 hour'`
for await (const row of client.query(query, 'sensors')) {
  console.log(row)
}
await client.close()
```

### Java (InfluxDB 3)

```java
import com.influxdb.v3.client.InfluxDBClient;
import com.influxdb.v3.client.Point;

try (InfluxDBClient client = InfluxDBClient.getInstance(
        "http://localhost:8181", "apiv3_your_token".toCharArray(), "sensors")) {

    Point p = Point.measurement("home")
        .setTag("room", "kitchen")
        .setField("temp", 21.5);
    client.writePoint(p);

    String sql = "SELECT * FROM home WHERE time >= now() - INTERVAL '1 hour'";
    try (var stream = client.query(sql)) {
        stream.forEach(row -> System.out.println(java.util.Arrays.toString(row)));
    }
}
```

### Flight SQL Generic Clients

Because v3 speaks **Flight SQL**, you can also use generic Flight SQL drivers and tools (for example, the Python `flightsql-dbapi` library, JDBC/ODBC Flight SQL drivers, and BI tools that support Arrow Flight) to query InfluxDB 3 without an InfluxDB-specific client.

```python
# Generic Flight SQL DBAPI example
from flightsql import FlightSQLClient

client = FlightSQLClient(
    host="localhost", port=8181,
    token="apiv3_your_token",
    metadata={"database": "sensors"},
)
info = client.execute("SELECT * FROM home LIMIT 10")
reader = client.do_get(info.endpoints[0].ticket)
print(reader.read_all().to_pandas())
```

### Python (InfluxDB 2.x)

```python
from influxdb_client import InfluxDBClient, Point
from influxdb_client.client.write_api import SYNCHRONOUS

with InfluxDBClient(url="http://localhost:8086",
                    token="MY_TOKEN", org="my-org") as client:
    write_api = client.write_api(write_options=SYNCHRONOUS)
    write_api.write(bucket="metrics",
                    record=Point("home").tag("room", "lab").field("temp", 20.0))

    query_api = client.query_api()
    tables = query_api.query(
        'from(bucket:"metrics") |> range(start:-1h)', org="my-org")
    for table in tables:
        for row in table.records:
            print(row.values)
```

### Client Best Practices

| Practice | Why |
|----------|-----|
| Reuse one client instance | Connection pooling, lower overhead |
| Batch writes | Throughput |
| Use async/non-blocking writes for high volume | Avoid blocking app threads |
| Handle retries with backoff | Survive transient 429/503 |
| Stream large query results | Avoid loading everything in memory |
| Close clients on shutdown | Flush buffers, release connections |

### Key Takeaways

- Official **v3 clients** (Python, Go, JS, Java, C#) write via HTTP and query via **Arrow Flight**, returning Arrow/DataFrame-friendly results.
- v3's **Flight SQL** support lets generic Flight SQL drivers and BI tools query InfluxDB directly.
- v2 clients use HTTP + Flux/InfluxQL and remain valid for v2 deployments (and v3's compatible write endpoint).
- Reuse clients, batch writes, stream large reads, and implement retries with backoff.
