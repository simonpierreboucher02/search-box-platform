# OpenTSDB
## 19. Scaling And Multiple TSDs

OpenTSDB scales by exploiting the **statelessness** of the TSD: run more of them. This topic
covers horizontal scaling patterns, load balancing, separating read and write traffic, and
how scaling the TSD tier interacts with scaling HBase.

### The Fundamental Property

Each TSD is **independent — no master, no shared state, no peer coordination**. All durable
state lives in HBase. Therefore:

- Any TSD can accept any write.
- Any TSD can serve any query.
- Adding/removing TSDs requires no rebalancing.

This makes the TSD tier trivially horizontally scalable.

### Load Balancing TSDs

Put TSDs behind a TCP load balancer on port 4242. Both the telnet and HTTP protocols ride
the same port, so one VIP serves both.

HAProxy example:

```
frontend tsd_in
    bind *:4242
    mode tcp
    default_backend tsd_pool

backend tsd_pool
    mode tcp
    balance leastconn
    option tcp-check
    server tsd1 10.0.0.11:4242 check
    server tsd2 10.0.0.12:4242 check
    server tsd3 10.0.0.13:4242 check
```

Clients (tcollector, apps, Grafana) target the VIP; the LB spreads connections and removes
failed TSDs from rotation.

### Separating Write And Read Pools

Writes and queries have very different resource profiles. A common large-scale pattern is to
run **two TSD pools**:

```
  Agents/tcollector ---> [ Write TSD pool ] ---> HBase
  Grafana/Bosun     ---> [ Read  TSD pool ] ---> HBase
```

Benefits:

- A heavy ad-hoc query cannot starve the ingestion path.
- Each pool can be tuned and scaled independently (e.g., bigger heaps on read TSDs, more
  worker threads on write TSDs).
- Query timeouts/limits on the read pool protect ingestion entirely.

### Scaling The Storage Tier

The TSD tier and HBase tier scale **independently**:

- **Write throughput limited?** Add TSDs *and* RegionServers; ensure **salting +
  pre-splitting** spread writes across the new RegionServers.
- **Query throughput limited?** Add read TSDs and RegionServers; ensure scans are bounded
  and use `explicitTags`/rollups.
- **Storage capacity limited?** Add HDFS DataNodes / RegionServers; rely on TTL for
  retention.

A bigger TSD fleet only helps if HBase can absorb the resulting RPC load — always scale both
sides together.

### Avoiding Write Hotspots At Scale

More TSDs writing time-ordered keys still concentrate on the newest region without salting.
At scale, **salting is effectively mandatory**:

```properties
tsd.storage.salt.width   = 1
tsd.storage.salt.buckets = <multiple of RegionServer count>
```

Remember salting is permanent — decide before large-scale ingest.

### UID Contention Under Many Writers

Many TSDs minting **new** UIDs simultaneously contend on the `tsdb-uid` counter rows.
Mitigate by:

- **Pre-assigning** UIDs for the known schema.
- Enabling **random UID assignment** (`tsd.core.uid.random_metrics = true`).
- Keeping tag-value cardinality bounded so new-name churn is low.

### Capacity Planning

Estimate from data rate:

```
points/sec = hosts × metrics_per_host × (1 / sample_interval)
bytes/day  ≈ points/sec × 86400 × bytes_per_point_after_compression
```

Use this to size RegionServers, HDFS capacity, and the TSD fleet. Datto, for example,
documented building OpenTSDB for 10,000 hosts by scaling both tiers and tuning HBase
aggressively.

### Multi-Datacenter Considerations

OpenTSDB has no built-in cross-DC replication; it relies on **HBase replication** (or
dual-writing from clients). Common approaches:

- **HBase cluster replication** to a standby region.
- **Dual-write** from collection agents to two independent OpenTSDB clusters.

### Operational Tips

- Use **rolling restarts** of TSDs behind the LB for zero-downtime upgrades.
- Keep all TSDs on an **identical config** (especially salting and table names).
- Health-check via `/api/version`; deep-check via `/api/stats`.

### Key Takeaways

- TSDs are **stateless** — scale by adding instances behind a TCP load balancer.
- Separate **read** and **write** pools so queries can't starve ingestion.
- Scale **TSDs and HBase together**; salting + pre-splitting prevent write hotspots.
- Use **HBase replication** or **dual-writes** for multi-DC; pre-assign UIDs to avoid
  contention.

### References

- Architecture: https://opentsdb.net/overview.html
- Datto case study: https://datto.engineering/post/building-opentsdb-for-10-000-hosts
