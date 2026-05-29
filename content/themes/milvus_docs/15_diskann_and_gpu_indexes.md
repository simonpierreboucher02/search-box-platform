# Milvus
## 15. DiskANN and GPU Indexes

When datasets grow to **billions** of vectors or when **GPUs** are available, specialized indexes unlock scale and throughput beyond what in-memory CPU indexes offer.

### DiskANN — Disk-Based Graph Index

**DiskANN** stores most of the index (a Vamana graph) on **SSD/NVMe** rather than RAM, keeping only a compressed representation in memory. This enables billion-scale search on machines with limited RAM, with stable latency.

```python
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="vector",
    index_type="DISKANN",
    metric_type="L2",
)
client.create_index("huge_coll", index_params)

# search-time
client.search("huge_coll", data=[[...]], limit=10,
              search_params={"params": {"search_list": 100}})
```

- **`search_list`** controls the candidate breadth at query time (higher = better recall, more I/O).
- **Requirement**: a fast local SSD/NVMe; performance is gated by disk IOPS.
- **Rule of thumb**: consider DiskANN when only about a quarter of your raw data fits in memory.

| Aspect | DiskANN |
|--------|---------|
| Storage | SSD/NVMe + small in-memory footprint |
| Recall | High |
| Latency | Stable, slightly higher than in-memory |
| Best for | Billion-scale, RAM-constrained deployments |
| Constraint | Requires fast local disk (IOPS-bound) |

### GPU Indexes

Milvus supports CUDA-accelerated indexes (built on NVIDIA RAFT/cuVS) for very high throughput. They require GPU-enabled Milvus nodes.

| GPU Index | Description | Trade-off |
|-----------|-------------|-----------|
| `GPU_BRUTE_FORCE` | Exact GPU search | Perfect recall, no build params |
| `GPU_IVF_FLAT` | IVF on GPU, full vectors | Balanced speed/memory |
| `GPU_IVF_PQ` | IVF + product quantization on GPU | Lowest GPU memory, some recall loss |
| `GPU_CAGRA` | Graph index optimized for GPUs | Highest throughput, more GPU memory |

```python
# GPU_CAGRA — best raw throughput
index_params.add_index(
    field_name="vector",
    index_type="GPU_CAGRA",
    metric_type="L2",
    params={
        "intermediate_graph_degree": 64,
        "graph_degree": 32,
    },
)
client.create_index("gpu_coll", index_params)

# search-time
client.search("gpu_coll", data=[[...]], limit=10,
              search_params={"params": {"itopk_size": 128}})
```

```python
# GPU_IVF_PQ — minimize GPU memory
index_params.add_index(
    field_name="vector", index_type="GPU_IVF_PQ", metric_type="L2",
    params={"nlist": 1024, "m": 16, "nbits": 8},
)
```

### Choosing Among Large-Scale Options

| Situation | Recommendation |
|-----------|----------------|
| Billions of vectors, limited RAM, no GPU | `DISKANN` |
| GPU available, maximize QPS | `GPU_CAGRA` |
| GPU available, minimize GPU memory | `GPU_IVF_PQ` |
| GPU available, balanced | `GPU_IVF_FLAT` |
| Exact search on GPU | `GPU_BRUTE_FORCE` |

### Operational Notes

- **GPU memory** is limited and expensive; quantized GPU indexes (`GPU_IVF_PQ`) stretch capacity.
- GPU indexes shine at **high batch QPS**; for low concurrency, CPU HNSW may be more cost-effective.
- DiskANN's performance depends heavily on **disk quality** — use NVMe, not network storage.
- CAGRA graphs can be converted to HNSW for CPU serving in some workflows.

### Key Takeaways

- DiskANN keeps the graph on SSD for billion-scale search with a small RAM footprint; it is IOPS-bound.
- GPU indexes (CAGRA, GPU_IVF_FLAT/PQ, GPU_BRUTE_FORCE) deliver very high throughput on NVIDIA hardware.
- Choose CAGRA for max QPS, GPU_IVF_PQ to save GPU memory, DiskANN when RAM-limited without a GPU.
- Match the index to your hardware budget: disk, GPU memory, and concurrency profile.
