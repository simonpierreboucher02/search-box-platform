# Firebase Firestore
## 1. Introduction & Fundamentals

**Cloud Firestore** is a flexible, scalable, serverless **NoSQL document database** built by Google as part of the **Firebase** platform and **Google Cloud**. It stores data as **documents** organized into **collections**, syncs data across client apps in **real time**, and offers seamless **offline support** for mobile and web. Firestore is designed to scale automatically to handle the most demanding workloads without provisioning or managing servers.

### What Firestore Is

Firestore is a **fully managed, cloud-hosted database** that lets you store, query, and sync application data. Unlike a traditional relational database, it does not use tables, rows, or SQL. Instead, it uses a **hierarchical document model** where:

- **Documents** are the unit of storage — lightweight records of **field-value pairs**.
- **Collections** are containers that hold documents.
- Documents can contain **subcollections**, enabling deeply nested, hierarchical data.

Firestore is **schemaless**: every document in a collection can have different fields and types. This gives you flexibility but shifts data-shape responsibility to your application code.

### Key Characteristics

| Characteristic | Description |
|----------------|-------------|
| **Serverless** | No servers to provision, patch, or scale. Google manages infrastructure. |
| **NoSQL document store** | Data is stored as JSON-like documents, not relational tables. |
| **Real-time** | Listeners push data changes to connected clients instantly. |
| **Offline-first** | SDKs cache data locally; apps work without a network connection. |
| **Strongly consistent** | Reads reflect the latest committed writes (within a region). |
| **Auto-scaling** | Scales horizontally to millions of concurrent connections. |
| **Multi-region** | Data can be replicated across regions for durability and availability. |

### Firestore vs. Realtime Database

Firebase offers two databases. Understanding the difference helps you choose correctly.

| Feature | Cloud Firestore | Realtime Database |
|---------|-----------------|-------------------|
| **Data model** | Documents & collections | Single large JSON tree |
| **Querying** | Rich, indexed, compound queries | Limited, single-property sorting |
| **Scaling** | Scales automatically and horizontally | Manual sharding for very large apps |
| **Pricing** | Per operation (reads/writes/deletes) + storage | Bandwidth + storage |
| **Offline** | Mobile, web, and desktop SDKs | Mobile and web |
| **Best for** | Most new apps, complex data, large scale | Low-latency presence, very high-frequency sync |

For most **new applications**, Google recommends **Cloud Firestore**.

### How the Pieces Fit Together

Firestore sits at the center of the Firebase ecosystem and integrates tightly with:

- **Firebase Authentication** — to identify users and drive **Security Rules**.
- **Cloud Functions** — to run backend logic in response to document changes (triggers).
- **Firebase Hosting** — to serve web apps that talk to Firestore.
- **Firebase ML / Vertex AI** — for AI features, including **vector search** over embeddings.
- **Google Cloud Monitoring & Logging** — for observability and alerting.

### A First Look at the Data

Consider a simple chat app. A `users` collection holds user documents, and each user document may contain a `messages` subcollection:

```
users (collection)
 └── alice_uid (document)
      ├── name: "Alice"
      ├── email: "alice@example.com"
      └── messages (subcollection)
           ├── msg_001 (document) → { text: "Hi!", sentAt: <timestamp> }
           └── msg_002 (document) → { text: "Hello", sentAt: <timestamp> }
```

### Your First Read (Web Modular SDK)

The modern **Web v9+ modular SDK** uses tree-shakeable functions:

```javascript
import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const snap = await getDoc(doc(db, "users", "alice_uid"));
if (snap.exists()) {
  console.log("User data:", snap.data());
} else {
  console.log("No such user!");
}
```

### Supported Data Types

Firestore fields support a fixed set of types:

| Type | Example |
|------|---------|
| **String** | `"Los Angeles"` |
| **Number** (integer / double) | `42`, `3.14` |
| **Boolean** | `true` |
| **Map** (nested object) | `{ city: "LA", state: "CA" }` |
| **Array** | `["west", "coast"]` |
| **Null** | `null` |
| **Timestamp** | `2026-05-29T10:00:00Z` |
| **Geographical point** | `GeoPoint(34.05, -118.24)` |
| **Reference** | a pointer to another document |
| **Bytes** | binary blob (base64) |
| **Vector** | embedding for vector search (`VectorValue`) |

### Operating Modes

Firestore runs in **Native mode** (the default for Firebase and most apps, with real-time listeners and offline support) or **Datastore mode** (a compatibility mode for legacy App Engine Datastore apps). New apps should use **Native mode**.

### Consistency Model

Firestore provides **strong consistency** for single-region databases: once a write is acknowledged, all subsequent reads observe that write. This is unusual among NoSQL databases, many of which only offer eventual consistency. Strong consistency simplifies application logic because you never read stale data after your own write completes.

For **multi-region** databases, Firestore replicates data across regions for higher availability and durability. Reads and writes still see a consistent view, and the system uses synchronous replication so that an entire region can fail without data loss.

### Architecture at a Glance

Firestore's design separates **storage** from **serving**, allowing it to scale each independently:

- Data is stored in a distributed backend that automatically **splits** key ranges as load grows.
- Client SDKs maintain a **persistent connection** for real-time updates and a **local cache** for offline access.
- **Indexes** back every query, so query performance scales with the **result size**, not the collection size.
- **Security Rules** execute on Google's servers on every client request, enforcing access control independent of client code.

### The Firestore SDK Family

| SDK | Use case | Bypasses Security Rules? |
|-----|----------|--------------------------|
| **Web (modular v9+)** | Browser & Node client apps | No |
| **iOS (Swift)** | Apple platforms | No |
| **Android (Kotlin/Java)** | Android apps | No |
| **Admin SDK** (Node, Python, Java, Go, etc.) | Trusted server / Cloud Functions | **Yes** |
| **Flutter / Unity / C++** | Cross-platform clients | No |

Client SDKs are subject to Security Rules and offer offline caching; the **Admin SDK** runs in trusted environments with full access and is used for backend logic and administration.

### When to Use Firestore

Firestore excels at:

- Mobile, web, and IoT apps needing **real-time sync**.
- Apps requiring **offline functionality**.
- User-centric data with **per-user access control** via Security Rules.
- Rapidly evolving schemas during development.
- AI-powered apps using **vector similarity search**.

It is less ideal for heavy **analytical / aggregation** workloads (use BigQuery), full **relational joins** across many tables, or workloads requiring complex transactions across thousands of documents.

### Key Takeaways

- **Cloud Firestore** is a serverless, scalable, NoSQL **document database** in the Firebase platform.
- Data is modeled as **documents** (field-value records) inside **collections**, with optional **subcollections** for hierarchy.
- It is **schemaless**, **real-time**, **offline-capable**, and **auto-scaling**.
- Choose Firestore over Realtime Database for **rich querying** and **automatic scaling** in most new apps.
- It integrates with **Authentication**, **Cloud Functions**, **Security Rules**, and **vector search** for AI.
- Use **Native mode** for new projects; pricing is primarily **per operation** plus storage.
