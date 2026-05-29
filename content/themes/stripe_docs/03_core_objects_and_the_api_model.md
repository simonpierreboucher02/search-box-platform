# Stripe
## 3. Core Objects and the API Model

Stripe's API is a small set of consistent conventions applied to many **resource objects**. Once you understand the conventions and the foundational objects — **Customers**, **PaymentMethods**, and **Charges** — every other product (Billing, Connect, Tax) feels familiar. This chapter is the shared vocabulary for the rest of the series.

### REST Conventions

Stripe is a predictable REST API:

| Action | HTTP | Example |
|--------|------|---------|
| Create | `POST` | `POST /v1/customers` |
| Retrieve | `GET` | `GET /v1/customers/{id}` |
| Update | `POST` | `POST /v1/customers/{id}` |
| List | `GET` | `GET /v1/customers` |
| Delete | `DELETE` | `DELETE /v1/customers/{id}` |

- Request bodies use **form-encoding** (`application/x-www-form-urlencoded`), not JSON, when calling raw. Nested data uses bracket syntax: `metadata[order_id]=6735`.
- Responses are **JSON**.
- Money is expressed in the **smallest currency unit** (cents): `2000` = \$20.00 USD. Zero-decimal currencies (like JPY) use whole units.
- Every object includes an `id`, an `object` type field, a `created` timestamp, and a `livemode` flag.

### Idempotent Requests

Add an **`Idempotency-Key`** header to any `POST` to make retries safe. Stripe returns the original result for repeated keys within 24 hours.

```bash
curl https://api.stripe.com/v1/charges \
  -u "sk_test_...:" \
  -H "Idempotency-Key: order_6735_attempt_1" \
  -d amount=2000 -d currency=usd -d source=tok_visa
```

### Metadata

Almost every object supports a **`metadata`** map (up to 50 keys) for your own identifiers. Use it to link Stripe objects to your database rows.

```python
stripe.Customer.modify("cus_123", metadata={"internal_user_id": "42"})
```

### Customers

A **Customer** (`cus_`) represents a buyer. It stores email, name, address, default payment method, tax IDs, and lets you charge the same person repeatedly without re-collecting card details. Customers are required for subscriptions and saved cards.

```js
const customer = await stripe.customers.create({
  email: 'jenny.rosen@example.com',
  name: 'Jenny Rosen',
  metadata: { internal_user_id: '42' },
});
```

```python
customer = stripe.Customer.create(
    email="jenny.rosen@example.com",
    name="Jenny Rosen",
)
```

### PaymentMethods

A **PaymentMethod** (`pm_`) is a card, digital wallet, bank account, or local payment method. PaymentMethods are typically created **client-side** (so raw card data never touches your server) and then **attached** to a Customer for reuse.

```js
// Attach a previously collected PaymentMethod to a Customer
await stripe.paymentMethods.attach('pm_card_visa', {
  customer: 'cus_123',
});

// Make it the default for future invoices
await stripe.customers.update('cus_123', {
  invoice_settings: { default_payment_method: 'pm_card_visa' },
});
```

A PaymentMethod object exposes safe, non-sensitive details:

```json
{
  "id": "pm_1Abc...",
  "object": "payment_method",
  "type": "card",
  "card": {
    "brand": "visa",
    "last4": "4242",
    "exp_month": 12,
    "exp_year": 2030
  },
  "customer": "cus_123"
}
```

### Charges (and Why You Rarely Create Them Directly)

A **Charge** (`ch_`) records a single attempt to move money. Historically you created charges directly, but the **legacy Charges API does not handle SCA/3D Secure**. Today you almost always create a **PaymentIntent** (Chapter 4), and Stripe creates the Charge for you as a result. You still *read* Charges to inspect outcomes, fees, and disputes.

```python
# Retrieve the charge produced by a successful PaymentIntent
pi = stripe.PaymentIntent.retrieve("pi_123", expand=["latest_charge"])
charge = pi.latest_charge
print(charge.amount, charge.paid, charge.receipt_url)
```

### Refunds

You refund a Charge or PaymentIntent partially or fully.

```js
await stripe.refunds.create({
  payment_intent: 'pi_123',
  amount: 500, // refund $5.00 of the original
});
```

### Expanding Related Objects

Responses reference related objects by ID. Use the **`expand`** parameter to inline them and save round-trips.

```bash
curl -G https://api.stripe.com/v1/payment_intents/pi_123 \
  -u "sk_test_...:" \
  -d "expand[]=customer" \
  -d "expand[]=latest_charge"
```

### Pagination

List endpoints are cursor-paginated with `limit` (max 100), `starting_after`, and `ending_before`. SDKs offer **auto-pagination** so you can iterate without managing cursors.

```python
for customer in stripe.Customer.list(limit=100).auto_paging_iter():
    print(customer.id)
```

### Searching

The **Search API** supports query-language filters across many resources:

```js
const result = await stripe.customers.search({
  query: "email:'jenny.rosen@example.com' AND metadata['internal_user_id']:'42'",
});
```

### Errors

Errors return an HTTP status plus a structured body. Handle `card_error` (decline), `invalid_request_error` (your bug), `rate_limit_error`, and `api_error`.

```json
{
  "error": {
    "type": "card_error",
    "code": "card_declined",
    "decline_code": "insufficient_funds",
    "message": "Your card has insufficient funds."
  }
}
```

### Key Takeaways

- Stripe follows uniform **REST conventions**; amounts are in the **smallest currency unit**.
- Use **`Idempotency-Key`** on POSTs and **`metadata`** to link Stripe objects to your data.
- **Customers** enable reuse and subscriptions; **PaymentMethods** are collected client-side and attached server-side.
- Prefer **PaymentIntents** over the legacy direct **Charge** creation because charges alone don't handle SCA.
- Use **`expand`** to inline related objects, **auto-pagination** to iterate lists, and the **Search API** for queries.
- Always handle the **structured error object**, especially `card_error` declines.
