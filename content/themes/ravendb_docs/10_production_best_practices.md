# RavenDB
## 10. Production Best Practices

This final chapter distills the operational and modeling wisdom for running RavenDB well in production: **document modeling**, **session discipline**, **indexing strategy**, **cluster sizing**, **performance tuning**, **consistency choices**, and an **operational checklist**.

### Document Modeling

RavenDB rewards modeling around **aggregates** — store together what you read and write together.

- **Embed** data that belongs to the document's lifecycle (order lines inside an order). This keeps reads/writes atomic and single-round-trip.
- **Reference by ID** entities with independent lifecycles or many relationships (a product referenced by many orders), and use **`Include`** to fetch them efficiently.
- **Denormalize** small, slowly-changing values you frequently read (store `CompanyName` on an order alongside `CompanyId`).
- Keep documents **reasonably sized** (typically well under a few hundred KB). Huge, ever-growing arrays are an anti-pattern — use **time series**, **counters**, or separate documents instead.
- Use **human-readable, hierarchical IDs** (`orders/2026/00123`) for grouping and locality.

```json
{
    "CompanyId": "companies/1-A",
    "CompanyName": "Acme",            // denormalized for fast reads
    "OrderedAt": "2026-05-29T10:00:00Z",
    "Lines": [                        // embedded - read/written together
        { "ProductId": "products/1-A", "ProductName": "Chai", "Quantity": 2 }
    ]
}
```

### Session Discipline

| Do                                                        | Don't                                              |
|-----------------------------------------------------------|----------------------------------------------------|
| One **short-lived session per request/operation**.        | Reuse a session across requests or threads.        |
| Call **`SaveChanges()` once** at the end (one batch).     | Call `SaveChanges()` in a loop per entity.         |
| Use **`Include`** to preload related docs.                | Cause N+1 with repeated `Load` in a loop.          |
| Use **projections/`Select`** to fetch only needed fields. | Load full documents to read one field.             |
| Use the **async API** in server apps.                     | Block on async calls (`.Result`/`.Wait()`).        |
| Use **bulk insert** for large imports.                     | Store millions of docs through a normal session.   |

The default **30-requests-per-session** cap exists to catch N+1 bugs — respect it rather than raising it blindly.

### Indexing Strategy

- **Let auto indexes do their job** for evolving query patterns; they self-merge and self-tune.
- Promote heavily-used or complex queries to **static indexes** for control, full-text tuning, and aggregation.
- Use **map-reduce indexes** for aggregations so the cost is paid at index time, not query time.
- Prefer **Corax** for new indexes (faster indexing, faster cold start, lower memory); reserve Lucene only where a specific analyzer/feature requires it.
- **Limit index count** — each index consumes CPU/IO to maintain. Consolidate overlapping indexes.
- Avoid expensive work in map functions; keep them deterministic and cheap.
- Monitor and treat **stale indexes** and **index errors** as first-class signals.

### Consistency Choices

Pick the right consistency level per operation:

| Need                                            | Tool                                          |
|-------------------------------------------------|-----------------------------------------------|
| Read your own write by **ID**                   | Just load — always ACID on the node.          |
| Read your own write by **query**                | `WaitForNonStaleResults` (use sparingly).     |
| **Cluster-wide uniqueness/atomicity**           | **Cluster-wide transaction** + compare-exchange. |
| Maximum write throughput, accept tiny risk      | **Lazy** transaction mode / bulk insert.      |
| Default                                          | **Safe** mode (fsync per commit).             |

Do **not** sprinkle `WaitForNonStaleResults` everywhere — it serializes against indexing and hurts throughput. Use it only where stale reads are unacceptable.

### Cluster Sizing & Topology

- Use an **odd number of nodes** (3, 5, 7) for quorum tolerance; **3 is the typical minimum** for HA.
- Set a **replication factor** of at least **2–3** for production databases.
- Spread nodes across **availability zones**; use **external replication** for cross-region DR.
- Add **watcher** nodes for read scale-out without affecting quorum.
- Use **sharding** only when a single node truly cannot hold the dataset; it adds operational complexity.
- Configure **client load-balancing** (`ReadBalanceBehavior.FastestNode` or `RoundRobin`) to spread read load.

### Performance Tuning

- **Hardware:** Voron is memory-mapped — give it **fast NVMe SSDs** and enough RAM to keep the working set in the OS page cache. Healthy **`fsync` latency** is critical to write throughput.
- **Batch writes** via a single `SaveChanges` or bulk insert; avoid chatty per-document round-trips.
- **Project and page** large result sets; **stream** when materializing everything would be costly.
- **Cache:** the client caches query/document responses keyed by change vector — leverage it; don't disable caching without reason.
- **Compression:** enable **document compression** for large collections to reduce storage and IO.
- Keep **journals on fast storage**; ensure the data directory isn't on a network filesystem with poor `fsync` semantics.

```csharp
// Enable document compression for selected collections
store.Maintenance.Send(new UpdateDocumentsCompressionConfigurationOperation(
    new DocumentsCompressionConfiguration(compressRevisions: true, "Orders", "Products")));
```

### Schema/Index Deployment

- Deploy index definitions from your application at startup with `IndexCreation.CreateIndexes(...)` so they are versioned with your code.
- Use **side-by-side indexing** (RavenDB builds the new version alongside the old, then swaps) so index changes don't disrupt live queries.
- Keep index definitions in source control alongside the application.

### Operational Checklist

- [ ] Secured server (HTTPS + client certificates), `UnsecuredAccessAllowed = None`.
- [ ] Encryption at rest enabled for sensitive databases (Enterprise).
- [ ] Scheduled **full + incremental backups** to off-site storage, **encrypted**.
- [ ] **Restore tested** on a regular cadence.
- [ ] 3+ node cluster across AZs; replication factor ≥ 2–3.
- [ ] Monitoring wired up (Prometheus/SNMP/Studio); alerts on stale indexes, disk, cert expiry, replication lag.
- [ ] Audit log enabled.
- [ ] Indexes deployed from code; redundant indexes pruned.
- [ ] Sessions are short-lived, single-threaded, one `SaveChanges` per operation.
- [ ] Capacity headroom on **disk, RAM, and IO** verified under load.
- [ ] Running a supported version (e.g. **7.2 LTS** in 2026) with an upgrade plan.

### Common Anti-Patterns to Avoid

- Long-lived or shared sessions (memory growth, stale change tracking).
- N+1 query loops instead of `Include`/projections.
- Unbounded arrays inside documents (use time series/counters/child docs).
- Overusing `WaitForNonStaleResults`.
- Running unsecured in production "just to get going."
- Too many overlapping indexes starving the indexing thread.
- Treating indexes as ACID — design for eventual index consistency.

### Key Takeaways

- Model around **aggregates**: embed what's read together, reference + `Include` for shared entities, denormalize small hot fields.
- Keep **sessions short, single-threaded, and batched**; avoid N+1; use the **async** and **bulk-insert** APIs appropriately.
- Lean on **auto indexes** and **Corax**, promote hot queries to **static/map-reduce** indexes, and keep index count lean.
- Choose consistency deliberately: **ACID by ID**, `WaitForNonStaleResults` sparingly, **cluster-wide transactions** for global guarantees.
- Run a **3+ node secured cluster** with **tested backups**, **encryption**, and **monitoring**, on **fast NVMe storage**, targeting the **7.2 LTS** line.
