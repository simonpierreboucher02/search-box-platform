# Meilisearch
## 7. AI-Powered, Hybrid & Vector (Semantic) Search

Meilisearch combines classic keyword search with **AI-powered semantic search** natively — no
separate vector database required. This chapter covers **embedders**, **semantic search**,
**hybrid search**, and AI helpers like **search personalization** and **AI chat**.

### Concepts: Embedders and Embeddings

An **embedder** converts text (documents and queries) into **embeddings** — numeric vectors that
capture semantic meaning. Two pieces of text with similar meaning produce vectors that are close
together. Meilisearch stores these vectors in its built-in ANN index (the `arroy` engine) and uses
**nearest-neighbor search** to find semantically similar documents.

- **Keyword (BM25) search**: matches exact and typo-tolerant terms. Great for precision.
- **Semantic (vector) search**: matches meaning/intent. Great for natural-language and synonym-rich queries.
- **Hybrid search**: blends both, controlled by a `semanticRatio`.

### Supported Embedder Sources

Meilisearch ships with built-in support for many providers:

- **`openAi`** — OpenAI embedding models.
- **`huggingFace`** — models run locally inside Meilisearch.
- **`ollama`** — local inference via an Ollama server.
- **`rest`** — any embedding API reachable over HTTP (Cohere, Mistral, Gemini, Voyage, Cloudflare,
  AWS Bedrock, Azure OpenAI, etc.).
- **`userProvided`** — you compute embeddings yourself and send the vectors with each document.

### Configuring an Embedder

Embedders are configured per index via the `embedders` setting. Example with OpenAI, using a
**document template** to choose which fields are embedded:

```bash
curl -X PATCH 'http://localhost:7700/indexes/movies/settings/embedders' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "default": {
      "source": "openAi",
      "apiKey": "OPENAI_API_KEY",
      "model": "text-embedding-3-small",
      "documentTemplate": "A movie titled {{doc.title}} about {{doc.overview}}"
    }
  }'
```

Ollama (fully local) embedder:

```bash
curl -X PATCH 'http://localhost:7700/indexes/movies/settings/embedders' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "ollama": {
      "source": "ollama",
      "url": "http://localhost:11434/api/embeddings",
      "model": "nomic-embed-text",
      "documentTemplate": "{{doc.title}}: {{doc.overview}}"
    }
  }'
```

A generic REST embedder (works with any OpenAI-compatible or custom API):

```bash
curl -X PATCH 'http://localhost:7700/indexes/movies/settings/embedders' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "custom": {
      "source": "rest",
      "url": "https://api.provider.com/v1/embeddings",
      "apiKey": "PROVIDER_KEY",
      "dimensions": 1024,
      "request":  { "model": "embed-v1", "input": ["{{text}}"] },
      "response": { "data": [ { "embedding": "{{embedding}}" } ] }
    }
  }'
```

Once an embedder is configured, Meilisearch automatically generates embeddings for new and existing
documents during indexing.

### User-Provided Vectors

If you compute embeddings yourself, declare the embedder with `source: "userProvided"` plus its
`dimensions`, then attach a `_vectors` object on each document:

```json
{
  "id": 1,
  "title": "Carol",
  "_vectors": { "default": [0.013, -0.04, 0.221, ...] }
}
```

### Performing Semantic & Hybrid Search

Add a `hybrid` object to the search body. `semanticRatio` ranges from `0.0` (pure keyword) to `1.0`
(pure semantic); a middle value like `0.5` blends both.

```bash
# Hybrid search: blend keyword and semantic
curl -X POST 'http://localhost:7700/indexes/movies/search' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "q": "movie about space exploration and time",
    "hybrid": {
      "embedder": "default",
      "semanticRatio": 0.5
    }
  }'
```

Pure semantic search (no keyword component):

```json
{
  "q": "heartwarming story about friendship",
  "hybrid": { "embedder": "default", "semanticRatio": 1.0 }
}
```

You can also pass an explicit query **`vector`** instead of relying on `q` to be embedded, and
request raw similarity scores with `showRankingScore` / `retrieveVectors`.

### How Hybrid Ranking Works

Meilisearch runs both retrieval paths, computes a relevancy score per hit for each, and merges them
according to `semanticRatio`. The result is a single ranked list combining lexical precision with
semantic recall — better than either approach alone for ambiguous or natural-language queries.

### AI Chat & RAG

Recent Meilisearch versions add an **AI chat / conversational search** capability: a
`/chats/{workspace}/chat/completions` endpoint (OpenAI-compatible) that uses your indexes as the
retrieval backend for **retrieval-augmented generation (RAG)**, so an LLM answers grounded in your
own data. This is configured with chat workspace settings pointing at an LLM provider.

### SDK Example (JavaScript)

```javascript
// Configure the embedder once
await client.index('movies').updateEmbedders({
  default: {
    source: 'openAi',
    apiKey: process.env.OPENAI_API_KEY,
    model: 'text-embedding-3-small',
    documentTemplate: 'A movie titled {{doc.title}}: {{doc.overview}}',
  },
})

// Hybrid search
const results = await client.index('movies').search('films about lonely robots', {
  hybrid: { embedder: 'default', semanticRatio: 0.6 },
  limit: 10,
})
```

### Practical Tips

- Keep **`documentTemplate`** concise and meaningful — embed only the fields that carry semantics.
- Semantic indexing calls an external API (cost + latency); **batch** documents and pick an
  appropriately sized model.
- Start with **`semanticRatio` around 0.5** and tune per use case.
- Use **keyword-heavy** ratios for exact-match needs (SKUs, names), **semantic-heavy** for
  natural-language discovery.
- Cache or self-host embedders (Ollama/Hugging Face) to control cost and data residency.

### Key Takeaways

- Meilisearch supports **semantic** and **hybrid** search natively via configurable **embedders**
  (OpenAI, Hugging Face, Ollama, any REST API, or user-provided vectors).
- Embeddings are generated automatically at indexing using a **`documentTemplate`**.
- Control the keyword-vs-semantic blend with **`hybrid.semanticRatio`** (`0.0`–`1.0`).
- No external vector database is needed — vectors live in Meilisearch's built-in ANN index.
- Newer versions add **AI chat / RAG** endpoints that ground LLM answers in your indexed data.
