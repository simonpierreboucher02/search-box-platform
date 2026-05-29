# Paddle
## 7. Customers, Addresses & Business Entities

Behind every transaction and subscription is a **customer**. Paddle models the people and companies who buy from you with three related entities: **customers**, **addresses**, and **businesses**. Together they hold the identity, billing location, and (for B2B) the legal company details that Paddle needs to charge correctly and stay tax-compliant.

### The Entity Hierarchy

```text
Customer (ctm_)        — the person or account (identified by email)
 ├── Address (add_)    — billing address(es), a subentity of the customer
 └── Business (biz_)   — company/legal entity details for B2B billing
```

A customer can have **many addresses** (e.g. a company billing different offices) and **many businesses**. A customer does **not** need a business to buy — businesses are only required for B2B billing with company details and tax IDs.

### Customers

A **customer** (`ctm_`) is keyed on a unique **email address**. Paddle creates customers automatically during checkout, or you can create them via the API ahead of time.

```bash
curl https://sandbox-api.paddle.com/customers \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ada@example.com",
    "name": "Ada Lovelace",
    "locale": "en",
    "custom_data": { "app_user_id": "usr_98765" }
  }'
```

The email must be **unique** across your account. Attempting to create a duplicate returns a conflict error that includes the existing customer's ID — handle this when migrating users.

#### Reading and Updating a Customer

```bash
# Get a customer with their addresses and businesses
curl "https://sandbox-api.paddle.com/customers/ctm_01h...?include=addresses,businesses" \
  -H "Authorization: Bearer $PADDLE_API_KEY"

# Update a customer's name
curl -X PATCH https://sandbox-api.paddle.com/customers/ctm_01h... \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "name": "Ada Byron" }'
```

Customers are **archived, not deleted** (set `status: "archived"`), preserving their transaction history.

### Addresses

An **address** (`add_`) holds a customer's billing location and is a **subentity of a customer**, so it is created under the customer's path. The `country_code` is the most important field: it drives **tax calculation** and currency.

```bash
curl https://sandbox-api.paddle.com/customers/ctm_01h.../addresses \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "country_code": "GB",
    "first_line": "10 Downing Street",
    "city": "London",
    "postal_code": "SW1A 2AA",
    "region": "England"
  }'
```

| Field          | Required | Notes                                      |
|----------------|----------|--------------------------------------------|
| `country_code` | Yes      | ISO 3166-1 alpha-2; drives tax & currency. |
| `postal_code`  | Often    | Required for many countries (e.g. US, GB). |
| `first_line`   | No       | Street address.                            |
| `city`         | No       | City/town.                                 |
| `region`       | No       | State/province.                            |

List a customer's addresses:

```bash
curl https://sandbox-api.paddle.com/customers/ctm_01h.../addresses \
  -H "Authorization: Bearer $PADDLE_API_KEY"
```

### Businesses

A **business** (`biz_`) holds company information for **B2B sales**: the company name, contacts, and crucially the **tax/VAT identifier**. Like addresses, businesses are subentities of a customer.

```bash
curl https://sandbox-api.paddle.com/customers/ctm_01h.../businesses \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Analytical Engines Ltd",
    "company_number": "12345678",
    "tax_identifier": "GB123456789",
    "contacts": [
      { "name": "Ada Lovelace", "email": "ada@example.com" }
    ]
  }'
```

The `tax_identifier` (VAT/GST number) is what enables **B2B reverse charge**: when a VAT-registered business buys cross-border and supplies a valid VAT ID, Paddle does not charge VAT at checkout, and the buyer accounts for it themselves. (See file 09 on tax for the full mechanics.)

### Custom Data: Linking Paddle to Your System

Customers, addresses, and businesses all support a `custom_data` object — an arbitrary key/value map. Use it to store **your own identifiers** so you can map a Paddle customer back to your application's user without a lookup table.

```jsonc
"custom_data": {
  "app_user_id": "usr_98765",
  "signup_source": "marketing-site",
  "account_tier": "team"
}
```

`custom_data` set on the customer flows through to related transactions, making it easy to reconcile webhooks against your own records.

### Customer Auth Tokens (Saved Payment Methods)

To let a returning customer check out with their **saved payment methods**, generate a short-lived **customer auth token** server-side and pass it to `Paddle.Checkout.open()` (see file 04):

```bash
curl -X POST https://sandbox-api.paddle.com/customers/ctm_01h.../auth-token \
  -H "Authorization: Bearer $PADDLE_API_KEY"
```

The response contains a `customer_auth_token` you hand to the frontend. Never expose your API key to do this — always mint the token on the server.

### The Customer Portal

Paddle provides a hosted **customer portal** where customers can view invoices, update payment methods, and manage subscriptions. You can generate authenticated portal session links via the API so customers land in their own account without a separate login system on your side.

### Practical: Find-or-Create on Signup

A common pattern when a user signs up in your app is to find-or-create the Paddle customer:

```js
async function findOrCreateCustomer(email, appUserId) {
  // Try to find by email
  const res = await fetch(
    `https://api.paddle.com/customers?email=${encodeURIComponent(email)}`,
    { headers: { Authorization: `Bearer ${process.env.PADDLE_API_KEY}` } }
  );
  const { data } = await res.json();
  if (data.length) return data[0];

  // Otherwise create
  const created = await fetch("https://api.paddle.com/customers", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PADDLE_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, custom_data: { app_user_id: appUserId } })
  });
  return (await created.json()).data;
}
```

### Key Takeaways

- A **customer** (`ctm_`) is keyed on a **unique email**; addresses (`add_`) and businesses (`biz_`) are **subentities** of it.
- **`country_code` on the address drives tax and currency** — it is the most important billing field.
- A **business** (`biz_`) with a valid `tax_identifier` enables **B2B reverse charge** on cross-border sales.
- Use `custom_data` to store your own user IDs and reconcile Paddle data with your system.
- Generate **customer auth tokens** server-side to offer saved payment methods at checkout.
- **Archive** customers rather than deleting them; use find-or-create to avoid duplicate-email conflicts.
