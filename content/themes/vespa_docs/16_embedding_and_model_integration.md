# Vespa
## 16. Embedding And Model Integration (ONNX, Embedders)

Vespa can turn text into vectors **inside the cluster**, eliminating a separate embedding service and keeping query and document text in sync. It does this through built-in **embedders** that run **ONNX** models, configured in `services.xml` and invoked via the `embed` function in indexing and queries. ML ranking models also run as ONNX on content/container nodes.

### Why Embed Inside Vespa?

- **No extra service**: one system embeds and serves; lower latency and ops burden.
- **Consistency**: query and document use the exact same model and tokenizer.
- **Scalability**: embedding compute scales with the cluster (and optional GPUs).

### Configuring An Embedder

The most common is the **hugging-face-embedder**, which loads a transformer ONNX model and a tokenizer. Declare it as a container component:

```xml
<container id="default" version="1.0">
  <component id="e5" type="hugging-face-embedder">
    <transformer-model url="https://huggingface.co/intfloat/e5-small-v2/resolve/main/model.onnx"/>
    <tokenizer-model  url="https://huggingface.co/intfloat/e5-small-v2/resolve/main/tokenizer.json"/>
    <pooling-strategy>mean</pooling-strategy>
    <normalize>true</normalize>
  </component>
</container>
```

Other embedder types: **`bert-embedder`**, **`colbert-embedder`** (multivector/late interaction), and **`splade-embedder`** (learned sparse). Vespa Cloud also offers a **Model Hub** of preconfigured models referenceable by id.

### Using The Embedder At Index Time

Generate document embeddings during feeding via the `embed` indexing expression:

```
field embedding type tensor<float>(x[384]) {
    indexing: input title . " " . input body | embed e5 | attribute | index
    attribute { distance-metric: angular }
}
```

When you feed a document, Vespa embeds the text automatically — you never compute vectors client-side.

### Using The Embedder At Query Time

Reference the embedder in the query input with `embed(...)`:

```json
{
  "yql": "select * from doc where {targetHits:100}nearestNeighbor(embedding, q)",
  "input.query(q)": "embed(e5, \"noise cancelling headphones\")",
  "ranking.profile": "semantic"
}
```

If only one embedder is configured, `embed(@text)` suffices. The query string and document text are embedded identically.

### Large Models And External Data

ONNX models over 2 GB store weights in an external data file. Vespa supports loading these external-data ONNX models, and models can be referenced by **URL** (downloaded at deploy) or **Hugging Face secret** to keep the application package small.

```xml
<component id="bge_large" type="hugging-face-embedder">
  <transformer-model url="https://.../model.onnx"/>
  <transformer-model-external-data url="https://.../model.onnx_data"/>
  <tokenizer-model url="https://.../tokenizer.json"/>
</component>
```

### ONNX Models For Ranking

Beyond embedding, arbitrary ONNX models (cross-encoders, GBDT-via-ONNX, neural rankers) run in rank profiles:

```
rank-profile neural {
    onnx-model reranker {
        file: models/reranker.onnx
        input  input_ids:   my_tokens
        output logits:      score
    }
    inputs { query(q) tensor<float>(x[384]) }
    global-phase {
        expression: onnx(reranker).score
        rerank-count: 50
    }
}
```

The model is declared with `onnx-model`, mapping Vespa tensors to model inputs/outputs; `onnx(name).output` invokes it in an expression.

### GPU Acceleration

On Vespa Cloud (and self-hosted with GPU hosts) ONNX inference can run on GPU by requesting GPU resources in `services.xml`:

```xml
<nodes count="2">
  <resources vcpu="8" memory="32Gb" disk="200Gb">
    <gpu count="1" memory="16Gb"/>
  </resources>
</nodes>
```

This dramatically speeds large embedders and cross-encoders.

### Quantization And Efficiency

- Output `int8`/`bfloat16` embeddings to cut storage and HNSW memory.
- Use **binary embeddings** + hamming for 32x reduction with optional float re-ranking.
- Cache query embeddings for repeated queries; batch document embedding during feed.

### Key Takeaways

- Vespa embeds text **in-cluster** via **embedders** (hugging-face, bert, colbert, splade) running **ONNX** + tokenizer.
- Use `embed` in **indexing** for documents and `embed(...)` in **query inputs** for queries — same model, guaranteed consistency.
- Arbitrary **ONNX ranking models** plug into rank profiles via `onnx-model` / `onnx(name).output`.
- Reference large models by **URL/external-data**; accelerate with **GPU** resources; quantize to save memory.

### References

- Embedding: https://docs.vespa.ai/en/embedding.html
- Embedding reference: https://docs.vespa.ai/en/reference/rag/embedding.html
- Ranking with ONNX: https://docs.vespa.ai/en/ranking/onnx.html
