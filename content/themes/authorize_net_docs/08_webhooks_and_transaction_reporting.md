# Authorize.net
## 8. Webhooks and Transaction Reporting

Some things happen **outside** an API request/response cycle: a scheduled ARB payment settles, a held transaction is approved, a customer profile is created. **Webhooks** push these events to your server in real time. **Transaction reporting** APIs let you pull historical and settlement data on demand. Together they keep your system in sync with the gateway.

### Webhooks: the One REST API

Webhook management is Authorize.Net's only genuinely **RESTful** surface, authenticated with **HTTP Basic Auth** using your **API Login ID** (username) and **Transaction Key** (password):

```
Sandbox    : https://apitest.authorize.net/rest/v1/webhooks
Production : https://api.authorize.net/rest/v1/webhooks
```

### Discovering Available Event Types

```bash
curl -s https://apitest.authorize.net/rest/v1/eventtypes \
  -u "YOUR_API_LOGIN_ID:YOUR_TRANSACTION_KEY"
```

### Key Event Types

| Event | Fires when |
|-------|-----------|
| `net.authorize.payment.authcapture.created` | An auth-capture transaction is created. |
| `net.authorize.payment.authorization.created` | An authOnly is created. |
| `net.authorize.payment.capture.created` | A prior-auth capture occurs. |
| `net.authorize.payment.refund.created` | A refund is issued. |
| `net.authorize.payment.void.created` | A transaction is voided. |
| `net.authorize.payment.fraud.held` | A transaction is held by Fraud Detection Suite. |
| `net.authorize.payment.fraud.approved` | A held transaction is approved. |
| `net.authorize.payment.fraud.declined` | A held transaction is declined. |
| `net.authorize.customer.subscription.created` | An ARB subscription is created. |
| `net.authorize.customer.subscription.updated` | A subscription is updated. |
| `net.authorize.customer.subscription.suspended` | A subscription is suspended (failed charge). |
| `net.authorize.customer.subscription.terminated` | A subscription is terminated. |
| `net.authorize.customer.subscription.cancelled` | A subscription is canceled. |
| `net.authorize.customer.subscription.expiring` | A subscription is nearing its last cycle. |
| `net.authorize.customer.created` / `.updated` / `.deleted` | CIM profile lifecycle. |
| `net.authorize.customer.paymentProfile.created` | A payment profile is added. |

### Registering a Webhook

```bash
curl -s -X POST https://apitest.authorize.net/rest/v1/webhooks \
  -u "YOUR_API_LOGIN_ID:YOUR_TRANSACTION_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Order events",
    "url": "https://you.example.com/webhooks/authnet",
    "eventTypes": [
      "net.authorize.payment.authcapture.created",
      "net.authorize.payment.refund.created",
      "net.authorize.customer.subscription.suspended"
    ],
    "status": "active"
  }'
```

The response returns a `webhookId` and the active subscription. Use `GET /rest/v1/webhooks/{webhookId}`, `PUT` to update, and `DELETE` to remove.

### Sample Notification Payload

Authorize.Net POSTs JSON to your URL:

```json
{
  "notificationId": "9b6e1e6b-1234-4f3a-9abc-0123456789ab",
  "eventType": "net.authorize.payment.authcapture.created",
  "eventDate": "2026-05-29T18:22:05.123Z",
  "webhookId": "f1a2b3c4-5678-90ab-cdef-1234567890ab",
  "payload": {
    "responseCode": 1,
    "authCode": "UGEXC4",
    "avsResponse": "Y",
    "authAmount": 49.99,
    "entityName": "transaction",
    "id": "60123456789"
  }
}
```

The `payload.id` is the **transId** — use it to pull full details via reporting (below).

### Verifying the Signature (Critical)

Every webhook carries an **`X-ANET-Signature`** header containing an **HMAC-SHA512** of the **raw request body**, keyed with your **Signature Key**. Always verify before trusting the payload. Node.js example:

```javascript
const crypto = require("crypto");

function verifyWebhook(rawBody, signatureHeader, signatureKey) {
  // Header format: "sha512=ABCDEF..."
  const provided = signatureHeader.split("=")[1].toUpperCase();
  const computed = crypto
    .createHmac("sha512", signatureKey)
    .update(rawBody, "utf8")
    .digest("hex")
    .toUpperCase();
  return crypto.timingSafeEqual(
    Buffer.from(provided), Buffer.from(computed)
  );
}
```

Compute the HMAC over the **exact raw bytes** of the body — parse only after verifying. Respond with **HTTP 200** quickly; do heavy work asynchronously, or the gateway will retry and may disable a consistently failing endpoint.

### Transaction Reporting APIs

Reporting requests use the standard transactional endpoint (`/xml/v1/request.api`) with reporting root objects.

| Request | Returns |
|---------|---------|
| `getSettledBatchListRequest` | Settlement batches in a date range. |
| `getTransactionListRequest` | Transactions within a settled batch. |
| `getUnsettledTransactionListRequest` | Transactions not yet settled. |
| `getTransactionDetailsRequest` | Full detail for one `transId`. |
| `getTransactionListForCustomerRequest` | All transactions for a CIM customer/payment profile. |

#### Looking Up One Transaction

```json
{
  "getTransactionDetailsRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "transId": "60123456789"
  }
}
```

#### Listing a Settlement Batch

```json
{
  "getTransactionListRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "batchId": "12345678",
    "sorting": { "orderBy": "submitTimeUTC", "orderDescending": true },
    "paging": { "limit": "100", "offset": "1" }
  }
}
```

`getTransactionList`, `getUnsettledTransactionList`, and `getTransactionDetails` also return the **customer profile and payment profile IDs** used in the transaction, making reconciliation against CIM straightforward.

#### Reconciling Settlement Batches

```json
{
  "getSettledBatchListRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "includeStatistics": "true",
    "firstSettlementDate": "2026-05-01T00:00:00Z",
    "lastSettlementDate": "2026-05-29T23:59:59Z"
  }
}
```

### Webhooks vs. Reporting: Use Both

| Need | Tool |
|------|------|
| React in real time to an event | **Webhook** |
| Pull authoritative history / reconcile finances | **Reporting API** |
| Detect a missed webhook | Reconcile with reporting on a schedule |

Webhooks can be missed (network blips); reporting is the source of truth. A robust system uses webhooks for responsiveness and a periodic reporting sweep for correctness.

### Key Takeaways

- **Webhooks** are the only **REST** API; register them with Basic Auth (Login ID + Transaction Key) and pick specific `eventTypes`.
- Always **verify** the `X-ANET-Signature` **HMAC-SHA512** over the raw body using your **Signature Key**, then respond **200** fast.
- Event payloads carry the **`transId`** (`payload.id`); fetch details via reporting.
- **Reporting APIs** (`getTransactionDetailsRequest`, `getTransactionListRequest`, `getSettledBatchListRequest`, etc.) provide authoritative, queryable history.
- Use **both**: webhooks for real-time reactions, reporting for reconciliation and missed-event recovery.
