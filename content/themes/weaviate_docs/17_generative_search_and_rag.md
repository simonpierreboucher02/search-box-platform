# Weaviate
## 17. Generative Search and RAG

**Generative search** turns Weaviate into a **Retrieval-Augmented Generation (RAG)** engine: it retrieves relevant objects, then passes them to a Large Language Model (LLM) to produce a grounded answer — all in a single API call. The retrieval and generation happen server-side, so your application code stays simple.

### How RAG Works in Weaviate

1. A search (vector, keyword, or hybrid) retrieves the most relevant objects.
2. The retrieved objects are inserted into a **prompt**.
3. A configured **generative module** (LLM) produces text.
4. Weaviate returns both the source objects and the generated output.

### Configuring a Generative Module

Set the generative model on the collection (or override per query). Modules include `generative-openai`, `generative-cohere`, `generative-anthropic`, `generative-google`, and others.

```python
import weaviate
from weaviate.classes.config import Configure

client = weaviate.connect_to_local(
    headers={"X-OpenAI-Api-Key": "sk-..."}
)

client.collections.create(
    "Article",
    vector_config=Configure.Vectors.text2vec_openai(),
    generative_config=Configure.Generative.openai(model="gpt-4o-mini"),
)
client.close()
```

### Two Generation Modes

| Mode | Behavior |
|------|----------|
| **Single prompt** | The LLM runs **once per result**, generating output for each object individually. |
| **Grouped task** | The LLM runs **once over all results**, producing a single combined answer. |

### Single-Prompt Generation

Use `{property}` placeholders to inject object fields into the prompt.

```python
articles = client.collections.use("Article")

res = articles.generate.near_text(
    query="climate change solutions",
    limit=3,
    single_prompt="Summarize this article in one sentence: {title} {body}",
)
for o in res.objects:
    print(o.generated)          # per-object generation
```

### Grouped-Task Generation (Most Common for RAG)

```python
res = articles.generate.near_text(
    query="What are the main approaches to carbon capture?",
    limit=5,
    grouped_task="Answer the question using only the provided articles. "
                 "Cite titles. Question: What are the main approaches to carbon capture?",
)
print(res.generated)            # single synthesized answer
for o in res.objects:
    print("source:", o.properties["title"])
```

### Combining with Hybrid Search and Filters

RAG works on top of any retrieval method:

```python
from weaviate.classes.query import Filter

res = articles.generate.hybrid(
    query="renewable energy policy",
    alpha=0.5,
    filters=Filter.by_property("year").greater_or_equal(2023),
    limit=5,
    grouped_task="Summarize recent renewable energy policy trends.",
)
print(res.generated)
```

### Per-Query Model Override and Parameters

```python
from weaviate.classes.generate import GenerativeConfig, GenerativeParameters

res = articles.generate.near_text(
    query="quantum computing breakthroughs",
    limit=5,
    grouped_task=GenerativeParameters.grouped_task(
        prompt="Explain the latest breakthroughs concisely.",
    ),
    generative_provider=GenerativeConfig.anthropic(
        model="claude-3-5-sonnet-latest", max_tokens=1024,
    ),
)
print(res.generated)
```

### GraphQL Equivalent

```graphql
{
  Get {
    Article(nearText: { concepts: ["carbon capture"] }, limit: 5) {
      title
      _additional {
        generate(
          groupedResult: { task: "Summarize the main approaches." }
        ) { groupedResult error }
      }
    }
  }
}
```

### RAG Best Practices

- **Ground the model**: instruct it to answer only from provided context to reduce hallucination.
- **Retrieve enough, but not too much**: 3–8 well-ranked chunks usually beat 50 noisy ones.
- **Rerank first** (topic 18) so the best context lands at the top of the prompt.
- **Chunk thoughtfully**: store reasonably sized passages so prompts stay focused.
- **Return sources**: always expose `res.objects` for citations and verification.

### Key Takeaways

- Generative search performs RAG inside Weaviate in one call.
- Configure a generative module per collection; override per query if needed.
- Single-prompt runs per object; grouped-task synthesizes one answer.
- Combine with hybrid search, filters, and reranking for high-quality RAG.

### References

- RAG / generative search: https://docs.weaviate.io/weaviate/search/generative
- Generative starter guide: https://docs.weaviate.io/weaviate/starter-guides/generative
