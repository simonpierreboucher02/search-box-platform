# OpenTSDB
## 9. Ingestion Via The HTTP /api/put Endpoint

The **HTTP `/api/put`** endpoint is the production-grade ingestion path. It accepts JSON,
batches many points per request, reports per-point success/failure, and handles UTF-8
correctly — everything the telnet protocol lacks.

### Basic Single-Point Put

```bash
curl -X POST http://tsd:4242/api/put \
  -H 'Content-Type: application/json' \
  -d '{
    "metric": "sys.cpu.user",
    "timestamp": 1465920000,
    "value": 42.5,
    "tags": { "host": "web01", "dc": "lga" }
  }'
```

By default a fully successful request returns **HTTP 204 No Content** with an empty body.

### Batching Multiple Points

Send an **array** of objects. The points need not be related; each is processed
independently:

```bash
curl -X POST http://tsd:4242/api/put \
  -H 'Content-Type: application/json' \
  -d '[
    { "metric":"sys.cpu.user",   "timestamp":1465920000, "value":42.5,
      "tags":{"host":"web01","dc":"lga"} },
    { "metric":"sys.cpu.system", "timestamp":1465920000, "value":3.2,
      "tags":{"host":"web01","dc":"lga"} },
    { "metric":"net.bytes.in",   "timestamp":1465920000, "value":998877,
      "tags":{"host":"web01","iface":"eth0"} }
  ]'
```

Batching is the single biggest throughput win — amortize HTTP overhead across hundreds or
thousands of points per request.

### Query-String Modifiers

`/api/put` accepts flags that change the response:

| Modifier | Effect |
|----------|--------|
| `?details` | Return a JSON body listing `success`, `failed`, and per-error reasons. |
| `?summary` | Return only counts of stored vs. failed points. |
| `?sync` | Block until points are flushed to HBase before responding. |
| `?sync_timeout=<ms>` | Bound the `sync` wait. |

### Getting Acknowledgements With `?details`

```bash
curl -X POST 'http://tsd:4242/api/put?details' \
  -H 'Content-Type: application/json' \
  -d '[
    { "metric":"sys.cpu.user","timestamp":1465920000,"value":42.5,
      "tags":{"host":"web01"} },
    { "metric":"bad..metric","timestamp":1465920000,"value":1,
      "tags":{"host":"web01"} }
  ]'
```

Response:

```json
{
  "success": 1,
  "failed": 1,
  "errors": [
    {
      "datapoint": {
        "metric": "bad..metric",
        "timestamp": 1465920000,
        "value": 1,
        "tags": { "host": "web01" }
      },
      "error": "Invalid metric name"
    }
  ]
}
```

This is the recommended mode for any client that must guarantee delivery — inspect `failed`
and retry the listed points.

### Millisecond Timestamps

A 13-digit timestamp is interpreted as **milliseconds**:

```json
{ "metric":"sys.cpu.user","timestamp":1465920000123,"value":42.5,
  "tags":{"host":"web01"} }
```

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| `204` | All points stored, no body (default mode). |
| `200` | Stored, with body (when `?details`/`?summary`). |
| `400` | Some or all points invalid (with `?details` body). |
| `413` | Request body exceeds `tsd.http.request.max_chunk`. |
| `500` | Server/HBase error. |

### Chunked And Large Requests

Enable chunked requests for large batches:

```properties
tsd.http.request.enable_chunked = true
tsd.http.request.max_chunk = 65536
```

### Compression

Send `Content-Encoding: gzip` with a gzipped body to cut network cost on large batches; the
TSD decompresses automatically.

```bash
gzip -c points.json | curl -X POST 'http://tsd:4242/api/put?details' \
  -H 'Content-Type: application/json' \
  -H 'Content-Encoding: gzip' --data-binary @-
```

### Production Client Pattern

1. **Buffer** points client-side.
2. **Batch** them (e.g., 1,000 per request).
3. POST to `?details`.
4. **Retry** only the `failed` points with backoff.
5. Front multiple TSDs with a load balancer for horizontal write scale.

### Key Takeaways

- `/api/put` takes a JSON object or **array**; default success is **HTTP 204**.
- Use **`?details`** for per-point acknowledgements and reliable retries.
- **Batch** and optionally **gzip** to maximize throughput.
- Prefer HTTP over telnet for Unicode, acknowledgements, and large-scale ingestion.

### References

- /api/put: https://opentsdb.net/docs/build/html/api_http/put.html
- HTTP API: https://opentsdb.net/http-api.html
