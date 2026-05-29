# LanceDB
## 2. The Lance Columnar Format

At the heart of LanceDB is the **Lance columnar format** — a modern, open-source file format purpose-built for machine-learning and AI workloads. Understanding Lance is essential to understanding why LanceDB is fast, cheap to store, and capable of time travel. Lance is to LanceDB what Parquet is to many data warehouses, but it is designed for a different access pattern: **fast random access** alongside efficient full scans.

### Why Not Just Use Parquet?

Apache Parquet is excellent for analytical scans but was designed for batch processing. Two limitations make it awkward for AI workloads:

- **Random access is slow.** Parquet groups rows into large row groups; retrieving a single row (e.g., the document behind a vector-search hit) often requires reading and decoding a whole row group.
- **No native vector/versioning support.** Parquet has no built-in concept of vector indexes, secondary indexes, or zero-copy dataset versions.

Lance addresses both. It enables point lookups that are **orders of magnitude faster** than Parquet while keeping scan performance competitive.

### Core Design Principles

Lance is a **columnar** format: values for each column are stored together, enabling compression and column pruning. But it adds several ML-native capabilities:

- **Fast random access** via adaptive structural encodings, so retrieving individual rows by position or ID is cheap.
- **No traditional row groups** — a Lance file behaves like a single logical row group while still achieving parallel scans, which keeps random access fast without sacrificing throughput.
- **Multimodal-friendly encodings** that handle large binary blobs (images, embeddings) efficiently alongside scalar columns.
- **Built-in versioning** through a manifest-based dataset structure.

### Datasets, Fragments, and Files

A Lance **dataset** is a directory (or object-store prefix) that contains:

- **Data files** holding the actual columnar data.
- **Manifest files** describing the schema and the set of fragments that make up each version.
- **Index files** for vector and scalar indexes.
- **Transaction / version metadata** for time travel.

When you write data, Lance splits it into **fragments** — small columnar chunks (roughly 64 MB by default). Fragments let Lance **skip irrelevant data entirely** during a query and enable parallel reads. Each fragment can be compacted, deleted, or rewritten independently.

```
my_dataset.lance/
├── _versions/        # manifest files, one per version
├── data/             # columnar data fragments
├── _indices/         # vector and scalar index files
└── _transactions/    # transaction metadata
```

### File Format Versions

The Lance file format has evolved through major revisions:

| Version | Highlights |
|---------|------------|
| **Lance v1** | Original format; row-group oriented. |
| **Lance v2** | New columnar container with improved encodings, removal of row groups, better random access. |
| **Lance 2.1 / 2.2** | Stabilized, adaptive structural encodings (see the Lance paper, "Efficient Random Access in Columnar Storage through Adaptive Structural Encodings"); improved handling of complex and nested data, JSON, and large blobs. |

You generally do not need to choose a version manually — LanceDB selects a sensible default — but advanced users can pin file versions when writing.

### Adaptive Structural Encodings

The defining innovation of newer Lance versions is **adaptive structural encoding**. Rather than forcing one layout, Lance chooses an encoding per column based on its characteristics (cardinality, nullability, value size). This lets a single format deliver both fast scans for analytical columns and fast point lookups for wide multimodal columns.

### Interoperability with Apache Arrow

Lance is tightly integrated with **Apache Arrow**. In-memory data is represented as Arrow arrays and record batches, which means:

- Zero-copy interchange with Pandas, Polars, DuckDB, and PyArrow.
- A familiar type system (Arrow schemas) for defining tables.
- Easy conversion to/from other Arrow-native tools.

```python
import lance
import pyarrow as pa

# Write an Arrow table to a Lance dataset directly with the `lance` library
tbl = pa.table({"id": [1, 2, 3], "vector": [[0.1, 0.2], [0.3, 0.4], [0.5, 0.6]]})
ds = lance.write_dataset(tbl, "demo.lance")

# Read it back lazily as Arrow
print(ds.to_table().to_pandas())
print(ds.version)  # versions are first-class
```

### Query Execution

Lance leverages **Apache DataFusion**, a Rust-based query engine, for SQL-style filtering and projection pushdown. Combined with fragment skipping and scalar indexes, this allows LanceDB to push filters down to the storage layer and read only the data it needs.

### Key Takeaways

- Lance is a **columnar format built for AI**, optimizing fast random access and full scans simultaneously.
- Data is organized as **datasets → fragments → files**, with manifests enabling versioning.
- **Adaptive structural encodings** let one format serve analytical and point-lookup workloads.
- Lance is **Arrow-native** and uses **DataFusion** for query execution.

### References

- Lance format docs: https://lancedb.github.io/lance/
- Lance v2 blog: https://blog.lancedb.com/lance-v2/
- Lance paper (arXiv): https://arxiv.org/html/2504.15247v1
