# InfluxDB
## 27. Real-World Use Cases

### Where InfluxDB Excels

InfluxDB is purpose-built for **timestamped, append-heavy, range-queried** data. Below are common production use cases with representative schemas and queries.

### 1. Infrastructure and Application Monitoring

The classic DevOps use case: collect system and app metrics with Telegraf, store in InfluxDB, dashboard in Grafana.

```
cpu,host=web01,region=us-east usage_user=23.5,usage_system=12.1
mem,host=web01 used_percent=68.2,available=4294967296i
http_requests,host=web01,endpoint=/api,status=200 count=1i,latency_ms=42.0
```

```sql
-- P95 API latency over the last hour, per endpoint
SELECT endpoint,
       approx_percentile_cont(latency_ms, 0.95) AS p95
FROM http_requests
WHERE time >= now() - INTERVAL '1 hour'
GROUP BY endpoint;
```

### 2. IoT and Sensor Telemetry

Millions of devices emitting readings. v3's unlimited cardinality makes per-device tagging trivial.

```
reading,device=sensor-48213,site=plant-a,type=temperature value=72.4
reading,device=sensor-48213,site=plant-a,type=vibration   value=0.12
```

```sql
-- Average temperature per site, 5-minute buckets
SELECT date_bin(INTERVAL '5 minutes', time) AS t, site, mean(value) AS temp
FROM reading
WHERE type = 'temperature' AND time >= now() - INTERVAL '6 hours'
GROUP BY t, site ORDER BY t;
```

Edge pattern: lightweight **Core** at each plant captures locally and replicates to a central **Enterprise** cluster.

### 3. Industrial / Manufacturing (Historian)

InfluxDB serves as a modern process historian, ingesting PLC/SCADA data via MQTT or OPC-UA (through Telegraf).

```
machine,line=L1,equipment=press42 temperature=180.5,pressure=2.1,cycle_count=10234i,state="running"
```

```sql
-- Downtime detection: count state transitions
SELECT equipment, count(*) AS stops
FROM machine
WHERE state = 'stopped' AND time >= now() - INTERVAL '1 day'
GROUP BY equipment;
```

### 4. Energy and Utilities (Smart Metering)

```
power,meter=M-9921,feeder=F3 kw=4.21,kwh=10234.5,voltage=239.8
```

```sql
-- Hourly energy consumption per feeder
SELECT date_bin(INTERVAL '1 hour', time) AS h, feeder,
       max(kwh) - min(kwh) AS consumption_kwh
FROM power
WHERE time >= now() - INTERVAL '1 day'
GROUP BY h, feeder ORDER BY h;
```

### 5. Financial / Market Data

High-frequency ticks and order book snapshots benefit from fast ingest and columnar analytics.

```
trade,symbol=AAPL,exchange=NASDAQ price=189.42,size=100i
quote,symbol=AAPL bid=189.40,ask=189.44
```

```sql
-- OHLC candles per minute
SELECT date_bin(INTERVAL '1 minute', time) AS minute, symbol,
       first(price) AS open, max(price) AS high,
       min(price) AS low, last(price) AS close
FROM trade
WHERE symbol = 'AAPL' AND time >= now() - INTERVAL '1 day'
GROUP BY minute, symbol ORDER BY minute;
```

### 6. Network and Telecom Monitoring

```
interface,device=router7,if=eth0 in_octets=10293812i,out_octets=8273612i,errors=0i
```

```sql
-- Bandwidth (bytes/sec) via window function on counter deltas
SELECT time, device, if,
       (in_octets - lag(in_octets) OVER (PARTITION BY device, if ORDER BY time))
         AS in_bytes_delta
FROM interface
WHERE time >= now() - INTERVAL '1 hour';
```

### 7. Application and Product Analytics / Events

Event streams with high-cardinality user/session identifiers — now practical in v3.

```
event,name=checkout,user=u-44213,plan=pro amount=49.99,success=true
```

```sql
-- Conversion count per plan, last 7 days
SELECT plan, count(*) AS checkouts, sum(amount) AS revenue
FROM event
WHERE name = 'checkout' AND success = true
  AND time >= now() - INTERVAL '7 days'
GROUP BY plan;
```

### 8. Observability Backend for Metrics

InfluxDB 3 can serve as a long-term metrics store behind Prometheus (remote write) or as a Telegraf target, offering cheaper long retention via object storage and SQL analytics over metrics.

### Use Case Fit Summary

| Domain | Why InfluxDB fits |
|--------|-------------------|
| Infra/app monitoring | Telegraf + Grafana, high write rate |
| IoT/sensors | Unlimited device cardinality, edge Core |
| Industrial historian | MQTT/OPC ingestion, long retention |
| Energy/utilities | Counter math, downsampling |
| Financial | Fast ingest, columnar analytics, OHLC |
| Network/telecom | Counter deltas, window functions |
| Product analytics | High-cardinality identifiers in v3 |

### When NOT to Use InfluxDB

- Heavy **transactional/relational** workloads with frequent updates and joins across many entities (use a RDBMS).
- Document or key-value access patterns (use a document/KV store).
- Data with **no time dimension** or where time is irrelevant to access patterns.

### Key Takeaways

- InfluxDB fits any **timestamped, append-heavy, range-queried** workload: monitoring, IoT, industrial, energy, finance, network, and analytics.
- v3's **unlimited cardinality** unlocks per-device/per-user tagging that was impractical in TSM.
- Use **SQL** features (window functions, `date_bin`, percentiles) for rich time-series analytics like OHLC candles and counter deltas.
- It is **not** a fit for transactional/relational or non-time-series workloads.
