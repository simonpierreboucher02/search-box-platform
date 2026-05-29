# Weaviate
## 10. Vector Quantization and Compression

Vectors are memory-hungry: a single 1536-dimension float32 vector occupies ~6 KB, so a billion vectors would need terabytes of RAM. **Quantization** compresses vectors so the HNSW (or flat) index fits in far less memory, trading a small amount of recall for large memory savings.

### Quantization Methods in Weaviate

As of 2026 Weaviate supports four methods:

| Method | Compression | Recall | Notes |
|--------|-------------|--------|-------|
| **RQ** (Rotational) | ~4x (8-bit), ~32x (1-bit) | 98–99% (8-bit) | **Default for new collections since v1.33** |
| **PQ** (Product) | ~4–16x (tunable) | High when tuned | Requires training step |
| **BQ** (Binary) | ~32x | Moderate | 1 bit/dim; fast distance |
| **SQ** (Scalar) | ~4x | High | 8-bit per dimension |

### Rotational Quantization (RQ) — Default

**RQ** applies a fast rotation to vectors before compression, spreading information evenly across dimensions. Since **v1.33**, new collections enable **8-bit RQ by default**, giving ~4x compression while retaining near-perfect (98–99%) recall on most datasets. A **1-bit RQ** variant approaches 32x compression as dimensionality grows, serving as a more robust alternative to BQ.

```python
import weaviate
from weaviate.classes.config import Configure

client = weaviate.connect_to_local()

client.collections.create(
    "Docs",
    vector_config=Configure.Vectors.text2vec_openai(
        vector_index_config=Configure.VectorIndex.hnsw(
            quantizer=Configure.VectorIndex.Quantizer.rq(bits=8),
        ),
    ),
)
client.close()
```

### Product Quantization (PQ)

**PQ** splits each vector into subspaces, runs k-means to learn a codebook per subspace, and stores compact centroid IDs instead of raw floats. It needs a **training step** over a sample of vectors before encoding begins.

```python
from weaviate.classes.config import Configure, Reconfigure

# Enable PQ at creation
vector_index_config=Configure.VectorIndex.hnsw(
    quantizer=Configure.VectorIndex.Quantizer.pq(
        segments=0,            # 0 = auto
        training_limit=100000, # vectors used to train the codebook
    ),
)

# Or enable later (triggers training once threshold is reached)
collection.config.update(
    vector_config=Reconfigure.Vectors.update(
        vector_index_config=Reconfigure.VectorIndex.hnsw(
            quantizer=Reconfigure.VectorIndex.Quantizer.pq()
        )
    )
)
```

### Binary Quantization (BQ)

**BQ** reduces each dimension to a **single bit** (sign), achieving ~32x compression with extremely fast Hamming-distance comparisons. Recall is lower, so it is often combined with **rescoring**: fetch more candidates with BQ, then re-rank the top results using full-precision vectors.

```python
quantizer=Configure.VectorIndex.Quantizer.bq(
    rescore_limit=200,  # rescore top candidates with full vectors
    cache=True,
)
```

BQ pairs naturally with the **flat index** for small, low-memory shards.

### Scalar Quantization (SQ)

**SQ** maps each float dimension into an **8-bit integer** range, giving ~4x compression with high recall. It is a good middle ground and also supports rescoring.

```python
quantizer=Configure.VectorIndex.Quantizer.sq(
    rescore_limit=200,
    training_limit=100000,
)
```

### Rescoring

Most quantizers support **rescoring**: an initial pass over compressed vectors selects candidates, then the top `rescore_limit` are re-ranked with full-precision vectors. This recovers much of the lost recall at minimal cost.

### Choosing a Quantizer

- **Default / general use** → 8-bit **RQ** (great recall, simple, no training).
- **Maximum memory savings** → 1-bit **RQ** or **BQ** with rescoring.
- **Fine-grained control / proven recall** → well-tuned **PQ**.
- **Balanced, training-light** → **SQ**.

> Quantization affects memory and recall, not the stored full-precision vectors used for rescoring/exports. Validate recall on your own data before committing.

### Key Takeaways

- Quantization shrinks in-memory vectors to fit far larger datasets in RAM.
- RQ (8-bit) is the recommended default since v1.33 (~4x, 98–99% recall).
- PQ uses learned codebooks and needs training; BQ is 1 bit/dim (~32x).
- SQ gives ~4x at high recall; rescoring recovers recall for all methods.

### References

- Compression concepts: https://docs.weaviate.io/weaviate/concepts/vector-quantization
- RQ: https://docs.weaviate.io/weaviate/configuration/compression/rq-compression
- PQ/BQ/SQ: https://docs.weaviate.io/weaviate/configuration/compression
