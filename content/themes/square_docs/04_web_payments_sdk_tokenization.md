# Square
## 4. Web Payments SDK and Card Tokenization

The **Web Payments SDK** is a JavaScript browser client that renders secure payment inputs and converts card data into a one-time **payment token** (historically called a **nonce**). Because the card details are entered into Square-hosted iframe fields and never touch your server, tokenization dramatically reduces your **PCI** scope while giving you full control over the look and feel of the form.

### How Tokenization Works

1. Your page loads the Web Payments SDK script.
2. You initialize `payments(appId, locationId)` and attach a **Card** (or Apple Pay, Google Pay, ACH, etc.) to a DOM element.
3. The buyer types their card number into Square's secure iframe fields.
4. On submit you call `card.tokenize()`, which returns a **TokenResult** containing a single-use **token**.
5. Your front end POSTs the token to your server, which calls **CreatePayment** (Chapter 3).

The raw PAN, CVV, and expiry never reach your code.

### Loading the SDK

Use the production or sandbox script URL to match your environment:

```html
<!-- Sandbox -->
<script src="https://sandbox.web.squarecdn.com/v1/square.js"></script>

<!-- Production -->
<!-- <script src="https://web.squarecdn.com/v1/square.js"></script> -->

<div id="card-container"></div>
<button id="pay-button">Pay $12.50</button>
```

### Initializing Payments and the Card

```js
async function initSquare() {
  if (!window.Square) throw new Error("Square.js failed to load");

  const payments = window.Square.payments(
    "SANDBOX_APPLICATION_ID",
    "LOCATION_ID"
  );

  const card = await payments.card();
  await card.attach("#card-container");
  return card;
}
```

`payments()` takes your **Application ID** (public) and a **Location ID**. `card.attach()` mounts the secure card form into your container.

### Tokenizing on Submit

```js
async function handlePayment(card) {
  const result = await card.tokenize();

  if (result.status === "OK") {
    const token = result.token; // single-use payment token
    await fetch("/api/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId: token }),
    });
  } else {
    // result.errors is an array of { field, message, type }
    console.error("Tokenization failed:", result.errors);
  }
}

const card = await initSquare();
document
  .getElementById("pay-button")
  .addEventListener("click", () => handlePayment(card));
```

### The TokenResult Object

`tokenize()` resolves to a **TokenResult** describing the outcome:

| Field | Description |
|-------|-------------|
| `status` | `"OK"`, `"INVALID"`, `"ABORT"`, or `"UNKNOWN"` |
| `token` | The single-use payment token (present when `status === "OK"`) |
| `details` | A **TokenDetails** object with non-sensitive card metadata (brand, last 4, expiry) |
| `errors` | Array of validation errors when tokenization fails |

The token is **single-use and short-lived**. If CreatePayment fails (for example, a decline), the buyer must re-enter the card and you must tokenize again.

### Buyer Verification (SCA / 3DS)

For **Strong Customer Authentication** (required in many regions and by some risk rules), pass a `verificationDetails` object so the SDK can run a challenge during tokenization and embed a **verification token**:

```js
const verificationDetails = {
  amount: "12.50",
  currencyCode: "USD",
  intent: "CHARGE",
  billingContact: {
    givenName: "Ada",
    familyName: "Lovelace",
    email: "ada@example.com",
  },
};

const verifyResult = await payments.verifyBuyer(token, verificationDetails);
// Send both token and verifyResult.token to your server
```

When buyer verification is required, the SDK completes the authentication and returns a token with the buyer's identity verified.

### Digital Wallets

The same `payments` instance creates other payment methods. Apple Pay and Google Pay also produce a payment token consumed by CreatePayment exactly like a card token:

```js
const paymentRequest = payments.paymentRequest({
  countryCode: "US",
  currencyCode: "USD",
  total: { amount: "12.50", label: "Total" },
});

const googlePay = await payments.googlePay(paymentRequest);
await googlePay.attach("#google-pay-button");

const result = await googlePay.tokenize();
```

### Storing a Card via the SDK

To save a card for later, set `intent: "STORE"` (amount `"0"`) in `verifyBuyer`, tokenize, then pass the resulting token to the **Cards API** server-side (Chapter 6). This produces a reusable **card-on-file ID** instead of a one-time token.

### Styling and UX

`card.attach()` accepts a style object so the form matches your brand while staying inside Square's secure iframe:

```js
const card = await payments.card({
  style: {
    input: { fontSize: "16px" },
    ".input-container": { borderRadius: "8px" },
    ".message-text.is-error": { color: "#cc0000" },
  },
});
```

Always disable the pay button while `tokenize()` is in flight to prevent double submission, and re-enable it on error.

### Error Handling Checklist

- Check `result.status` before reading `result.token`.
- Render `result.errors[].message` to the buyer for `INVALID` results.
- Treat `UNKNOWN` as retryable; treat `ABORT` (buyer cancelled a wallet sheet) as a no-op.
- Never log the token to analytics or third parties.

### Key Takeaways

- The **Web Payments SDK** collects card data in Square-hosted iframes, so the PAN never touches your server — shrinking **PCI scope**.
- `card.tokenize()` returns a **TokenResult**; on `status === "OK"` you get a **single-use payment token** to send to CreatePayment.
- Tokens are short-lived and one-time — **re-tokenize** on any failure.
- Use `verifyBuyer()` for **SCA/3DS**; the SDK embeds a verification token automatically when required.
- The same `payments` instance powers **Apple Pay**, **Google Pay**, and **card-on-file** storage via `intent: "STORE"`.
