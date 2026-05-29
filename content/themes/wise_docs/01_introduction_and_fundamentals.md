# Wise API
## 1. Introduction & Fundamentals (Wise Platform)

The **Wise Platform API** (formerly the TransferWise API) is the developer-facing
interface to Wise's global cross-border payments network. It lets you create
**quotes**, manage **recipients**, send **transfers**, hold and convert money in
**multi-currency balances**, and receive real-time **webhooks** — all programmatically.

This knowledge base is a fundamentals → production learning path. Start here, then
work through setup, the API model, quotes, recipients, transfers, balances, webhooks,
security/SCA, and finally production best practices.

### What Wise Platform Is

Wise operates a network that converts money at the **mid-market exchange rate** and
moves it across borders using local payment rails rather than the traditional SWIFT
correspondent chain. The Platform API exposes that capability so that banks, fintechs,
and businesses can embed Wise inside their own products.

The four high-level product areas exposed by the API are:

| Product area        | What it does                                                        |
|---------------------|---------------------------------------------------------------------|
| **Send money**      | Quote → recipient → transfer → fund a cross-border payout           |
| **Hold & convert**  | Open multi-currency **balance accounts**, hold and convert funds    |
| **Receive money**   | Get local **account details** to receive incoming international pay |
| **Cards**           | Issue and manage physical/virtual cards (where eligible)            |

### The Core Send-Money Flow

Almost every integration revolves around the same four-step payout pipeline:

```
1. Create a QUOTE        →  locks exchange rate, returns fees & pricing
2. Create a RECIPIENT    →  the beneficiary's bank/account details
3. Create a TRANSFER     →  a payment order: quote + recipient + reference
4. FUND the TRANSFER     →  pay for it from your Wise balance (or by bank)
```

Each step is a separate API call, and each returns an identifier consumed by the next.
A quote produces a `quoteId`, a recipient produces an `id` (the recipient account ID),
and the transfer combines both into a `transferId` that you then fund.

### Base URLs

Wise runs two completely separate environments. Test everything in **Sandbox** first.

| Environment    | Base URL                                  |
|----------------|-------------------------------------------|
| **Sandbox**    | `https://api.sandbox.transferwise.tech`   |
| **Production** | `https://api.transferwise.com`            |

A minimal authenticated request looks like this:

```bash
curl -X GET 'https://api.sandbox.transferwise.tech/v2/profiles' \
  -H 'Authorization: Bearer <YOUR_API_TOKEN>'
```

### Key Concepts You Will Meet

- **Profile** — the legal entity that owns money and initiates transfers. Every
  money-moving request includes a `profileId`. Profiles are either `PERSONAL` or
  `BUSINESS`.
- **Quote** — a priced, time-limited snapshot of a conversion (source/target
  currency, amount, rate, fees, delivery estimate). Authenticated quotes lock the
  mid-market rate for ~30 minutes.
- **Recipient account** — the beneficiary. Its required fields are **dynamic** and
  depend on currency and payout route, discovered via the *account requirements* API.
- **Transfer** — an actual payment order built from a quote and a recipient.
- **Balance account** — a currency wallet inside a multi-currency account that holds
  funds, ledger history, and (optionally) local receiving details.
- **Webhook subscription** — a callback URL that Wise notifies on business events such
  as `transfers#state-change` or `balances#credit`.

### Two Ways to Build

How you integrate depends on who you are:

| You are…                                  | Use                          |
|-------------------------------------------|------------------------------|
| A small business automating your own Wise | **Personal API token**       |
| A partner/enterprise building for clients | **OAuth 2.0** (+ mTLS, JOSE) |

Personal tokens are the fastest way to start and are used throughout these guides.
OAuth 2.0, mutual TLS, and JOSE message signing are the path for production partners
moving customer money at scale (covered in files 02, 09, and 10).

### A Note on Versioning

Wise endpoints carry independent version prefixes — you will see `/v1`, `/v2`, `/v3`,
and `/v4` across resources (e.g. quotes at `/v3`, balances at `/v4`, profiles at `/v2`).
Always check the API reference for the current version of each specific operation
rather than assuming one global version.

### Key Takeaways

- The Wise Platform API powers cross-border payments at the **mid-market rate** over
  local rails, exposed as quotes, recipients, transfers, balances, and webhooks.
- The canonical send-money flow is **quote → recipient → transfer → fund**, with each
  step feeding an ID into the next.
- Two environments exist: **Sandbox** (`api.sandbox.transferwise.tech`) and
  **Production** (`api.transferwise.com`). Build and test in Sandbox first.
- A **profile** owns money; nearly every money-moving call needs a `profileId`.
- Choose **personal tokens** for self-automation or **OAuth 2.0 + mTLS + JOSE** for
  partner/enterprise integrations.
- Endpoint versions differ per resource — never assume a single global API version.
