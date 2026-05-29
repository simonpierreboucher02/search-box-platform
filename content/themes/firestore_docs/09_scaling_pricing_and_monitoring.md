# Firebase Firestore
## 9. Scaling, Pricing & Monitoring

Firestore scales automatically, but **cost** and **performance** are driven by how you structure data and how many **operations** you perform. This chapter covers the pricing model, scaling limits and hotspotting, quotas, and monitoring.

### The Pricing Model

Firestore billing is primarily **per operation**, plus storage and network egress. (Pricing varies by region; figures below are representative of standard pricing — always confirm current rates.)

| Cost dimension | Approximate rate |
|----------------|------------------|
| **Document reads** | ~$0.06 per 100,000 (free tier) → ~$0.18 per 100,000 beyond |
| **Document writes** | ~$0.18 per 100,000 |
| **Document deletes** | ~$0.02 per 100,000 |
| **Stored data** | ~$0.18–$0.26 per GiB / month |
| **Network egress** | Standard Google Cloud egress rates |

The key insight: **operations**, not storage, dominate the bill for most apps. A single document read counts once per document returned.

### What Counts as a Read

- `getDoc` → **1 read** if the document exists.
- `getDocs`/query → **1 read per document returned** (an empty result still costs a minimum read).
- `onSnapshot` → **1 read per document** on initial load, then **1 read per changed document** on each update.
- A non-existent document fetch → **1 read** (charged as a document read).
- **Aggregation queries** (`count`, `sum`, `average`) are billed at a **fraction** of normal reads (per index entries scanned, with a small minimum) — far cheaper than reading every document.

### Free Tier (Spark / no-cost quota)

Firestore includes a **daily free quota**, roughly:

| Operation | Free daily quota |
|-----------|------------------|
| Reads | ~50,000 / day |
| Writes | ~20,000 / day |
| Deletes | ~20,000 / day |
| Stored data | ~1 GiB total |

The **Blaze (pay-as-you-go)** plan is required for Cloud Functions and usage beyond the free tier; the free quota still applies before charges begin.

### Scaling & Hotspotting

Firestore scales horizontally to **millions of concurrent connections** and very high throughput — but only if data and traffic are **well distributed**. The main pitfall is **hotspotting**: too many reads/writes to **lexicographically close** keys, causing contention errors.

**Causes and fixes:**

| Anti-pattern | Why it hotspots | Fix |
|--------------|-----------------|-----|
| Sequential document IDs (`user1`, `user2`, ...) | Writes cluster on adjacent key ranges | Use **auto-generated IDs** |
| Monotonically increasing field indexed (e.g., `timestamp` written by all clients) | Index writes cluster | Shard or add a random prefix |
| All writes to one document | Single-doc write limit (~1/sec sustained per doc) | **Distributed counters** (sharding) |
| Rapid ramp-up of traffic | Backend hasn't "warmed up" splits | Follow the **500/50/5 rule** |

#### The 500/50/5 rule

When ramping write traffic to a new collection, start at a max of **500 operations/second**, then increase traffic by **50%** every **5 minutes**. This lets Firestore split key ranges to absorb load smoothly.

#### Distributed counters

To exceed the single-document write rate (sustained ~1 write/sec), shard a counter across N documents and sum them on read:

```javascript
// Increment a random shard
import { doc, updateDoc, increment } from "firebase/firestore";

const numShards = 10;
const shardId = Math.floor(Math.random() * numShards);
await updateDoc(doc(db, "counters/global/shards", String(shardId)), {
  count: increment(1)
});

// Read total = sum of all shards (use an aggregation query for efficiency)
```

### Key Limits & Quotas

| Limit | Value |
|-------|-------|
| Max document size | **1 MiB** |
| Max writes per transaction / batch | **500** |
| Sustained writes to a single document | ~**1 per second** (soft) |
| Max depth of subcollections | **100** |
| Max index entries per document | **40,000** |
| Max field value size | **1 MiB** (within doc limit) |
| Active listeners per client | **100** (default) |
| Composite indexes per database | **200** (default, can be raised) |

### Monitoring

Firestore integrates with **Google Cloud Monitoring** and **Cloud Logging**. In 2026, the guidance is **proactive monitoring**, not reactive.

#### Set up budget & cost alerts

In the Google Cloud Console → **Billing → Budgets & alerts**, create a budget and trigger alerts at **50%, 75%, and 100%** of expected monthly spend.

#### Build monitoring dashboards

Use **Cloud Monitoring** to track key metrics in real time:

- `firestore.googleapis.com/document/read_count`
- `firestore.googleapis.com/document/write_count`
- `firestore.googleapis.com/document/delete_count`
- Active connections and listener counts.

Create **alerting policies** for unusual spikes that may indicate inefficient queries or app bugs (a single bad query run frequently can dramatically inflate cost).

#### Profile expensive queries

- Use the **Firestore Usage** tab in the Firebase Console for per-day operation counts.
- Use **Query Explain** (`explain` / `analyze` options) to inspect how many index entries and documents a query scans before optimizing.
- Use **Cloud Logging** to find queries scanning large numbers of documents.

```javascript
// Query Explain (analyze=true executes and returns metrics)
import { getDocs } from "firebase/firestore";
const explain = await getDocs(q, { explainOptions: { analyze: true } });
console.log(explain.explainMetrics);
```

### Multi-Region vs. Regional

Your database **location** affects both cost and resilience:

| Location type | Latency | Availability | Cost |
|---------------|---------|--------------|------|
| **Regional** (e.g., `us-central1`) | Lowest within region | Single-region SLA | Lower storage/op cost |
| **Multi-region** (e.g., `nam5`, `eur3`) | Slightly higher | Survives a full region outage | Higher cost |

The location is **permanent** once chosen. Pick **multi-region** for high-availability production workloads serving a broad geography; pick **regional** for cost-sensitive or latency-critical single-area apps.

### Cost-Optimization Strategies

- **Limit result sets** with `limit()` and **paginate** instead of reading whole collections.
- Use **aggregation queries** instead of downloading documents to count/sum.
- **Cache** frequently read, rarely changing data (offline cache, CDN, or app-level cache).
- **Detach listeners** when views close to stop billed updates.
- **Denormalize** to avoid multiple reads, but balance against extra write cost.
- **Disable indexing** on fields you never query to cut write and storage cost.
- Batch related writes to reduce round trips (not to reduce per-op cost — each op still counts).

### Key Takeaways

- Billing is dominated by **operations** (reads/writes/deletes), then **storage** and **egress**; a free daily quota applies.
- Every returned document is a **read**; listeners bill the initial load plus each changed document; **aggregations are far cheaper**.
- Avoid **hotspotting**: use **auto IDs**, follow the **500/50/5** ramp rule, and use **distributed counters** for high-write documents.
- Respect limits: **1 MiB/doc**, **500 ops/transaction**, ~**1 write/sec per doc**, **100 listeners/client**.
- Monitor proactively with **Cloud Monitoring**, **budget alerts**, the **Usage** tab, and **Query Explain**.
- Optimize cost by limiting/paginating reads, caching, aggregating, detaching listeners, and trimming indexes.
