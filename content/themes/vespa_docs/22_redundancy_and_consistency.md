# Vespa
## 22. Redundancy And Consistency

Vespa keeps multiple copies of every document and maintains them consistent across failures, without sacrificing real-time serving. This chapter explains the redundancy model, the consistency guarantees Vespa provides, how replicas converge, and how the system degrades gracefully when nodes are unavailable.

### Redundancy Model

```xml
<content id="main" version="1.0">
  <redundancy>3</redundancy>
  <engine>
    <proton>
      <searchable-copies>2</searchable-copies>
    </proton>
  </engine>
  ...
</content>
```

- **`redundancy`** — number of stored replicas of each document (durability against node loss).
- **`searchable-copies`** — number of replicas that maintain a query-ready index. The remainder are durable but must be indexed before serving (faster failure recovery vs. lower steady-state cost).

With redundancy 3, the cluster tolerates losing up to 2 replica-holding nodes for a given bucket without data loss.

### Write Consistency

A write is **acknowledged** once it is persisted to the required number of replicas (per redundancy). Because each bucket has a primary distributor view, operations on a given document are **ordered and serialized**, giving:

- **Per-document ordering**: concurrent operations on the same ID apply in a defined order.
- **Read-your-writes** within normal operation: once acknowledged, a subsequent get/query reflects the change in real time.
- **Test-and-set** (`condition`) for application-level optimistic concurrency.

### Eventual Replica Convergence

Replicas may briefly diverge during failures or concurrent writes. Proton/distributors run continuous **bucket merges** that reconcile replicas to a single consistent state using per-document metadata (timestamps). The system converges to the **ideal state** automatically; you can observe progress through merge metrics.

### Tombstones And Deletes

Deleting a document leaves a **tombstone** (a remove marker with a timestamp) so that a stale replica coming back online cannot resurrect deleted data. Tombstones are garbage-collected after a configurable retention window, after which the removal is final.

### Consistency Under Partition / Failure

Vespa favors **availability with eventual consistency** for replica state while keeping per-document operations ordered:

- If a replica is unreachable, writes still succeed to available replicas and the missing replica is reconciled on return.
- The **cluster controller** marks unhealthy nodes `down`; distributors re-replicate affected buckets to restore redundancy.
- Queries continue against available replicas; coverage metrics report if any data is temporarily unsearchable.

### Graceful Query Degradation

When some content is unavailable or ranking exceeds the time budget, Vespa returns **partial results** rather than failing, and annotates the response with **coverage** information:

```json
"coverage": { "coverage": 92, "documents": 9200000, "full": false, "degraded": { "match-phase": false, "timeout": true } }
```

Applications can read `coverage.full` / `degraded` to decide whether to retry, widen, or surface a caveat. This is central to Vespa's "always answer fast" philosophy.

### Timeouts And Soft Limits

```json
{ "yql": "select * from doc where userQuery()",
  "timeout": "300ms",
  "ranking.softtimeout.enable": true }
```

With **soft timeout** enabled, ranking returns the best results computed so far when the budget is exceeded, instead of erroring — trading completeness for bounded latency.

### Recovery After Node Loss

1. Cluster controller detects the down node and updates cluster state.
2. Distributors identify buckets now below redundancy.
3. Proton re-replicates those buckets from surviving copies to other nodes.
4. Non-searchable copies are promoted/indexed as needed to restore `searchable-copies`.

This is fully automatic; operators only intervene to add capacity if the cluster lacks room to restore redundancy.

### Tuning The Durability/Cost Balance

| Setting | Higher value | Lower value |
|---------|--------------|-------------|
| `redundancy` | More durability, more storage | Cheaper, less fault tolerance |
| `searchable-copies` | Faster failover, more RAM/CPU | Cheaper, slower recovery |
| timeout / softtimeout | More complete results | Lower, more predictable latency |

### Key Takeaways

- **`redundancy`** sets stored replicas; **`searchable-copies`** sets index-ready replicas — together they tune durability vs. recovery speed.
- Writes are **per-document ordered** and acknowledged on replica persistence; **test-and-set** gives optimistic concurrency.
- Replicas **converge via background merges**; **tombstones** prevent delete resurrection.
- Queries **degrade gracefully** with **coverage** info and **soft timeouts**; recovery from node loss is automatic.

### References

- Content nodes & states: https://docs.vespa.ai/en/content/content-nodes.html
- Elasticity: https://docs.vespa.ai/en/elasticity.html
- Reads and writes: https://docs.vespa.ai/en/writing/reads-and-writes.html
