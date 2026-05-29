# InfluxDB
## 29. Troubleshooting and Common Pitfalls

### A Diagnostic Mindset

Most InfluxDB problems fall into a few categories: **write rejections**, **slow or failing queries**, **resource exhaustion**, **storage growth**, and **connectivity/auth issues**. Work from symptoms to the layer (client, write path, storage, query) responsible.

### Write Problems

**Symptom: writes rejected with 400 / parse error.**

- **Cause:** malformed line protocol (whitespace, escaping). Recheck the single-space boundaries between tag set, field set, and timestamp.
- **Cause:** **type conflict** — writing a string to a column previously typed float (or vice versa). A column's type is fixed on first write.
- **Cause:** **column conflict** — a tag and field share a name within a table.

```
# WRONG (extra space breaks field/timestamp boundary)
cpu,host=a  usage=0.4 1700000000000000000

# RIGHT
cpu,host=a usage=0.4 1700000000000000000
```

Use **Explorer's line protocol preview** to see the parsed schema and errors before committing.

**Symptom: 401 Unauthorized.**

- Missing/invalid token, or token lacks permission for the database. Verify `Authorization: Bearer apiv3_...` and the token's scope.

**Symptom: 429 / 503 under load.**

- Server overloaded. Add **backoff and retries**, **batch** larger, and consider scaling ingest nodes.

**Symptom: low write throughput.**

- One-point-per-request writes. **Batch thousands of lines**, enable gzip, and use async clients.

### Query Problems

**Symptom: slow queries.**

- **No time bound** → full scans. Always add `WHERE time >= ...`.
- `SELECT *` on wide tables. Project only needed columns.
- Scanning raw data for long ranges. Query **downsampled tables**.
- Confirm pruning with `EXPLAIN`:

```sql
EXPLAIN SELECT mean(temp) FROM home
WHERE time >= now() - INTERVAL '1 hour' GROUP BY room;
```

**Symptom: empty results when data should exist.**

- Time range excludes the data (check timezone/UTC).
- Wrong database/table name; case sensitivity.
- Recently written data not yet visible across query nodes (replication interval) — wait or query the ingest node.

**Symptom: InfluxQL behaves unexpectedly in v3.**

- Some legacy InfluxQL features (e.g., `SELECT INTO`, certain `SHOW` variants) differ or are unsupported in v3. Use SQL or the Processing Engine.

### Resource Problems

**Symptom: high memory usage / OOM.**

- The ingester buffers in Arrow; high write bursts inflate memory. Increase RAM, reduce buffer/flush interval, or scale ingest nodes.
- Large/unbounded queries pulling huge result sets. Stream results; bound time; aggregate server-side.

**Symptom: disk filling (WAL directory).**

- WAL not flushing to object store (object-store connectivity/latency). Check object-store health and credentials.

**Symptom: compaction backlog / many small files.**

- Compactor under-resourced or contended. In Enterprise, isolate compaction on a **dedicated node** and scale it vertically.

### Storage Growth

**Symptom: object storage growing unexpectedly.**

- No retention set → indefinite growth. Set a **retention period** on the database.
- No downsampling → raw high-resolution data accumulating. Add **downsampling** + tiered retention.
- Old Parquet not expiring — verify retention enforcement and catalog updates.

### Connectivity and Cluster Issues

**Symptom: query node can't see another node's writes (Enterprise).**

- Nodes must share the same **`--cluster-id`** and **object-store bucket**. Verify both.
- Data becomes visible after persistence + the **replication interval**; brief lag is expected.

**Symptom: object store errors.**

- Wrong credentials/region/endpoint. For S3-compatible stores, ensure `--aws-endpoint` and `--aws-allow-http` (if non-TLS) are set.

### Legacy (TSM) Pitfalls

| Pitfall (v1/v2) | Fix |
|-----------------|-----|
| Cardinality explosion / OOM | Keep unbounded IDs out of tags |
| `SHOW SERIES CARDINALITY` very high | Redesign schema; move IDs to fields |
| Slow `GROUP BY` on huge series | Downsample; bound time |

### Diagnostic Toolkit

```bash
# Health
curl http://localhost:8181/health
curl http://localhost:8181/ping

# Metrics
curl http://localhost:8181/metrics

# Logs
journalctl -u influxdb3 -f
influxdb3 serve ... --log-filter debug   # raise verbosity temporarily
```

```sql
-- Inspect schema width
SHOW TABLES;
SHOW COLUMNS FROM home;

-- Verify pruning
EXPLAIN ANALYZE SELECT ... ;
```

### Pitfall Quick-Reference

| Pitfall | Avoid by |
|---------|----------|
| Unbounded-time queries | Always bound time |
| One-point writes | Batch thousands per request |
| `SELECT *` on wide tables | Project columns |
| No retention | Set retention + downsampling |
| Type/column conflicts | Consistent names and types |
| Compaction contention | Dedicated compactor node |
| Using admin token in apps | Least-privilege scoped tokens |
| Expecting Flux in v3 | Use SQL/InfluxQL/Processing Engine |

### Key Takeaways

- Classify issues by layer: **write rejections** (format/type/auth), **slow queries** (no time bound, `SELECT *`), **resources** (Arrow buffer memory, WAL disk), and **storage** (retention/downsampling).
- Use `/health`, `/metrics`, logs, and **`EXPLAIN`** to diagnose; **Explorer preview** to catch line-protocol errors early.
- In Enterprise, verify shared **cluster-id + bucket** and account for the **replication interval**.
- Remember v3 specifics: **no Flux**, **type/column conflicts fail writes**, and **cardinality is no longer the enemy** — schema width is.
