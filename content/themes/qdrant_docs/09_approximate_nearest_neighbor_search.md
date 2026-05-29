# Qdrant
## Approximate Nearest Neighbor Search

Approximate Nearest Neighbor (ANN) search is a fundamental technique in modern information retrieval and artificial intelligence, particularly with the proliferation of high-dimensional vector embeddings. Unlike exact nearest neighbor search, which guarantees finding the absolute closest vectors, ANN algorithms aim to find vectors that are "approximately" closest within a significantly reduced search time. This trade-off between perfect accuracy and computational efficiency is crucial for handling large-scale datasets, which are common in applications leveraging vector databases like Qdrant.

### The Necessity of ANN in Vector Databases

Modern AI systems, especially those involving **Large Language Models (LLMs)**, **Retrieval Augmented Generation (RAG)**, and **AI Agents**, rely heavily on vector embeddings to represent complex data such as text, images, and audio. These embeddings are high-dimensional numerical representations where semantic similarity is often reflected by geometric proximity. As datasets grow to millions or billions of vectors, performing an exact nearest neighbor search becomes computationally prohibitive. For instance, a brute-force search would require calculating the distance between a query vector and every single vector in the database, leading to `O(N)` complexity, where `N` is the number of vectors. ANN algorithms reduce this complexity, enabling real-time performance for interactive applications.

Vector databases like Qdrant are specifically designed to store and efficiently query these high-dimensional vectors. At their core, they implement sophisticated ANN algorithms to facilitate rapid **semantic retrieval** and **hybrid retrieval** operations. This allows systems to quickly find relevant information, context, or memories that are semantically similar to a given query, forming the backbone of intelligent applications.

### Qdrant's Implementation of ANN: Hierarchical Navigable Small Worlds (HNSW)

Qdrant leverages the **Hierarchical Navigable Small Worlds (HNSW)** algorithm as its primary method for performing ANN searches [1]. HNSW is a graph-based indexing structure renowned for its excellent balance between search speed, recall, and memory usage. It constructs a multi-layered graph where each vector is a node, and connections between nodes represent proximity in the vector space.

#### HNSW Graph Structure

The HNSW algorithm builds a hierarchical graph where each layer contains a subset of the nodes from the layer below it. The top layers consist of fewer nodes with broader connections, acting as a coarse-grained navigation map. As one descends to lower layers, the graphs become denser with more specific connections, allowing for finer-grained searches. This multi-layered structure enables efficient traversal: the search starts at the topmost layer, quickly narrowing down the search space, and then proceeds to lower layers for more precise results [2].

```mermaid
graph TD
    A[Entry Point] --> B(Layer 2)
    B --> C(Layer 1)
    C --> D(Layer 0 - Base Layer)
    D --> E{Nearest Neighbors}

    subgraph Layer 2 (Coarse)
        N2_1 -- N2_2
        N2_1 -- N2_3
        N2_2 -- N2_4
    end

    subgraph Layer 1 (Intermediate)
        N1_1 -- N1_2
        N1_1 -- N1_3
        N1_2 -- N1_4
        N1_3 -- N1_5
    end

    subgraph Layer 0 (Fine)
        N0_1 -- N0_2
        N0_1 -- N0_3
        N0_2 -- N0_4
        N0_3 -- N0_5
        N0_4 -- N0_6
        N0_5 -- N0_7
    end

    style A fill:#f9f,stroke:#333,stroke-width:2px
    style E fill:#ccf,stroke:#333,stroke-width:2px
```

![Simplified HNSW Multi-Layered Graph Structure](doc_out_figure1.png)
*Figure 1: Simplified HNSW Multi-Layered Graph Structure*

#### The Search Process in HNSW

When a query vector is presented, the HNSW search process begins at a randomly selected entry point in the topmost layer. The algorithm then greedily traverses the graph, moving from the current node to its neighbors that are closest to the query vector. This process continues until a local minimum is found, or a predefined number of candidates (`ef`) have been explored. As the search descends through the layers, the `ef` parameter (explained below) dictates the thoroughness of the search, ensuring that a sufficient number of candidates are considered to maintain recall while optimizing for speed.

### Configuring HNSW Parameters for Optimal Performance

Qdrant exposes several key parameters to fine-tune the HNSW index, allowing users to balance search speed, accuracy (recall), memory usage, and indexing time according to their specific application requirements. The most critical parameters are `m`, `ef_construct`, and `hnsw_ef` [3].

| Parameter      | Purpose                                     | Impact of Higher Value
|---|---|---|
| **`m`** | Controls the maximum number of connections per node in the graph. | Denser graph, improved search accuracy, increased memory usage, longer indexing time. Typical values: 8-64. [4] |
| **`ef_construct`** | Controls how many candidates are checked while inserting a new vector during index construction. | More comprehensive and accurate graph, slower indexing process, more computationally demanding. Common range: 100-500. [4] |
| **`hnsw_ef`** | Determines the number of candidates evaluated during a search query. | More accurate search results, increased query time. Typical range: 50-200+. [4] |

Here is an example of how to configure these parameters when creating a new collection in Qdrant using Python:

```python
from qdrant_client import QdrantClient
from qdrant_client.http.models import Distance, VectorParams, HnswConfigDiff

client = QdrantClient("localhost", port=6333)

client.create_collection(
    collection_name="my_collection",
    vectors_config=VectorParams(size=768, distance=Distance.COSINE),
    hnsw_config=HnswConfigDiff(
        m=16,
        ef_construct=100,
        full_scan_threshold=10000,
        max_indexing_threads=0,
        on_disk=False
    )
)
```

### Advanced HNSW Configurations and Trade-offs

Beyond the basic parameters, Qdrant offers advanced configurations to further optimize the HNSW index for specific use cases, particularly concerning memory management and indexing speed.

#### On-Disk Indexing

By default, Qdrant stores the HNSW graph in RAM to ensure the fastest possible search performance. However, for extremely large datasets that exceed available memory, Qdrant supports storing the HNSW index on disk [5]. This is controlled by the `on_disk` parameter in the `HnswConfigDiff`.

> "Storing the HNSW index on disk significantly reduces the memory footprint of the vector database, allowing it to scale to billions of vectors on cost-effective hardware, albeit with a slight increase in search latency due to disk I/O operations."

When `on_disk` is enabled, Qdrant utilizes memory-mapped files (mmap) to access the index. This approach leverages the operating system's page cache to keep frequently accessed parts of the graph in memory, mitigating the performance penalty of disk access.

#### Quantization and HNSW

To further reduce memory consumption and accelerate search speeds, Qdrant seamlessly integrates HNSW with various quantization techniques, such as **Scalar Quantization (SQ)** and **Product Quantization (PQ)** [6]. Quantization compresses the vector representations, reducing their precision but significantly decreasing their size.

When quantization is enabled, the HNSW graph is built using the original, uncompressed vectors to maintain the structural integrity of the index. However, during the search process, the distance calculations are performed using the compressed vectors. This hybrid approach ensures high recall while drastically reducing the memory bandwidth required during searches, leading to faster query execution.

### Integrating ANN with Hybrid Retrieval

In many real-world applications, semantic search alone is insufficient. Users often need to combine vector similarity with traditional keyword-based search or exact filtering based on metadata. Qdrant excels in this area by supporting **hybrid retrieval**, which seamlessly integrates ANN search with payload filtering [7].

When a query includes both a vector and a payload filter (e.g., "find documents similar to this vector, but only if they were published in 2023"), Qdrant employs sophisticated strategies to execute the query efficiently. Depending on the selectivity of the filter, Qdrant may choose to:

1.  **Pre-filtering:** Apply the filter first to identify a subset of eligible vectors, and then perform an exact search or a restricted ANN search on this subset. This is effective when the filter is highly restrictive.
2.  **Post-filtering:** Perform a standard ANN search to retrieve a larger set of candidates, and then apply the filter to remove non-compliant results. This is suitable when the filter is broad.
3.  **Custom HNSW Traversal:** Qdrant's implementation of HNSW allows for filtering during the graph traversal itself. The algorithm only considers nodes that satisfy the filter conditions, ensuring that the search remains efficient and accurate even with complex constraints.

### Conclusion

Approximate Nearest Neighbor search, powered by the HNSW algorithm, is the engine that drives Qdrant's exceptional performance and scalability. By understanding the underlying mechanics of HNSW and carefully tuning its parameters, developers can build robust AI applications, RAG systems, and intelligent agents capable of navigating massive vector spaces with unprecedented speed and accuracy.

### References

[1] Qdrant Documentation: Search. Available at: https://qdrant.tech/documentation/search/search/
[2] Qdrant Academy: What is HNSW? Available at: https://qdrant.tech/articles/what-is-hnsw/
[3] Qdrant Documentation: Indexing. Available at: https://qdrant.tech/documentation/manage-data/indexing/
[4] Malkov, Y. A., & Yashunin, D. A. (2018). Efficient and robust approximate nearest neighbor search using hierarchical navigable small world graphs. IEEE transactions on pattern analysis and machine intelligence, 42(4), 824-836.
[5] Qdrant Documentation: Storage. Available at: https://qdrant.tech/documentation/concepts/storage/
[6] Qdrant Documentation: Quantization. Available at: https://qdrant.tech/documentation/guides/quantization/
[7] Qdrant Documentation: Filtering. Available at: https://qdrant.tech/documentation/concepts/filtering/

