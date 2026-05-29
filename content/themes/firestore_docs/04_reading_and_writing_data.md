# Firebase Firestore
## 4. Reading & Writing Data: CRUD, Transactions & Batches

This chapter covers the full write/read lifecycle: **adding**, **setting**, **updating**, and **deleting** documents; **reading** single docs and collections; **field transforms**; **transactions**; and **batched writes**.

### Writing Data

Firestore offers three write methods with distinct semantics:

| Method | Behavior | ID |
|--------|----------|----|
| `setDoc` | Creates or **overwrites** the whole document. | You provide it. |
| `addDoc` | Creates a new document with an **auto-generated** ID. | Firestore generates. |
| `updateDoc` | Updates specific fields; **fails if the doc doesn't exist**. | You provide it. |

#### setDoc — create or overwrite

```javascript
import { doc, setDoc } from "firebase/firestore";

await setDoc(doc(db, "cities", "LA"), {
  name: "Los Angeles",
  state: "CA",
  country: "USA"
});
```

Use the `merge` option to update without overwriting the entire document:

```javascript
await setDoc(doc(db, "cities", "LA"),
  { capital: false },
  { merge: true }   // only changes/adds the given fields
);
```

#### addDoc — auto-generated ID

```javascript
import { collection, addDoc } from "firebase/firestore";

const ref = await addDoc(collection(db, "cities"), {
  name: "Tokyo",
  country: "Japan"
});
console.log("New doc ID:", ref.id);
```

#### updateDoc — partial update (must exist)

```javascript
import { doc, updateDoc } from "firebase/firestore";

await updateDoc(doc(db, "cities", "LA"), {
  population: 3900000,
  "address.zip": "90001"   // dot notation updates a nested map field
});
```

### Field Transforms (Sentinels)

Firestore provides **server-side sentinel values** that are evaluated on the backend:

```javascript
import { updateDoc, doc, serverTimestamp, increment,
         arrayUnion, arrayRemove, deleteField } from "firebase/firestore";

await updateDoc(doc(db, "cities", "LA"), {
  updatedAt: serverTimestamp(),          // server clock
  population: increment(1000),           // atomic counter
  regions: arrayUnion("south_coast"),    // add to array (no dupes)
  tags: arrayRemove("old"),              // remove from array
  legacyField: deleteField()             // remove the field entirely
});
```

`increment()` is **atomic** and safe under concurrency — ideal for counters.

### Reading Data

#### Read a single document

```javascript
import { doc, getDoc } from "firebase/firestore";

const snap = await getDoc(doc(db, "cities", "LA"));
if (snap.exists()) {
  console.log(snap.id, "=>", snap.data());
} else {
  console.log("No such document!");
}
```

#### Read all documents in a collection

```javascript
import { collection, getDocs } from "firebase/firestore";

const querySnap = await getDocs(collection(db, "cities"));
querySnap.forEach((doc) => {
  console.log(doc.id, "=>", doc.data());
});
```

The `QuerySnapshot` exposes `.size`, `.empty`, and `.docs` (an array of `QueryDocumentSnapshot`).

### Deleting Data

```javascript
import { doc, deleteDoc } from "firebase/firestore";

await deleteDoc(doc(db, "cities", "DC"));
```

To delete **only a field**, use the `deleteField()` sentinel with `updateDoc` (shown above).

**Note:** Deleting a document does **not** delete its subcollections. To delete a collection or subcollection, you must delete each document — typically via a backend job, the CLI (`firebase firestore:delete --recursive <path>`), or a callable Cloud Function.

### Transactions

A **transaction** is a set of read-then-write operations on one or more documents that executes **atomically**. Use a transaction when a write depends on the current value of a document (e.g., transferring balance).

```javascript
import { runTransaction, doc } from "firebase/firestore";

const cityRef = doc(db, "cities", "SF");

await runTransaction(db, async (transaction) => {
  const snap = await transaction.get(cityRef);   // reads first
  if (!snap.exists()) throw new Error("Document does not exist!");

  const newPop = snap.data().population + 1;
  transaction.update(cityRef, { population: newPop });
});
```

Transaction rules:

- **All reads must come before all writes** inside the callback.
- Firestore **retries** the transaction automatically if a read document changes before commit (optimistic concurrency).
- The callback should be **idempotent** because it may run multiple times.
- Transactions can touch up to **500 documents** per operation.

### Batched Writes

A **batched write** groups multiple write operations (set/update/delete) into a single **atomic** commit, but performs **no reads**. It is more efficient than separate writes and avoids partial updates.

```javascript
import { writeBatch, doc } from "firebase/firestore";

const batch = writeBatch(db);

batch.set(doc(db, "cities", "NYC"), { name: "New York" });
batch.update(doc(db, "cities", "LA"), { population: 4000000 });
batch.delete(doc(db, "cities", "DC"));

await batch.commit();   // all-or-nothing, up to 500 operations
```

### Transactions vs. Batches

| Aspect | Transaction | Batched write |
|--------|-------------|---------------|
| Reads allowed | Yes (before writes) | No |
| Atomic | Yes | Yes |
| Auto-retry | Yes | No |
| Use case | Write depends on current data | Independent bulk writes |
| Max ops | 500 docs | 500 ops |

### Swift Examples

```swift
let db = Firestore.firestore()

// Set with merge
try await db.collection("cities").document("LA").setData([
    "name": "Los Angeles", "state": "CA"
], merge: true)

// Atomic increment + server timestamp
try await db.collection("cities").document("LA").updateData([
    "population": FieldValue.increment(Int64(1000)),
    "updatedAt": FieldValue.serverTimestamp()
])

// Transaction
_ = try await db.runTransaction { transaction, errorPointer in
    let ref = db.collection("cities").document("SF")
    let snap = try? transaction.getDocument(ref)
    let pop = (snap?.data()?["population"] as? Int) ?? 0
    transaction.updateData(["population": pop + 1], forDocument: ref)
    return nil
}
```

### Android (Kotlin) Examples

```kotlin
// Update with field transforms
db.collection("cities").document("LA")
    .update(mapOf(
        "population" to FieldValue.increment(1000),
        "updatedAt" to FieldValue.serverTimestamp()
    )).await()

// Batched write
db.runBatch { batch ->
    batch.set(db.collection("cities").document("NYC"), mapOf("name" to "New York"))
    batch.delete(db.collection("cities").document("DC"))
}.await()
```

### Key Takeaways

- Write with `setDoc` (overwrite, `merge` optional), `addDoc` (auto-ID), or `updateDoc` (partial, must exist).
- Use **sentinels** — `serverTimestamp`, `increment`, `arrayUnion/arrayRemove`, `deleteField` — for safe server-side transforms.
- Read with `getDoc` (single) or `getDocs` (collection/query); check `.exists()`.
- **Transactions** are atomic read-then-write with auto-retry; **all reads precede writes**.
- **Batched writes** atomically group up to **500** independent write ops with no reads.
- Deleting a document does **not** remove its subcollections.
