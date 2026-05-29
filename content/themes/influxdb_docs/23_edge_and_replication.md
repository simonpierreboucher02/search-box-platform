# InfluxDB
## 23. Edge and Replication

### Time Series at the Edge

Many time series workloads originate at the **edge** — factory floors, vehicles, remote sites, IoT gateways — where connectivity is intermittent and resources are limited. InfluxDB 3 Core's small footprint and single-binary deployment make it well suited as an **edge time series database** that captures data locally and forwards it upstream.

### Why Edge Deployments Need Replication

An edge node must:

1. **Capture data locally** even when disconnected (durability).
2. **Serve local queries** for on-site dashboards and control loops.
3. **Forward important data** to a central system for aggregation and long-term storage.

InfluxDB 3 addresses all three: local Core captures and serves data, and **replication** moves data to a central Enterprise cluster or Cloud.

### Edge-to-Central Replication

InfluxDB 3 supports **replicating data from edge instances to a central instance**. A lightweight **Core** node runs at the edge; a central **Enterprise** cluster or **Cloud** instance aggregates from many edges. This gives both **local availability** and **centralized analytics**.

```
[Edge Site A: Core] ──┐
[Edge Site B: Core] ──┼──► [Central: Enterprise cluster / Cloud]
[Edge Site C: Core] ──┘        (aggregation, long retention, dashboards)
```

### Object-Store-Based Replication Within a Cluster

Within an Enterprise cluster, nodes that share a `--cluster-id` and object-store `--bucket` achieve **read replication**: data persisted by one node becomes queryable from others. **Data replication occurs at a configurable interval**, which determines how quickly newly written data is visible across query nodes. This is the in-cluster form of replication (covered in the HA chapter).

### Patterns for Forwarding Edge Data

**1. Dual-write / forward via Telegraf.** Run Telegraf at the edge writing to both the local Core and a remote target, or use Telegraf's buffering to forward when connectivity returns.

```toml
# Telegraf at the edge: write locally and to central
[[outputs.influxdb_v2]]
  urls = ["http://localhost:8181"]      # local edge Core
  token = "apiv3_local"
  bucket = "edge"

[[outputs.influxdb_v2]]
  urls = ["https://central.example.com:8181"]   # central cluster/cloud
  token = "apiv3_central"
  bucket = "fleet"
  # Telegraf buffers and retries when central is unreachable
```

**2. Downsample at the edge, ship aggregates.** Use the edge Core's **Processing Engine** to downsample locally, then forward only aggregates upstream — saving bandwidth on constrained links.

**3. Object-store sync.** With edge nodes writing Parquet to a local or regional object store, sync that store to a central bucket; central queriers read the replicated Parquet.

### Handling Intermittent Connectivity

| Challenge | Mitigation |
|-----------|------------|
| Network outages | Local WAL + buffering; Telegraf retry buffers |
| Bandwidth limits | Downsample at edge; ship aggregates only |
| Late/out-of-order data | Idempotent writes (series+timestamp overwrite) |
| Clock skew | Sync edge clocks (NTP); send explicit timestamps |
| Limited storage | Short edge retention; expire after successful forward |

### Local-First Resilience

Because the edge Core persists locally (WAL + Parquet), data survives disconnection. Once connectivity returns, forwarding/replication catches up. Idempotent writes ensure replays do not create duplicates.

### Bandwidth Optimization

- **Downsample before sending** — forward 1-minute aggregates instead of raw 1-second data.
- **Compress** forwarded payloads (gzip).
- **Filter** — only forward measurements that matter centrally; keep verbose diagnostics local.
- **Batch** during connectivity windows.

### Edge Hardware Considerations

- Core runs as a single binary with modest CPU/RAM needs, suitable for gateways and small industrial PCs.
- Provision reliable local storage (SSD) for the WAL and recent Parquet.
- Use short local retention sized to the maximum expected disconnection window plus a safety margin.

### Key Takeaways

- InfluxDB 3 **Core** is a strong **edge** database: small footprint, local capture, local query.
- **Edge-to-central replication** forwards data from many Core edges to a central **Enterprise/Cloud** for aggregation and long retention.
- Use **Telegraf buffering, edge downsampling, and idempotent writes** to survive intermittent links and avoid duplicates.
- In-cluster **read replication** (shared cluster-id + object store) operates at a configurable interval.
