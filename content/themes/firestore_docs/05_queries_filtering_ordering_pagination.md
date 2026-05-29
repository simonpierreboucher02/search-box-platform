# Firebase Firestore
## 5. Queries: Filtering, Ordering, Pagination & Compound

Firestore queries are **shallow** (they return documents from a single collection or collection group, not subcollections), **indexed** (every query is backed by an index), and **fast** (latency is proportional to the size of the **result set**, not the data set). This chapter covers building queries with filters, sorting, limits, compound conditions, and cursor-based pagination.

### Building a Query

The modular SDK composes a query from a collection reference plus **constraint** functions:

```javascript
import { collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";

const q = query(
  collection(db, "cities"),
  where("state", "==", "CA"),
  orderBy("population", "desc"),
  limit(10)
);

const snap = await getDocs(q);
snap.forEach((doc) => console.log(doc.id, doc.data()));
```

### Filtering with `where`

The `where(field, operator, value)` constraint supports these **operators**:

| Operator | Meaning | Example |
|----------|---------|---------|
| `==` | equal | `where("state", "==", "CA")` |
| `!=` | not equal | `where("state", "!=", "CA")` |
| `<`, `<=`, `>`, `>=` | range comparisons | `where("population", ">", 1000000)` |
| `in` | matches any value in an array (≤30) | `where("state", "in", ["CA", "NY"])` |
| `not-in` | excludes values in an array (≤10) | `where("state", "not-in", ["TX"])` |
| `array-contains` | array field contains a value | `where("regions", "array-contains", "west")` |
| `array-contains-any` | array contains any listed value (≤30) | `where("regions", "array-contains-any", ["west","east"])` |

### Compound Queries

You can chain multiple `where` filters. Equality filters can be freely combined. Range/inequality filters (`<`, `<=`, `>`, `>=`, `!=`) on **multiple fields** are now supported but require an appropriate **composite index**.

```javascript
const q = query(
  collection(db, "cities"),
  where("state", "==", "CA"),
  where("population", ">", 1000000)
);
```

### OR Queries

Use the `or()` and `and()` composition helpers for disjunctions:

```javascript
import { query, where, or, and } from "firebase/firestore";

const q = query(
  collection(db, "cities"),
  or(
    where("capital", "==", true),
    where("population", ">", 1000000)
  )
);

// Combine AND + OR
const q2 = query(
  collection(db, "cities"),
  and(
    where("state", "==", "CA"),
    or(
      where("capital", "==", true),
      where("population", ">", 1000000)
    )
  )
);
```

### Ordering and Limiting

```javascript
import { orderBy, limit, limitToLast } from "firebase/firestore";

query(collection(db, "cities"), orderBy("name"));              // ascending
query(collection(db, "cities"), orderBy("population", "desc"), limit(3));
query(collection(db, "cities"), orderBy("name"), limitToLast(3));
```

**Important interaction:** if you use a **range/inequality** filter on a field, your **first `orderBy` must be on that same field**:

```javascript
const q = query(
  collection(db, "cities"),
  where("population", ">", 100000),
  orderBy("population"),   // required: matches the inequality field
  orderBy("name")          // additional sort
);
```

### Query Limitations

Firestore queries are intentionally constrained to guarantee scalability:

- You **cannot** query across multiple collections in one request (except **collection group** queries).
- You **cannot** perform server-side **JOINs**; denormalize instead.
- A query returns documents where **the field exists** — documents missing the field are excluded.
- You cannot combine `array-contains-any` and `in` in the same query in incompatible ways; check current limits.
- Logical OR has a limit on the number of disjunctions (the query is expanded internally).

### Pagination with Query Cursors

Firestore uses **cursor-based pagination**, which is consistent and efficient — it does not break when documents are inserted or deleted between pages. Cursors define start/end points using **document snapshots** or **field values**.

| Cursor | Includes boundary? | Direction |
|--------|--------------------|-----------|
| `startAt(...)` | yes | start point |
| `startAfter(...)` | no | start after |
| `endAt(...)` | yes | end point |
| `endBefore(...)` | no | end before |

#### Page forward with `startAfter`

```javascript
import { query, orderBy, limit, startAfter, getDocs } from "firebase/firestore";

// First page
const first = query(collection(db, "cities"), orderBy("population"), limit(25));
const firstSnap = await getDocs(first);

// Remember the last visible document
const lastVisible = firstSnap.docs[firstSnap.docs.length - 1];

// Next page starts after the last document
const next = query(
  collection(db, "cities"),
  orderBy("population"),
  startAfter(lastVisible),
  limit(25)
);
const nextSnap = await getDocs(next);
```

#### Page backward with `endBefore` + `limitToLast`

```javascript
import { endBefore, limitToLast } from "firebase/firestore";

const prev = query(
  collection(db, "cities"),
  orderBy("population"),
  endBefore(firstVisible),
  limitToLast(25)
);
```

#### Cursor with explicit field values

```javascript
import { startAt } from "firebase/firestore";

// Start at all cities with population >= 1,000,000
const q = query(collection(db, "cities"), orderBy("population"), startAt(1000000));
```

### Aggregation Queries

Firestore can compute aggregates **server-side** without downloading documents, billed at a fraction of a normal read:

```javascript
import { collection, query, where, getCountFromServer,
         getAggregateFromServer, count, sum, average } from "firebase/firestore";

// Count
const countSnap = await getCountFromServer(
  query(collection(db, "cities"), where("state", "==", "CA"))
);
console.log("Count:", countSnap.data().count);

// Sum and average in one call
const aggSnap = await getAggregateFromServer(collection(db, "cities"), {
  totalPop: sum("population"),
  avgPop: average("population"),
  total: count()
});
console.log(aggSnap.data().totalPop, aggSnap.data().avgPop);
```

### Swift Query Example

```swift
let query = db.collection("cities")
    .whereField("state", isEqualTo: "CA")
    .order(by: "population", descending: true)
    .limit(to: 10)

let snapshot = try await query.getDocuments()
for document in snapshot.documents {
    print("\(document.documentID): \(document.data())")
}
```

### Android (Kotlin) Query Example

```kotlin
val snapshot = db.collection("cities")
    .whereEqualTo("state", "CA")
    .whereGreaterThan("population", 1000000)
    .orderBy("population", Query.Direction.DESCENDING)
    .limit(10)
    .get()
    .await()
```

### Key Takeaways

- Queries are **shallow**, **indexed**, and scale with the **result-set size**, not the database size.
- `where()` supports `==`, `!=`, ranges, `in`/`not-in`, and `array-contains[-any]`.
- Combine conditions with multiple `where`, plus `and()`/`or()` for disjunctions.
- When using an **inequality filter**, the first `orderBy` must be on that same field.
- Use **cursor pagination** (`startAfter`/`endBefore` + `limit`/`limitToLast`) — robust to inserts/deletes.
- Use **aggregation queries** (`count`, `sum`, `average`) for cheap server-side rollups.
- Firestore has **no JOINs** and cannot query across arbitrary collections — denormalize or use collection groups.
