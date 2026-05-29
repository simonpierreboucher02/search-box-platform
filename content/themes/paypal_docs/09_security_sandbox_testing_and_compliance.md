# PayPal
## 9. Security, Sandbox Testing, and Compliance

A payments integration must be **secure**, **thoroughly tested**, and
**compliant**. This chapter covers credential hygiene, the sandbox environment,
test cards, negative (error) testing, PCI scope, and regulatory considerations
like SCA and AVS/CVV.

### Credential Security

| Rule | Why |
|------|-----|
| Keep the **client secret** server-side only | A leaked secret lets attackers mint tokens as you |
| Store secrets in env vars / a secret manager | Never commit to source control |
| Use **separate** sandbox and live credentials | Prevents accidental real charges in tests |
| Rotate secrets if exposed | Dashboard supports generating new secrets |
| Restrict app features to what you use | Minimizes blast radius (least privilege) |

The **client ID** is public (it appears in the JS SDK URL); the **secret** is
not. Never embed the secret in front-end code, mobile binaries, or public repos.

### The Sandbox Environment

The sandbox mirrors production with fake money. Use it for all development.

- Base URL: `https://api-m.sandbox.paypal.com`
- Buyer login during checkout: `https://www.sandbox.paypal.com`
- Sandbox **business** and **personal** accounts are created in the dashboard.

Switching to production means swapping the base URL **and** the credentials —
sandbox tokens are rejected by live endpoints (`401 invalid_client`).

### Testing Card Payments

For Advanced Card Fields (ACDC) testing, use PayPal's documented test cards with
**any future expiry** and **any CVV**.

| Brand | Test card number |
|-------|------------------|
| Visa | `4032 0394 5409 7459` |
| Visa | `4012 8888 8888 1881` |
| Mastercard | `5425 2334 3010 9903` |
| Amex | `3782 822463 10005` |
| Discover | `6011 1111 1111 1117` |

> Exact accepted numbers are listed in the dashboard's **Card Testing** tool;
> generate fresh ones there if a card is declined.

### Negative Testing (Forcing Errors)

**Negative testing** lets you deliberately trigger error conditions in the
sandbox so you can prove your error handling works. It is **sandbox-only**.

Two mechanisms:

1. **Rejection triggers in the card name field**: enter a specific trigger value
   in the **Name on Card** / first-name field to force a decline. Triggers are
   **case-sensitive**, and these scenarios return AVS as globally unavailable and
   CVV as not processed.
2. **Request headers**: for some REST flows you force outcomes with negative
   testing headers.

Example outcomes you should test:

| Scenario | Expected handling |
|----------|-------------------|
| Card declined | Show retry message, don't fulfill |
| Insufficient funds | Offer another funding source |
| Invalid CVV / AVS mismatch | Decline or step-up to 3DS |
| `INSTRUMENT_DECLINED` on capture | Use SDK `restart()` to let buyer pick another method |
| Network timeout on capture | Retry with same `PayPal-Request-Id` |

Handling `INSTRUMENT_DECLINED` in the JS SDK:

```js
onApprove: async (data, actions) => {
  const res = await fetch(`/api/orders/${data.orderID}/capture`, { method: "POST" });
  const details = await res.json();

  const issue = details?.details?.[0]?.issue;
  if (issue === "INSTRUMENT_DECLINED") {
    return actions.restart();   // let the buyer choose another funding source
  }
  if (details.status === "COMPLETED") {
    showSuccess(details);
  } else {
    showError(details);
  }
}
```

### Understanding API Error Responses

PayPal returns structured errors with a `name`, `message`, `debug_id`, and a
`details` array.

```json
{
  "name": "UNPROCESSABLE_ENTITY",
  "message": "The requested action could not be performed.",
  "debug_id": "b8f1a2c3d4e5",
  "details": [
    { "issue": "INSTRUMENT_DECLINED",
      "description": "The instrument presented was either declined by the processor or bank." }
  ],
  "links": [ { "href": "https://developer.paypal.com/api/orders/v2/#error-INSTRUMENT_DECLINED", "rel": "information_link" } ]
}
```

Always **log the `debug_id`** — PayPal support uses it to trace requests.

### PCI Compliance and Scope

- Using **PayPal buttons** or **hosted Card Fields (iframes)** keeps raw card
  data off your servers, qualifying you for the lightest PCI scope
  (**SAQ A** / **SAQ A-EP** ranges depending on integration).
- **Never** collect raw PANs into your own form fields and forward them; that
  pulls you into full PCI DSS scope.
- Always serve checkout pages over **HTTPS/TLS**.

### Strong Customer Authentication (SCA / 3DS)

For PSD2 (Europe) and similar regulations, support **3D Secure**. Request it via
the card `verification.method` (chapter 5) and check `liability_shift` in the
result. Successful authentication can shift chargeback liability to the issuer.

### AVS and CVV

PayPal returns processor verification results:

- **AVS** (Address Verification System) compares billing address.
- **CVV** confirms the security code.

Use these signals in your risk rules; in negative-test scenarios both are
reported as unavailable/not-processed.

### Data and Privacy

- Only request the buyer data you need (`shipping_preference: NO_SHIPPING` for
  digital goods).
- Store the **minimum** PayPal references (order id, capture id, payer id) rather
  than sensitive instrument data.
- Honor regional privacy laws (GDPR, etc.) for any PII you persist.

### Key Takeaways

- Keep the **client secret server-side**; the client ID is public. Use separate
  sandbox/live credentials and rotate on exposure.
- Develop entirely in the **sandbox** with documented **test cards**, then swap
  base URL + credentials for live.
- Use **negative testing** (case-sensitive name triggers / headers) to verify
  declines, timeouts, and `INSTRUMENT_DECLINED` handling (`actions.restart()`).
- Hosted buttons/iframes minimize **PCI scope**; never handle raw PANs yourself,
  and always use HTTPS.
- Support **3D Secure (SCA)**, use **AVS/CVV** signals, and log every
  `debug_id` for support.
