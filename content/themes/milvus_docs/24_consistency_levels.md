# Milvus
## 24. Consistency Levels

Milvus is a distributed system with asynchronous data propagation, so it offers tunable **consistency levels** that trade **data freshness** against **search latency**. Choosing the right level per workload is a key performance decision.

### The Four Levels

| Level | Guarantee | Latency | Typical use |
|-------|-----------|---------|-------------|
| **Strong** | Sees all data written before the request | Highest | Financial, order/billing systems |
| **Bounded** (Bounded Staleness) | Sees data up to a tolerable staleness window | Low | Recommendations, feeds (default) |
| **Session** | Sees your own writes within the same session | Low | Write-then-read in one client |
| **Eventual** | May miss recent writes; converges over time | Lowest | Analytics, best-effort search |

### How It Works: GuaranteeTs

Every read carries a **GuaranteeTs** (guarantee timestamp). A query node waits until it has applied all data up to that timestamp before answering. The consistency level controls how GuaranteeTs is set:

- **Strong** → GuaranteeTs = the newest system timestamp (wait for everything).
- **Bounded** → GuaranteeTs slightly behind newest (tolerate a small staleness window).
- **Session** → GuaranteeTs = your last write's timestamp (see your own writes).
- **Eventual** → GuaranteeTs = 0 (no waiting; read whatever is available).

### Setting Consistency Level

At collection creation (default for the collection):

```python
from pymilvus import MilvusClient

client.create_collection(
    collection_name="orders",
    dimension=768,
    consistency_level="Strong",     # Strong | Bounded | Session | Eventual
)
```

Per-search override (most flexible):

```python
results = client.search(
    collection_name="orders",
    data=[[...]],
    limit=10,
    consistency_level="Eventual",   # override just for this query
)
```

### Choosing a Level

```text
Need to read exactly what you just wrote, immediately?
  └─ Same client/session? → Session
  └─ Any client must see it? → Strong
Can tolerate slight staleness for speed?
  └─ Small bounded window? → Bounded   (good default)
  └─ Freshness unimportant? → Eventual (fastest)
```

### Concrete Scenarios

| Scenario | Recommended level |
|----------|-------------------|
| Payment/billing must never miss a write | Strong |
| Delete an item, then confirm it's gone on refresh | Session |
| Video/product recommendations | Bounded |
| Large-scale analytical similarity scan | Eventual |

### Latency Impact

- **Strong** forces query nodes to wait for the latest data to propagate, adding latency proportional to ingestion lag.
- **Eventual** never waits, giving the lowest, most predictable latency.
- **Bounded** is the pragmatic middle ground and is the **default** in modern Milvus.

### Important Caveats

- Consistency affects **read visibility of recent writes**, not durability — all writes are durable once acknowledged.
- The **default** is **Bounded** (changed from Strong historically) to favor latency.
- Set Strong only where business correctness truly requires it; it is the most expensive level.

### Key Takeaways

- Milvus offers Strong, Bounded, Session, and Eventual consistency, trading freshness for latency.
- The level controls the read's GuaranteeTs — how far the query node waits for data to propagate.
- Default is Bounded; use Strong for correctness-critical reads, Session for read-your-writes, Eventual for max speed.
- Set it per collection and override per query as needed.
