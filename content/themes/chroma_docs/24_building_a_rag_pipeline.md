# Chroma
## 24. Building A RAG Pipeline

**Retrieval-Augmented Generation (RAG)** is the flagship use case for Chroma. This topic builds a complete RAG pipeline end-to-end using the raw Chroma client plus an LLM, so you understand every step rather than relying on framework magic.

### The RAG Architecture

```
Documents -> Chunk -> Embed -> Store in Chroma         (ingestion, offline)
User query -> Embed -> Retrieve top-k from Chroma
           -> Build prompt with context -> LLM -> Answer  (serving, online)
```

RAG grounds an LLM's response in your own data, reducing hallucination and enabling answers about private/up-to-date content.

### Step 1: Set Up the Collection

```python
import chromadb
from chromadb.utils.embedding_functions import OpenAIEmbeddingFunction

client = chromadb.PersistentClient(path="./rag_data")

ef = OpenAIEmbeddingFunction(model_name="text-embedding-3-small")

collection = client.get_or_create_collection(
    name="kb",
    embedding_function=ef,
    metadata={"hnsw:space": "cosine"},   # cosine is best for these embeddings
)
```

### Step 2: Chunk Documents

```python
def chunk_text(text, chunk_size=800, overlap=100):
    chunks, start = [], 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start = end - overlap
    return chunks
```

Chunking keeps each stored unit small and specific. Overlap preserves context across boundaries. In practice, prefer semantic boundaries (paragraphs/headings) when your source allows.

### Step 3: Ingest With Stable IDs and Metadata

```python
import hashlib

def ingest(collection, doc_id, title, full_text):
    chunks = chunk_text(full_text)
    ids = [f"{doc_id}-{i}" for i in range(len(chunks))]
    metadatas = [
        {"doc_id": doc_id, "title": title, "chunk": i}
        for i in range(len(chunks))
    ]
    collection.upsert(ids=ids, documents=chunks, metadatas=metadatas)

ingest(collection, "policy-2026", "Refund Policy",
       "Our refund policy allows returns within 30 days ...")
```

Using `upsert` with deterministic IDs makes re-ingestion idempotent.

### Step 4: Retrieve Relevant Context

```python
def retrieve(collection, question, k=4, where=None):
    res = collection.query(
        query_texts=[question],
        n_results=k,
        where=where,
        include=["documents", "metadatas", "distances"],
    )
    return list(zip(res["documents"][0], res["metadatas"][0], res["distances"][0]))
```

Optionally constrain with metadata or content filters:

```python
chunks = retrieve(collection, "How long do I have to return an item?",
                  k=4, where={"doc_id": "policy-2026"})
```

### Step 5: Assemble the Prompt

```python
def build_prompt(question, retrieved):
    context = "\n\n".join(
        f"[Source: {m['title']} #{m['chunk']}]\n{doc}"
        for doc, m, _ in retrieved
    )
    return (
        "Answer the question using ONLY the context below. "
        "If the answer is not in the context, say you don't know.\n\n"
        f"Context:\n{context}\n\n"
        f"Question: {question}\nAnswer:"
    )
```

### Step 6: Generate the Answer

```python
from openai import OpenAI
llm = OpenAI()

def answer(question, collection):
    retrieved = retrieve(collection, question, k=4)
    prompt = build_prompt(question, retrieved)
    resp = llm.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        temperature=0,
    )
    return resp.choices[0].message.content, retrieved

reply, sources = answer("How long do I have to return an item?", collection)
print(reply)
```

### Step 7: Cite Sources

Because each chunk carries metadata, you can surface citations:

```python
for _, meta, dist in sources:
    print(f"- {meta['title']} (chunk {meta['chunk']}, distance {dist:.3f})")
```

### Improving Retrieval Quality

| Technique | Benefit |
|-----------|---------|
| `hnsw:space="cosine"` | Better ranking for text embeddings |
| Metadata filters | Restrict to relevant docs/tenants |
| `where_document` keyword guard | Ensure critical terms appear |
| Re-ranking (cross-encoder) over top-k | Higher precision before the LLM |
| Larger `k` then trim | Recover recall lost to filters |
| Good chunking + overlap | More self-contained context |

### Evaluating the Pipeline

Track retrieval and answer quality:

- **Retrieval**: does the gold chunk appear in top-k? (recall@k)
- **Answer**: faithfulness to context, correctness, citation accuracy.
- Log queries, retrieved IDs, distances, and final answers for offline analysis.

### Key Takeaways

- RAG = **chunk → embed → store in Chroma**, then **embed query → retrieve → prompt LLM**.
- Use **`cosine`**, **stable IDs + `upsert`**, and **rich metadata** for filtering and citations.
- Retrieve with `query` (optionally filtered), build a context-grounded prompt, and instruct the LLM to answer only from context.
- Improve precision with re-ranking and quality with better chunking; measure recall@k and faithfulness.
