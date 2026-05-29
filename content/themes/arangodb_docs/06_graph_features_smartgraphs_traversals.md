# ArangoDB
## 6. Graph Features: Named Graphs, SmartGraphs, and Traversals

ArangoDB is a first-class graph database. Graphs are sets of **vertex collections** plus **edge collections**, and AQL provides native operations for **traversals**, **shortest path**, and **k-paths**. This chapter covers named graphs, the Enterprise scaling features (SmartGraphs, EnterpriseGraphs, SatelliteGraphs), and traversal techniques.

### Anonymous vs. Named Graphs

You can query over raw edge collections (an **anonymous graph**) or define a **named graph** that records the structure and enforces edge consistency.

```js
const graph = require("@arangodb/general-graph");

graph._create("social", [
  graph._relation("knows", ["persons"], ["persons"]),
  graph._relation("worksAt", ["persons"], ["companies"])
]);
```

Traversing a named graph uses the `GRAPH "name"` form; an anonymous traversal lists edge collections directly:

```aql
-- Named graph
FOR v, e, p IN 1..2 OUTBOUND "persons/alice" GRAPH "social"
  RETURN v.name

-- Anonymous graph (one or more edge collections)
FOR v, e, p IN 1..2 OUTBOUND "persons/alice" knows, worksAt
  RETURN v.name
```

### Traversal Anatomy

```aql
FOR vertex, edge, path
  IN min..max
  OUTBOUND | INBOUND | ANY
  startVertex
  GRAPH "graphName"
  OPTIONS { ... }
```

- **`vertex`** — the document reached at each step.
- **`edge`** — the edge traversed to reach it.
- **`path`** — `{ vertices: [...], edges: [...] }` of the full path so far.
- **`min..max`** — depth range (e.g., `0..3` includes the start vertex at depth 0).

### Pruning and Path Filters

Filtering on the **path** lets the engine cut off branches early, which is far cheaper than filtering results afterward. `PRUNE` stops descending once a condition is met but still returns the matching vertex:

```aql
FOR v, e, p IN 1..10 OUTBOUND "persons/alice" GRAPH "social"
  PRUNE v.name == "target"          -- stop expanding past target
  FILTER v.name == "target"
  RETURN p
```

A condition on `p.edges[*]` or `p.vertices[*]` is applied during traversal:

```aql
FOR v, e, p IN 1..5 OUTBOUND "persons/alice" GRAPH "social"
  FILTER p.edges[*].weight ALL > 0.5
  RETURN v
```

### Traversal Options

```aql
FOR v, e, p IN 1..3 OUTBOUND "persons/alice" GRAPH "social"
  OPTIONS {
    uniqueVertices: "path",   -- "none" | "path" | "global"
    uniqueEdges: "path",
    bfs: true,                -- breadth-first (vs. default depth-first)
    order: "bfs",             -- "bfs" | "dfs" | "weighted"
    parallelism: 4            -- parallel traversal (single server / OneShard)
  }
  RETURN v.name
```

- `uniqueVertices: "global"` avoids revisiting any vertex (useful for reachability).
- `bfs: true` / `order: "bfs"` finds shortest-by-hops results first.

### Shortest Path and k-Paths

```aql
-- Single shortest path between two vertices
FOR v, e IN OUTBOUND
  SHORTEST_PATH "persons/alice" TO "persons/zoe"
  GRAPH "social"
  RETURN { name: v.name }

-- k shortest paths (ranked), with edge weights
FOR p IN OUTBOUND
  K_SHORTEST_PATHS "persons/alice" TO "persons/zoe"
  GRAPH "social"
  OPTIONS { weightAttribute: "distance" }
  LIMIT 3
  RETURN { weight: p.weight, hops: LENGTH(p.edges) }

-- All paths (bounded) between two vertices
FOR p IN 1..4 OUTBOUND
  K_PATHS "persons/alice" TO "persons/zoe"
  GRAPH "social"
  RETURN p
```

There is also `ALL_SHORTEST_PATHS` for every path of minimal length.

### SmartGraphs (Enterprise)

In a cluster, traversals that cross shards on different DB-Servers incur expensive network hops. **SmartGraphs** solve this by sharding vertices and edges according to a **`smartGraphAttribute`**, co-locating connected data so most of a traversal runs locally. Internal benchmarks report **40–120x** speedups versus naively sharded graphs.

```js
const sg = require("@arangodb/smart-graph");
sg._create("transactions", [
  sg._relation("transfers", ["accounts"], ["accounts"])
], [], {
  smartGraphAttribute: "region",   // shard key for co-location
  numberOfShards: 9
});
```

Documents in vertex collections must include the smart attribute (e.g., `region`), and `_key` is internally prefixed with it.

### Disjoint SmartGraphs (Enterprise)

When your data forms clearly separated subgraphs (e.g., per-tenant or per-customer graphs with no cross-links), a **Disjoint SmartGraph** forbids edges between partitions. This guarantees traversals, shortest path, and k-paths execute entirely on a single DB-Server. Create with `isDisjoint: true`.

### EnterpriseGraphs (Enterprise)

**EnterpriseGraphs** are like SmartGraphs but let ArangoDB choose the sharding automatically — you do not pick a smart attribute. They reduce network hops substantially for general cluster graphs while removing the modeling burden of designing a good smart attribute.

### SatelliteGraphs (Enterprise)

A **SatelliteGraph** replicates the entire graph to every DB-Server. Ideal for small but heavily-traversed reference graphs (taxonomies, org charts) so traversals and joins stay local regardless of which shard the other data lives on.

| Feature | Edition | Best for |
|---------|---------|----------|
| Named graph | Community | General graphs, single server |
| SmartGraph | Enterprise | Large cluster graphs with a natural partition key |
| Disjoint SmartGraph | Enterprise | Many independent subgraphs (multi-tenant) |
| EnterpriseGraph | Enterprise | Large cluster graphs, automatic sharding |
| SatelliteGraph | Enterprise | Small, hot reference graphs |

### Pattern Matching with Multiple Edge Collections

A single traversal can walk several edge collections, enabling heterogeneous graph queries:

```aql
FOR v, e, p IN 1..3 ANY "persons/alice" knows, worksAt
  FILTER IS_SAME_COLLECTION("companies", v)
  RETURN DISTINCT v.name
```

### Key Takeaways

- Graphs are **vertex + edge collections**; query with `FOR v, e, p IN min..max DIRECTION start GRAPH "name"`.
- Use **`PRUNE`** and **path filters** (`p.edges[*]`) to cut branches during traversal, not after.
- AQL has native **`SHORTEST_PATH`**, **`K_SHORTEST_PATHS`**, **`K_PATHS`**, and **`ALL_SHORTEST_PATHS`**.
- In clusters, **SmartGraphs** co-locate connected data for 40–120x faster traversals; **EnterpriseGraphs** automate the sharding.
- **Disjoint SmartGraphs** keep multi-tenant traversals local; **SatelliteGraphs** replicate small hot graphs everywhere.
