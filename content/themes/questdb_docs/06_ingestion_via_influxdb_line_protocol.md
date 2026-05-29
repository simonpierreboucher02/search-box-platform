# QuestDB
## 6. Ingestion Via InfluxDB Line Protocol

The **InfluxDB Line Protocol (ILP)** is QuestDB's recommended high-throughput ingestion path. It is an insert-only, text-based protocol that bypasses SQL parsing to achieve millions of rows per second per instance.

### Line Protocol Format

Each line represents one row:

```
table_name,tag1=val1,tag2=val2 field1=v1,field2=v2 timestamp_ns
```

- **Measurement** (`table_name`): maps to a QuestDB table.
- **Tags** (`key=value`, comma-separated): map to `SYMBOL` columns. Optional.
- **Fields** (`key=value`, space-separated from tags): map to numeric/text columns.
- **Timestamp** (nanoseconds since epoch): optional; if omitted the server assigns the receive time.

Example:

```
trades,symbol=BTC-USD,side=buy price=64250.5,amount=0.12 1717000000000000000
sensors,device=therm-1,site=plant-a temp=21.4,humidity=55.0 1717000000000000000
```

### Type Mapping

| ILP element | QuestDB type |
|-------------|--------------|
| Tag | `SYMBOL` |
| Float field (`1.5`) | `DOUBLE` |
| Integer field (`10i`) | `LONG` |
| Boolean field (`t`/`f`) | `BOOLEAN` |
| String field (`"text"`) | `VARCHAR` |
| Timestamp suffix | designated `TIMESTAMP` |

Append `i` for integers (`count=10i`) and quote strings (`note="restart"`). Without the `i`, numbers become `DOUBLE`.

### Transports: HTTP vs TCP

QuestDB supports ILP over **HTTP (recommended)** and **TCP**:

| Feature | HTTP (port 9000) | TCP (port 9009) |
|---------|------------------|-----------------|
| Error feedback | Yes (per request) | No (fire-and-forget) |
| Automatic retries | Yes | No |
| Transactional per request | Yes | No |
| Throughput | Very high | Highest |
| Auth | Basic / token | Token (JWK) |

**Use HTTP** unless you have a trusted, ultra-high-throughput pipeline that benefits from TCP. HTTP gives you durability acknowledgements, automatic retries, and clear error messages.

### Sending ILP With curl (HTTP)

```bash
curl -i -X POST "http://localhost:9000/write" \
  --data-binary 'trades,symbol=BTC-USD,side=buy price=64250.5,amount=0.12'
```

### Auto-Creation Of Tables And Columns

When a measurement doesn't exist, ILP can **auto-create** the table (partitioned by day, WAL-enabled, with tags as symbols). New fields auto-add columns. For production, pre-create tables with explicit types, `CAPACITY`, indexes, `DEDUP`, and `TTL`—auto-creation is convenient but gives you less control.

Relevant config:

```ini
line.auto.create.new.columns=true
line.auto.create.new.tables=true
```

### Protocol Versions And Arrays

**ILP protocol version 2** (QuestDB 9.0.0+) adds support for ingesting **N-dimensional arrays** and a more efficient binary encoding. Clients negotiate the version automatically over HTTP.

### Designated Timestamp In ILP

The trailing nanosecond timestamp becomes the designated timestamp. If omitted, QuestDB uses server receive time. Always send explicit timestamps for reproducibility and correct out-of-order handling:

```
sensors,device=t1 temp=20.5 1717000000000000000
```

### Throughput Tuning

- Batch many lines per HTTP request (the clients buffer automatically).
- Send data roughly in time order to minimize O3 merge cost.
- Use **dedup** keys if your pipeline can resend rows.
- Scale `line.tcp.writer.worker.count` / shared workers for parallel apply.

```ini
line.tcp.writer.worker.count=4
line.http.enabled=true
```

### Error Handling Over HTTP

On HTTP, a 4xx response indicates a bad line (type mismatch, malformed). The official clients parse the error and (for transient 5xx/network errors) retry with backoff. Always check the response in custom integrations.

### When To Use ILP vs PGWire INSERT

- **ILP**: bulk, streaming, append-only ingestion (the high-throughput path).
- **PGWire `INSERT`**: low-volume writes, occasional inserts, transactional control. Not for high throughput.

### Key Takeaways

- ILP is the **high-throughput, insert-only** ingestion protocol: tags → `SYMBOL`, fields → numeric/text, trailing ns → timestamp.
- Prefer **HTTP transport** for error feedback, retries, and per-request durability; use TCP only for trusted ultra-high-throughput.
- Auto-creation is handy but pre-create tables in production for control.
- **Protocol v2 (9.0+)** enables array ingestion.
- Batch lines, send roughly in time order, and use dedup for idempotent pipelines.
