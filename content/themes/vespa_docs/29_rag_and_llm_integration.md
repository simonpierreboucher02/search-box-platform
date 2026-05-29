# Vespa
## 29. RAG And LLM Integration

**Retrieval-Augmented Generation (RAG)** combines a retrieval system with a generative model: relevant documents are fetched for a query, then an LLM produces an answer grounded in them. Vespa is purpose-built for the retrieval half — hybrid search, ANN, late interaction, and rich ranking — and also provides **first-class LLM integration**, letting you run the full RAG pipeline inside or alongside Vespa with external or local models.

### Why Vespa For RAG

- **High-quality retrieval**: hybrid (BM25 + vector), ColBERT reranking, and cross-encoders maximize the relevance of the context handed to the LLM.
- **Scale + freshness**: real-time updates mean the knowledge base is always current; retrieval scales to billions of chunks.
- **One system**: chunking signals, embeddings, filters, and ranking live together — less plumbing, lower latency.

### The RAG Pipeline In Vespa

```
user query
  -> embed query (in-cluster embedder)
  -> hybrid retrieve (userQuery() OR nearestNeighbor)
  -> rerank (global-phase cross-encoder / ColBERT)
  -> select top chunks
  -> LLM generation (prompt + retrieved context)
  -> grounded answer (with citations)
```

### Chunking Schema

Documents are split into retrievable **chunks**, each with text and an embedding:

```
schema chunk {
    document chunk {
        field doc_id type string { indexing: attribute | summary }
        field text type string {
            indexing: summary | index
            index: enable-bm25
        }
        field title type string { indexing: summary | index }
    }
    field embedding type tensor<float>(x[384]) {
        indexing: input text | embed e5 | attribute | index
        attribute { distance-metric: angular }
    }
    rank-profile rag inherits default {
        inputs { query(q) tensor<float>(x[384]) }
        first-phase  { expression: bm25(text) + closeness(field, embedding) }
        global-phase { expression: onnx(reranker).score
                       rerank-count: 20 }
    }
}
```

### Retrieving Context

```json
{
  "yql": "select title, text from chunk where userQuery() or ({targetHits:100}nearestNeighbor(embedding, q))",
  "query": "How do I rotate certificates in Vespa Cloud?",
  "input.query(q)": "embed(How do I rotate certificates in Vespa Cloud?)",
  "ranking.profile": "rag",
  "hits": 10
}
```

The top hits become the LLM's grounding context.

### LLM Clients (External Models)

Vespa provides a client for **OpenAI-compatible APIs**, covering OpenAI, Google Gemini, Anthropic, Cohere, Together.ai, and others. Configure it in `services.xml`:

```xml
<container id="default" version="1.0">
  <component id="openai" class="ai.vespa.llm.clients.OpenAI">
    <config name="ai.vespa.llm.clients.llm-client">
      <apiKeySecretName>openai-api-key</apiKeySecretName>
    </config>
  </component>

  <search>
    <chain id="rag" inherits="vespa">
      <searcher id="ai.vespa.search.llm.RAGSearcher">
        <config name="ai.vespa.search.llm.llm-searcher">
          <providerId>openai</providerId>
        </config>
      </searcher>
    </chain>
  </search>
</container>
```

The RAG searcher retrieves, builds a prompt from the hits, calls the LLM, and returns the generated answer — orchestration handled inside Vespa.

### Local LLMs (Data Stays In-Cluster)

Vespa can run LLMs **locally** inside the application. Running models locally keeps sensitive information within the application/network, eliminating data-transmission risk — important for **healthcare, finance, and legal** RAG. A local LLM is configured as a component with a GGUF/ONNX model and invoked by the same RAG searcher.

```xml
<component id="local-llm" class="ai.vespa.llm.clients.LocalLLM">
  <config name="ai.vespa.llm.clients.llm-local-client">
    <model url="https://huggingface.co/.../model.gguf"/>
  </config>
</component>
```

GPU resources accelerate local generation.

### Generation Endpoint

Vespa can stream a generated answer directly from a query, combining retrieval and generation in one call (`format=sse` for token streaming), so clients get a grounded, cited response without a separate generation service.

### Grounding And Citations

Pass retrieved chunk text (and ids/titles) into the prompt and instruct the LLM to cite sources. Because retrieval returns structured fields, you can attach `doc_id`/`title` to each generated claim for verifiable citations and reduce hallucination.

### Improving RAG Quality

- **Better retrieval beats bigger LLMs**: invest in hybrid + reranking (cross-encoder/ColBERT) so the context is precise.
- **Cross-encoder reranking** reduces LLM distraction by removing near-miss chunks before generation.
- **Right-size context**: feed the top few high-precision chunks, not dozens — less distraction, lower token cost.
- **Filter by metadata** (recency, source, access control) directly in YQL to keep context relevant and authorized.

### Key Takeaways

- Vespa handles the **retrieval** half of RAG with hybrid search, ANN, and rerankers — then integrates **LLM generation**.
- Use an in-cluster **embedder** + **hybrid YQL** + **global-phase reranking** to maximize context precision.
- The **LLM client** supports OpenAI-compatible providers (OpenAI, Gemini, Anthropic, Cohere, Together.ai); **local LLMs** keep sensitive data in-cluster.
- **Retrieval quality and reranking** matter more than LLM size; ground answers with structured **citations**.

### References

- RAG in Vespa: https://docs.vespa.ai/en/llms-rag.html
- External LLMs: https://docs.vespa.ai/en/rag/external-llms.html
- Local LLMs: https://docs.vespa.ai/en/rag/local-llms.html
- Cross-encoder reranking for LLMs: https://blog.vespa.ai/improving-llm-context-ranking-with-cross-encoders/
