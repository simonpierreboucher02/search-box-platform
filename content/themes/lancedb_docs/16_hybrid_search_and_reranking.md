# LanceDB
## 16. Hybrid Search and Reranking

**Hybrid search** combines **vector (semantic) search** and **full-text (keyword) search**, then **reranks** the merged results to produce a single, higher-quality ranking. It captures the best of both worlds: semantic recall from embeddings and lexical precision from BM25. This is often the most effective retrieval strategy for RAG and complex search tasks. This topic covers running hybrid queries and the reranker options.

### Why Hybrid Search?

- **Vector search** excels at meaning and paraphrase but can miss exact rare tokens.
- **Full-text search** excels at exact terms but misses synonyms and concepts.
- **Hybrid** runs both, merges the candidate sets, and **reranks**, recovering relevant documents that either method alone would rank poorly.

### Running a Hybrid Query

Set `query_type="hybrid"`. You need both a **vector index** (or embedding function) and an **FTS index** on the table.

```python
import lancedb
from lancedb.embeddings import get_registry
from lancedb.pydantic import LanceModel, Vector

func = get_registry().get("sentence-transformers").create(name="all-MiniLM-L6-v2")

class Doc(LanceModel):
    text: str = func.SourceField()
    vector: Vector(func.ndims()) = func.VectorField()

db = lancedb.connect("./my_lancedb")
table = db.create_table("docs", schema=Doc)
table.add([{"text": "renewable energy storage"}, {"text": "battery grid systems"}])

table.create_fts_index("text")
table.create_index(metric="cosine")

# One string query drives both vector and full-text search
results = (
    table.search("clean energy batteries", query_type="hybrid")
         .limit(10)
         .to_pandas()
)
```

Because an embedding function is attached, the string is embedded for the vector side and used verbatim for the FTS side.

### Bring-Your-Own Vectors in Hybrid Search

If you manage embeddings yourself, supply both the query text (for FTS) and the query vector (for ANN):

```python
results = (
    table.search(query_type="hybrid")
         .vector(query_vec)
         .text("clean energy batteries")
         .limit(10)
         .to_pandas()
)
```

### Rerankers

After the two result sets are gathered, a **reranker** fuses and reorders them. LanceDB provides several:

| Reranker | How it works | Notes |
|----------|--------------|-------|
| **LinearCombinationReranker** | Weighted sum of normalized vector + FTS scores | Simple, fast, default-style |
| **RRFReranker** | Reciprocal Rank Fusion of the two rankings | Robust, score-scale agnostic |
| **CohereReranker** | Calls Cohere's rerank model | High quality, API cost |
| **ColbertReranker** | Late-interaction (ColBERT) scoring | Strong relevance, heavier |
| **CrossEncoderReranker** | Local cross-encoder model | Accurate, GPU-friendly |

### Using a Reranker

```python
from lancedb.rerankers import RRFReranker, LinearCombinationReranker, CohereReranker

# Reciprocal Rank Fusion
reranker = RRFReranker()

results = (
    table.search("clean energy batteries", query_type="hybrid")
         .rerank(reranker=reranker)
         .limit(10)
         .to_pandas()
)
```

Weighted linear combination lets you bias toward semantic or lexical:

```python
reranker = LinearCombinationReranker(weight=0.7)  # 0.7 vector, 0.3 FTS
results = table.search("query", query_type="hybrid").rerank(reranker=reranker).limit(10).to_pandas()
```

Hosted reranker:

```python
reranker = CohereReranker(model_name="rerank-english-v3.0")  # needs COHERE_API_KEY
results = table.search("query", query_type="hybrid").rerank(reranker=reranker).limit(20).to_pandas()
```

### Reranking Vector-Only or FTS-Only Results

Rerankers are not exclusive to hybrid search — you can apply a cross-encoder or Cohere reranker on top of a pure vector search to boost precision:

```python
from lancedb.rerankers import CrossEncoderReranker
reranker = CrossEncoderReranker()
results = table.search(query_vec).rerank(reranker=reranker).limit(10).to_pandas()
```

### Tuning Hybrid Search

- Retrieve a **larger candidate pool** (e.g., `limit=50`) before reranking, then keep the final `k`.
- Choose a reranker by quality vs. cost: **RRF** for a strong, free baseline; **Cohere/ColBERT/cross-encoder** when quality justifies cost/latency.
- For weighted fusion, tune the vector/FTS weight on a labeled eval set.
- Ensure both the **FTS index** and **vector index** are built and up to date.

### Key Takeaways

- **Hybrid search** = vector + full-text, merged and **reranked** for best relevance.
- Use `query_type="hybrid"`; supply text (and a vector if BYOV).
- Rerankers include **RRF**, **LinearCombination**, **Cohere**, **ColBERT**, and **cross-encoder**.
- Over-fetch candidates, then rerank down to final top-k.
- Rerankers can also improve **vector-only** searches.

### References

- Reranking notebook: https://lancedb.github.io/lancedb/notebooks/lancedb_reranking/
- Hybrid search docs: https://docs.lancedb.com/search/
