# Braintree
## 8. Webhooks & Disputes

Many important events in Braintree happen **asynchronously** and outside any request your customer makes: a recurring charge settles overnight, a disbursement lands, or a customer files a chargeback. **Webhooks** are signed, server-to-server notifications that tell your application when these events occur. This chapter covers configuring, verifying, and parsing webhooks, the key notification kinds, and how to manage **disputes**.

### Why Webhooks Are Required

Some flows have **no synchronous response** to your code:

- **Subscription charges** run on Braintree's scheduler.
- **Settlement and disbursement** complete asynchronously.
- **Disputes / chargebacks** are initiated by the cardholder's bank, days or weeks later.

Without webhooks, your system would never learn about these events. Webhooks are how Braintree pushes them to you.

### Configuring a Webhook Endpoint

1. In the **Control Panel**, go to **Settings → Webhooks**.
2. Add a **destination URL** (must be **HTTPS** and publicly reachable).
3. Select the **notification kinds** you want to receive.
4. Braintree sends a **`check`** notification you can use to verify connectivity.

> For local development, expose your server with a tunneling tool and register that HTTPS URL, or use the Control Panel's "Check URL" button.

### How a Webhook Arrives

Braintree POSTs two form-encoded fields to your endpoint:

| Field | Meaning |
|-------|---------|
| `bt_signature` | A cryptographic signature over the payload. |
| `bt_payload` | A Base64-encoded, signed payload. |

You **must verify the signature** before trusting the data. The SDK's `webhookNotification.parse` does this automatically and **raises / returns an error if the signature is invalid**, protecting you from spoofed requests.

### Parsing and Verifying (Node.js)

```javascript
app.post("/webhooks/braintree", express.urlencoded({ extended: false }), async (req, res) => {
  try {
    const notification = await gateway.webhookNotification.parse(
      req.body.bt_signature,
      req.body.bt_payload
    );

    console.log("Kind:", notification.kind);
    console.log("Timestamp:", notification.timestamp);

    switch (notification.kind) {
      case "subscription_charged_successfully":
        handleSubscriptionPaid(notification.subscription);
        break;
      case "subscription_charged_unsuccessfully":
        handleSubscriptionFailed(notification.subscription);
        break;
      case "dispute_opened":
        handleDisputeOpened(notification.dispute);
        break;
      default:
        // log and ignore kinds you don't handle
        break;
    }

    res.sendStatus(200);
  } catch (err) {
    // Invalid signature or malformed payload
    res.sendStatus(403);
  }
});
```

### Parsing and Verifying (Ruby)

```ruby
post "/webhooks/braintree" do
  notification = Braintree::WebhookNotification.parse(
    params[:bt_signature],
    params[:bt_payload]
  )

  case notification.kind
  when Braintree::WebhookNotification::Kind::SubscriptionChargedSuccessfully
    handle_paid(notification.subscription)
  when Braintree::WebhookNotification::Kind::DisputeOpened
    handle_dispute(notification.dispute)
  end

  status 200
rescue Braintree::InvalidSignature
  status 403
end
```

### Common Notification Kinds

Braintree defines **40+** notification kinds. The most commonly handled ones:

| Kind | Category | Meaning |
|------|----------|---------|
| `check` | System | Test/verification ping. |
| `subscription_charged_successfully` | Subscription | Recurring charge settled. |
| `subscription_charged_unsuccessfully` | Subscription | Recurring charge failed. |
| `subscription_went_past_due` | Subscription | Entered `PastDue`. |
| `subscription_canceled` | Subscription | Subscription canceled. |
| `transaction_settled` | Transaction | A transaction settled. |
| `transaction_settlement_declined` | Transaction | Settlement declined. |
| `dispute_opened` | Dispute | Cardholder opened a dispute/chargeback. |
| `dispute_won` | Dispute | You won the dispute. |
| `dispute_lost` | Dispute | You lost the dispute. |
| `disbursement` | Funds | Funds disbursed to your bank. |
| `disbursement_exception` | Funds | A disbursement problem occurred. |

### Every Notification Has

- A **`kind`** (the event type).
- A **`timestamp`**.
- A **subject object** specific to the kind (`subscription`, `transaction`, `dispute`, `disbursement`, etc.).

### Understanding Disputes

A **dispute** (chargeback, retrieval, or pre-arbitration) occurs when a cardholder challenges a charge through their bank. Braintree notifies you via `dispute_opened` and you typically have a deadline to respond with evidence.

| Dispute status | Meaning |
|----------------|---------|
| `Open` | Awaiting your evidence/response. |
| `Won` | Resolved in your favor. |
| `Lost` | Resolved against you; funds returned to cardholder. |
| `Accepted` | You chose not to contest. |
| `Expired` | The response window closed. |

### Responding to a Dispute via the API

```javascript
// Add text evidence
await gateway.dispute.addTextEvidence("the_dispute_id", "Tracking #1Z999 delivered 2026-05-20");

// Add a file (e.g. signed receipt) — upload first, then attach
const upload = await gateway.documentUpload.create({
  kind: "evidence_document",
  file: fs.createReadStream("./receipt.pdf"),
});
await gateway.dispute.addFileEvidence("the_dispute_id", upload.documentUpload.id);

// Submit your evidence for review
await gateway.dispute.finalize("the_dispute_id");

// Or accept the dispute (decline to contest)
await gateway.dispute.accept("the_dispute_id");
```

### Automating Dispute Management

Combine webhooks with the dispute API:

1. Receive `dispute_opened`.
2. Look up the related transaction and gather evidence (receipts, tracking, terms accepted).
3. Submit evidence with `addTextEvidence` / `addFileEvidence`, then `finalize`.
4. React to `dispute_won` / `dispute_lost` to update your records.

### Webhook Best Practices

- **Always verify** via `webhookNotification.parse`; reject (403) on signature failure.
- **Respond 200 quickly**; do heavy work asynchronously so Braintree doesn't time out and retry.
- **Be idempotent** — Braintree may resend a notification; deduplicate on the subject ID + kind.
- **Handle unknown kinds gracefully** (log and ignore) so new event types don't crash your endpoint.
- Use **HTTPS** and keep the endpoint reachable.

### Key Takeaways

- **Webhooks** deliver asynchronous events (subscription charges, settlements, disbursements, **disputes**) that have no synchronous response.
- Braintree POSTs **`bt_signature`** and **`bt_payload`**; always call `webhookNotification.parse` which **verifies the signature** and rejects spoofed requests.
- Every notification has a **`kind`**, **`timestamp`**, and a kind-specific subject object.
- **Disputes** flow through `Open → Won/Lost/Accepted/Expired`; respond via `addTextEvidence`, `addFileEvidence`, and `finalize`, or `accept` to concede.
- Make handlers **idempotent**, respond **200 fast**, tolerate **unknown kinds**, and serve over **HTTPS**.
