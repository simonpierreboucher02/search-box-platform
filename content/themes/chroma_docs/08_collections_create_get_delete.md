# Chroma
## 8. Collections Create Get Delete

A **collection** is the central object in Chroma — analogous to a table in a relational database. It groups records (IDs, embeddings, documents, metadata) and carries its own **embedding function** and **distance space**. This topic focuses on the full lifecycle: creating, retrieving, modifying, and deleting collections.

### Creating a Collection

```python
import chromadb
client = chromadb.PersistentClient(path="./chroma_data")

collection = client.create_collection(name="products")
```

`create_collection` **raises an error if the name already exists**. Collection names must follow naming rules: 3-512 characters, start and end with an alphanumeric character, contain only alphanumerics, underscores, or hyphens, no consecutive dots, and not be a valid IP address.

### Create With Options

```python
from chromadb.utils import embedding_functions

collection = client.create_collection(
    name="products",
    embedding_function=embedding_functions.DefaultEmbeddingFunction(),
    metadata={
        "description": "product catalog embeddings",
        "hnsw:space": "cosine",
    },
)
```

The `metadata` dictionary stores arbitrary collection-level attributes and can also carry HNSW configuration keys like `hnsw:space`.

### Getting an Existing Collection

```python
collection = client.get_collection(name="products")
```

`get_collection` **raises if the collection does not exist**. When you retrieve a collection, Chroma resolves its persisted embedding function automatically (in recent versions), so queries embed correctly without you re-specifying it.

If you used a custom embedding function that is not auto-resolvable, supply it when getting:

```python
collection = client.get_collection(
    name="products",
    embedding_function=my_custom_ef,
)
```

### Get-or-Create (Idempotent)

```python
collection = client.get_or_create_collection(
    name="products",
    metadata={"hnsw:space": "cosine"},
)
```

This returns the existing collection if present, otherwise creates it. It is the safest call for application startup code. Note: if the collection already exists, the provided `metadata`/config may be ignored rather than applied retroactively.

### Listing Collections

```python
for col in client.list_collections():
    print(col.name)

print(client.count_collections())
```

`list_collections` supports pagination via `limit` and `offset` for instances with many collections.

### Inspecting a Collection

```python
collection = client.get_collection("products")

print(collection.name)        # "products"
print(collection.id)          # internal UUID
print(collection.metadata)    # collection-level metadata
print(collection.count())     # number of records
print(collection.peek())      # first few records (handy for debugging)
```

`peek()` returns a small sample of records — useful to sanity-check what is stored.

### Renaming / Modifying a Collection

You can update a collection's name or metadata in place:

```python
collection.modify(
    name="catalog",                          # rename
    metadata={"description": "v2 catalog"},   # replace metadata
)
```

Note that some properties — notably the **distance space** and **embedding dimensionality** — are fixed at creation and cannot be changed by `modify`.

### Deleting a Collection

```python
client.delete_collection(name="catalog")
```

This permanently removes the collection and all its records, embeddings, documents, and metadata. There is no undo, so guard it carefully in production.

### Forking a Collection

Modern Chroma supports **collection forking**: a fast, copy-on-write duplication of a collection. This is useful for branching experiments or creating point-in-time snapshots without copying all data eagerly:

```python
forked = collection.fork(name="catalog_experiment")
```

The fork shares underlying data via copy-on-write, so it is cheap to create.

### Putting It Together

```python
import chromadb
client = chromadb.PersistentClient(path="./chroma_data")

# Idempotent setup
col = client.get_or_create_collection(
    name="faqs",
    metadata={"hnsw:space": "cosine", "description": "support FAQs"},
)

col.add(ids=["f1"], documents=["How do I reset my password?"])
print(col.count())            # 1
print(col.peek())             # shows the record

# Later, clean up
client.delete_collection("faqs")
```

### Key Takeaways

- A **collection** is Chroma's table-like primitive, carrying its own embedding function and distance space.
- `create_collection` errors on duplicates; `get_collection` errors if missing; **`get_or_create_collection`** is the idempotent default.
- Inspect with `count()`, `peek()`, `.name`, `.metadata`; change name/metadata with `modify()`.
- **Distance space and dimensionality are immutable** after creation.
- `delete_collection` is permanent; `fork()` provides cheap copy-on-write duplication.
