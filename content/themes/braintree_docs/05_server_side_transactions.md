# Braintree
## 5. Server-Side Transactions (Sale & Submit for Settlement)

With a nonce in hand, your server creates a **transaction** — the actual movement of money. This chapter covers `transaction.sale`, the authorization-then-settlement lifecycle, voids and refunds, reading results, and handling errors and declines. All examples use the official server SDK.

### The Transaction Lifecycle

A card transaction moves through a series of **statuses**. Understanding them is essential to building correct flows.

| Status | Meaning |
|--------|---------|
| `authorized` | Funds reserved on the card but **not yet captured**. |
| `submitted_for_settlement` | Capture requested; awaiting the nightly batch. |
| `settling` / `settled` | Funds captured; money on its way / completed. |
| `voided` | An authorized (un-settled) transaction was cancelled. |
| `settlement_declined` | The processor declined at settlement time. |
| `processor_declined` | The issuing bank declined the authorization. |
| `gateway_rejected` | Braintree's risk rules (AVS/CVV/fraud) blocked it. |

```
sale (auth only) -> authorized -> [void] -> voided
sale (auth only) -> authorized -> submitForSettlement -> submitted_for_settlement -> settled -> [refund]
sale (submitForSettlement:true) -> submitted_for_settlement -> settled -> [refund]
```

### Authorize and Settle in One Step

The simplest charge authorizes and submits for settlement together by passing `options.submitForSettlement: true`.

**Node.js:**

```javascript
const result = await gateway.transaction.sale({
  amount: "29.99",
  paymentMethodNonce: nonceFromClient,
  options: { submitForSettlement: true },
});

if (result.success) {
  console.log("Transaction ID:", result.transaction.id);
  console.log("Status:", result.transaction.status); // submitted_for_settlement
} else if (result.transaction) {
  console.log("Declined:", result.transaction.status, result.transaction.processorResponseText);
} else {
  console.log("Validation errors:", result.errors.deepErrors());
}
```

**Ruby:**

```ruby
result = Braintree::Transaction.sale(
  amount: "29.99",
  payment_method_nonce: nonce_from_client,
  options: { submit_for_settlement: true }
)

if result.success?
  puts "Transaction ID: #{result.transaction.id}"
else
  puts result.message
end
```

### Authorize Now, Settle Later

For order flows where you charge only after shipping, **authorize first** (omit `submitForSettlement`), then submit for settlement when you fulfill.

```javascript
// 1. Authorize only
const auth = await gateway.transaction.sale({
  amount: "29.99",
  paymentMethodNonce: nonceFromClient,
});
// auth.transaction.status === "authorized"

// 2. Later, capture funds
const settle = await gateway.transaction.submitForSettlement(auth.transaction.id);
// settle.transaction.status === "submitted_for_settlement"
```

You can only submit a transaction for settlement when it is in the **`authorized`** status. You may optionally settle a **partial** amount:

```javascript
await gateway.transaction.submitForSettlement(transactionId, "20.00");
```

### Voiding a Transaction

A **void** cancels a transaction that has **not yet settled** (status `authorized` or `submitted_for_settlement`). Use it to release a hold or cancel an order before capture completes.

```javascript
const result = await gateway.transaction.void(transactionId);
// result.transaction.status === "voided"
```

### Refunding a Transaction

A **refund** returns money for a transaction that has already **settled**. To reverse an un-settled charge, **void** instead.

```javascript
// Full refund
const full = await gateway.transaction.refund(settledTransactionId);

// Partial refund
const partial = await gateway.transaction.refund(settledTransactionId, "10.00");
```

| Action | Use when status is | Effect |
|--------|--------------------|--------|
| `void` | `authorized` or `submitted_for_settlement` | Cancels before money moves |
| `refund` | `settled` | Returns money to the customer |

### Reading the Transaction Object

A successful result exposes a rich `transaction` object:

```javascript
const t = result.transaction;
t.id;                    // "abc123"
t.amount;                // "29.99"
t.status;                // "submitted_for_settlement"
t.creditCard.last4;      // "1111"
t.creditCard.cardType;   // "Visa"
t.processorResponseCode; // "1000"
t.processorResponseText; // "Approved"
t.currencyIsoCode;       // "USD"
```

### Optional Sale Parameters

`transaction.sale` accepts many useful options:

| Parameter | Purpose |
|-----------|---------|
| `orderId` | Your own order reference, searchable in the Control Panel. |
| `customer` | Inline customer details to attach. |
| `options.storeInVaultOnSuccess` | Vault the payment method if the sale succeeds. |
| `descriptor` | Custom statement descriptor (`name`, `phone`, `url`). |
| `lineItems` | Itemized line-item detail. |
| `merchantAccountId` | Choose a specific merchant account / currency. |

```javascript
const result = await gateway.transaction.sale({
  amount: "29.99",
  paymentMethodNonce: nonceFromClient,
  orderId: "ORDER-1042",
  descriptor: { name: "ACMECO*Widgets", url: "acme.example" },
  options: { submitForSettlement: true, storeInVaultOnSuccess: true },
});
```

### Handling Declines and Errors

There are three distinct failure shapes — handle each:

```javascript
const result = await gateway.transaction.sale({ /* ... */ });

if (result.success) {
  // approved
} else if (result.transaction) {
  // The charge reached the processor but was declined or rejected.
  switch (result.transaction.status) {
    case "processor_declined":
      // issuing bank said no -> result.transaction.processorResponseText
      break;
    case "gateway_rejected":
      // Braintree risk rules -> result.transaction.gatewayRejectionReason
      break;
    case "settlement_declined":
      break;
  }
} else {
  // Validation errors before any processing
  result.errors.deepErrors().forEach((e) => console.log(e.code, e.message));
}
```

### Searching Transactions

```javascript
const stream = gateway.transaction.search((search) => {
  search.orderId().is("ORDER-1042");
  search.status().is(braintree.Transaction.Status.Settled);
});
stream.on("data", (transaction) => console.log(transaction.id));
```

### Key Takeaways

- A **transaction** moves through statuses: `authorized` → `submitted_for_settlement` → `settled`, with branches to `voided` and various declines.
- Pass `options.submitForSettlement: true` to **authorize and capture together**, or omit it to **authorize now and settle later** with `submitForSettlement(id)`.
- Only **`authorized`** transactions can be submitted for settlement; partial settlement amounts are allowed.
- Use **`void`** for un-settled transactions and **`refund`** for settled ones.
- Handle three failure shapes: success, a declined `transaction` (processor/gateway/settlement), and pre-processing `validation errors`.
- Use `orderId`, `descriptor`, and `storeInVaultOnSuccess` to enrich and control transactions.
