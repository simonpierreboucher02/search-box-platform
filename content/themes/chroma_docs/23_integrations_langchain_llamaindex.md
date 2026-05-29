# Chroma
## 23. Integrations LangChain LlamaIndex

Chroma integrates cleanly with the major LLM application frameworks. The two most common are **LangChain** and **LlamaIndex**, where Chroma serves as the **vector store** backing retrieval. This topic shows how to wire Chroma into each.

### Why Use a Framework?

Frameworks handle document loading, chunking, embedding orchestration, retrieval, and prompt assembly. Chroma slots in as the storage/retrieval layer, so you get RAG plumbing for free while keeping Chroma's filtering and persistence.

### LangChain Integration

Install the integration package:

```bash
pip install langchain-chroma langchain-openai
```

#### Creating a Vector Store

```python
from langchain_chroma import Chroma
from langchain_openai import OpenAIEmbeddings

embeddings = OpenAIEmbeddings(model="text-embedding-3-small")

vectorstore = Chroma(
    collection_name="my_docs",
    embedding_function=embeddings,
    persist_directory="./chroma_data",   # persistent local store
)
```

#### Adding Documents

```python
from langchain_core.documents import Document

docs = [
    Document(page_content="Chroma is a vector database.", metadata={"src": "intro"}),
    Document(page_content="RAG grounds LLM answers in retrieved data.", metadata={"src": "rag"}),
]
vectorstore.add_documents(docs)
```

#### Similarity Search and Retriever

```python
# Direct similarity search
results = vectorstore.similarity_search("What is Chroma?", k=3)

# With metadata filter
results = vectorstore.similarity_search(
    "vector database", k=3, filter={"src": "intro"}
)

# As a retriever for chains
retriever = vectorstore.as_retriever(search_kwargs={"k": 4})
```

#### Connecting to a Remote Chroma Server

```python
import chromadb
from langchain_chroma import Chroma

client = chromadb.HttpClient(host="localhost", port=8000)
vectorstore = Chroma(
    client=client,
    collection_name="my_docs",
    embedding_function=embeddings,
)
```

Passing an existing `client` lets LangChain use a server or Chroma Cloud instance.

### LlamaIndex Integration

Install the integration:

```bash
pip install llama-index llama-index-vector-stores-chroma
```

#### Building an Index Backed by Chroma

```python
import chromadb
from llama_index.core import VectorStoreIndex, StorageContext, Document
from llama_index.vector_stores.chroma import ChromaVectorStore

# 1. Chroma client + collection
chroma_client = chromadb.PersistentClient(path="./chroma_data")
chroma_collection = chroma_client.get_or_create_collection("llamaindex_docs")

# 2. Wrap it as a LlamaIndex vector store
vector_store = ChromaVectorStore(chroma_collection=chroma_collection)
storage_context = StorageContext.from_defaults(vector_store=vector_store)

# 3. Build the index from documents
documents = [Document(text="Chroma stores embeddings for RAG.")]
index = VectorStoreIndex.from_documents(
    documents, storage_context=storage_context
)
```

#### Querying

```python
query_engine = index.as_query_engine()
response = query_engine.query("What does Chroma store?")
print(response)
```

#### Reloading an Existing Index

```python
from llama_index.core import VectorStoreIndex
from llama_index.vector_stores.chroma import ChromaVectorStore

vector_store = ChromaVectorStore(chroma_collection=chroma_collection)
index = VectorStoreIndex.from_vector_store(vector_store)
query_engine = index.as_query_engine()
```

Because the data persists in Chroma, you can rebuild the LlamaIndex view without re-embedding.

### Metadata Filtering Through Frameworks

Both frameworks expose Chroma's metadata filtering:

```python
# LangChain
vectorstore.similarity_search("q", k=5, filter={"year": {"$gte": 2025}})
```

```python
# LlamaIndex
from llama_index.core.vector_stores import MetadataFilters, ExactMatchFilter

filters = MetadataFilters(filters=[ExactMatchFilter(key="src", value="intro")])
query_engine = index.as_query_engine(filters=filters)
```

### Choosing LangChain vs LlamaIndex

| Aspect | LangChain | LlamaIndex |
|--------|-----------|------------|
| Focus | General LLM orchestration, agents, chains | Data indexing/retrieval for RAG |
| Chroma role | `vectorstore` / retriever | `ChromaVectorStore` backing an index |
| Strength | Composable pipelines, tool use | Rich ingestion, query engines |

Many production systems use either; both treat Chroma as a first-class vector store and let you swap deployment modes by passing a different Chroma `client`.

### Key Takeaways

- **LangChain**: `from langchain_chroma import Chroma`; use `add_documents`, `similarity_search`, `as_retriever`, and `filter=` for metadata.
- **LlamaIndex**: wrap a Chroma collection in `ChromaVectorStore` and build a `VectorStoreIndex`.
- Pass an existing `chromadb` client to point either framework at a server or Chroma Cloud.
- Both expose Chroma's metadata filtering and persistence, avoiding re-embedding on reload.
