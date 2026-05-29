# QuestDB
## 20. Client Libraries

QuestDB provides **official first-party client libraries** for high-throughput ingestion over ILP, plus full query access via standard **PostgreSQL drivers** (PGWire). Choosing the right client and using it correctly is key to maximizing throughput.

### Official ILP Clients

QuestDB ships official ingestion clients implementing its ILP variant over **HTTP (recommended)** and **TCP**:

| Language | Notes |
|----------|-------|
| Python | `questdb` (py-questdb-client) |
| Java | Platform-independent, also Android |
| Go | Native Go client |
| Rust | `questdb-rs` |
| C / C++ | `c-questdb-client` (also backs other bindings) |
| .NET | C# client |
| Node.js | JavaScript/TypeScript client |

These clients handle buffering, batching, automatic retries (HTTP), TLS, and authentication for you—use them instead of hand-rolling ILP.

### Python: Ingestion Via ILP

```python
from questdb.ingress import Sender, TimestampNanos

conf = "http::addr=localhost:9000;"
with Sender.from_conf(conf) as sender:
    sender.row(
        "trades",
        symbols={"symbol": "BTC-USD", "side": "buy"},
        columns={"price": 64250.5, "amount": 0.12},
        at=TimestampNanos.now(),
    )
    sender.flush()
```

The `from_conf` string selects transport (`http::` or `tcp::`), address, auth, and TLS. HTTP gives per-request acknowledgement and automatic retries.

### Java: Ingestion Via ILP

```java
import io.questdb.client.Sender;

try (Sender sender = Sender.fromConfig("http::addr=localhost:9000;")) {
    sender.table("trades")
          .symbol("symbol", "BTC-USD")
          .symbol("side", "buy")
          .doubleColumn("price", 64250.5)
          .doubleColumn("amount", 0.12)
          .atNow();
    sender.flush();
}
```

### Go: Ingestion Via ILP

```go
import (
    "context"
    qdb "github.com/questdb/go-questdb-client/v3"
)

sender, _ := qdb.LineSenderFromConf(context.Background(), "http::addr=localhost:9000;")
defer sender.Close(context.Background())

sender.Table("trades").
    Symbol("symbol", "BTC-USD").
    Float64Column("price", 64250.5).
    AtNow(context.Background())
sender.Flush(context.Background())
```

### Rust: Ingestion Via ILP

```rust
use questdb::ingress::{Sender, Buffer, TimestampNanos};

let mut sender = Sender::from_conf("http::addr=localhost:9000;")?;
let mut buffer = Buffer::new();
buffer
    .table("trades")?
    .symbol("symbol", "BTC-USD")?
    .column_f64("price", 64250.5)?
    .at(TimestampNanos::now())?;
sender.flush(&mut buffer)?;
```

### Querying With PGWire (Any Postgres Driver)

For queries (and low-volume inserts), use standard Postgres drivers on port 8812:

```python
import psycopg2
conn = psycopg2.connect("host=localhost port=8812 user=admin password=quest dbname=qdb")
cur = conn.cursor()
cur.execute("SELECT symbol, avg(price) FROM trades WHERE ts IN '2026-05-29' SAMPLE BY 1h")
for row in cur.fetchall():
    print(row)
```

QuestDB recommends **ILP for ingestion** and **PGWire for queries**—the division of labor that maximizes performance.

### Client Configuration String Reference

The unified config string format is shared across clients:

```
http::addr=host:9000;username=...;password=...;tls_verify=on;auto_flush_rows=10000;
tcp::addr=host:9009;token=...;
```

Common options:

| Option | Purpose |
|--------|---------|
| `addr` | host:port |
| `username`/`password` or `token` | auth |
| `tls_verify` | TLS certificate verification |
| `auto_flush_rows` / `auto_flush_interval` | batching thresholds |
| `retry_timeout` | HTTP retry budget |

### Best Practices

- Prefer **HTTP transport** for error feedback and retries.
- Let the client **batch** (tune `auto_flush_rows`/`auto_flush_interval`) instead of flushing per row.
- Reuse a single sender across threads where the client is thread-safe, or pool senders.
- Always `flush()`/close on shutdown to avoid losing buffered rows.
- Send explicit timestamps for reproducibility.

### Key Takeaways

- Use **official ILP clients** (Python, Java, Go, Rust, C/C++, .NET, Node.js) for ingestion—they handle batching, retries, TLS, and auth.
- Prefer **HTTP transport**; configure via the unified **config string**.
- Query with **standard Postgres drivers** over PGWire (port 8812).
- The recommended split is **ILP for writes, PGWire for reads**.
- Batch, reuse senders, and always flush before shutdown.
