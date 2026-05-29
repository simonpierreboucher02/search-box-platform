# Braintree
## 9. Security, Sandbox Testing & 3DS

This chapter brings together the security model that underpins Braintree, how to test thoroughly in the **sandbox**, and how to add **3-D Secure (3DS)** authentication to shift fraud liability and meet regulations such as **SCA** in Europe.

### The Security Model in Summary

Braintree's architecture is designed so your servers handle as little sensitive data as possible.

- **Card data goes directly to Braintree** from the browser (Drop-in / Hosted Fields), never through your server.
- Your server uses the **private key** only — it is never exposed to clients.
- **Nonces** are single-use and short-lived.
- The **client token** is signed and scoped, and safe to send to clients.

### PCI DSS Compliance

Because raw card data bypasses your servers, your **PCI DSS scope** is minimized — typically the lightweight **SAQ A** self-assessment questionnaire when using Drop-in or Hosted Fields.

| Integration | Typical PCI burden |
|-------------|--------------------|
| Drop-in UI | **SAQ A** (lowest) |
| Hosted Fields | **SAQ A** |
| Raw card data through your server | SAQ D (avoid) |

> Never collect raw card numbers into your own form fields. Use Hosted Fields or Drop-in so card data stays inside Braintree-controlled iframes.

### Secret Management

- Keep the **private key** in environment variables or a secrets manager — never in source control or client code.
- Use **separate credentials** for sandbox and production.
- Rotate keys if you suspect exposure (you can generate new API keys in the Control Panel).
- Restrict who can access production credentials; prefer a dedicated **API user** rather than a personal account, so suspending an individual doesn't break the integration.

### Fraud Tools

| Tool | Purpose |
|------|---------|
| **AVS** (Address Verification) | Compares billing address to the card issuer's records. |
| **CVV verification** | Confirms the card security code. |
| **Risk rules** | Decline or review transactions matching fraud patterns (`gateway_rejected`). |
| **3-D Secure** | Strong authentication that can shift liability. |

When a transaction is blocked by these rules its status is **`gateway_rejected`** with a `gatewayRejectionReason` (e.g. `avs`, `cvv`, `fraud`).

### What Is 3-D Secure (3DS)?

**3-D Secure 2** adds a cardholder authentication step (often a bank app prompt or one-time code). Its main benefits:

- **Liability shift:** When authentication succeeds, fraud-related chargeback liability typically moves from you to the card issuer.
- **Regulatory compliance:** Satisfies **Strong Customer Authentication (SCA)** under PSD2 in Europe.

A successful 3DS flow sets **`liabilityShifted: true`** on the payment payload/transaction.

### Adding 3DS (Client Side)

With Drop-in, enable the `threeDSecure` option and pass the amount; the SDK runs the challenge before returning the nonce.

```javascript
braintree.dropin.create({
  authorization: clientToken,
  container: "#dropin-container",
  threeDSecure: true,
}, (createErr, dropinInstance) => {
  document.querySelector("#submit-button").addEventListener("click", () => {
    dropinInstance.requestPaymentMethod({
      threeDSecure: { amount: "29.99" },
    }, (err, payload) => {
      if (err) return console.error(err);
      if (payload.liabilityShifted || payload.liabilityShiftPossible) {
        sendNonceToServer(payload.nonce);
      } else {
        // authentication failed/unavailable — decide whether to proceed
      }
    });
  });
});
```

The returned `payload.threeDSecureInfo` contains fields such as `liabilityShifted`, `liabilityShiftPossible`, and the `status`.

### Verifying 3DS on the Server

On the server, you can require that liability shifted before completing the sale:

```javascript
const result = await gateway.transaction.sale({
  amount: "29.99",
  paymentMethodNonce: nonceFromClient,
  options: {
    submitForSettlement: true,
    threeDSecure: { required: true },
  },
});
```

With `threeDSecure: { required: true }`, Braintree rejects the transaction if a successful 3DS authentication is not present.

### Sandbox Testing

The **sandbox** lets you run complete end-to-end tests without real money. Two things drive test outcomes:

- **Verification success** is determined by the **test card number** (used for Vault and recurring scenarios).
- **Transaction success** is determined by the **test amount** you charge.

#### Test Cards

| Card number | Brand | Behavior |
|-------------|-------|----------|
| `4111111111111111` | Visa | Valid |
| `5555555555554444` | Mastercard | Valid |
| `378282246310005` | American Express | Valid |
| `4000111111111115` | Visa | Processor declined on verification |

For test cards, use an **expiration month of `01`** and an **expiration year of the current year + 3**. Disable ad blockers when testing, as some block device-data collection and break 3DS.

#### Amount-Driven Transaction Outcomes

In sandbox, certain charge amounts trigger specific results:

| Amount | Result |
|--------|--------|
| `1000.00` and most values | Approved |
| `2000.00` | Processor declined |
| `2099.00` | Soft decline — **Cardholder Authentication Required** (simulates a 3DS soft decline, code `2099`) |
| `3000.00` | Processor network unavailable |

If you call `transaction.sale` **without** 3DS, an issuing bank may return a soft decline `2099 - Cardholder Authentication Required`; simulate it in sandbox by charging `2099`.

#### Test Nonces

For pure server-side tests, use fixed test nonces (no browser needed): `fake-valid-nonce`, `fake-valid-visa-nonce`, `fake-paypal-one-time-nonce`, `fake-processor-declined-visa-nonce`, and 3DS-specific nonces. These work **only in sandbox**.

### A Recommended Test Matrix

| Scenario | How to test |
|----------|-------------|
| Successful charge | Valid test card + normal amount |
| Processor decline | Amount `2000.00` |
| 3DS soft decline | Amount `2099.00` (no 3DS) |
| 3DS challenge + liability shift | 3DS test card + `threeDSecure` enabled |
| Vault verification failure | Declining verification test card |
| Webhook handling | Control Panel "Check URL" + sample notifications |

### Key Takeaways

- Braintree's model keeps **card data off your servers**, reducing PCI scope to **SAQ A** with Drop-in/Hosted Fields.
- Protect the **private key**, use **separate sandbox/production credentials**, and prefer a dedicated **API user**.
- Fraud tools (**AVS**, **CVV**, **risk rules**) can produce `gateway_rejected`; **3-D Secure** adds cardholder authentication.
- Successful **3DS** sets **`liabilityShifted: true`**, shifting chargeback liability and satisfying **SCA/PSD2**; enforce it server-side with `threeDSecure: { required: true }`.
- In **sandbox**, **card number drives verification** results and **amount drives transaction** results (e.g. `2000` declines, `2099` is a 3DS soft decline).
- Use **fixed test nonces** for server-only tests; they work only in sandbox.
