# Pinecone
## 20. Pinecone Assistant

**Pinecone Assistant** is a managed, higher-level API that handles the entire RAG pipeline for you: file ingestion, chunking, embedding, storage, retrieval, reranking, and grounded answer generation with **citations**. Instead of assembling these components yourself, you upload documents and ask questions.

### What Assistant Abstracts Away

Assistant collapses the many steps of a RAG application — chunking, embedding, file storage, query planning, vector search, reranking, model orchestration — into a few API calls. It is generally available and aimed at building knowledgeable chat/agent apps quickly.

### Install

```bash
pip install pinecone
pip install pinecone-plugin-assistant   # if the assistant plugin is separate in your version
```

### Create an Assistant

```python
from pinecone import Pinecone

pc = Pinecone(api_key="YOUR_API_KEY")

assistant = pc.assistant.create_assistant(
    assistant_name="support-bot",
    instructions="Answer using only the provided documents. Cite sources. Be concise.",
    region="us",   # deployment region
)
```

The `instructions` are **custom instructions** that shape tone and behavior for every response.

### Upload Files

Assistant ingests documents (e.g. `.pdf`, `.txt`, and other supported formats), chunking and embedding them automatically. You can attach **metadata** to files for later filtering.

```python
assistant = pc.assistant.Assistant(assistant_name="support-bot")

assistant.upload_file(
    file_path="./docs/billing-faq.pdf",
    metadata={"team": "billing", "lang": "en"},
)

# List files
for f in assistant.list_files():
    print(f.id, f.name, f.status)
```

### Chat API (Grounded Answers with Citations)

The **Chat API** returns structured, grounded responses with citations, in streaming or batch mode.

```python
resp = assistant.chat(
    messages=[{"role": "user", "content": "How do I get a refund?"}],
)
print(resp.message.content)
for c in resp.citations:
    print("cited:", c.references)
```

Filter retrieval by file metadata so the assistant only uses relevant documents:

```python
resp = assistant.chat(
    messages=[{"role": "user", "content": "Refund policy?"}],
    filter={"team": {"$eq": "billing"}},
)
```

Streaming:

```python
for chunk in assistant.chat_stream(messages=[{"role": "user", "content": "Refund policy?"}]):
    print(chunk, end="", flush=True)
```

### Context API

The **Context API** returns the most relevant retrieved chunks (with relevancy scores and references) **without** generating an answer. This lets you plug Assistant's retrieval into your own LLM, combine it with other sources, or use it as the knowledge layer in an agentic workflow.

```python
ctx = assistant.context(query="What is the refund window?")
for snippet in ctx.snippets:
    print(snippet.content, snippet.score, snippet.reference)
```

### Evaluation API

The **Evaluation API** benchmarks answer **correctness** and **completeness** given a query, the generated answer, and a ground-truth answer — useful for regression testing your RAG quality.

```python
result = pc.assistant.evaluate(
    question="What is the refund window?",
    answer=resp.message.content,
    ground_truth_answer="Refunds are available within 30 days of purchase.",
)
print(result.metrics)   # correctness, completeness, etc.
```

### Assistant vs Build-Your-Own RAG

| Aspect | Pinecone Assistant | Custom RAG (Index + Inference) |
|--------|--------------------|-------------------------------|
| Setup effort | Minimal | Significant |
| Control over chunking/prompting | Limited (custom instructions) | Full |
| Citations | Built-in | DIY |
| Best for | Fast time-to-value, standard RAG | Bespoke pipelines, special logic |

Use Assistant when you want a production RAG endpoint fast. Use the lower-level index + inference APIs when you need full control over chunking, prompting, ranking, or multi-source orchestration.

### Key Takeaways

- Assistant is a managed RAG service: upload files, ask questions, get cited answers.
- It handles chunking, embedding, storage, retrieval, and reranking for you.
- Chat API returns grounded answers with citations (streaming or batch).
- Context API returns retrieved chunks for use with your own LLM/agents.
- Evaluation API benchmarks correctness and completeness; metadata filters scope retrieval.

### References

- Understanding Assistant: https://docs.pinecone.io/guides/assistant/understanding-assistant
- Assistant GA: https://www.pinecone.io/blog/pinecone-assistant-generally-available/
