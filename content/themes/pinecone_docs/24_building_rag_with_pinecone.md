# Pinecone
## 24. Building RAG with Pinecone

**Retrieval-Augmented Generation (RAG)** grounds an LLM's answers in your own data by retrieving relevant chunks and injecting them into the prompt. Pinecone is the retrieval engine. This chapter walks through a complete, production-shaped RAG pipeline.

### The RAG Pipeline

```
Documents -> Chunk -> Embed -> Upsert to Pinecone        (offline ingestion)
Question  -> Embed -> Query (filter) -> Rerank -> Prompt LLM -> Cited answer  (online)
```

### Step 1: Chunking

Split documents into passages small enough to embed precisely but large enough to be self-contained. Typical: 256–512 tokens with 10–20% overlap. Store useful metadata and a stable ID per chunk.

```python
def chunk(text, size=400, overlap=60):
    words = text.split()
    step = size - overlap
    return [" ".join(words[i:i+size]) for i in range(0, len(words), step)]
```

### Step 2: Embed and Upsert (Offline)

Option A — integrated inference (Pinecone embeds):

```python
from pinecone import Pinecone
pc = Pinecone()

pc.create_index_for_model(
    name="rag",
    cloud="aws", region="us-east-1",
    embed={"model": "llama-text-embed-v2", "field_map": {"text": "chunk_text"}},
)
index = pc.Index("rag")

records = [
    {"_id": f"{doc_id}#{i}", "chunk_text": c, "doc_id": doc_id, "source": src}
    for i, c in enumerate(chunks)
]
index.upsert_records(namespace="kb", records=records)
```

Option B — your own embedder + standard upsert:

```python
from langchain_openai import OpenAIEmbeddings
emb = OpenAIEmbeddings(model="text-embedding-3-small")
vectors = emb.embed_documents(chunks)
index.upsert(
    namespace="kb",
    vectors=[
        {"id": f"{doc_id}#{i}", "values": v,
         "metadata": {"chunk_text": c, "doc_id": doc_id, "source": src}}
        for i, (v, c) in enumerate(zip(vectors, chunks))
    ],
)
```

### Step 3: Retrieve (Online)

```python
hits = index.search(
    namespace="kb",
    query={"inputs": {"text": user_question}, "top_k": 30, "filter": {"source": {"$eq": "handbook"}}},
    rerank={"model": "pinecone-rerank-v0", "rank_fields": ["chunk_text"], "top_n": 6},
)
context_chunks = [h["fields"]["chunk_text"] for h in hits["result"]["hits"]]
```

### Step 4: Generate a Grounded Answer

```python
from openai import OpenAI
client = OpenAI()

context = "\n\n".join(f"[{i+1}] {c}" for i, c in enumerate(context_chunks))
prompt = (
    "Answer the question using ONLY the context. Cite sources as [n]. "
    "If the answer is not in the context, say you don't know.\n\n"
    f"Context:\n{context}\n\nQuestion: {user_question}"
)
resp = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": prompt}],
    temperature=0,
)
print(resp.choices[0].message.content)
```

### Step 5: Citations

Because each retrieved chunk carries its `doc_id`/`source`, map the `[n]` markers back to original documents to render clickable citations — essential for trust and verification.

### Design Decisions

| Decision | Guidance |
|----------|----------|
| Chunk size | 256–512 tokens, 10–20% overlap |
| Embedding model | Match domain/language; keep query and passage consistent |
| top_k (retrieval) | 20–50 when reranking, 5–10 without |
| top_n (final) | 4–8 chunks into the prompt |
| Metadata filters | Scope by source, tenant, recency, permissions |
| Reranking | Add when first-stage precision is insufficient |

### Improving Quality

- **Better chunking** (respect headings/sentences) often beats model upgrades.
- **Reranking** sharply improves top-of-list relevance.
- **Hybrid search** recovers exact terms (codes, names) dense search misses.
- **Metadata filters** enforce permissions and recency, preventing leakage of stale or unauthorized content.
- **Evaluate** with a labeled set (Pinecone Assistant's Evaluation API or your own) before and after changes.

### Shortcut: Pinecone Assistant

If you do not need custom chunking/prompting, **Pinecone Assistant** delivers this entire pipeline (ingestion, retrieval, reranking, cited answers) behind a few API calls (see the Assistant chapter).

### Key Takeaways

- RAG = chunk + embed + upsert offline; embed + retrieve + rerank + generate online.
- Use integrated inference to let Pinecone embed, or bring your own embedder.
- Retrieve broadly, rerank to a small `top_n`, and inject concise context.
- Carry metadata for filtering, permissions, and citations.
- Evaluate quality iteratively; consider Assistant for a turnkey pipeline.

### References

- RAG with Pinecone: https://www.pinecone.io/learn/series/rag/
- Build a RAG app: https://docs.pinecone.io/guides/get-started/quickstart
