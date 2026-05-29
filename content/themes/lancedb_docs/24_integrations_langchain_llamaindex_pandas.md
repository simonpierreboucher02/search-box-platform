# LanceDB
## 24. Integrations: LangChain, LlamaIndex, Pandas, Polars, DuckDB

LanceDB integrates cleanly with the broader Python data and AI ecosystem. As a vector store it plugs into **LangChain** and **LlamaIndex** for RAG; as an Arrow-native columnar store it interoperates with **Pandas**, **Polars**, **DuckDB**, and **PyArrow** for analytics. This topic shows the key integration patterns.

### LangChain Integration

LanceDB is a supported **vector store** in LangChain, usable for retrieval in chains and agents.

```python
from langchain_community.vectorstores import LanceDB
from langchain_openai import OpenAIEmbeddings

embeddings = OpenAIEmbeddings(model="text-embedding-3-small")

# Create / load a LanceDB-backed vector store
vectorstore = LanceDB.from_texts(
    texts=["doc one", "doc two", "doc three"],
    embedding=embeddings,
    uri="./lc_lancedb",
    table_name="lc_docs",
)

# Use as a retriever in a chain
retriever = vectorstore.as_retriever(search_kwargs={"k": 4})
docs = retriever.invoke("what is in document two?")
```

### LlamaIndex Integration

LlamaIndex offers a `LanceDBVectorStore` for indexing and querying documents.

```python
from llama_index.core import VectorStoreIndex, StorageContext, Document
from llama_index.vector_stores.lancedb import LanceDBVectorStore

vector_store = LanceDBVectorStore(uri="./li_lancedb", table_name="li_docs")
storage_context = StorageContext.from_defaults(vector_store=vector_store)

documents = [Document(text="LanceDB is an embedded vector database.")]
index = VectorStoreIndex.from_documents(documents, storage_context=storage_context)

query_engine = index.as_query_engine()
print(query_engine.query("What is LanceDB?"))
```

LlamaIndex + LanceDB also support **multimodal** indices for image/video RAG (Topic 23).

### Pandas Interoperability

LanceDB returns and ingests Pandas DataFrames natively.

```python
import lancedb
db = lancedb.connect("./db")
table = db.open_table("docs")

# To Pandas
df = table.search([0.1, 0.2, 0.3]).limit(10).to_pandas()

# From Pandas
import pandas as pd
new_df = pd.DataFrame({"id": [1], "text": ["x"], "vector": [[0.1, 0.2, 0.3]]})
table.add(new_df)
```

### Polars Interoperability

```python
import polars as pl

# Results to Polars
pdf = table.search([0.1, 0.2, 0.3]).limit(10).to_polars()

# Ingest a Polars DataFrame
df = pl.DataFrame({"id": [2], "text": ["y"], "vector": [[0.4, 0.5, 0.6]]})
table.add(df)
```

### DuckDB and SQL Analytics

Because LanceDB exposes Arrow, you can run **DuckDB** SQL directly over a LanceDB table without copying data.

```python
import duckdb

arrow_tbl = table.to_arrow()           # zero-copy Arrow
result = duckdb.sql(
    "SELECT category, COUNT(*) AS n FROM arrow_tbl GROUP BY category ORDER BY n DESC"
).to_df()
print(result)
```

The Lance format is also gaining direct lakehouse-style integration with engines like DuckDB and is compatible with Arrow-based tooling broadly.

### PyArrow and the Lance Library

For low-level access, the `lance` library reads/writes datasets as Arrow and exposes versioning directly.

```python
import lance
ds = lance.dataset("./db/docs.lance")
print(ds.schema)
print(ds.version)
tbl = ds.to_table()   # Arrow table
```

### Distributed Processing (Daft, Spark, Ray)

For large-scale ETL and embedding, distributed engines can read/write Lance:

- **Daft** — native Lance read/write and distributed compaction.
- **Spark / Ray** — batch embedding and ingestion pipelines that output Lance.

### Integration Cheat Sheet

| Tool | Role | Entry point |
|------|------|-------------|
| LangChain | RAG vector store / retriever | `LanceDB` vector store |
| LlamaIndex | Indexing & query engine | `LanceDBVectorStore` |
| Pandas | DataFrame I/O | `.to_pandas()` / `table.add(df)` |
| Polars | DataFrame I/O | `.to_polars()` / `table.add(df)` |
| DuckDB | SQL analytics | `to_arrow()` + `duckdb.sql` |
| PyArrow / lance | Low-level Arrow & versioning | `lance.dataset(...)` |
| Daft | Distributed ETL/compaction | `read_lance` / `write_lance` |

### Key Takeaways

- LanceDB is a first-class **vector store in LangChain and LlamaIndex** for RAG.
- It is **Arrow-native**, so Pandas, Polars, DuckDB, and PyArrow interoperate with zero/low copy.
- Run **SQL analytics** over tables via DuckDB on the Arrow output.
- **Daft/Spark/Ray** handle distributed ingestion, embedding, and compaction.

### References

- LangChain integration: https://docs.lancedb.com/integrations/ai/langchain
- LlamaIndex integration: https://developers.llamaindex.ai/python/framework-api-reference/indices/lancedb/
