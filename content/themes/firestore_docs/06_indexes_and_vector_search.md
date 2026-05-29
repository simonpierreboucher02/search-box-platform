# Firebase Firestore
## 6. Indexes: Single-Field, Composite & Vector Search

Every Firestore query is served by an **index**. Indexes are what make Firestore queries fast and scalable — query latency depends on the **result-set size**, not the total number of documents, precisely because indexes do the filtering. This chapter covers the two index types, how to manage them, and the AI-focused **vector search**.

### Why Indexes Matter

Firestore maintains indexes automatically so queries never perform a full collection scan. There are two index types:

| Index type | Created | Supports |
|------------|---------|----------|
| **Single-field index** | Automatically for every field | Simple equality and range queries on one field. |
| **Composite index** | Manually (or via prompt) | Queries combining multiple fields (multiple filters, filter + order). |

### Single-Field Indexes

Firestore **automatically** creates ascending and descending single-field indexes for every non-array field and an array-contains index for array fields. You rarely manage these directly, but you can:

- **Add exemptions** to disable indexing on a field (useful for large string/array fields you never query, to save storage and write cost).
- Re-enable indexing where needed.

Define exemptions in `firestore.indexes.json`:

```json
{
  "fieldOverrides": [
    {
      "collectionGroup": "cities",
      "fieldPath": "largeTextBlob",
      "indexes": []          // disable all single-field indexes for this field
    }
  ]
}
```

### Composite Indexes

A **composite index** is required whenever a query filters or sorts on **multiple fields** — for example, an equality filter plus an `orderBy` on a different field, or two range filters.

When you run a query that needs a composite index that doesn't exist yet, **Firestore returns an error containing a direct console URL** that auto-creates the exact index. This is the fastest way to create indexes during development.

Define composite indexes in `firestore.indexes.json` for version-controlled, reproducible deploys:

```json
{
  "indexes": [
    {
      "collectionGroup": "cities",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "state", "order": "ASCENDING" },
        { "fieldPath": "population", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

Deploy with the CLI:

```bash
firebase deploy --only firestore:indexes
```

### Collection Group Indexes

To run a **collection group query** (across all collections sharing an ID), set `queryScope` to `COLLECTION_GROUP`:

```json
{
  "collectionGroup": "messages",
  "queryScope": "COLLECTION_GROUP",
  "fields": [
    { "fieldPath": "author", "order": "ASCENDING" },
    { "fieldPath": "createdAt", "order": "DESCENDING" }
  ]
}
```

### Index Costs and Trade-offs

Indexes are not free:

- Each index entry adds **storage cost**.
- Each indexed field adds **write cost** (every write updates all relevant indexes).
- Documents with very large arrays or maps can create **index explosion** (combinatorial entries).

**Best practice:** Disable indexing (via exemptions) on fields you never query, especially large arrays/strings, to reduce write latency and storage.

### Vector Search (KNN)

Firestore supports **K-nearest-neighbor (KNN) vector search**, enabling **semantic / similarity search** over **embeddings** — central to AI and RAG (retrieval-augmented generation) applications. This feature is **generally available**.

#### 1. Store vector embeddings

Write a field of type **vector** using the SDK's vector helper:

```javascript
import { doc, setDoc, FieldValue } from "firebase/firestore";

await setDoc(doc(db, "coffee", "bean1"), {
  name: "Ethiopian Yirgacheffe",
  embedding_field: FieldValue.vector([1.0, 2.0, 3.0, /* ... */])
});
```

In the Admin SDK / Node:

```javascript
import { FieldValue } from "firebase-admin/firestore";

await db.collection("coffee").doc("bean1").set({
  name: "Ethiopian Yirgacheffe",
  embedding_field: FieldValue.vector([1.0, 2.0, 3.0])
});
```

#### 2. Create a vector index

Vector indexes are created with the **gcloud CLI** (not the standard composite index file):

```bash
gcloud firestore indexes composite create \
  --collection-group=coffee \
  --query-scope=COLLECTION \
  --field-config field-path=embedding_field,vector-config='{"dimension":"768","flat":"{}"}' \
  --database="(default)"
```

The `dimension` must match the length of your embedding vectors (e.g., 768 for many text-embedding models).

#### 3. Run a nearest-neighbor query with `findNearest`

```javascript
import { collection, getFirestore } from "firebase/firestore";

const coll = collection(db, "coffee");

const vectorQuery = coll.findNearest({
  vectorField: "embedding_field",
  queryVector: [3.0, 1.0, 2.0, /* ... */],
  limit: 10,
  distanceMeasure: "COSINE"     // or "EUCLIDEAN" or "DOT_PRODUCT"
});

const results = await vectorQuery.get();
results.forEach((doc) => console.log(doc.id, doc.data().name));
```

#### Distance measures

| Measure | Use when |
|---------|----------|
| `EUCLIDEAN` | Straight-line distance; magnitude matters. |
| `COSINE` | Direction/angle matters (common for text embeddings). |
| `DOT_PRODUCT` | Efficient alternative to cosine for normalized vectors. |

#### Advanced vector options

- **Pre-filtering:** combine `findNearest` with `where()` filters (requires a composite vector index including the filter fields).
- **Distance result field:** request the computed distance via `distanceResultField`.
- **Distance threshold:** cap results by maximum distance with `distanceThreshold`.

```javascript
const vectorQuery = coll
  .where("category", "==", "light_roast")
  .findNearest({
    vectorField: "embedding_field",
    queryVector: queryEmbedding,
    limit: 5,
    distanceMeasure: "COSINE",
    distanceResultField: "vector_distance",
    distanceThreshold: 0.5
  });
```

### Generating Embeddings

Embeddings typically come from a model (e.g., Vertex AI text-embedding models or the Firebase AI extensions). A common pattern uses a **Cloud Function trigger** to compute and store an embedding whenever a document is written, keeping the index fresh automatically.

### Key Takeaways

- Every query is backed by an **index**; this keeps query latency tied to **result size**, not data size.
- **Single-field indexes** are automatic; use **exemptions** to disable indexing on unused/large fields.
- **Composite indexes** are required for multi-field queries — use the **error URL** in dev and `firestore.indexes.json` for deploys.
- Indexes add **storage and write cost**; watch for **index explosion** on large arrays.
- **Vector search** (KNN) enables AI similarity search: store vectors, create a vector index via **gcloud**, query with `findNearest`.
- Choose a **distance measure** (`COSINE`, `EUCLIDEAN`, `DOT_PRODUCT`) to match your embedding model; pre-filter and threshold as needed.
