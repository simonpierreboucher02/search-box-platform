# Checkout.com
## 3. The Payments API & Request Flow

The **Unified Payments API** is the heart of the platform. Every transaction begins
with a single call: `POST /payments`. This file walks through the request flow end to
end — building the request, handling synchronous and asynchronous outcomes, and reading
the response.

### The Endpoint

| Operation | Method | Path |
|-----------|--------|------|
| Request a payment | `POST` | `/payments` |
| Get payment details | `GET` | `/payments/{id}` |
| Get payment actions | `GET` | `/payments/{id}/actions` |

### Anatomy of a Payment Request

A payment request is a JSON document with a few required fields and many optional ones.

| Field | Required | Description |
|-------|----------|-------------|
| `source` | Yes | Where the money comes from (`type` + details) |
| `amount` | Yes* | Integer in minor units (omit/`0` for card verification) |
| `currency` | Yes | ISO 4217 code, e.g. `USD`, `EUR`, `GBP` |
| `reference` | No | Your own order reference |
| `capture` | No | `true` (auto, default) or `false` (manual) |
| `3ds` | No | 3D Secure configuration object |
| `customer` | No | Customer email / name / id |
| `payment_type` | No | `Regular`, `Recurring`, `Unscheduled` |
| `success_url` / `failure_url` | No | Redirect targets for 3DS/APM |
| `metadata` | No | Arbitrary key/value pairs |

### Source Types

The `source.type` value determines how the payment is funded.

| `source.type` | Use case |
|---------------|----------|
| `token` | Single-use token from Flow/Frames |
| `network_token` | Scheme network token (Visa/Mastercard) |
| `id` | A saved payment instrument (`src_...`) |
| `card` | Raw PAN/CVV — **requires PCI SAQ D** |
| `provider_token` | Apple Pay / Google Pay decrypted token |

### A Full Card Payment with a Token

The most common server-side flow: the browser tokenizes the card with Flow, sends you a
`tok_...`, and you request the payment.

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -H "Cko-Idempotency-Key: 7c2f1a90-4b3e-4d1a-8f6c-2a1b3c4d5e6f" \
  -d '{
    "source": {
      "type": "token",
      "token": "tok_4gzeau5o2eee3eg7fwm6 kllpku"
    },
    "amount": 6540,
    "currency": "USD",
    "reference": "ORD-2024-0918",
    "capture": true,
    "customer": {
      "email": "ada@example.com",
      "name": "Ada Lovelace"
    },
    "3ds": { "enabled": true },
    "success_url": "https://example.com/success",
    "failure_url": "https://example.com/failure",
    "metadata": { "cart_id": "cart_8842" }
  }'
```

### Reading the Response

A successful, frictionless payment returns `201 Created` with a body like:

```json
{
  "id": "pay_mbabizu24mvu3mela5njyhpit4",
  "action_id": "act_mbabizu24mvu3mela5njyhpit4",
  "amount": 6540,
  "currency": "USD",
  "approved": true,
  "status": "Authorized",
  "response_code": "10000",
  "response_summary": "Approved",
  "reference": "ORD-2024-0918",
  "scheme_id": "638284745624527",
  "source": {
    "type": "card",
    "last4": "4242",
    "scheme": "Visa",
    "card_type": "Credit"
  },
  "customer": { "id": "cus_xxxxxxxxxxxx", "email": "ada@example.com" },
  "_links": {
    "self": { "href": "https://api.sandbox.checkout.com/payments/pay_mbabizu24mvu3mela5njyhpit4" },
    "actions": { "href": ".../payments/pay_.../actions" },
    "capture": { "href": ".../payments/pay_.../captures" }
  }
}
```

Key fields to inspect:

- **`approved`** — boolean; the quickest yes/no signal.
- **`status`** — `Authorized` (manual capture) or `Captured` (auto capture).
- **`response_code` / `response_summary`** — `"10000"` / `"Approved"` on success;
  decline codes (e.g. `20051` Insufficient funds) otherwise.
- **`_links`** — HATEOAS links to the next valid actions on this payment.

### Handling Asynchronous Outcomes (3DS / APM Redirects)

If the payment requires **3D Secure** or an **APM redirect**, the response is
`202 Accepted` with `status: "Pending"` and a redirect link:

```json
{
  "id": "pay_y3oqhf46pyzuxjbcn2giaqnb44",
  "status": "Pending",
  "_links": {
    "redirect": {
      "href": "https://api.sandbox.checkout.com/3ds/pay_y3oqhf46pyzuxjbcn2giaqnb44"
    }
  }
}
```

Your application must:

1. Read `_links.redirect.href` and send the customer's browser to it.
2. The customer completes authentication or the APM flow.
3. Checkout.com redirects back to your `success_url` (with a `cko-payment-id` /
   `cko-session-id` query parameter) or `failure_url`.
4. Verify the final outcome via `GET /payments/{id}` and/or a webhook (see file 07).

### The Decision Flow

```
POST /payments
   |
   +-- 201 + approved=true ............ proceed (Authorized/Captured)
   |
   +-- 202 + status=Pending ........... redirect customer to _links.redirect
   |          |
   |          +-- customer returns to success_url/failure_url
   |          +-- confirm via GET /payments/{id} or webhook
   |
   +-- 201 + approved=false .......... declined; show error, inspect response_summary
   |
   +-- 422 ........................... validation error; fix request body
```

### Verifying with Get Payment Details

Never trust a browser redirect alone. Always confirm server-side:

```bash
curl https://api.sandbox.checkout.com/payments/pay_mbabizu24mvu3mela5njyhpit4 \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx"
```

### Common Error Responses

| HTTP | Meaning | Action |
|------|---------|--------|
| `401` | Bad/expired token | Re-authenticate |
| `403` | Key lacks scope | Grant the right scope |
| `422` | Validation failed | Inspect `error_codes` array |
| `429` | Rate limited | Back off and retry |

A `422` body lists the offending fields:

```json
{
  "request_id": "0HL80RJLS76I7",
  "error_type": "request_invalid",
  "error_codes": ["currency_required", "source_token_invalid"]
}
```

### Key Takeaways

- Every transaction starts with **`POST /payments`** carrying a `source`, `amount`,
  and `currency`.
- The `source.type` (commonly `token`) determines how the payment is funded.
- Check **`approved`** and **`status`**; `201` is synchronous, **`202` + `Pending`**
  means you must redirect the customer.
- Always **confirm server-side** with `GET /payments/{id}` rather than trusting a
  browser redirect.
- Use **`_links`** to discover valid next actions, and read `error_codes` on `422`.
