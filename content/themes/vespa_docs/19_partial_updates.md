# Vespa
## 19. Partial Updates

A **partial update** modifies one or more fields of an existing document without resending the whole document. Vespa applies updates in real time — including refreshing index structures — so the effect is immediately observable in queries. Partial updates are the key to high-throughput mutation of fast-changing signals like inventory, prices, click counts, and popularity.

### Update Operation Shape

```json
{
  "update": "id:shop:product::sku-12345",
  "fields": {
    "price":      { "assign": 149.99 },
    "stock":      { "decrement": 1 },
    "tags":       { "add": ["sale"] },
    "old_tags":   { "remove": ["clearance"] },
    "popularity": { "increment": 1 }
  }
}
```

Send it via the feed client or `/document/v1`:

```bash
curl -X PUT \
  http://localhost:8080/document/v1/shop/product/docid/sku-12345 \
  -H "Content-Type: application/json" \
  --data '{"fields":{"price":{"assign":149.99}}}'
```

### Update Operators

| Operator | Applies to | Effect |
|----------|-----------|--------|
| `assign` | any field | Replace the value |
| `increment` / `decrement` | numeric | Add / subtract |
| `multiply` / `divide` | numeric | Scale |
| `add` | array / weightedset | Append element(s) |
| `remove` | array / weightedset / map | Remove element(s) |
| `match` | weightedset / map | Update a specific element by key |

```json
{ "update": "id:shop:product::sku-1",
  "fields": {
    "category_weights": {
      "match": { "element": "audio", "increment": 5 }
    }
  }
}
```

### Why attribute Fields Matter

Update performance depends critically on field type:

- **`attribute` fields** support **in-place** updates: the in-memory value is overwritten directly. This avoids the read-apply-write cycle and yields very high update throughput (suitable for per-click increments).
- **`index` fields** require a read-modify-write of inverted index structures — far more expensive. Updating indexed-text fields is closer in cost to a full re-put.

**Design implication**: fields you update frequently should be **attributes**. Counters, scores, prices, stock, and flags belong in attributes precisely so they can be cheaply updated in place.

```
field popularity type int {
    indexing: attribute | summary   # in-place updatable, fast
}
field title type string {
    indexing: index | summary       # updates are expensive
}
```

### Updating Tensor Fields

Tensors update in place too — useful for incrementally maintained embeddings or per-document signal vectors:

```json
{ "update": "id:shop:product::sku-1",
  "fields": {
    "signals": { "assign": { "cells": { "ctr": 0.12, "cvr": 0.03 } } }
  }
}
```

For mapped/mixed tensors you can add or modify individual cells/blocks without resending the full tensor.

### Conditional Updates (Test-And-Set)

Guard against lost updates with a `condition` (a document selection). The update applies only if it holds:

```json
{
  "update": "id:shop:product::sku-1",
  "condition": "product.stock > 0",
  "fields": { "stock": { "decrement": 1 } }
}
```

If the condition fails, Vespa returns a result indicating the operation was not applied — enabling optimistic concurrency control. Use this for inventory decrement, rate limiting, or compare-and-swap workflows.

### Create-If-Nonexistent (Upsert)

Combine update with `create: true` to upsert — apply the update, or create the document if it doesn't exist:

```json
{
  "update": "id:shop:product::sku-1",
  "create": true,
  "fields": { "views": { "increment": 1 } }
}
```

### Throughput And Ordering

- Operations on the **same document ID** are applied in order; different IDs run concurrently.
- The feed client batches and pipelines updates with automatic backpressure; prefer it for high-volume update streams.
- In-place attribute updates are cheap enough for real-time signal maintenance (e.g., streaming CTR updates into ranking attributes).

### Real-Time Ranking Use Case

Because attribute updates are queryable immediately, you can feed live engagement signals and have them affect ranking within milliseconds:

```
rank-profile engagement {
    first-phase {
        expression: bm25(title) + log(attribute(clicks) + 1)
    }
}
```

Increment `clicks` via partial update and ranking reflects it on the next query.

### Key Takeaways

- Partial updates modify specific fields in real time, updating index structures immediately.
- **attribute** fields support cheap **in-place** updates; frequently-updated fields should be attributes, not indexed text.
- Rich operators: `assign`, `increment`, `add`/`remove`, `match`; tensors update in place.
- Use **`condition`** (test-and-set) for concurrency safety and **`create:true`** for upserts.

### References

- Partial updates: https://docs.vespa.ai/en/writing/partial-updates.html
- Reads and writes: https://docs.vespa.ai/en/writing/reads-and-writes.html
- /document/v1 reference: https://docs.vespa.ai/en/reference/api/document-v1.html
