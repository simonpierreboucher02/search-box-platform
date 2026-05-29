# Vespa
## 13. Tensors And Tensor Computation

The **tensor** is Vespa's first-class data type for multidimensional numeric data. It is the substrate for embeddings, machine-learned models, ColBERT-style multivectors, and custom similarity math. A solid grasp of tensor types and operations unlocks Vespa's most powerful ranking and retrieval capabilities.

### Tensor Types

A tensor type lists its **dimensions** and the **cell value type**. Dimensions are either:

- **Indexed** (`x[4]`): dense, fixed size, addressed by integer position.
- **Mapped** (`x{}`): sparse, addressed by string labels, variable size.

```
tensor<float>(x[384])              # dense vector, 384 dims
tensor<float>(token{}, x[128])     # mixed: sparse token -> dense 128-vec
tensor<float>(category{})          # sparse, e.g. weighted categories
tensor<int8>(x[96])                # quantized/binary vector
tensor<bfloat16>(x[768])           # half-precision dense vector
```

Cell types: `double`, `float`, `bfloat16`, `int8`. Smaller types reduce memory and speed up math; `int8` enables binarized embeddings with hamming distance.

### Declaring Tensor Fields

```
field embedding type tensor<float>(x[384]) {
    indexing: attribute | index
    attribute { distance-metric: angular }
}

field token_embeddings type tensor<float>(token{}, x[128]) {
    indexing: attribute
}
```

### Tensor Literals (JSON)

```json
// dense (indexed) tensor
{ "embedding": { "values": [0.1, 0.2, 0.3] } }

// mapped tensor (sparse)
{ "weights": { "cells": { "sports": 0.8, "news": 0.3 } } }

// mixed tensor (blocks)
{ "token_embeddings": {
    "blocks": { "tok1": [0.1, 0.2], "tok2": [0.3, 0.4] } } }
```

### The Tensor Operation Catalog

Tensor expressions appear in rank profiles and indexing. Core operations:

| Operation | Purpose |
|-----------|---------|
| `+ - * /` | Elementwise (with broadcasting over shared dims) |
| `reduce(t, agg, dim)` | Aggregate over a dimension (`sum`, `max`, `avg`, `min`, `prod`) |
| `sum(t)` / `sum(t, dim)` | Convenience reductions |
| `map(t, f(x)(...))` | Apply a scalar function to each cell |
| `join(a, b, f(x,y)(...))` | Combine two tensors cell-wise |
| `concat(a, b, dim)` | Concatenate along a dimension |
| `rename(t, from, to)` | Rename a dimension |
| `slice` / `t{x:3}` | Select a sub-tensor |
| `argmax` / `argmin` | Index of extremum |
| `l2_normalize`, `cosine_similarity`, `euclidean_distance` | Built-in vector helpers |

### Dot Product And Cosine

```
function dot() {
    expression: sum(query(q) * attribute(embedding))
}
function cosine() {
    expression: cosine_similarity(query(q), attribute(embedding), x)
}
```

The shared dimension `x` makes `query(q) * attribute(embedding)` an elementwise product; `sum` reduces it to a scalar dot product.

### Matrix Multiply Pattern (join + reduce)

Vespa expresses matmul as a `reduce` over a `join`:

```
function matmul() {
    expression: reduce(
        join(matrix_a, matrix_b, f(a, b)(a * b)),
        sum,
        contracted_dim
    )
}
```

This is exactly the pattern used internally for ColBERT MaxSim and neural layers.

### Multivector / Late-Interaction Math

For ColBERT, each document is `tensor<float>(token{}, x[128])` and the query is `tensor<float>(qtoken{}, x[128])`. MaxSim sums, over query tokens, the max similarity to any document token:

```
function maxsim() {
    expression: sum(
        reduce(
            sum(query(qt) * attribute(token_embeddings), x),
            max, token
        ),
        qtoken
    )
}
```

### Tensors In Indexing

The `embed` indexing function produces a tensor from text at write time:

```
field embedding type tensor<float>(x[384]) {
    indexing: input title | embed e5 | attribute | index
}
```

### Performance Notes

- Prefer **indexed (dense)** dimensions for hot-path vector math; they are cache-friendly.
- Use **`bfloat16`/`int8`** to cut memory and bandwidth when precision permits.
- Keep ranking-time tensor expressions minimal in **first-phase**; push heavy tensor math to **second/global phase** with bounded `rerank-count`.
- Vespa JIT-compiles ranking expressions and uses SIMD for dense ops.

### Key Takeaways

- Tensors have **indexed (dense)** and **mapped (sparse)** dimensions and a cell type (`float`, `bfloat16`, `int8`, `double`).
- The op set centers on **`reduce`**, **`join`**, **`map`**, with helpers like `cosine_similarity` and `l2_normalize`.
- **matmul = reduce(join(...))**; this expresses dot products, cosine, and ColBERT MaxSim.
- Use small cell types and phase placement to keep tensor ranking fast.

### References

- Tensor user guide: https://docs.vespa.ai/en/tensor-user-guide.html
- Tensor reference: https://docs.vespa.ai/en/reference/tensor.html
- Ranking expressions: https://docs.vespa.ai/en/reference/ranking-expressions.html
