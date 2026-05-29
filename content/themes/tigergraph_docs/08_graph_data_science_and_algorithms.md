# TigerGraph
## 8. Graph Data Science and the Algorithm Library

TigerGraph ships an **in-database Graph Data Science (GDS) Library**: a collection of **55+ ready-to-use GSQL queries**, each implementing a standard graph or machine-learning algorithm. Because they run **inside the database** using the MPP engine and accumulators, they scale to graphs with billions of edges without exporting data.

### Why In-Database Graph Data Science

- **No data movement**: algorithms execute where the data lives, avoiding costly extract/transform to an external analytics engine.
- **Parallel and distributed**: each algorithm leverages the BSP/accumulator model across cores and machines.
- **Open and customizable**: the library is open-source GSQL; you can read, tune, and fork any algorithm to fit your schema.
- **Composable**: algorithm outputs (e.g., a centrality score) can be written back as vertex attributes and consumed by downstream queries or ML pipelines.

### Algorithm Categories

| Category | Representative algorithms | Typical use |
|----------|--------------------------|-------------|
| **Centrality** | PageRank, Personalized PageRank, Degree, Closeness, Betweenness, Eigenvector, ArticleRank, Harmonic | Influence, importance ranking |
| **Community** | Louvain, Label Propagation, Connected Components (Weakly/Strongly), Triangle Counting, k-Core, Local Clustering Coefficient | Segmentation, fraud rings |
| **Path / Traversal** | Shortest Path (unweighted & weighted/Dijkstra), BFS, Cycle Detection, A*, Max Flow, Min Cut | Routing, dependency, AML paths |
| **Similarity** | Jaccard, Cosine, Overlap (neighborhood similarity) | Recommendation, entity resolution |
| **Node Embeddings** | FastRP, Node2Vec | Feature generation for ML |
| **Classification / ML** | k-Nearest Neighbors, Graph Convolutional helpers | Predictive modeling |
| **Topological / Frequent Pattern** | Topological Sort, MST, frequent subgraph helpers | Scheduling, pattern mining |

### Installing and Running Library Algorithms

The GDS Library is distributed as GSQL source. Algorithms are added to your graph, installed, and run like any query. Most accept a **vertex type**, **edge type**, optional **edge weight attribute**, and **result attribute** so they generalize across schemas.

```sql
USE GRAPH Social

# After adding the library query (e.g., tg_pagerank) to the catalog:
INSTALL QUERY tg_pagerank

# Run PageRank: vertex type, edge type, damping, max iters, conv threshold,
# top-k to print, plus flags to write back / display the score
RUN QUERY tg_pagerank(
  "Person",            // v_type
  "Friendship",        // e_type
  0.85,                // damping factor
  25,                  // max iterations
  0.0001,              // convergence threshold
  100,                 // top_k results to output
  TRUE,                // print_results
  "score",            // result_attribute to store score
  "",                  // file_path (optional CSV export)
  FALSE                // display_edges
)
```

> Algorithm parameter names and order follow the published library signatures; always check the version-matched docs for the exact signature, as new parameters are added across releases.

### Example: Community Detection (Louvain)

```sql
RUN QUERY tg_louvain(
  ["Person"],          // v_type_set
  ["Friendship"],      // e_type_set
  10,                  // max iterations
  TRUE,                // print_results
  "community_id"      // write community label back to each vertex
)
```

Each `Person` vertex receives a `community_id`; tightly connected groups (potential fraud rings or customer segments) share an ID.

### Example: Weighted Shortest Path

```sql
RUN QUERY tg_shortest_ss_pos_wt(
  "p1",                // source vertex id
  "Account",           // v_type
  "Transfer",          // e_type
  "amount",            // weight attribute (positive weights)
  100,                 // output limit
  TRUE,                // print_results
  ""                   // result file
)
```

### Example: Neighborhood Similarity (Jaccard) for Recommendation

```sql
RUN QUERY tg_jaccard_nbor_ss(
  "p1",                // source
  "Person",            // v_type
  "Friendship",        // e_type
  10,                  // top_k similar
  TRUE                 // print_results
)
```

Returns the most similar people by shared neighborhood — a building block for "people you may know" and collaborative-filtering recommendations.

### Writing Custom Algorithms

Because the library is plain GSQL, custom algorithms are written with the same accumulator patterns (see chapter 7). The general template:

```sql
CREATE QUERY myCentrality(STRING vType, STRING eType, INT iters) FOR GRAPH G {
  SumAccum<DOUBLE> @score = 1.0;
  Start = {vType.*};
  WHILE iters > 0 LIMIT iters DO
    Start = SELECT t FROM Start:s -(eType:e)-> :t
            ACCUM t.@score += s.@score;     // propagate
    iters = iters - 1;
  END;
  PRINT Start[Start.@score];
}
```

### Graph Machine Learning and GenAI

- **Node embeddings** (FastRP, Node2Vec) turn graph structure into feature vectors for downstream ML.
- **TigerVector** (v4.2+) stores embeddings on vertices and runs **vector similarity search** in the same engine, enabling **hybrid graph + semantic** retrieval.
- These combine into **GraphRAG** pipelines: retrieve semantically relevant vertices by vector similarity, then expand context via graph traversal to ground LLM responses in connected facts.

### Integration with the Python Ecosystem

`pyTigerGraph` exposes a featurizer that installs and runs GDS algorithms and pulls results into pandas/PyG for ML workflows:

```python
import pyTigerGraph as tg
conn = tg.TigerGraphConnection(host="https://your-host", graphname="Social")
conn.getToken(conn.createSecret())

f = conn.gds.featurizer()
f.runAlgorithm("tg_pagerank",
               params={"v_type": "Person", "e_type": "Friendship",
                       "result_attribute": "score"})
```

### Key Takeaways

- TigerGraph's **GDS Library** provides **55+ open-source GSQL algorithms** spanning centrality, community, path, similarity, embeddings, and ML.
- Algorithms run **in-database** on the MPP engine, scale to billions of edges, and **write results back** as vertex attributes for reuse.
- They are **parameterized and customizable**: pass vertex/edge types and weight/result attributes; fork the GSQL source to tailor behavior.
- Common production uses: **PageRank** (influence), **Louvain/Label Propagation** (fraud rings, segments), **weighted shortest path** (AML), and **Jaccard/Cosine** (recommendations).
- **Embeddings + TigerVector** enable graph machine learning and **GraphRAG**; `pyTigerGraph`'s featurizer integrates algorithms with the Python/ML ecosystem.
