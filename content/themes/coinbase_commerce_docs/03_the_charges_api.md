# Coinbase Commerce
## 3. The Charges API

The **Charges API** is the heart of Coinbase Commerce. A **charge** represents a single request for payment: an amount, a description, a unique code, and a hosted checkout URL. This chapter covers creating, retrieving, and listing charges, and dissects the full charge object.

### The charge endpoints

| Operation | Method | Path |
|-----------|--------|------|
| Create a charge | `POST` | `/charges` |
| Retrieve a charge | `GET` | `/charges/{id_or_code}` |
| List charges | `GET` | `/charges` |

All paths are relative to `https://api.commerce.coinbase.com` and require the `X-CC-Api-Key` and `X-CC-Version` headers from chapter 2.

### Creating a charge

A charge accepts these request fields:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Short product/charge name (≤ 100 chars). |
| `description` | string | Yes | Longer description (≤ 200 chars). |
| `pricing_type` | string | Yes | `fixed_price` or `no_price`. |
| `local_price` | object | If `fixed_price` | `{ "amount": "...", "currency": "..." }`. |
| `metadata` | object | No | Arbitrary key/value pairs echoed back and in webhooks. |
| `redirect_url` | string | No | Where to send the customer after payment. |
| `cancel_url` | string | No | Where to send the customer if they cancel. |

#### curl

```bash
curl -X POST https://api.commerce.coinbase.com/charges \
  -H "Content-Type: application/json" \
  -H "X-CC-Api-Key: $COINBASE_COMMERCE_API_KEY" \
  -H "X-CC-Version: 2018-03-22" \
  -d '{
        "name": "The Sovereign Individual",
        "description": "Mastering the Transition to the Information Age",
        "pricing_type": "fixed_price",
        "local_price": { "amount": "100.00", "currency": "USD" },
        "metadata": {
          "customer_id": "id_1005",
          "order_id": "ord_8842"
        },
        "redirect_url": "https://example.com/success",
        "cancel_url": "https://example.com/cancel"
      }'
```

#### Node.js (using a plain fetch helper)

```javascript
async function createCharge({ name, description, amount, currency = 'USD', metadata }) {
  return commerceRequest('/charges', {
    method: 'POST',
    body: {
      name,
      description,
      pricing_type: 'fixed_price',
      local_price: { amount: String(amount), currency },
      metadata,
      redirect_url: 'https://example.com/success',
      cancel_url: 'https://example.com/cancel',
    },
  });
}

const charge = await createCharge({
  name: 'Premium Plan',
  description: 'One month of premium access',
  amount: '20.00',
  metadata: { order_id: 'ord_8842' },
});

console.log(charge.hosted_url); // redirect the customer here
```

> **Note:** Coinbase's official `coinbase-commerce-node` SDK was archived in March 2025. New integrations should call the REST API directly (as above) or use a maintained community client. The HTTP contract documented here is stable.

### The charge object

A successful create/retrieve returns a rich object wrapped in `data`:

```json
{
  "data": {
    "id": "f6972f00-7b58-4e4c-9c45-0c6e3a1e9c11",
    "code": "66BEOV2A",
    "name": "The Sovereign Individual",
    "description": "Mastering the Transition to the Information Age",
    "hosted_url": "https://commerce.coinbase.com/charges/66BEOV2A",
    "created_at": "2026-05-29T12:00:00Z",
    "expires_at": "2026-05-29T13:00:00Z",
    "pricing_type": "fixed_price",
    "pricing": {
      "local": { "amount": "100.00", "currency": "USD" },
      "settlement": { "amount": "100.00", "currency": "USDC" }
    },
    "metadata": { "customer_id": "id_1005", "order_id": "ord_8842" },
    "redirect_url": "https://example.com/success",
    "cancel_url": "https://example.com/cancel",
    "timeline": [
      { "time": "2026-05-29T12:00:00Z", "status": "NEW" }
    ],
    "payments": [],
    "addresses": {}
  }
}
```

Key fields:

- **`id`** — UUID, the primary identifier.
- **`code`** — short human-friendly code used in `hosted_url`.
- **`hosted_url`** — the checkout page you redirect the customer to.
- **`pricing`** — `local` (what you priced in) and `settlement` (what you receive, e.g. USDC).
- **`timeline`** — ordered list of status transitions (see chapter 5).
- **`payments`** — onchain payments detected for this charge.
- **`expires_at`** — charges have a limited validity window; expired unpaid charges cannot be paid.
- **`metadata`** — your own data, echoed in every webhook for this charge.

### Retrieving a charge

You can look up a charge by either its `id` or its `code`:

```bash
curl https://api.commerce.coinbase.com/charges/66BEOV2A \
  -H "X-CC-Api-Key: $COINBASE_COMMERCE_API_KEY" \
  -H "X-CC-Version: 2018-03-22"
```

```javascript
async function getCharge(idOrCode) {
  return commerceRequest(`/charges/${idOrCode}`);
}
```

Use retrieval to **re-validate state server-side** before fulfilling an order — never trust the client.

### Listing charges with pagination

```bash
curl "https://api.commerce.coinbase.com/charges?limit=25" \
  -H "X-CC-Api-Key: $COINBASE_COMMERCE_API_KEY" \
  -H "X-CC-Version: 2018-03-22"
```

The list response includes a `pagination` object with cursors:

```json
{
  "pagination": {
    "order": "desc",
    "starting_after": null,
    "ending_before": null,
    "limit": 25,
    "cursor_range": ["...", "..."],
    "next_uri": "/charges?starting_after=<last_id>"
  },
  "data": [ /* charge objects */ ]
}
```

Iterate using the cursor:

```javascript
async function listAllCharges() {
  const all = [];
  let path = '/charges?limit=100';
  while (path) {
    const res = await fetch(`${config.baseUrl}${path}`, {
      headers: {
        'X-CC-Api-Key': config.apiKey,
        'X-CC-Version': config.apiVersion,
      },
    });
    const json = await res.json();
    all.push(...json.data);
    path = json.pagination?.next_uri || null;
  }
  return all;
}
```

### Idempotency and duplicate prevention

Commerce does not require an idempotency key, but to avoid creating duplicate charges for the same cart you should:

- Store the returned charge `id`/`code` against your internal **order id**.
- If the user re-clicks "Pay," check whether a non-expired charge already exists for that order and reuse its `hosted_url`.
- Stamp your own `order_id` in `metadata` so webhooks map cleanly back to your records.

### Key Takeaways

- A **charge** is created with `POST /charges`, requiring `name`, `description`, `pricing_type`, and (for `fixed_price`) `local_price`.
- The response's **`hosted_url`** is where you send the customer; **`id`**/**`code`** identify the charge.
- Retrieve charges by `id` or `code` and **re-validate state server-side** before fulfillment.
- List charges with cursor-based **pagination** via `next_uri`.
- The official Node SDK is archived — call the **REST API directly**; the HTTP contract is stable. Use `metadata` (your `order_id`) to prevent duplicates and to reconcile webhooks.
