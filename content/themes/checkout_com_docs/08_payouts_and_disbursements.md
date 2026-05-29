# Checkout.com
## 8. Payouts & Disbursements

Checkout.com is not only for accepting money — it also **sends money out**. Because
**Payouts** is built into the same **Unified Payments API**, the integration you already
have can disburse funds to **cards** (via Visa Direct / Mastercard Send) and to **bank
accounts**. This file covers outbound payments.

### Two Kinds of Outbound Payments

| Type | Definition | Example |
|------|------------|---------|
| **Money transfer** | Consumer-funded; you move money to a cardholder on behalf of an individual sender | Remittance, P2P |
| **Direct funds disbursement** | Business-funded; you send money to an individual or corporate cardholder | Marketplace seller payout, refund of goodwill, gig-worker pay |

### Card Payouts

**Card account payouts** push funds directly to a recipient's card using real-time card
networks (**Visa Direct**, **Mastercard Send**). They are available from the US, UK,
Europe, and Singapore, reaching **170+ destination countries** and **100+ currencies**.

- With **Fast Funds** enabled, funds are available on the recipient card within
  **~30 minutes**.
- Without Fast Funds, availability can take **up to 48 hours**.

### Requesting a Card Payout

Card payouts use the payments endpoint with a payout-oriented destination, or the
dedicated payout flow depending on your account configuration. A representative request
to send money to a card:

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -H "Cko-Idempotency-Key: 9a8b7c6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d" \
  -d '{
    "source": { "type": "currency_account", "id": "ca_xxxxxxxxxxxxxxxxxxxx" },
    "destination": {
      "type": "card",
      "number": "4242424242424242",
      "expiry_month": 12,
      "expiry_year": 2027,
      "first_name": "Grace",
      "last_name": "Hopper"
    },
    "amount": 25000,
    "currency": "USD",
    "reference": "PAYOUT-2026-0042",
    "instruction": {
      "purpose": "funds_disbursement",
      "funds_transfer_type": "FD"
    }
  }'
```

| `funds_transfer_type` | Meaning |
|-----------------------|---------|
| `FD` | Funds disbursement (business-funded) |
| `AA` | Account-to-account |
| `PP` | Person-to-person |
| `MP` | Money transfer / remittance |

The response carries a payment `id` (`pay_...`) and a `status`. Completion is confirmed
asynchronously by a **`payment_paid`** (or `payment_declined`) webhook.

### Bank Payouts

**Bank payouts** send funds to a recipient's bank account — used for larger or
non-card disbursements (supplier payments, marketplace settlements). They require bank
account details appropriate to the destination corridor (IBAN, account/routing number,
local clearing codes).

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "type": "currency_account", "id": "ca_xxxxxxxxxxxxxxxxxxxx" },
    "destination": {
      "type": "bank_account",
      "account_number": "12345678",
      "bank_code": "050389",
      "account_holder": {
        "type": "individual",
        "first_name": "Grace",
        "last_name": "Hopper",
        "billing_address": { "country": "GB" }
      }
    },
    "amount": 500000,
    "currency": "GBP",
    "reference": "SETTLEMENT-2026-Q2-018",
    "billing_descriptor": { "reference": "ACME PAYOUT" }
  }'
```

### Transfers Between Your Accounts

To move funds between **entities or currency accounts you own**, use the transfers
endpoint:

| Operation | Method | Path |
|-----------|--------|------|
| Create a transfer | `POST` | `/transfers` |

```bash
curl https://api.sandbox.checkout.com/transfers \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "transfer_type": "commission",
    "source": { "id": "ent_kidtmxc2vncéf…", "amount": 1000, "currency": "USD" },
    "destination": { "id": "ent_w4jelhppmfiufdnatam37vrfc4" }
  }'
```

### Currency Accounts and FX

Payouts are funded from a **currency account** (`ca_...`) holding a balance in a given
currency. For **cross-border** payouts, the platform applies **FX conversion**; you can
request **FX quotes** to lock or preview rates. Ensure the funding currency account has
sufficient balance, or the payout will be declined for insufficient funds.

### Confirming Payout Outcomes

As with inbound payments, payouts are asynchronous. Subscribe to:

| Event | Meaning |
|-------|---------|
| `payment_approved` | Payout accepted for processing |
| `payment_paid` | Funds delivered to the recipient |
| `payment_declined` | Payout rejected |
| `payment_returned` | Funds returned (bad account, etc.) |

Always reconcile by webhook plus `GET /payments/{id}` rather than assuming success from
the initial `202`/`201`.

### Operational Considerations

- **Idempotency:** Always send a `Cko-Idempotency-Key` on payouts — a duplicate payout
  sends real money twice.
- **Recipient validation:** Validate card/bank details before sending; returns and
  declines cost time and fees.
- **Compliance:** Payouts are subject to **AML/sanctions screening**; provide accurate
  sender and recipient data, especially `purpose` and `funds_transfer_type`.
- **Limits:** Corridors have per-transaction and velocity limits; check your account
  configuration.

### Key Takeaways

- **Payouts** live in the **same Unified API** as payments — one integration sends money
  in and out.
- **Card payouts** use Visa Direct / Mastercard Send (170+ countries, 100+ currencies);
  **Fast Funds** delivers in ~30 minutes, otherwise up to 48 hours.
- **Bank payouts** target bank accounts for larger or non-card disbursements; **transfers**
  (`/transfers`) move funds between accounts you own.
- Set the correct **`funds_transfer_type`** and **`purpose`**, fund from a
  **currency account** (`ca_...`), and account for **FX** on cross-border payouts.
- Always use **idempotency keys**, validate recipients, and confirm via webhook plus
  `GET /payments/{id}`.
