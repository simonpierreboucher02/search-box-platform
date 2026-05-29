# Vespa
## 28. Multivector And ColBERT Late-Interaction Search

Single-vector (bi-encoder) embeddings compress an entire document into one vector, losing fine-grained term-level signal. **Late-interaction** models like **ColBERT** instead represent text as **multiple token-level vectors** and score with a **MaxSim** operator, recovering much of a cross-encoder's quality at a fraction of the cost. Vespa supports this natively through **multivector tensor fields**, a built-in **ColBERT embedder**, and tensor-expression MaxSim ranking.

### Why Late Interaction?

| Approach | Representation | Quality | Cost |
|----------|----------------|---------|------|
| Bi-encoder | 1 vector / text | Good | Cheap retrieval |
| Cross-encoder | Joint query+doc encode | Best | Very expensive |
| **Late interaction (ColBERT)** | N token vectors / text | Near cross-encoder | Moderate |

ColBERT produces **better quality than reducing all tokens into a single vector** because per-token vectors preserve which parts of the document match which query terms.

### Multivector Field Type

A document's token embeddings are a **mixed tensor**: a mapped dimension for tokens, a dense dimension for the embedding:

```
field colbert type tensor<float>(token{}, x[128]) {
    indexing: input text | embed colbert | attribute
    attribute { distance-metric: angular }
}
```

The mapped `token{}` dimension holds a variable number of contextualized token vectors per document.

### Configuring The ColBERT Embedder

```xml
<container id="default" version="1.0">
  <component id="colbert" type="colbert-embedder">
    <transformer-model url="https://huggingface.co/answerdotai/answerai-colbert-small-v1/resolve/main/model.onnx"/>
    <tokenizer-model  url="https://huggingface.co/answerdotai/answerai-colbert-small-v1/resolve/main/tokenizer.json"/>
  </component>
</container>
```

Vespa runs the ColBERT query encoder in the runtime to map the textual query into its token-vector tensor using ONNX support — the same model used for documents, ensuring consistency. Vespa also publishes ColBERT models (e.g., `col-minilm`, `colbert-medium`) on its Model Hub.

### MaxSim Ranking

The ColBERT score sums, over each **query token**, the maximum similarity to any **document token**:

```
rank-profile colbert {
    inputs {
        query(qt) tensor<float>(querytoken{}, x[128])
    }
    function max_sim() {
        expression: sum(
            reduce(
                sum(query(qt) * attribute(colbert), x),   # dot per (qtok, dtok)
                max, token                                 # best doc token per qtok
            ),
            querytoken                                     # sum over query tokens
        )
    }
    first-phase { expression: max_sim() }
}
```

This is the canonical Vespa MaxSim: a `join`/`*` over the shared `x` dimension, `reduce(..., max, token)` to pick the best document token per query token, then `sum` over query tokens.

### Two-Stage: ANN Retrieve, ColBERT Rerank

ColBERT MaxSim over the full corpus is costly. The production pattern is to **retrieve** with a single dense vector (HNSW) or BM25, then **rerank** the top candidates with ColBERT MaxSim in a later phase:

```
schema doc {
    field embedding type tensor<float>(x[384]) {       # bi-encoder, for retrieval
        indexing: attribute | index
        attribute { distance-metric: angular }
    }
    field colbert type tensor<float>(token{}, x[128]) { # multivector, for rerank
        indexing: attribute
    }

    rank-profile colbert_rerank {
        inputs {
            query(q)  tensor<float>(x[384])
            query(qt) tensor<float>(querytoken{}, x[128])
        }
        first-phase { expression: closeness(field, embedding) }   # cheap retrieve
        second-phase {
            expression: sum(reduce(sum(query(qt) * attribute(colbert), x),
                                   max, token), querytoken)
            rerank-count: 100
        }
    }
}
```

```sql
select * from doc
where {targetHits:200}nearestNeighbor(embedding, q)
```

### Storage Optimization: Binarization

Per-token vectors take more storage than pooled single vectors. Vespa supports **binarization**: store token vectors as packed bits (`int8`) and use **hamming** distance, cutting storage ~32x — e.g., 96-dimensional float embeddings down to 12 bytes — then optionally re-score survivors with full precision.

```
field colbert type tensor<int8>(token{}, x[16]) {   # 128 bits packed -> 16 int8
    indexing: input text | embed colbert | attribute
    attribute { distance-metric: hamming }
}
```

### Modern Variants

Vespa supports newer late-interaction backbones such as **ModernBERT**-based ColBERT (ColModernBERT) models, available through the Model Hub, offering longer context and stronger quality.

### Key Takeaways

- **ColBERT / late interaction** uses **multiple per-token vectors** and **MaxSim**, approaching cross-encoder quality at lower cost.
- Store token vectors in a **mixed tensor** `tensor<float>(token{}, x[N])`; the **colbert-embedder** generates them from text.
- **MaxSim** in Vespa = `sum(reduce(sum(q*d, x), max, token), querytoken)`.
- Use a **two-stage** pipeline (dense/BM25 retrieve → ColBERT rerank) and **binarize** token vectors (hamming) to control storage.

### References

- ColBERT embedder: https://blog.vespa.ai/announcing-colbert-embedder-in-vespa/
- AnswerAI ColBERT in Vespa: https://blog.vespa.ai/introducing-answerai-colbert-small/
- ModernBERT + Vespa: https://blog.vespa.ai/modernized-retrieval-modernbert-vespa/
