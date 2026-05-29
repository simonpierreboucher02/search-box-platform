# Milvus
## 18. Building and Managing Indexes

Indexing is a first-class lifecycle operation in Milvus. Indexes are built **asynchronously** by index nodes on sealed segments, and they can be created, inspected, rebuilt, and dropped over a collection's lifetime.

### Creating an Index

Use `prepare_index_params` to assemble one or more index definitions, then `create_index`:

```python
from pymilvus import MilvusClient

client = MilvusClient("http://localhost:19530")

index_params = client.prepare_index_params()
index_params.add_index(
    field_name="vector",
    index_name="vector_hnsw",     # optional explicit name
    index_type="HNSW",
    metric_type="COSINE",
    params={"M": 16, "efConstruction": 200},
)
index_params.add_index(field_name="category", index_type="INVERTED")

client.create_index(collection_name="articles", index_params=index_params)
```

### Asynchronous Build and Progress

Index building runs in the background. Inserted data becomes indexed over time as segments seal and index nodes process them.

```python
# Describe the index and its build state
desc = client.describe_index(collection_name="articles", index_name="vector_hnsw")
print(desc)        # includes index_type, metric_type, params, and state

client.list_indexes(collection_name="articles")
```

In the ORM API you can wait explicitly:

```python
from pymilvus import Collection, utility
utility.wait_for_index_building_complete("articles", index_name="vector_hnsw")
```

### Index Lifecycle and Load Order

The recommended order for a fresh collection:

```text
create_collection → create_index → insert / bulk import → load_collection → search
```

Creating the index **before** loading ensures newly sealed segments are indexed automatically as they arrive. You may also create the index after inserting; Milvus will index existing sealed segments.

### Dropping and Rebuilding an Index

To change an index type or parameters, drop the old index and create a new one (release the collection first if loaded):

```python
client.release_collection("articles")
client.drop_index(collection_name="articles", index_name="vector_hnsw")

index_params = client.prepare_index_params()
index_params.add_index(field_name="vector", index_name="vector_hnsw",
                       index_type="DISKANN", metric_type="COSINE")
client.create_index("articles", index_params)
client.load_collection("articles")
```

### Index on Multiple Vector Fields

A collection may have several vector fields, each with its own index — essential for multi-vector and hybrid search:

```python
index_params.add_index(field_name="dense",  index_type="HNSW",
                       metric_type="COSINE", params={"M": 16, "efConstruction": 200})
index_params.add_index(field_name="sparse", index_type="SPARSE_INVERTED_INDEX",
                       metric_type="IP")
client.create_index("hybrid_coll", index_params)
```

### Build Resources and Performance

| Factor | Guidance |
|--------|----------|
| Index nodes | Scale them to speed up large/initial builds |
| Build params | Higher `efConstruction` / `nlist` = slower build, better quality |
| Memory at build | Some indexes (HNSW) are memory-intensive to build |
| GPU builds | GPU indexes can build faster on GPU nodes |
| Auto-indexing | New segments are indexed automatically after the index exists |

### Verifying Searchability

After building and loading, confirm the index is in use:

```python
print(client.get_load_state("articles"))
print(client.describe_index("articles", index_name="vector_hnsw")["state"])
```

### Key Takeaways

- Build indexes with `prepare_index_params` + `create_index`; builds run asynchronously on index nodes.
- Recommended order: create collection → create index → insert → load → search.
- Change an index by releasing, dropping, and recreating it; new segments auto-index thereafter.
- Each vector field has its own index, enabling multi-vector and hybrid search.
