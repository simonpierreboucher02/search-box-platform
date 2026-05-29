# Firebase Firestore
## 2. Data Model: Documents, Collections & Subcollections

Firestore's data model is built from three core concepts: **documents**, **collections**, and **subcollections**. Mastering how they relate is the foundation for designing performant, scalable, and secure apps.

### Documents

A **document** is the **unit of storage** in Firestore — a lightweight record containing **fields** that map names to values. Documents are conceptually similar to JSON objects.

```javascript
// A document at path: cities/LA
{
  name: "Los Angeles",
  state: "CA",
  country: "USA",
  capital: false,
  population: 3900000,
  regions: ["west_coast", "socal"]   // array field
}
```

Key facts about documents:

- Each document is identified by a unique **document ID** within its collection.
- The full path uniquely identifies a document, e.g. `cities/LA`.
- A document has a **maximum size of 1 MiB** (1,048,576 bytes).
- Documents are **schemaless** — two documents in the same collection can have entirely different fields.
- Fields can hold **nested maps** and **arrays**, but you cannot directly nest a collection inside a field — use a **subcollection** instead.

### Collections

A **collection** is a container for documents. Collections do not store fields themselves — they only organize documents.

```
cities (collection)
 ├── LA  (document)
 ├── SF  (document)
 └── DC  (document)
```

Key facts about collections:

- Collections are created **implicitly**: a collection exists as soon as it contains at least one document, and disappears when its last document is deleted.
- You do not "create" or "delete" a collection directly — you operate on documents.
- A collection can contain a **virtually unlimited** number of documents.

### Subcollections

A **subcollection** is a collection associated with a specific **document**. This is how Firestore builds **hierarchy**.

```
users (collection)
 └── alice (document)
      ├── name: "Alice"
      └── messages (subcollection)
           ├── msg1 (document)
           └── msg2 (document)
```

The full path alternates **collection / document / collection / document**:

```
users/alice/messages/msg1
```

Important subcollection rules:

- Paths always alternate collection → document → collection → document.
- A reference to a **collection** has an **odd** number of path segments; a **document** reference has an **even** number.
- Firestore supports nesting **up to 100 levels deep**.
- **Deleting a parent document does NOT delete its subcollections.** The subcollection documents become "orphaned" and remain queryable by their full path. You must delete subcollection documents explicitly (often via a Cloud Function or recursive delete).

### References

A **reference** is a lightweight object that points to a location in the database. You can create references regardless of whether data exists there.

```javascript
import { doc, collection } from "firebase/firestore";

const cityRef = doc(db, "cities", "LA");                 // document reference
const citiesRef = collection(db, "cities");              // collection reference
const subRef = collection(db, "users", "alice", "messages"); // subcollection
```

### Document IDs

Document IDs can be:

- **Auto-generated** — Firestore creates a random, well-distributed ID with `addDoc()`. Recommended for write scalability.
- **Custom / explicit** — you supply the ID with `setDoc()`. Useful when the ID is meaningful (e.g., a user's `uid`).

```javascript
import { addDoc, setDoc, doc, collection } from "firebase/firestore";

// Auto-ID (recommended for high write volume)
await addDoc(collection(db, "cities"), { name: "Los Angeles" });

// Custom ID
await setDoc(doc(db, "cities", "LA"), { name: "Los Angeles" });
```

**Avoid monotonically increasing IDs** like `city1`, `city2`, `city3`. Sequential, lexicographically close IDs cause **hotspotting** and throttle write throughput.

### Data Structuring Strategies

Firestore offers three main patterns to model relationships. Each has trade-offs:

| Strategy | Description | Pros | Cons |
|----------|-------------|------|------|
| **Nested data (maps/arrays)** | Embed related data inside a document. | Single read; atomic. | 1 MiB limit; can't query into deep arrays easily. |
| **Subcollections** | Store related data in a subcollection under a document. | Scales to many children; parent stays small. | Subcollections not auto-deleted; cross-parent queries need collection group queries. |
| **Root-level collections** | Keep separate top-level collections with reference fields. | Flexible queries; large data sets. | More reads to "join"; manual referential integrity. |

#### Example: chat app with subcollections

```javascript
// rooms/{roomId}/messages/{messageId}
await addDoc(collection(db, "rooms", "general", "messages"), {
  text: "Welcome!",
  author: "alice",
  createdAt: serverTimestamp()
});
```

#### Example: denormalization (root collections + references)

```javascript
// posts document stores author summary to avoid an extra read
await setDoc(doc(db, "posts", "p1"), {
  title: "Hello World",
  authorId: "alice",
  authorName: "Alice",      // denormalized for display
  authorPhoto: "https://..."
});
```

**Denormalization** (duplicating data) is common and encouraged in Firestore to minimize reads — Firestore cannot perform server-side JOINs.

### Collection Group Queries

A **collection group** consists of all collections with the same ID, regardless of their parent. This lets you query across every `messages` subcollection in the database:

```javascript
import { collectionGroup, query, where, getDocs } from "firebase/firestore";

const q = query(
  collectionGroup(db, "messages"),
  where("author", "==", "alice")
);
const snap = await getDocs(q);
```

Collection group queries require a **collection group index** (covered in chapter 6).

### Choosing a Data Structure

Ask these questions when designing:

1. **How will I read this data?** Design for your most frequent queries.
2. **Will any document grow unbounded?** If so, use a subcollection, not an array.
3. **What are my access-control boundaries?** Path structure drives Security Rules.
4. **How often does data change together?** Co-locate atomically updated data.

### Key Takeaways

- The **document** is the unit of storage (max **1 MiB**), made of **field-value pairs**.
- **Collections** contain documents and are created/deleted **implicitly**.
- **Subcollections** create hierarchy; paths alternate **collection/document/...**.
- **Deleting a document does not delete its subcollections** — clean them up explicitly.
- Use **auto-generated IDs** to avoid **hotspotting**; avoid sequential IDs.
- Model with **nesting**, **subcollections**, or **root collections**; **denormalize** freely to reduce reads.
- **Collection group queries** search every collection sharing the same ID.
