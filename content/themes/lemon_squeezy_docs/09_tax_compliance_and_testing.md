# Lemon Squeezy
## 9. Tax, Compliance & Testing (Test Mode)

This chapter covers the two areas where the **Merchant of Record** model most changes your responsibilities — global tax/compliance — and how to safely build and verify everything using **test mode** before going live.

### Tax Under the Merchant-of-Record Model

Because Lemon Squeezy is the **Merchant of Record** (chapter 1), it is the legal seller and therefore handles tax end to end:

- **Calculation** — At checkout, Lemon Squeezy determines the correct **sales tax / VAT / GST** based on the buyer's location, your product's tax category, and B2B/B2C status.
- **Collection** — Tax is added to the order total and shown to the buyer. You see it as the `tax` field on orders and invoices (chapter 5).
- **Remittance** — Lemon Squeezy files and pays the collected tax to the relevant authorities worldwide.
- **Registration** — You do **not** register for VAT in the EU, collect a US state sales-tax permit, or monitor economic nexus. Those obligations sit with Lemon Squeezy.

What you still own: choosing the correct **tax category** for each product (e.g., software/SaaS vs. e-service vs. ebook), and keeping your business/payout details accurate.

### Tax Categories

Each product is assigned a **tax category** (also surfaced as `tax_code` on the price object, chapter 3). The category determines which rate applies in each jurisdiction — many places tax digital services differently from physical goods or ebooks. Set this correctly in the dashboard when creating a product; an incorrect category can cause wrong rates. Common categories include software/SaaS, digital services/e-services, ebooks, and digital goods.

### B2B Sales & VAT Numbers

For business buyers in regions that support it, the checkout collects a **VAT/tax ID**. When a valid business VAT number is supplied (e.g., EU reverse-charge scenarios), the tax treatment adjusts automatically — typically a **reverse charge** where VAT is not added. Lemon Squeezy validates the number and reflects the outcome on the order and invoice. This is built in; you don't implement VAT validation yourself.

### Invoices & Compliance Documents

Lemon Squeezy issues **tax-compliant invoices** as the MoR (chapter 5's `generate-invoice`). The invoice shows Lemon Squeezy as seller (with your store branding), the correct tax breakdown, and the buyer's supplied billing details. Customers can also retrieve invoices from the **customer portal**. This satisfies the documentation requirements that would otherwise fall on you.

### Other Compliance Considerations

- **PCI / payment security** — Card data is handled by Lemon Squeezy's payment infrastructure; you never touch raw card numbers, keeping you out of most PCI scope.
- **Fraud & chargebacks** — Managed by Lemon Squeezy as the contracting merchant.
- **Privacy / data** — You're still responsible for your own product's privacy policy and for handling the customer data you receive via API/webhooks. Send only necessary IDs in `custom_data` (chapter 4).
- **Refund/cancellation policy** — Define your policy; Lemon Squeezy provides the refund tooling (chapter 5) and self-service cancellation (chapter 6).

### Test Mode: Build Safely

Every account has a **test mode** that mirrors live mode with completely separate data and keys. Use it for all development and QA.

| Aspect | Test mode | Live mode |
|--------|-----------|-----------|
| Data (products, orders, subs) | Separate sandbox set | Real |
| API key | Test key | Live key |
| Charges | Simulated, no real money | Real money |
| Webhooks | Register a test-mode webhook | Live webhook |
| Toggle | Switch in the dashboard / `test_mode` on API checkouts | — |

Switch the dashboard into test mode (there's a toggle), and use your **test API key** (chapter 2). API-created checkouts can also be forced into test mode with `"test_mode": true` (chapter 4).

### Test Card Numbers

In test mode, checkouts accept test cards instead of real ones. Use the standard test card to simulate success:

```
Card number: 4242 4242 4242 4242
Expiry:      any future date  (e.g., 12 / 30)
CVC:         any 3 digits     (e.g., 123)
ZIP:         any valid value
```

Other test scenarios (declined cards, authentication-required cards) are documented in the dashboard's test-mode help. Use them to exercise `subscription_payment_failed` and dunning flows.

### End-to-End Test Checklist

Run through these in test mode before flipping to live:

1. **Catalog** — Products/variants published; IDs resolved and cached (chapter 3).
2. **One-time purchase** — Buy a one-time variant with `4242…`; confirm `order_created` webhook with correct `meta.custom_data` and signature passes verification (chapter 8).
3. **Subscription purchase** — Buy a subscription variant; confirm `subscription_created`, status `active`/`on_trial`, and access is granted to the right user.
4. **Renewal** — Confirm handling of `subscription_payment_success` (you can simulate/observe in the dashboard).
5. **Failed payment** — Use a declining test card to trigger `subscription_payment_failed`; verify your grace logic.
6. **Plan change** — PATCH `variant_id`; verify proration and `subscription_updated`.
7. **Pause / resume** — Set `pause` and back to `null`; verify access policy for `void` vs `free`.
8. **Cancel / resume** — Cancel; confirm access until `ends_at`, then `subscription_expired` revokes.
9. **Refund** — Refund an order; confirm `order_refunded` revokes access.
10. **License keys** (if used) — Activate/validate/deactivate against the License API; confirm `activation_limit` enforcement (chapter 7).
11. **Tax** — Verify tax appears for a taxable region and that B2B VAT entry adjusts it.
12. **Idempotency** — Redeliver a webhook from the dashboard; confirm no double-provisioning.

### Verifying a Test Webhook Locally

```bash
# 1. Tunnel your local server
ngrok http 3000
# -> https://abc123.ngrok.app

# 2. Register a TEST-mode webhook pointing at the tunnel (use your TEST key)
curl -X POST "https://api.lemonsqueezy.com/v1/webhooks" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_TEST_API_KEY" \
  -d '{ "data": { "type": "webhooks",
      "attributes": {
        "url": "https://abc123.ngrok.app/api/lemonsqueezy/webhook",
        "events": ["order_created","subscription_created"],
        "secret": "test-signing-secret" },
      "relationships": { "store": { "data": { "type":"stores","id":"1" } } } } }'

# 3. Make a test purchase with card 4242 4242 4242 4242 and watch deliveries.
```

The dashboard's webhook log shows each test delivery, the response code your endpoint returned, and a **redeliver** button — the fastest way to debug signature/handler issues.

### Common Test-Mode Pitfalls

- **Wrong key for the mode.** Using a live key while the dashboard is in test mode (or vice versa) returns data for the wrong environment. Match the key to the environment explicitly.
- **Forgetting `test_mode` on API checkouts.** An API-created checkout defaults to the mode of the key, but set `"test_mode": true` explicitly in dev to be safe.
- **Test webhook pointing at production.** Always register the test webhook at your tunnel/dev URL, not your live endpoint, or you'll provision real users from test purchases.
- **Signature secret mismatch.** The signing secret is per-webhook; a test webhook and a live webhook have different secrets. Select the right one by environment when verifying.
- **Assuming data carries over.** Products, customers, orders, and subscriptions created in test mode do **not** exist in live mode. Recreate the catalog for live.

### Simulating Subscription Lifecycle Events

Test mode lets you exercise the full recurring lifecycle without waiting for real billing cycles:

- Create a subscription with a short-interval test variant to observe renewals quickly.
- Use a declining test card to drive `subscription_payment_failed` and the dunning path, then a recovering scenario for `subscription_payment_recovered`.
- PATCH the subscription to change plans, pause/resume, and cancel to verify each webhook and your access policy (chapter 6).
- Redeliver any event from the dashboard webhook log to confirm idempotency.

### Going Live

When the checklist passes:

1. Switch the dashboard to **live mode** and ensure store verification/payouts are complete.
2. Re-create products/variants in live mode if they only existed in test (test and live catalogs are separate).
3. Swap `LEMONSQUEEZY_API_KEY` to the **live key** in production secrets.
4. Register a **live webhook** with a fresh production signing secret pointing at your production URL.
5. Smoke-test with one real, low-value live purchase (then refund it) to confirm end-to-end.

### Key Takeaways

- As **MoR**, Lemon Squeezy **calculates, collects, and remits** sales tax/VAT/GST and handles registration — you just pick the correct **tax category** per product.
- **B2B VAT numbers** and reverse-charge are handled automatically; invoices are issued tax-compliant by Lemon Squeezy.
- You're still responsible for your **product's privacy policy** and the customer data you receive.
- **Test mode** mirrors live with separate data/keys; use card **`4242 4242 4242 4242`** and force API checkouts with `test_mode: true`.
- Run the **end-to-end checklist** (purchase, renewal, failure, refund, license, tax, idempotency) in test mode before going live.
- **Catalogs and webhooks are separate** between test and live — recreate them and swap to the live key when promoting to production.
