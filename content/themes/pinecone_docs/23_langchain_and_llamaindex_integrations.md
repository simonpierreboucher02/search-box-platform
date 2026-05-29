# Pinecone
## 23. LangChain and LlamaIndex Integrations

Pinecone is a first-class vector store in the major LLM application frameworks. **LangChain** and **LlamaIndex** provide ready-made integrations that handle embedding, upserting, retrieval, and wiring Pinecone into chains, agents, and query engines. This chapter shows idiomatic usage of both.

### LangChain

Install the dedicated integration package:

```bash
pip install langchain-pinecone langchain-openai langchain-core
```

#### Connect a Vector Store

```python
import os
from pinecone import Pinecone, ServerlessSpec
from langchain_pinecone import PineconeVectorStore
from langchain_openai import OpenAIEmbeddings

pc = Pinecone(api_key=os.environ["PINECONE_API_KEY"])
if not pc.has_index("lc-docs"):
    pc.create_index("lc-docs", dimension=1536, metric="cosine",
                    spec=ServerlessSpec(cloud="aws", region="us-east-1"))

embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
vector_store = PineconeVectorStore(
    index_name="lc-docs",
    embedding=embeddings,
    namespace="kb",
)
```

#### Add Documents

```python
from langchain_core.documents import Document

docs = [
    Document(page_content="Pinecone is a managed vector database.", metadata={"src": "docs"}),
    Document(page_content="Serverless decouples storage and compute.", metadata={"src": "blog"}),
]
vector_store.add_documents(docs)
```

#### Retrieve and Build a RAG Chain

```python
retriever = vector_store.as_retriever(
    search_type="similarity",
    search_kwargs={"k": 5, "filter": {"src": "docs"}},
)

from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser

prompt = ChatPromptTemplate.from_template(
    "Answer using only the context.\n\nContext:\n{context}\n\nQuestion: {question}"
)
llm = ChatOpenAI(model="gpt-4o-mini")

def format_docs(docs):
    return "\n\n".join(d.page_content for d in docs)

chain = (
    {"context": retriever | format_docs, "question": RunnablePassthrough()}
    | prompt | llm | StrOutputParser()
)
print(chain.invoke("What is Pinecone serverless?"))
```

### LlamaIndex

```bash
pip install llama-index llama-index-vector-stores-pinecone
```

#### Build an Index over Pinecone

```python
from pinecone import Pinecone, ServerlessSpec
from llama_index.core import VectorStoreIndex, StorageContext, Document
from llama_index.vector_stores.pinecone import PineconeVectorStore

pc = Pinecone(api_key="YOUR_KEY")
if not pc.has_index("li-docs"):
    pc.create_index("li-docs", dimension=1536, metric="cosine",
                    spec=ServerlessSpec(cloud="aws", region="us-east-1"))

vector_store = PineconeVectorStore(
    pinecone_index=pc.Index("li-docs"),
    namespace="kb",
)
storage_context = StorageContext.from_defaults(vector_store=vector_store)

documents = [Document(text="Pinecone stores embeddings for similarity search.")]
index = VectorStoreIndex.from_documents(documents, storage_context=storage_context)
```

#### Query

```python
query_engine = index.as_query_engine(similarity_top_k=5)
response = query_engine.query("What does Pinecone store?")
print(response)
```

#### Native Reranking in LlamaIndex

LlamaIndex can use Pinecone's reranker as a node post-processor:

```python
from llama_index.postprocessor.pinecone_native_rerank import PineconeNativeRerank

reranker = PineconeNativeRerank(model="pinecone-rerank-v0", top_n=3)
query_engine = index.as_query_engine(similarity_top_k=20, node_postprocessors=[reranker])
```

### Hybrid Search via Frameworks

Both frameworks support hybrid (sparse-dense) retrieval against a `dotproduct` Pinecone index by supplying a sparse encoder, enabling keyword-aware semantic search inside the framework's pipeline.

### Integration Tips

- **Match dimensions:** the index dimension must equal the embedding model's output.
- **Use namespaces** to separate tenants/collections within one index.
- **Pass metadata filters** through `search_kwargs` (LangChain) or query filters (LlamaIndex).
- **Reuse one Pinecone client** across the app; do not instantiate per request.
- **Prefer integrated inference** (`create_index_for_model`) if you want Pinecone to embed, removing a separate embedding dependency — or keep your own embedder for full control.

### Key Takeaways

- `langchain-pinecone` provides `PineconeVectorStore` as a drop-in retriever for chains/agents.
- `llama-index-vector-stores-pinecone` provides `PineconeVectorStore` for indexes/query engines.
- Both support metadata filters, namespaces, and hybrid search.
- LlamaIndex can apply Pinecone's native reranker as a post-processor.
- Keep dimensions consistent and reuse a single Pinecone client.

### References

- LangChain Pinecone: https://python.langchain.com/docs/integrations/vectorstores/pinecone/
- LlamaIndex Pinecone: https://docs.llamaindex.ai/en/stable/examples/vector_stores/PineconeIndexDemo/
