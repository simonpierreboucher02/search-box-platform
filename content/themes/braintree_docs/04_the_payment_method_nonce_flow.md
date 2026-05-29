# Braintree
## 4. The Payment Method Nonce Flow

The **payment method nonce** is the linchpin of every Braintree integration. It is the object that travels from the client to your server and represents the customer's payment details without exposing them. This chapter dissects what a nonce is, how it is created and consumed, its lifecycle and constraints, and how to handle it safely end to end.

### What Is a Nonce?

A **payment method nonce** is a **secure, single-use string** that references payment information held by Braintree. The customer's actual card number, PayPal account, or bank details stay with Braintree; your client receives only the nonce, and your server uses the nonce to act on the payment.

A nonce looks like an opaque token, for example:

```
tokencc_bf_q5jhfm_k7yznz_btb6cb_4hjpnf_xz9
```

The exact format is internal to Braintree — never parse or depend on it.

### Why Nonces Exist

- **PCI scope reduction:** Raw card data flows **directly from the browser to Braintree**, so it never touches your server.
- **Uniform interface:** A card, a PayPal account, Venmo, Apple Pay, and Google Pay all surface as the same kind of nonce, so your server code is identical regardless of payment type.
- **Defense in depth:** Because nonces are single-use and short-lived, a leaked nonce has very limited value to an attacker.

### Nonce Properties and Constraints

| Property | Detail |
|----------|--------|
| **Single-use** | A nonce can be consumed by **one** server operation (a transaction or a vault request). |
| **Expiration** | A nonce expires roughly **3 hours** after it is created if unused. |
| **Direction** | Always travels **client → your server → Braintree**. |
| **Not a token** | A nonce is **not** the permanent Vault token; vaulting a nonce returns a reusable token. |

### The Full Lifecycle

```
1. Client SDK collects payment data
        |
        v
2. Data sent DIRECTLY to Braintree (not your server)
        |
        v
3. Braintree returns a payment method NONCE to the client
        |
        v
4. Client POSTs the nonce to YOUR server
        |
        v
5. Server uses the nonce in ONE of:
     - transaction.sale (charge now)
     - paymentMethod.create / customer.create (vault for later)
        |
        v
6. Nonce is now consumed and cannot be reused
```

### Step 4: Receiving the Nonce on the Server

The client posts the nonce; your server reads it from the request body. **Validate and never trust amounts from the client** — set the amount server-side.

**Node.js / Express:**

```javascript
app.post("/checkout", async (req, res) => {
  const nonce = req.body.paymentMethodNonce;
  if (!nonce) {
    return res.status(400).json({ error: "Missing payment method nonce" });
  }

  // amount comes from YOUR records (cart total), never from the client
  const amount = lookupOrderTotal(req.session.orderId);

  const result = await gateway.transaction.sale({
    amount,
    paymentMethodNonce: nonce,
    options: { submitForSettlement: true },
  });

  if (result.success) {
    res.json({ transactionId: result.transaction.id });
  } else {
    res.status(402).json({ error: result.message });
  }
});
```

### Step 5a: Consuming the Nonce in a Transaction

The most common use is to pass the nonce to `transaction.sale` (covered in depth in chapter 05). One nonce → one transaction.

### Step 5b: Consuming the Nonce by Vaulting

Alternatively you can store the payment method for reuse. Vaulting exchanges the **one-time nonce** for a **permanent payment method token** (chapter 06).

**Node.js — vault a new payment method on an existing customer:**

```javascript
const result = await gateway.paymentMethod.create({
  customerId: "the_customer_id",
  paymentMethodNonce: nonce,
  options: { verifyCard: true },
});

if (result.success) {
  const token = result.paymentMethod.token; // permanent, reusable
}
```

### Special Nonces from the Vault

The reverse direction also exists. When you already have a vaulted payment method, the **client SDK** can generate a nonce **from a stored token** (`paymentMethodToken`) so a saved card can be reused. This is how "pay with saved card" works while still funneling through the nonce model.

### Test Nonces (Sandbox)

In the **sandbox**, Braintree provides **fixed string nonces** you can use directly in server code without a client at all — ideal for automated tests. Examples include:

| Test nonce | Represents |
|------------|-----------|
| `fake-valid-nonce` | A generic valid card |
| `fake-paypal-one-time-nonce` | A one-time PayPal payment |
| `fake-valid-visa-nonce` | A valid Visa card |
| `fake-processor-declined-visa-nonce` | A card that triggers a processor decline |

```javascript
// Sandbox-only: test the server path without a browser
const result = await gateway.transaction.sale({
  amount: "10.00",
  paymentMethodNonce: "fake-valid-nonce",
  options: { submitForSettlement: true },
});
```

> Test nonces work **only in sandbox**. They are rejected in production.

### Common Pitfalls

- **Reusing a nonce:** A second call with the same nonce fails — it is single-use.
- **Trusting client-supplied amounts:** Always compute the charge amount on the server.
- **Letting nonces sit:** Consume promptly; nonces expire in a few hours.
- **Logging nonces in plaintext:** While low-value, avoid logging payment identifiers unnecessarily.

### Key Takeaways

- A **payment method nonce** is a **single-use, short-lived** reference to payment data, created on the client and consumed on the server.
- It keeps raw card data off your server and provides a **uniform interface** across all payment types.
- A nonce is consumed by **exactly one** operation: a **transaction** or a **vault** request; reuse fails.
- Vaulting exchanges a nonce for a **permanent payment method token**; the client SDK can also create a nonce from a stored token.
- Use Braintree's **fixed test nonces** (e.g. `fake-valid-nonce`) to test server logic in sandbox without a browser.
- Never trust client-sent amounts — always set the charge amount **server-side**.
