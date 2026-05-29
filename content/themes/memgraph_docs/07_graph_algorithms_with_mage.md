# Memgraph
## 7. Graph Algorithms with MAGE

**MAGE** (Memgraph Advanced Graph Extensions) is the open-source library of graph-analytics **query modules** that extend Cypher. It bundles classic algorithms (PageRank, community detection, shortest paths), **dynamic/streaming** variants designed for real-time data, integrations with **NetworkX** and **igraph**, and GPU-accelerated routines. Since the 3.x line, MAGE ships inside the Memgraph repository and its version tracks the database version.

### How Query Modules Work

A **query module** is a group of **procedures** (and functions) callable from Cypher. Modules are written in **C/C++**, **Python**, or **Rust** and run inside Memgraph. You invoke a procedure with `CALL module.procedure(...) YIELD ...`.

The MAGE-enabled image (`memgraph/memgraph-mage`) preloads the library. Discover what is available:

```cypher
CALL mg.procedures()  YIELD name, signature RETURN name, signature;
CALL mg.functions()   YIELD name RETURN name;
```

Naming convention: most algorithm modules expose a `.get()` procedure for batch/static runs and, where applicable, `.set()` / `.update()` for dynamic variants.

### PageRank — Influence Ranking

```cypher
CALL pagerank.get()
YIELD node, rank
RETURN node.name AS name, rank
ORDER BY rank DESC
LIMIT 10;
```

Write the rank back onto each node so later queries can read it:

```cypher
CALL pagerank.get() YIELD node, rank
SET node.pagerank = rank;
```

For continuously changing graphs, the **dynamic** variant updates ranks incrementally as data arrives:

```cypher
CALL pagerank_online.set(100, 0.2) YIELD node, rank
RETURN node, rank;
```

### Community Detection (Louvain)

Find clusters of densely connected nodes:

```cypher
CALL community_detection.get()
YIELD node, community_id
RETURN community_id, collect(node.name) AS members, count(*) AS size
ORDER BY size DESC;
```

A dynamic version, `community_detection_online`, maintains communities as edges are added or removed.

### Centrality Measures

```cypher
-- Betweenness: nodes that lie on many shortest paths (bridges/brokers)
CALL betweenness_centrality.get(TRUE, TRUE)
YIELD node, betweenness_centrality
RETURN node.name, betweenness_centrality
ORDER BY betweenness_centrality DESC LIMIT 10;

-- Degree distribution
MATCH (n)
RETURN n.name AS name, size((n)--()) AS degree
ORDER BY degree DESC LIMIT 10;
```

### Path Finding

MAGE complements Memgraph's built-in deep-path operators (`*BFS`, `*WSHORTEST`, `*ALLSHORTEST`).

```cypher
-- Built-in weighted shortest path
MATCH p = (a:City {name:'A'})-[:ROAD *WSHORTEST (e,n | e.km) total]-(b:City {name:'B'})
RETURN p, total;
```

MAGE also provides additional traversal/path modules and utilities such as `path.expand` and `path.subgraph_all` for collecting reachable subgraphs.

### Node Similarity and Link Prediction

```cypher
-- Jaccard / overlap style similarity between node neighborhoods
CALL node_similarity.jaccard()
YIELD node1, node2, similarity
RETURN node1.name, node2.name, similarity
ORDER BY similarity DESC LIMIT 10;
```

These power **recommendations** ("people similar to you bought...") and **link prediction**.

### Weakly Connected Components

```cypher
CALL weakly_connected_components.get()
YIELD node, component_id
RETURN component_id, count(*) AS size
ORDER BY size DESC;
```

### NetworkX and igraph Integration

MAGE can hand a Memgraph graph to **NetworkX** or **igraph** so you can use their algorithm catalogs without exporting data:

```cypher
CALL nxalg.betweenness_centrality(TRUE, TRUE)
YIELD node, betweenness
RETURN node.name, betweenness ORDER BY betweenness DESC;
```

### Writing a Custom Python Query Module

You can author your own module. A minimal example registering a read procedure:

```python
# /usr/lib/memgraph/query_modules/my_module.py
import mgp

@mgp.read_proc
def average_age(ctx: mgp.ProcCtx) -> mgp.Record(avg=float):
    ages = [
        v.properties.get("age", 0)
        for v in ctx.graph.vertices
        if v.properties.get("age") is not None
    ]
    avg = sum(ages) / len(ages) if ages else 0.0
    return mgp.Record(avg=float(avg))
```

Reload modules and call your procedure:

```cypher
CALL mg.load_all();              -- reload all query modules
CALL my_module.average_age() YIELD avg RETURN avg;
```

The module API supports `@mgp.read_proc`, `@mgp.write_proc` (can mutate the graph), `@mgp.function` (scalar functions), and batched procedures for streaming large results.

### Dynamic (Streaming) Algorithms

A standout MAGE feature is **dynamic algorithms** specifically designed for real-time data — they update results incrementally instead of recomputing from scratch. These pair naturally with Memgraph streams (chapter 8): as new edges arrive from Kafka, `pagerank_online` or `community_detection_online` keep their outputs current with minimal recomputation.

### Persisting Algorithm Output

A common pattern is to compute periodically and store results as properties so application queries stay cheap:

```cypher
CALL pagerank.get() YIELD node, rank SET node.rank = rank;
CALL community_detection.get() YIELD node, community_id
  SET node.community = community_id;
CREATE INDEX ON :Person(community);
```

### Key Takeaways

- **MAGE** extends Cypher with graph-algorithm **query modules** (C/C++, Python, Rust), preloaded in `memgraph/memgraph-mage`.
- Discover procedures with **`CALL mg.procedures()`**; invoke with **`CALL module.proc() YIELD ...`**.
- Core algorithms: **PageRank**, **community detection (Louvain)**, **centralities**, **shortest paths**, **node similarity**, **connected components**.
- **Dynamic/online** variants update incrementally — ideal for streaming graphs.
- Integrates with **NetworkX** and **igraph**; you can write **custom modules** with the `mgp` API and reload via `CALL mg.load_all()`.
- **Persist results as node properties** (and index them) so application queries stay fast.
