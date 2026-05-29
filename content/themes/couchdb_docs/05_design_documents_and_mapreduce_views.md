# Apache CouchDB
## 5. Design Documents and MapReduce Views

**Views** are CouchDB's original, most powerful query mechanism: incrementally-maintained secondary indexes built with **MapReduce** functions written in JavaScript and stored inside **design documents**. They excel at aggregation, grouping, and pre-computed lookups. This chapter shows how to define, query, and reason about views.

### 5.1 What Is a Design Document?

A **design document** is an ordinary document whose `_id` begins with `_design/`. It can hold one or more **views**, plus `validate_doc_update`, `filters`, and `updates` functions.

```json
{
  "_id": "_design/orders",
  "language": "javascript",
  "views": {
    "by_customer": {
      "map": "function (doc) { if (doc.type === 'order') { emit(doc.customer_id, doc.total); } }"
    },
    "total_by_customer": {
      "map": "function (doc) { if (doc.type === 'order') { emit(doc.customer_id, doc.total); } }",
      "reduce": "_sum"
    }
  }
}
```

Save it like any document:

```bash
curl -X PUT http://admin:secret@127.0.0.1:5984/mydb/_design/orders \
  -H 'Content-Type: application/json' \
  -d @orders-ddoc.json
```

### 5.2 The Map Function

The **map** function runs once per document and may call `emit(key, value)` zero or more times. CouchDB builds a B-tree sorted by `key`. Map functions must be **pure and deterministic** — same input, same output — because results are cached in the index.

```javascript
function (doc) {
  if (doc.type === "order") {
    // Emit a compound key for range/grouped queries
    emit([doc.customer_id, doc.created_at], doc.total);
  }
}
```

Querying:

```bash
# All rows
curl 'http://admin:secret@127.0.0.1:5984/mydb/_design/orders/_view/by_customer'

# Single key
curl 'http://admin:secret@127.0.0.1:5984/mydb/_design/orders/_view/by_customer?key="cust:42"'

# Range
curl 'http://admin:secret@127.0.0.1:5984/mydb/_design/orders/_view/by_customer?startkey="cust:1"&endkey="cust:9"&include_docs=true'
```

Sample response:

```json
{"total_rows":3,"offset":0,"rows":[
  {"id":"order:1","key":"cust:42","value":10.00},
  {"id":"order:2","key":"cust:42","value":20.00},
  {"id":"order:3","key":"cust:99","value":5.00}
]}
```

### 5.3 View Collation (Key Ordering)

Keys are sorted by CouchDB's **Unicode collation** order. The type ordering is well-defined and important when designing compound keys:

```
null < false < true < numbers < strings (ICU collation) < arrays < objects
```

Array keys sort element by element, which is why `[customer_id, date]` enables both "all orders for a customer" and "orders for a customer in a date range" from one index.

### 5.4 The Reduce Function

A **reduce** function aggregates emitted values. CouchDB provides three optimized **built-in reducers** (use these whenever possible — they run in native Erlang, not the slower JS engine):

| Built-in | Result |
|---|---|
| **`_count`** | Counts rows (including null values). |
| **`_sum`** | Sums numeric values (or arrays of numbers element-wise). |
| **`_stats`** | `{sum, count, min, max, sumsqr}` per key. |

```bash
# Total spend per customer
curl 'http://admin:secret@127.0.0.1:5984/mydb/_design/orders/_view/total_by_customer?group=true'
# {"rows":[{"key":"cust:42","value":30.00},{"key":"cust:99","value":5.00}]}
```

A custom reduce has the signature `function(keys, values, rereduce)` and **must reduce** (collapse N values to a bounded size) and **handle rereduce** (when CouchDB re-aggregates partial results from the B-tree). A reduce that grows with input — e.g. building an array of all values — will trigger a `reduce_overflow_error`.

```javascript
function (keys, values, rereduce) {
  // Equivalent to _sum, shown for illustration only — prefer the built-in.
  return sum(values);
}
```

### 5.5 Grouping with `group` and `group_level`

For **compound (array) keys**, `group_level` controls how many leading array elements form each group:

```bash
# Key = [year, month, day]; group by year+month
curl '.../_view/sales/_view/by_date?group_level=2'
# rows keyed [2026,1], [2026,2], ...

# group=true is equivalent to group_level=exact (full key)
curl '.../_view/sales/_view/by_date?group=true'

# group=false (default with reduce) collapses everything to one grand total
curl '.../_view/sales/_view/by_date?reduce=true&group=false'
```

This single mechanism gives you rollups at any granularity from one index — a major reason to design hierarchical array keys.

### 5.6 Incremental Index Maintenance

Views are **lazy and incremental**. The index is built/updated when first queried after a change, by processing only documents whose update sequence advanced since the last build. Important behaviors:

- **First query is slow** (full build); subsequent queries are fast.
- Add `stale`/`update=false` to read the existing index without triggering a refresh; `update=lazy` returns current data then triggers a background refresh.
- Multiple views in the **same design document** sharing the same `map` are computed once — but **changing any function rebuilds the entire design document's indexes**, so group volatile and stable views into separate ddocs.

```bash
# Return possibly-stale results immediately (low latency)
curl '.../_view/by_customer?update=false'

# Trigger an update in the background, serve current
curl '.../_view/by_customer?update=lazy'
```

### 5.7 Other Design-Document Functions

- **`filters`** — JS functions used by **filtered replication** and filtered `_changes` (see file 07).
- **`updates`** — server-side update handlers invoked via `_update` to mutate a document without a full round-trip.
- **`validate_doc_update`** — write-time validation gate (see file 04).

```javascript
// updates handler: increment a counter atomically on the server
function (doc, req) {
  if (!doc) { return [null, "missing"]; }
  doc.views = (doc.views || 0) + 1;
  return [doc, "ok"];
}
```

### 5.8 Views vs. Mango: When to Use Which

| Use **Views (MapReduce)** when | Use **Mango** (file 06) when |
|---|---|
| You need aggregation/grouping (`_sum`, `_stats`, `group_level`). | You need ad-hoc filtering on fields. |
| You need complex/derived keys or emitting multiple rows per doc. | You want quick declarative JSON queries. |
| Read latency must be minimal (pre-computed). | Developer simplicity matters more than peak performance. |

Mango is built on top of the same indexing machinery (a `json` Mango index is itself a special view), so they are complementary, not competing.

### Key Takeaways

- **Views** are incremental MapReduce indexes stored in **`_design/`** documents and queried at `_design/<dd>/_view/<name>`.
- **Map** emits `(key, value)` pairs into a B-tree sorted by **Unicode collation**; functions must be **deterministic**.
- Prefer the **built-in reducers `_count` / `_sum` / `_stats`**; custom reduces must actually reduce and handle **rereduce**.
- **`group_level`** over array keys gives multi-granularity rollups from a single index.
- Indexes are built **lazily and incrementally**; use `update=false`/`lazy` to trade freshness for latency, and isolate volatile views in their own design doc.
- Use views for **aggregation/derived keys**; use **Mango** for ad-hoc field filtering.
