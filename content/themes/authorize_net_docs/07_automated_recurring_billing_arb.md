# Authorize.net
## 7. Automated Recurring Billing (ARB)

**Automated Recurring Billing (ARB)** lets the gateway charge a customer on a schedule — subscriptions, memberships, and installment plans — **without** you submitting each payment. You define the schedule once; Authorize.Net generates the individual transactions automatically. This chapter covers creating, updating, canceling, and monitoring subscriptions.

### How ARB Differs from Normal Charges

| Aspect | createTransactionRequest | ARB subscription |
|--------|--------------------------|------------------|
| Who triggers each charge | Your code, per payment | The gateway, on schedule |
| Immediate authorization | Yes | **No** — generated in batch |
| Result reporting | Inline API response | Email + **webhooks** (Chapter 8) |
| Object | `transactionRequest` | `ARBCreateSubscriptionRequest` |

ARB transactions are generated in the gateway's nightly batch (around **2 a.m. Pacific**), so you do **not** get an immediate approve/decline at creation time for each cycle. You learn the outcome of each cycle through email notifications and webhooks. The **creation** call itself only validates the subscription setup.

### Creating a Subscription

You can fund a subscription with a raw card, an Accept.js **nonce**, or — best practice — an existing **CIM profile**. Here is the canonical example using a card (replace `payment` with `opaqueData` or a profile reference in production):

```bash
curl -s https://apitest.authorize.net/xml/v1/request.api \
  -H "Content-Type: application/json" \
  -d '{
  "ARBCreateSubscriptionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "refId": "sub-ref-001",
    "subscription": {
      "name": "Monthly Pro Plan",
      "paymentSchedule": {
        "interval": { "length": "1", "unit": "months" },
        "startDate": "2026-06-01",
        "totalOccurrences": "12",
        "trialOccurrences": "1"
      },
      "amount": "29.99",
      "trialAmount": "0.00",
      "payment": {
        "creditCard": {
          "cardNumber": "4111111111111111",
          "expirationDate": "2037-12"
        }
      },
      "billTo": { "firstName": "Ada", "lastName": "Lovelace" }
    }
  }
}'
```

Response:

```json
{
  "subscriptionId": "9876543",
  "profile": {
    "customerProfileId": "1812345678",
    "customerPaymentProfileId": "1698765432"
  },
  "messages": { "resultCode": "Ok", "message": [ { "code": "I00001", "text": "Successful." } ] }
}
```

Creating a subscription automatically creates a backing **CIM profile** — note the `profile` block in the response.

### The Payment Schedule Explained

| Field | Meaning |
|-------|---------|
| `interval.length` | Number of units between charges. |
| `interval.unit` | **`days`** or **`months`**. |
| `startDate` | First charge date (`YYYY-MM-DD`), today or future. |
| `totalOccurrences` | Total charges. Use **`9999`** for "until canceled" (no end). |
| `trialOccurrences` | Number of leading cycles billed at `trialAmount`. |
| `amount` | Regular per-cycle amount. |
| `trialAmount` | Amount during trial cycles (often `0.00`). |

**Interval constraints:** for `unit = days`, length is 7–365; for `unit = months`, length is 1–12. The interval cannot be changed after creation.

### Funding a Subscription from a CIM Profile (Recommended)

```json
{
  "ARBCreateSubscriptionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "subscription": {
      "name": "Monthly Pro Plan",
      "paymentSchedule": {
        "interval": { "length": "1", "unit": "months" },
        "startDate": "2026-06-01",
        "totalOccurrences": "9999"
      },
      "amount": "29.99",
      "profile": {
        "customerProfileId": "1812345678",
        "customerPaymentProfileId": "1698765432"
      }
    }
  }
}
```

This keeps card data fully vaulted and lets the customer update their card in one place.

### Updating a Subscription

`ARBUpdateSubscriptionRequest` mirrors the create request but **requires the `subscriptionId`**. You can change the amount, the card, or the billing address — but **not** the interval. Only include the fields you want to change:

```json
{
  "ARBUpdateSubscriptionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "subscriptionId": "9876543",
    "subscription": {
      "amount": "34.99",
      "payment": { "creditCard": {
        "cardNumber": "4007000000027",
        "expirationDate": "2038-01"
      } }
    }
  }
}
```

### Canceling a Subscription

```json
{
  "ARBCancelSubscriptionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "subscriptionId": "9876543"
  }
}
```

A canceled subscription stops future charges; already-settled charges are unaffected.

### Monitoring Subscriptions

| Request | Purpose |
|---------|---------|
| `ARBGetSubscriptionStatusRequest` | Returns status: `active`, `expired`, `suspended`, `canceled`, `terminated`. |
| `ARBGetSubscriptionRequest` | Full subscription detail including schedule and masked card. |
| `ARBGetSubscriptionListRequest` | List subscriptions (filter by active/expired/etc., with sorting/paging). |

```json
{
  "ARBGetSubscriptionStatusRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "subscriptionId": "9876543"
  }
}
```

### Subscription Status Lifecycle

| Status | Meaning |
|--------|---------|
| **active** | Billing on schedule. |
| **suspended** | A charge failed; gateway pauses and retries per settings. |
| **expired** | Reached `totalOccurrences`. |
| **canceled** | Canceled by API or merchant. |
| **terminated** | Ended by the gateway (e.g. too many failures). |

### Handling Failed Cycles

Because cycle outcomes are asynchronous, subscribe to the recurring-billing **webhook events** (Chapter 8) such as `net.authorize.customer.subscription.suspended` and the per-payment fraud/decline events, plus monitor the daily ARB email. Update the card via `ARBUpdateSubscriptionRequest` or by updating the underlying CIM payment profile to recover a suspended subscription.

### Key Takeaways

- **ARB** charges customers automatically on a schedule; the **gateway** generates each cycle in its nightly batch, not your code.
- Create with **`ARBCreateSubscriptionRequest`**; the schedule's `interval` is fixed at creation and cannot change.
- Use **`9999`** for `totalOccurrences` to bill until canceled; use **`trialOccurrences`/`trialAmount`** for trials.
- Prefer funding from a **CIM profile** so card data stays vaulted and updatable.
- Cycle outcomes are **asynchronous** — rely on **webhooks** and status queries (`ARBGetSubscriptionStatusRequest`) to detect and recover failures.
