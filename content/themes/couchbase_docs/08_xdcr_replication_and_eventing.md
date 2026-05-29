# Couchbase
## 8. Cross Datacenter Replication (XDCR) & Eventing

Two services power data movement and reactive logic in Couchbase: **XDCR** replicates data between clusters across regions or datacenters, and the **Eventing Service** runs JavaScript functions in near real time when documents change. Both build on **DCP (Database Change Protocol)**, the high-throughput change stream underneath the cluster.

### DCP: The Foundation

**DCP** streams every document mutation (and deletion) in order, per vBucket. Intra-cluster replication, XDCR, indexing, Eventing, and the Analytics service all consume DCP streams. It guarantees ordered, resumable delivery so consumers can pick up where they left off after a restart.

### Cross Datacenter Replication (XDCR)

XDCR continuously replicates data from a **source bucket** in one cluster to a **target bucket** in another, typically in a different region or datacenter. Use it for disaster recovery, geo-locality (serve users near them), and data distribution.

**Topologies:**
- **One-way (unidirectional)** — source → target. Good for DR and read replicas.
- **Two-way (bidirectional / active-active)** — each cluster replicates to the other; both accept writes.
- **Multi-cluster** — chained or hub-and-spoke fan-out across many datacenters.

**Key capabilities:**
- **Scopes & collections mapping** — replicate specific scopes/collections and remap them on the target.
- **Quality of Service (QoS)** options to tune replication throughput.
- **Conflict resolution** for active-active: per-bucket strategy of **sequence-number (revID)** based or **timestamp (LWW – last-write-wins)** based.
- **Private endpoint connectivity** in Capella (including Azure) so replication traffic stays on a private network.
- **Filtering** by expression so only matching documents replicate.

**Set up a one-way replication (CLI):**

```bash
# 1) Register the remote (target) cluster as an XDCR reference
couchbase-cli xdcr-setup -c source-host:8091 -u Administrator -p password \
  --create --xdcr-cluster-name dr-east \
  --xdcr-hostname target-host:8091 \
  --xdcr-username Administrator \
  --xdcr-password password \
  --xdcr-secure-connection full

# 2) Create the replication from a source to a target bucket
couchbase-cli xdcr-replicate -c source-host:8091 -u Administrator -p password \
  --create \
  --xdcr-cluster-name dr-east \
  --xdcr-from-bucket app_data \
  --xdcr-to-bucket app_data
```

**Filtered, collection-mapped replication (REST excerpt):**

```bash
curl -u Administrator:password -X POST \
  http://source-host:8091/controller/createReplication \
  -d fromBucket=app_data -d toBucket=app_data \
  -d toCluster=dr-east \
  -d filterExpression='REGEXP_CONTAINS(META().id, "^order_")' \
  -d collectionsExplicitMapping=true
```

In Capella, configure XDCR through the cluster UI: select target cluster, choose one-way or two-way, map scopes/collections, and (optionally) use a private endpoint.

**Conflict resolution note:** choose the bucket's conflict-resolution mode (**revID/sequence** vs **timestamp/LWW**) at bucket creation—it cannot be changed later, and both ends of a replication must match.

### Couchbase Mobile + XDCR

Couchbase Mobile (App Services / Sync Gateway) now integrates with XDCR for **active-active disaster recovery** across regions—enabling zero-downtime failover for edge/mobile sync workloads.

### Eventing Service

The **Eventing Service** executes user-defined **JavaScript functions** in response to data changes (document mutations/deletions) or on **scheduled timers**, with near real-time latency. Use it for enrichment, cascading updates, denormalization, notifications, and TTL-based workflows.

**Function lifecycle handlers:**
- **`OnUpdate(doc, meta)`** — runs when a document is created or modified.
- **`OnDelete(meta, options)`** — runs when a document is deleted or expires.
- **`OnDeploy(action)`** — (new in 8.0) runs **once** when the function is deployed or resumed, before any mutations are processed—ideal for one-time setup.
- **Timers** — schedule future callbacks with `createTimer(...)`.

**Bucket bindings** map aliases used in code to source/target keyspaces, with `read` or `read+write` access.

**Example: enrich orders and write to a derived collection:**

```javascript
function OnUpdate(doc, meta) {
  // Only react to order documents
  if (doc.type !== "order") return;

  // 'derived' is a read+write bucket binding to app_data.tenant_acme.order_summary
  derived[meta.id] = {
    orderId: meta.id,
    customerId: doc.customerId,
    total: doc.total,
    summarizedAt: new Date().toISOString()
  };

  log("Summarized order", meta.id);
}

function OnDelete(meta, options) {
  delete derived[meta.id];   // keep the derived collection in sync
}

function OnDeploy(action) {
  log("Eventing function deployed/resumed:", action);
}
```

**Timer example (deferred work, e.g., expire a draft after 24h):**

```javascript
function OnUpdate(doc, meta) {
  if (doc.type === "draft") {
    const fireAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    createTimer(expireDraft, fireAt, meta.id, { id: meta.id });
  }
}

function expireDraft(context) {
  delete src[context.id];   // 'src' is a read+write binding to the source collection
}
```

The Eventing Service supports **scopes and collections** for both source and bindings. Deploy/manage functions via the Web Console, REST API, or `couchbase-cli`.

### XDCR vs. Eventing: When to Use Which

| Need | Use |
|------|-----|
| Replicate data to another region/cluster | **XDCR** |
| Active-active multi-region writes | **XDCR (bidirectional + LWW)** |
| Transform/enrich data on change | **Eventing** |
| Trigger notifications or cascading writes | **Eventing** |
| Scheduled/deferred per-document actions | **Eventing timers** |

### Key Takeaways

- **DCP** is the ordered, resumable change stream powering replication, indexing, Eventing, and Analytics.
- **XDCR** replicates buckets across clusters in **one-way, two-way (active-active), and multi-cluster** topologies, with **scope/collection mapping**, **filtering**, **QoS**, and Capella **private-endpoint** support.
- Active-active XDCR needs a matching **conflict-resolution mode** (revID/sequence or timestamp/LWW), set at bucket creation.
- The **Eventing Service** runs JS on `OnUpdate`/`OnDelete`/`OnDeploy` (new in 8.0) and **timers**, using bucket bindings scoped to collections.
- Choose **XDCR** for moving data between clusters; **Eventing** for reacting to and transforming data within a cluster.
