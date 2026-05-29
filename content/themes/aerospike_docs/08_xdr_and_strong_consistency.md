# Aerospike
## 8. Cross Datacenter Replication (XDR) and Strong Consistency

Geo-distribution and correctness guarantees are Enterprise capabilities. **Cross Datacenter Replication (XDR)** asynchronously replicates data between clusters across regions; **Strong Consistency (SC)** mode guarantees no committed write is lost or read stale within a cluster. This chapter covers both.

### 8.1 What XDR Does

XDR ships record changes from a **source** cluster to one or more **destination (remote)** clusters over higher-latency links (typically WANs). The source node **commits the write locally first**, then asynchronously forwards the change — so client latency is unaffected by inter-cluster distance.

Use cases:

- **Disaster recovery** — a warm standby in another region.
- **Geo-local reads** — place data near users worldwide.
- **Data aggregation** — many edge clusters shipping into a central cluster.
- **Migration** — move data between clusters with no downtime.

### 8.2 XDR Topologies

| Topology | Description | Notes |
| --- | --- | --- |
| **Active-Passive** | One active cluster ships to a passive standby | Simplest; supports SC version ordering (7.2+) |
| **Active-Active** | Both clusters take writes and ship to each other | Risk of conflicting concurrent writes; needs partitioned ownership or bin convergence |
| **Star / Hub** | Many sources ship to a central hub | Common for aggregation |
| **Chain / Mesh** | Multi-hop forwarding | Advanced routing |

> Active-active is **not** suitable when the same record can be written simultaneously in both clusters — there is no way to avoid such conflicts. The typical pattern keeps writes for a given record associated with one cluster, with the other as a hot backup.

### 8.3 Configuring XDR

XDR is configured in the `xdr` stanza of `aerospike.conf`. A **datacenter (dc)** block defines a destination, and **namespace** sub-stanzas select what to ship.

```ini
xdr {
    dc dr_east {
        node-address-port 10.20.0.1 3000
        node-address-port 10.20.0.2 3000

        namespace ssd {
            # Ship everything by default; or restrict to specific sets / bins
            # ship-only-specified-sets true
            # ship-set important_set
            bin-policy all                 # ship all bins
            # forward true                 # forward records that arrived via XDR (mesh)
        }
    }
}
```

Dynamically manage XDR with asadm (no restart):

```bash
asadm -e "manage config xdr create dc dr_west"
asadm -e "manage config xdr dc dr_west add node 10.30.0.1:3000"
asadm -e "manage config xdr dc dr_west add namespace ssd"

# Monitor XDR shipping
asadm -e "show statistics xdr"
asinfo -v "get-stats:context=xdr;dc=dr_east"
```

### 8.4 The XDR Record Shipment Lifecycle

1. A write commits on the source master node.
2. The change is recorded for XDR (a per-DC shipping position tracks progress).
3. XDR threads read the change and **ship** the record (latest version) to destination nodes.
4. The destination applies the write like a normal client write.
5. **Lag** (`lag` / `recovery`) and throughput are tracked per DC and namespace.

Because XDR ships the **current** record (not a per-operation log), if a record changes several times before shipping, only the latest version is sent — efficient but inherently last-write-wins across clusters.

### 8.5 Strong Consistency (SC) Mode

By default Aerospike namespaces run in **Available (AP)** mode. **Strong Consistency** mode guarantees linearizable/sequential consistency: a committed write is never lost and reads never return stale committed data, even across node failures and network partitions.

Enable SC per namespace:

```ini
namespace ssd {
    replication-factor 2
    strong-consistency true
    storage-engine device { device /dev/nvme0n1 }
}
```

SC requires an authoritative **roster** — the explicit set of nodes that should be in the cluster:

```bash
# Stage the currently observed nodes as the roster, then apply
asadm -e "manage roster stage observed ns ssd"
asadm -e "manage recluster"

# Verify
asinfo -v "roster:namespace=ssd"
```

In SC mode:

- The cluster prefers **unavailability of affected partitions** over returning inconsistent data during a split.
- Deletes must be **durable** (`durable_delete`) so they create tombstones rather than disappearing and resurrecting on rebalance.
- Reads can be **linearizable** (strongest, may cost extra coordination) or **session/sequential** consistent depending on the read policy.

```python
from aerospike import POLICY_READ_MODE_SC_LINEARIZE
(key, meta, bins) = client.get(
    key,
    policy={"read_mode_sc": POLICY_READ_MODE_SC_LINEARIZE},
)

# Durable delete (required in SC)
client.remove(key, policy={"durable_delete": True})
```

### 8.6 XDR with Strong Consistency

Historically XDR could not guarantee strong consistency across clusters. Starting with **Database 7.2**, **active-passive XDR can preserve strong-consistency version ordering** without relying on bin convergence — the destination applies versions in source order. The `sc-replication-wait-ms` parameter introduces a small delay so XDR does not ship a record before its in-cluster replication completes.

```ini
namespace ssd {
    strong-consistency true
    sc-replication-wait-ms 100      # wait before shipping to preserve ordering
}
```

> XDR can still never guarantee strong consistency in a true active-active setup, because simultaneous writes to the same record in both clusters are unavoidable conflicts.

### 8.7 Multi-Site Clustering (Alternative to XDR)

For synchronous geo-replication with SC guarantees within a single stretched cluster, Aerospike supports **multi-site clustering** (introduced in Database 5): one cluster spanning multiple sites with rack/site-aware replica placement. This gives synchronous strong consistency across sites at the cost of cross-site write latency — distinct from XDR's asynchronous model.

### Key Takeaways

- **XDR** asynchronously ships committed changes between clusters over WANs; the source commits first, so client latency is unaffected.
- Supported topologies include **active-passive**, **active-active**, **star/hub**, and **mesh**; active-active is unsafe when the same record is written in both clusters concurrently.
- XDR ships the **latest** record version (last-write-wins across clusters) and tracks per-DC **lag** and throughput.
- **Strong Consistency** mode (`strong-consistency true` + an explicit **roster**) guarantees no lost/stale committed writes and requires **durable deletes**.
- Since **7.2**, active-passive XDR can preserve SC version ordering using `sc-replication-wait-ms`; for synchronous cross-site SC, use **multi-site clustering** instead.
