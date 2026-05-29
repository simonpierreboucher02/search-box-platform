# Typesense
## 8. Vector, Semantic, Hybrid & Conversational Search

Beyond keyword matching, Typesense has a native **vector index (HNSW)** for similarity search. This powers **semantic search** (meaning-based), **hybrid search** (keyword + semantic fused), nearest-neighbor recommendations, and **conversational search (RAG)** — all in the same engine, no separate vector database required.

### Vector Fields

A vector field is a `float[]` with a declared dimensionality (`num_dim`). You can supply embeddings yourself ("bring your own vectors") or let Typesense generate them via `embed` (auto-embedding).

#### Manual (bring-your-own) Vectors

```bash
curl http://localhost:8108/collections \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X POST -d '{
    "name": "docs",
    "fields": [
      {"name": "title",     "type": "string"},
      {"name": "embedding", "type": "float[]", "num_dim": 384}
    ]
  }'
```

You then index documents that already contain the `embedding` array.

#### Auto-Embedding with a Built-in Model

Typesense ships with built-in models (e.g. S-BERT / all-MiniLM, E5) under the `ts/` namespace. Declare `embed.from` (source fields) and `model_config.model_name`:

```json
{
  "name": "products",
  "fields": [
    {"name": "product_name", "type": "string"},
    {"name": "category",     "type": "string", "facet": true},
    {
      "name": "embedding",
      "type": "float[]",
      "embed": {
        "from": ["product_name", "category"],
        "model_config": { "model_name": "ts/all-MiniLM-L12-v2" }
      }
    }
  ]
}
```

Now when you index a product, Typesense automatically generates and stores the embedding; at query time it embeds your query with the same model.

#### Auto-Embedding with Remote Models (OpenAI, etc.)

```json
{
  "name": "embedding",
  "type": "float[]",
  "embed": {
    "from": ["product_name"],
    "model_config": {
      "model_name": "openai/text-embedding-3-small",
      "api_key": "YOUR_OPENAI_API_KEY"
    }
  }
}
```

Any OpenAI-compatible endpoint works by adding a `url`:

```json
"model_config": {
  "model_name": "openai/custom-model",
  "api_key": "YOUR_KEY",
  "url": "https://your-openai-compatible-host/v1/embeddings"
}
```

Typesense also supports Google PaLM and (in v30) Azure OpenAI model configs.

### Semantic (Nearest-Neighbor) Search

Use `multi_search` with a `vector_query`. With auto-embedding, pass the query text in `q` and an **empty vector** `[]` — Typesense embeds `q` for you.

```bash
curl "http://localhost:8108/multi_search" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X POST -d '{
    "searches": [{
      "collection": "products",
      "q": "comfortable office chair",
      "query_by": "embedding",
      "vector_query": "embedding:([], k:100, distance_threshold:0.30)",
      "exclude_fields": "embedding"
    }]
  }'
```

With manual vectors, pass the raw query vector:

```json
{
  "searches": [{
    "collection": "docs",
    "q": "*",
    "vector_query": "embedding:([0.21, 0.42, ...], k:100)",
    "exclude_fields": "embedding"
  }]
}
```

#### `vector_query` Parameters

| Parameter | Purpose | Example |
|-----------|---------|---------|
| `k` | Number of nearest neighbors | `k:100` |
| `alpha` | Vector weight in hybrid (0–1) | `alpha:0.8` |
| `distance_threshold` | Max distance cutoff | `distance_threshold:0.30` |
| `id` | Find docs similar to a given doc id | `id:product_42` |
| `ef` | HNSW search breadth (recall vs speed) | `ef:200` |

> Always `exclude_fields: "embedding"` so large vectors aren't returned in responses.

### "More Like This" / Recommendations

Find documents similar to an existing one by id — no query text needed:

```json
{
  "searches": [{
    "collection": "products",
    "q": "*",
    "vector_query": "embedding:([], id: product_42, k: 10)",
    "exclude_fields": "embedding"
  }]
}
```

### Hybrid Search (Keyword + Semantic)

The real strength: combine exact keyword matching with semantic understanding in **one** query. Put both a regular text field and the auto-embedding field in `query_by`.

```json
{
  "searches": [{
    "collection": "products",
    "q": "ergonomic chair",
    "query_by": "product_name,embedding",
    "vector_query": "embedding:([], alpha: 0.8)",
    "exclude_fields": "embedding"
  }]
}
```

#### Rank Fusion

Typesense fuses the keyword rank (K) and semantic rank (S) into a combined score. The default weighting is:

```
rank_fusion_score = 0.7 * K + 0.3 * S
```

Tune the balance with `alpha` in `vector_query`: `alpha:0.8` gives the **vector/semantic** side 80% weight and keyword 20%. Lower `alpha` favors exact keyword matches; higher favors semantic similarity.

### Diversifying Results (v30 — MMR)

v30 added **Maximal Marginal Relevance (MMR)** to diversify the top hits (up to ~250) so near-duplicate results don't dominate the first page, balancing relevance against variety.

### Conversational Search (RAG)

Typesense has built-in **Retrieval-Augmented Generation**: it retrieves relevant documents via (semantic/hybrid) search, feeds them to an LLM, and returns a natural-language answer plus the supporting hits — maintaining conversation context.

**Step 1 — register a conversation model** (the LLM that composes answers):

```bash
curl "http://localhost:8108/conversations/models" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X POST -d '{
    "model_name": "openai/gpt-4o",
    "api_key": "YOUR_OPENAI_API_KEY",
    "system_prompt": "You are an assistant that answers using only the provided context.",
    "max_bytes": 16384,
    "history_collection": "conversation_store"
  }'
```

**Step 2 — search conversationally** against a collection that has an auto-embedding field:

```json
{
  "searches": [{
    "collection": "docs",
    "q": "How do I rotate API keys safely?",
    "query_by": "embedding",
    "conversation": true,
    "conversation_model_id": "<model-id>",
    "conversation_id": "session-123"
  }]
}
```

The response contains a generated `conversation.answer` grounded in the retrieved documents, plus the `hits` used as sources. Passing the same `conversation_id` on follow-up queries preserves context (multi-turn). v30 supports **streaming** LLM responses for these conversations.

### SDK Example (JavaScript Hybrid Search)

```javascript
const res = await client.multiSearch.perform({
  searches: [{
    collection: 'products',
    q: 'ergonomic chair',
    query_by: 'product_name,embedding',
    vector_query: 'embedding:([], alpha: 0.8)',
    exclude_fields: 'embedding',
  }],
});
```

### Key Takeaways

- Vector fields are `float[]` with `num_dim`; supply embeddings yourself or use **auto-embedding** via `embed.from` + `model_config`.
- Built-in models live under `ts/...`; remote/OpenAI-compatible and Azure OpenAI models are configured with `model_name`, `api_key`, and optional `url`.
- **Semantic search** uses `vector_query=field:([], k:N)`; recommendations use `id:`; always `exclude_fields` the vector.
- **Hybrid search** puts a text field and the embedding field in `query_by`; tune keyword-vs-semantic balance with `alpha` (default fusion `0.7*K + 0.3*S`).
- v30 adds **MMR diversification**; **conversational RAG** retrieves + answers via a registered LLM model, with multi-turn `conversation_id` and streaming.
