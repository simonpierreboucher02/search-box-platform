# Vespa
## 8. Document API And Feeding Data

Getting data **into** Vespa — and keeping it current — is done through the **Document API** (`/document/v1`) and the high-throughput **feed client**. Writes are real-time: a fed or updated document, including all its index structures, becomes queryable within milliseconds.

### Document JSON Format

Every document operation uses Vespa's document JSON format. The `put` field carries the document ID; `fields` carries the values.

```json
{
  "put": "id:shop:product::sku-12345",
  "fields": {
    "title": "Wireless Headphones",
    "price": 199.99,
    "tags": ["audio", "wireless"],
    "embedding": { "values": [0.12, -0.04, 0.88] }
  }
}
```

For bulk feeding, use **JSON Lines** (one operation per line):

```
{"put":"id:shop:product::1","fields":{"title":"A"}}
{"put":"id:shop:product::2","fields":{"title":"B"}}
{"update":"id:shop:product::1","fields":{"price":{"assign":9.99}}}
{"remove":"id:shop:product::2"}
```

### The Four Operations

| Operation | JSON key | Effect |
|-----------|----------|--------|
| **Put** | `put` | Create or fully replace a document |
| **Update** | `update` | Partial update of specific fields |
| **Remove** | `remove` | Delete a document |
| **Get** | (HTTP GET) | Retrieve a single document by ID |

### Feeding With The CLI / Feed Client

The recommended way to feed at scale is `vespa feed` (the Java feed client under the hood), which manages concurrency, retries, and backpressure automatically.

```bash
vespa feed docs.jsonl                 # feed a JSONL file
vespa feed docs.jsonl --target cloud  # to Vespa Cloud
cat stream.jsonl | vespa feed -       # feed from stdin
```

It reports throughput, latency percentiles, and error counts — use these to tune feed parallelism.

### The /document/v1 HTTP API

For programmatic, per-document control, call `/document/v1` directly.

```bash
# PUT (create/replace)
curl -X POST \
  http://localhost:8080/document/v1/shop/product/docid/sku-12345 \
  -H "Content-Type: application/json" \
  --data '{"fields":{"title":"Wireless Headphones","price":199.99}}'

# GET
curl http://localhost:8080/document/v1/shop/product/docid/sku-12345

# PARTIAL UPDATE
curl -X PUT \
  http://localhost:8080/document/v1/shop/product/docid/sku-12345 \
  --data '{"fields":{"price":{"assign":179.99}}}'

# DELETE
curl -X DELETE \
  http://localhost:8080/document/v1/shop/product/docid/sku-12345
```

The path encodes `namespace`, `doctype`, and the user-specified id.

### Update Operations

Updates support many operators beyond `assign`:

```json
{
  "update": "id:shop:product::sku-12345",
  "fields": {
    "price":     { "assign": 149.99 },
    "stock":     { "increment": -1 },
    "tags":      { "add": ["sale"] },
    "old_tags":  { "remove": ["clearance"] }
  }
}
```

Operators include `assign`, `add`, `remove`, `increment`, `decrement`, `multiply`, `divide`, and `match` (for weightedsets/maps).

### Visiting And Bulk Read/Delete

To iterate over the whole corpus (export, reprocess, or mass-delete) use a **visit** with optional document selection:

```bash
vespa visit --selection 'product.price > 100' > dump.jsonl

# Delete a subset
curl -X DELETE \
  "http://localhost:8080/document/v1/shop/product/docid?selection=product.stock==0&cluster=main"
```

### Throughput, Ordering, And Consistency

- The `/document/v1` API has a configurable **operation queue** tuned to balance latency, throughput, and memory.
- Operations on the **same document ID** are ordered; across different IDs they are concurrent.
- Writes are acknowledged when persisted to the configured **redundancy**, giving durable, real-time updates.
- Set a feed **route** / cluster when multiple content clusters exist.

### Conditional Writes (Test-And-Set)

Optimistic concurrency uses a `condition` expressed as a document selection:

```json
{
  "update": "id:shop:product::sku-12345",
  "condition": "product.stock > 0",
  "fields": { "stock": { "decrement": 1 } }
}
```

The operation applies only if the condition holds, preventing lost updates.

### Key Takeaways

- All writes use **document JSON**; bulk feeds use **JSONL** with `put`/`update`/`remove` lines.
- Prefer **`vespa feed`** for high-throughput ingestion (auto concurrency, retries, backpressure).
- Use **`/document/v1`** for per-document CRUD and **visit** for corpus-wide read/delete.
- Updates support rich operators and **conditional (test-and-set)** semantics; writes are real-time and per-ID ordered.

### References

- Document API guide: https://docs.vespa.ai/en/writing/document-api-guide.html
- /document/v1 reference: https://docs.vespa.ai/en/reference/api/document-v1.html
- Reads and writes: https://docs.vespa.ai/en/writing/reads-and-writes.html
