# Square
## 7. Subscriptions and Invoices

The **Subscriptions API** automates recurring billing, and the **Invoices API** sends itemized requests for payment. Subscriptions sit on top of several APIs you already know: they reference a **Catalog** subscription plan, generate **Orders**, charge a stored **Card** when available, and otherwise email a Square **Invoice** with a payment link.

### How Subscriptions Fit Together

A subscription ties these pieces into an automated billing loop:

| Building block | Role |
|----------------|------|
| **Catalog subscription plan** | Defines the product being billed |
| **Plan variation** | Defines cadence (monthly, yearly) and pricing |
| **Customer** | Who is billed (with optional `card_id` on file) |
| **Order** | Generated each billing cycle for the charge |
| **Invoice** | Emailed with a payment link when no card is on file |

### Step 1 — Define a Subscription Plan in the Catalog

A subscription plan is a `SUBSCRIPTION_PLAN` catalog object containing one or more `SUBSCRIPTION_PLAN_VARIATION` children that set cadence and price.

```bash
curl https://connect.squareup.com/v2/catalog/object \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "plan-001",
    "object": {
      "type": "SUBSCRIPTION_PLAN",
      "id": "#pro-plan",
      "subscription_plan_data": {
        "name": "Pro Plan",
        "subscription_plan_variations": [
          {
            "type": "SUBSCRIPTION_PLAN_VARIATION",
            "id": "#pro-monthly",
            "subscription_plan_variation_data": {
              "name": "Pro Monthly",
              "phases": [
                {
                  "cadence": "MONTHLY",
                  "pricing": {
                    "type": "STATIC",
                    "price_money": { "amount": 2500, "currency": "USD" }
                  }
                }
              ]
            }
          }
        ]
      }
    }
  }'
```

### Step 2 — Create the Subscription

```bash
curl https://connect.squareup.com/v2/subscriptions \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "sub-001",
    "location_id": "LOCATION_ID",
    "customer_id": "CUSTOMER_ID",
    "plan_variation_id": "PLAN_VARIATION_ID",
    "card_id": "ccof:STORED_CARD_ID",
    "start_date": "2026-06-01",
    "timezone": "America/New_York"
  }'
```

### How Billing Works

Subscriptions are **billed in advance**, starting on `start_date` and repeating on the **cadence** defined in the plan variation. At the start of each billing period:

- If the customer has a `card_id` on file, Square **charges the card automatically** using the plan's pricing.
- If there is no card on file, Square **emails an invoice** with a payment link.

Each invoice generated is appended to the subscription's `invoice_ids` array, newest first, so you can trace every billing cycle.

### Proration

Set `can_prorate: true` on the plan variation to allow **prorated (partial) charges**. When enabled, Square sends an invoice for a portion of the total based on the number of days until the next billing date — useful for mid-cycle upgrades or plan changes.

### Managing the Subscription Lifecycle

| Action | Endpoint | Effect |
|--------|----------|--------|
| Pause | `POST /v2/subscriptions/{id}/pause` | Temporarily stop billing |
| Resume | `POST /v2/subscriptions/{id}/resume` | Restart a paused subscription |
| Swap plan | `POST /v2/subscriptions/{id}/swap-plan` | Move to a different plan variation |
| Cancel | `POST /v2/subscriptions/{id}/cancel` | Stop at end of current period |

```bash
curl https://connect.squareup.com/v2/subscriptions/SUB_ID/cancel \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

Subscription states include `ACTIVE`, `PAUSED`, `DEACTIVATED`, and `CANCELED`. Listen for `subscription.updated` webhooks (Chapter 8) to react to state changes.

### Invoices Directly

You can also use the **Invoices API** outside of subscriptions for one-off billing. An invoice is built from an **Order**, then published to send it to the customer.

```bash
# 1) Create a draft invoice tied to an order and customer
curl https://connect.squareup.com/v2/invoices \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "inv-001",
    "invoice": {
      "location_id": "LOCATION_ID",
      "order_id": "ORDER_ID",
      "primary_recipient": { "customer_id": "CUSTOMER_ID" },
      "payment_requests": [
        {
          "request_type": "BALANCE",
          "due_date": "2026-06-15",
          "automatic_payment_source": "NONE"
        }
      ],
      "delivery_method": "EMAIL",
      "accepted_payment_methods": { "card": true, "bank_account": true }
    }
  }'
```

```bash
# 2) Publish to send it (version comes from the draft)
curl https://connect.squareup.com/v2/invoices/INVOICE_ID/publish \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{ "idempotency_key": "inv-pub-001", "version": 0 }'
```

### Invoice Payment Requests

The `payment_requests` array controls *how* an invoice is collected:

| `request_type` | Use case |
|----------------|----------|
| `BALANCE` | Charge the full remaining balance |
| `DEPOSIT` | Collect a partial upfront amount |
| `INSTALLMENT` | Split into scheduled payments |

Set `automatic_payment_source` to `CARD_ON_FILE` to auto-charge a stored card on the due date.

### Key Takeaways

- A subscription combines a **Catalog plan variation** (cadence + price), a **Customer**, generated **Orders**, and **Invoices**.
- Billing is **in advance** on the plan's cadence: card-on-file customers are **auto-charged**, others get an **emailed invoice with a payment link**.
- Every billing invoice is tracked in the subscription's `invoice_ids`; enable `can_prorate` for partial-period charges.
- Manage the lifecycle with **pause**, **resume**, **swap-plan**, and **cancel**, and react via `subscription.updated` webhooks.
- The **Invoices API** also works standalone: build from an **Order**, then **publish**; `payment_requests` control balance, deposit, or installment collection.
