# LanceDB
## 25. Building RAG with LanceDB

**Retrieval-Augmented Generation (RAG)** grounds a large language model in your own data by retrieving relevant context and injecting it into the prompt. LanceDB is an excellent RAG backend: it stores chunks and embeddings, supports vector + full-text + hybrid retrieval with reranking, and runs embedded so retrieval is fast and cheap. This topic builds an end-to-end RAG pipeline.

### The RAG Pipeline

1. **Ingest & chunk** documents into passages.
2. **Embed** each chunk and store it in LanceDB.
3. **Index** for fast retrieval (vector + FTS).
4. **Retrieve** the top-k relevant chunks for a query (optionally hybrid + rerank).
5. **Augment** the prompt with retrieved context.
6. **Generate** an answer with the LLM, optionally citing sources.

### Step 1–3: Ingest, Embed, Index

Use the embedding API so chunks are vectorized automatically and queries embed consistently.

```python
import lancedb
from lancedb.pydantic import LanceModel, Vector
from lancedb.embeddings import get_registry

func = get_registry().get("sentence-transformers").create(name="all-MiniLM-L6-v2")

class Chunk(LanceModel):
    doc_id: str
    source: str
    text: str = func.SourceField()
    vector: Vector(func.ndims()) = func.VectorField()

db = lancedb.connect("./rag_db")
table = db.create_table("chunks", schema=Chunk, mode="overwrite")

def chunk_text(text, size=800, overlap=100):
    chunks, i = [], 0
    while i < len(text):
        chunks.append(text[i:i + size])
        i += size - overlap
    return chunks

docs = [{"doc_id": "d1", "source": "handbook.pdf", "text": open("handbook.txt").read()}]
rows = [
    {"doc_id": d["doc_id"], "source": d["source"], "text": c}
    for d in docs for c in chunk_text(d["text"])
]
table.add(rows)

# Indexes for fast hybrid retrieval
table.create_index(metric="cosine")
table.create_fts_index("text")
```

### Step 4: Retrieve (Hybrid + Rerank)

```python
from lancedb.rerankers import RRFReranker

def retrieve(query, k=5):
    return (
        table.search(query, query_type="hybrid")
             .rerank(reranker=RRFReranker())
             .limit(k)
             .to_list()
    )

context_chunks = retrieve("How do I request time off?", k=5)
```

Hybrid search captures both semantic matches and exact keyword hits; the reranker fuses them.

### Step 5–6: Augment and Generate

```python
from openai import OpenAI
client = OpenAI()

def answer(query):
    chunks = retrieve(query, k=5)
    context = "\n\n".join(
        f"[{i+1}] (source: {c['source']}) {c['text']}"
        for i, c in enumerate(chunks)
    )
    prompt = (
        "Answer the question using ONLY the context. "
        "Cite sources by their bracket number. If unsure, say so.\n\n"
        f"Context:\n{context}\n\nQuestion: {query}\nAnswer:"
    )
    resp = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
    )
    return resp.choices[0].message.content

print(answer("How do I request time off?"))
```

### Adding Metadata Filtering

Scope retrieval to a tenant, document set, or date range with `where`:

```python
(table.search(query, query_type="hybrid")
      .where("source = 'handbook.pdf'", prefilter=True)
      .limit(5)
      .to_list())
```

Index the filter columns (Topic 13) for fast pre-filtering.

### Chunking Strategy

| Choice | Guidance |
|--------|----------|
| Chunk size | 300–1,000 tokens; smaller = precise, larger = more context |
| Overlap | 10–20% to avoid splitting key info |
| Metadata | Store `doc_id`, `source`, page/section for citations |
| Embedding model | Pin a version; match query and ingest |

### Improving RAG Quality

- **Hybrid + rerank** typically beats vector-only retrieval (Topic 16).
- **Over-fetch then rerank**: retrieve 20–50 candidates, rerank to 3–8.
- Add **metadata filters** to narrow scope (tenant, recency).
- Store **source and offsets** for trustworthy citations.
- Evaluate with a labeled QA set: measure retrieval recall and answer faithfulness.

### Updating the Knowledge Base

Use `merge_insert` keyed on a chunk id to **upsert** changed documents without duplicates, then re-optimize indexes:

```python
(table.merge_insert("chunk_id")
      .when_matched_update_all()
      .when_not_matched_insert_all()
      .execute(updated_chunks))
table.optimize()
```

### Key Takeaways

- LanceDB is a strong RAG backend: **embed → index → retrieve → augment → generate**.
- Use the **embedding API** for consistent ingest/query vectors.
- Prefer **hybrid search + reranking**, and **over-fetch then rerank**.
- Store **source metadata** for citations and use **filters** to scope retrieval.
- Keep the knowledge base fresh with **`merge_insert`** + `optimize()`.

### References

- LanceDB RAG / vectordb-recipes: https://github.com/lancedb/vectordb-recipes
- Reranking notebook: https://lancedb.github.io/lancedb/notebooks/lancedb_reranking/
