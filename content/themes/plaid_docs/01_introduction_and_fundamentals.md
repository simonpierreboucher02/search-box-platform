# Plaid
## 1. Introduction & Fundamentals

Plaid is a **financial data network** that lets your application securely connect to a user's bank accounts and other financial institutions. Instead of asking users to share raw banking credentials with your app, Plaid acts as a trusted intermediary: the user authenticates with their institution through Plaid, and your application receives an **access_token** that grants programmatic access to the data the user has consented to share.

This first chapter establishes the mental model you need before writing any code. Every later chapter builds on the vocabulary defined here.

### What Plaid Does

At its core, Plaid solves three hard problems for developers:

- **Connectivity** — maintaining integrations with thousands of banks, credit unions, brokerages, and payroll providers across North America and Europe, each with its own authentication scheme (legacy credential login, OAuth, screen-scraping fallbacks).
- **Normalization** — returning data in a single, consistent JSON shape regardless of which institution it came from. A transaction from a small credit union and one from a national bank look the same to your code.
- **Permissioning & security** — handling consent, encryption, and credential storage so that sensitive data never touches your servers in raw form.

### Core Concepts

The Plaid model revolves around a small set of nouns. Memorize these — they appear in every API call.

| Concept | Definition |
|---------|-----------|
| **Item** | A login at a single financial institution. One Item can contain multiple accounts (checking + savings + credit card). |
| **access_token** | A long-lived, secret token that identifies an Item. You use it for almost every product API call. |
| **link_token** | A short-lived token used to initialize the Plaid Link UI. Created server-side. |
| **public_token** | A short-lived token returned by Link after a user connects. Exchanged server-side for an access_token. |
| **Product** | A capability you enable on an Item: `auth`, `transactions`, `balance`, `identity`, `investments`, `liabilities`, `income`, and more. |
| **Account** | An individual financial account inside an Item, identified by an `account_id`. |
| **Institution** | A bank or other provider, identified by an `institution_id` (e.g. `ins_109508`). |

### The Big Picture Flow

Almost every Plaid integration follows the same lifecycle:

1. Your **server** calls `/link/token/create` to get a `link_token`.
2. Your **client** (web/iOS/Android) opens **Plaid Link** with that `link_token`. The user picks their bank and logs in.
3. On success, Link returns a `public_token` to your client.
4. Your client sends the `public_token` to your **server**, which calls `/item/public_token/exchange` to receive a permanent `access_token`.
5. Your server stores the `access_token` securely and uses it to call product endpoints such as `/transactions/sync` or `/auth/get`.

```
Server                Client (Link)            Plaid API
  | --create link_token-------------------------> |
  | <----------- link_token ----------------------|
  |  ---pass link_token--> |                       |
  |                        | user logs in -------> |
  |                        | <-- public_token ---- |
  | <--public_token------- |                       |
  | --exchange public_token---------------------> |
  | <----------- access_token --------------------|
  | --/auth/get (access_token)-----------------> |
  | <----------- account + routing numbers -------|
```

### Products Overview

Plaid groups its capabilities into **products**. You declare which products you want when creating the `link_token`, and you are billed per product. The core products are:

- **Auth** — account and routing numbers for ACH transfers.
- **Balance** — real-time account balances, bypassing the cache.
- **Transactions** — up to 24 months of categorized transaction history.
- **Identity** — account holder name, email, phone, and address.
- **Investments** — holdings and securities for brokerage accounts.
- **Liabilities** — loan, mortgage, and credit card details.
- **Income** — payroll and bank-derived income verification.
- **Identity Verification (IDV)** — KYC document and selfie checks (a standalone flow).

### A Minimal First Request

To prove your credentials work, you can hit the `/institutions/get` endpoint in Sandbox. This does not require an Item.

```bash
curl -X POST https://sandbox.plaid.com/institutions/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "count": 5,
    "offset": 0,
    "country_codes": ["US"]
  }'
```

A successful response includes an array of `institutions`, each with an `institution_id`, `name`, and the list of `products` it supports.

### Who Uses Plaid

Plaid powers consumer fintech apps you likely know — peer-to-peer payments, neobanks, brokerages, budgeting tools, and lending platforms. The common thread is **moving money or analyzing financial data** with the user's permission. Understanding which product maps to which use case (covered in chapters 5–7) is the key design decision in any integration.

### Key Takeaways

- Plaid is an intermediary that connects your app to financial institutions without exposing raw bank credentials to you.
- The four tokens — **link_token**, **public_token**, **access_token**, plus the **Item** they represent — are the foundation of every integration.
- The universal flow is: create link_token → open Link → receive public_token → exchange for access_token → call product APIs.
- **Products** are capabilities billed individually; you declare them at link time.
- Sensitive operations (token creation, exchange, product calls) happen **server-side**; Link runs **client-side**.
