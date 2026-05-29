# Vespa
## 23. Query Performance And Profiling

Low, predictable latency at high QPS is Vespa's reason for existing. Achieving it requires understanding where time goes in a query — matching, ranking, summary fetching, network merge — and using Vespa's tracing and profiling tools to find and fix bottlenecks. This chapter is a practical performance playbook.

### The Latency Breakdown

A query's time is spent across phases:

```
container parse/rewrite  ->  dispatch (scatter)  ->  per-node match
  ->  per-node first/second-phase rank  ->  return top hits
  ->  container merge  ->  global-phase rank  ->  summary fetch  ->  serialize
```

Matching and first-phase ranking touch the most documents; global-phase and summary fetch touch the fewest but can be expensive per item.

### Query Tracing

Enable tracing to see per-phase timings and the executed plan:

```json
{ "yql": "select * from doc where userQuery()",
  "trace.level": 3,
  "trace.timestamps": true }
```

```bash
vespa query 'select * from doc where userQuery()' trace.level=3
```

The trace shows searcher chain execution, dispatch, per-node times, and merge — pinpointing whether the cost is in matching, ranking, or the container.

### Rank Profile Profiling

Inspect ranking cost and feature values:

```json
{ "ranking.profile": "hybrid",
  "ranking.listFeatures": true,
  "trace.profileDepth": 2 }
```

`ranking.listFeatures` dumps every computed feature; `summary-features`/`match-features` return chosen signals per hit for relevance debugging.

### Common Bottlenecks And Fixes

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| High match time | Broad recall, no selective filter | Add `fast-search` attribute filters; use `weakAnd` |
| High first-phase time | Expensive features over all docs | Move heavy math to second/global-phase |
| High global-phase time | Large `rerank-count` × model cost | Lower `rerank-count`; smaller/quantized model |
| High summary time | Returning many large fields | Use a lighter `document-summary`; reduce `hits` |
| Tail latency spikes | Slow node / GC / merges | Add nodes, tune JVM, check rebalancing |
| Low ANN recall | HNSW under-explored | Raise `targetHits` / `exploreAdditionalHits` |

### Selective Filtering

The cheapest way to speed a query is to match fewer documents. Use `fast-search` attributes as filters so Vespa skips non-matching documents before ranking:

```sql
select * from product
where category contains "audio"          -- fast-search attribute filter
  and weakAnd(title contains "wireless")
```

### Match-Phase Degradation

For huge corpora, bound matching work by ranking on an attribute and cutting off after enough high-quality candidates:

```
rank-profile capped {
    first-phase { expression: bm25(title) }
    match-phase {
        attribute: popularity
        max-hits: 100000
        order: descending
    }
}
```

Match-phase limits how many documents reach ranking, trading a little recall for bounded latency on very large collections.

### Container-Side Tuning

- Reuse query embeddings; avoid recomputing per request.
- Keep searcher chains lean; expensive logic in chains adds to every query.
- Right-size container thread pools to CPU.
- Cache stable query profiles.

### Threads Per Search

Control intra-query parallelism on content nodes:

```xml
<engine><proton><tuning><searchnode>
  <requestthreads><persearch>4</persearch></requestthreads>
</searchnode></tuning></proton></engine>
```

More threads per search lowers single-query latency (good for low QPS / heavy ranking); fewer threads maximize throughput (high QPS).

### Benchmarking

Use **`vespa-fbench`** (or the Vespa CLI / pyvespa harnesses) to drive realistic load and measure latency percentiles and QPS:

```bash
vespa-fbench -n 16 -q queries.txt -s 60 localhost 8080
```

Always benchmark with production-like queries, corpus size, and ranking — synthetic single-term queries hide ranking cost.

### Metrics To Watch

- `query_latency` (95th/99th percentile)
- `content.proton.documentdb.matching.*` (match/rank time)
- `queries.rate` and per-node imbalance
- `coverage` / `degraded` rates (graceful degradation kicking in)

### Key Takeaways

- Use **`trace.level`** and **`ranking.listFeatures`** to attribute latency to match/rank/merge/summary phases.
- Cut work early with **`fast-search` filters**, **`weakAnd`**, and **match-phase** caps; push heavy ranking to later phases with bounded **`rerank-count`**.
- Tune **threads-per-search** for latency vs. throughput; lighten **document summaries**.
- **Benchmark** with realistic load (`vespa-fbench`) and watch **p95/p99 latency** and **coverage** metrics.

### References

- Query performance: https://docs.vespa.ai/en/performance/
- Sizing search: https://docs.vespa.ai/en/performance/sizing-search.html
- Phased ranking: https://docs.vespa.ai/en/ranking/phased-ranking.html
