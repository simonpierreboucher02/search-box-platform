# Firebase Firestore
## 7. Real-Time Listeners & Offline Persistence

Two of Firestore's defining features are **real-time listeners** (data changes pushed to clients instantly) and **offline persistence** (apps keep working without a network and sync automatically when reconnected). Together they enable responsive, resilient, collaborative apps.

### Real-Time Listeners

Instead of fetching data once with `getDoc`/`getDocs`, you can **listen** to a document or query. When you attach a listener, the SDK opens a persistent connection to Firestore. The listener fires **immediately** with the current data, then **again** every time the data changes — from your app, another user, or a Cloud Function.

#### Listen to a single document

```javascript
import { doc, onSnapshot } from "firebase/firestore";

const unsubscribe = onSnapshot(doc(db, "cities", "SF"), (snap) => {
  if (snap.exists()) {
    console.log("Current data:", snap.data());
  } else {
    console.log("Document deleted");
  }
});

// Later, stop listening to avoid leaks and unnecessary reads
unsubscribe();
```

#### Listen to a query (collection)

```javascript
import { collection, query, where, onSnapshot } from "firebase/firestore";

const q = query(collection(db, "cities"), where("state", "==", "CA"));

const unsubscribe = onSnapshot(q, (querySnap) => {
  querySnap.forEach((doc) => console.log(doc.id, doc.data()));
});
```

#### React to granular changes with `docChanges()`

To efficiently update a UI, inspect what changed rather than rebuilding everything:

```javascript
onSnapshot(q, (snap) => {
  snap.docChanges().forEach((change) => {
    if (change.type === "added")    console.log("Added:", change.doc.data());
    if (change.type === "modified") console.log("Modified:", change.doc.data());
    if (change.type === "removed")  console.log("Removed:", change.doc.data());
  });
});
```

Each change carries `oldIndex` and `newIndex` for ordered lists.

### Snapshot Metadata & Latency Compensation

Firestore uses **latency compensation**: a local write updates listeners **immediately** (from the local cache) before the server confirms. Use **snapshot metadata** to distinguish local from server state.

```javascript
onSnapshot(doc(db, "cities", "SF"),
  { includeMetadataChanges: true },   // also fire on metadata-only changes
  (snap) => {
    const source = snap.metadata.fromCache ? "local cache" : "server";
    const pending = snap.metadata.hasPendingWrites;  // true if local write not yet committed
    console.log(`Data came from ${source}; pending=${pending}`);
  }
);
```

- `fromCache: true` → data may be **stale or incomplete** (offline or not yet synced).
- `hasPendingWrites: true` → the snapshot reflects a **local write** awaiting server acknowledgment.

### Handling Listener Errors

Always supply an error callback; listeners can fail (e.g., **permission denied** from Security Rules):

```javascript
onSnapshot(q,
  (snap) => { /* success */ },
  (error) => { console.error("Listen failed:", error); }
);
```

### Offline Persistence

With offline persistence enabled, Firestore **caches a copy of the data** your app is actively using. Your app can **read, write, listen, and query** the local cache while offline; the SDK **queues writes** and **synchronizes** automatically when connectivity returns.

#### Web (modular SDK)

Offline persistence on web is configured at initialization via `localCache`:

```javascript
import { initializeFirestore, persistentLocalCache,
         persistentMultipleTabManager } from "firebase/firestore";

const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()  // shares cache across browser tabs
  })
});
```

For single-tab apps, use `persistentSingleTabManager()`. To set a cache size limit:

```javascript
import { persistentLocalCache, CACHE_SIZE_UNLIMITED } from "firebase/firestore";

persistentLocalCache({ cacheSizeBytes: CACHE_SIZE_UNLIMITED });
```

`initializeFirestore` must be called **before** `getFirestore` or any read/write.

#### iOS (Swift) and Android

On **mobile**, offline persistence is **enabled by default**. You can configure cache settings:

```swift
let settings = FirestoreSettings()
settings.cacheSettings = PersistentCacheSettings(
    sizeBytes: NSNumber(value: FirestoreCacheSizeUnlimited)
)
let db = Firestore.firestore()
db.settings = settings
```

```kotlin
val settings = firestoreSettings {
    setLocalCacheSettings(persistentCacheSettings { })
}
db.firestoreSettings = settings
```

### Reading from Cache Explicitly

You can force a read source with `getDocFromCache` / `getDocFromServer` (or `getDocs` variants):

```javascript
import { getDocFromCache, getDocFromServer, doc } from "firebase/firestore";

const cached = await getDocFromCache(doc(db, "cities", "SF"));   // offline-safe
const fresh  = await getDocFromServer(doc(db, "cities", "SF"));  // forces network
```

### Manually Controlling the Network

You can disable and re-enable the network — useful for testing offline flows or saving battery:

```javascript
import { disableNetwork, enableNetwork } from "firebase/firestore";

await disableNetwork(db);   // go offline; reads served from cache, writes queued
await enableNetwork(db);    // reconnect; queued writes flush to the server
```

### Real-Time Queries at Scale

Listeners are powerful but must be used responsibly at scale:

- **Detach listeners** (`unsubscribe()`) when a view unmounts — orphaned listeners keep billing reads and consume connections.
- Each changed document in a listened query counts as a **read**. A frequently changing large query can be expensive.
- Prefer **narrow queries** with `limit()` over listening to huge collections.
- For massive fan-out (e.g., a viral document watched by many clients), consider denormalizing or caching with a CDN/Cloud Function.
- A single client can maintain up to **100 active snapshot listeners** by default; design accordingly.

### Key Takeaways

- `onSnapshot` attaches a **real-time listener** that fires immediately and on every change; always call `unsubscribe()` to stop it.
- Use `docChanges()` for **efficient incremental UI** updates (`added`/`modified`/`removed`).
- **Snapshot metadata** (`fromCache`, `hasPendingWrites`) reveals **latency-compensated** local vs. server state.
- **Offline persistence** caches data so apps read/write offline and **auto-sync** on reconnect; it's **default on mobile**, opt-in on web via `persistentLocalCache`.
- Control the source with `getDocFromCache`/`getDocFromServer` and the network with `enableNetwork`/`disableNetwork`.
- Detach listeners and use narrow, limited queries to control **cost and scale**.
