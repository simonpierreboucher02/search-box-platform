# Wise API
## 3. Profiles & the API Model

Every interaction with the Wise Platform API happens in the context of a **profile**.
Understanding the profile model — and how resources nest beneath it — makes the rest of
the API predictable. This file covers profiles, the resource hierarchy, identifiers,
and common conventions (errors, pagination, idempotency).

### What a Profile Is

A **profile** is the legal entity that holds money and initiates actions. There are two
types:

| Type       | Owner                          | Typical use                       |
|------------|--------------------------------|-----------------------------------|
| `PERSONAL` | An individual                  | Personal transfers                |
| `BUSINESS` | A registered company           | Business payouts, balances, cards |

A single user account can own multiple profiles (for example one personal and one
business). The numeric `id` of the profile you act as is the **`profileId`** threaded
through almost every money-moving endpoint.

### Listing & Reading Profiles

```bash
curl -s 'https://api.sandbox.transferwise.tech/v2/profiles' \
  -H 'Authorization: Bearer <TOKEN>'
```

```json
[
  { "id": 12345678, "type": "PERSONAL", "fullName": "Jane Doe" },
  { "id": 87654321, "type": "BUSINESS", "fullName": "Acme Ltd" }
]
```

Fetch a specific profile:

```bash
curl -s 'https://api.sandbox.transferwise.tech/v2/profiles/87654321' \
  -H 'Authorization: Bearer <TOKEN>'
```

### The Resource Hierarchy

Most resources are **scoped to a profile**, which is why their paths embed `profileId`:

```
profile (id)
 ├── quotes            POST /v3/profiles/{profileId}/quotes
 ├── transfers         POST /v3/profiles/{profileId}/transfers/{id}/payments
 ├── balances          GET  /v4/profiles/{profileId}/balances
 ├── balance-statement GET  /v1/profiles/{profileId}/balance-statements/...
 └── webhook subs      POST /v3/profiles/{profileId}/subscriptions
```

A few resources are **global** (not under a profile), notably recipient accounts and
account requirements, which use `/v1/accounts` and `/v1/account-requirements`.

### Identifiers You Will Track

| Identifier            | Produced by             | Consumed by                          |
|-----------------------|-------------------------|--------------------------------------|
| `profileId`           | `GET /v2/profiles`      | Quotes, transfers, balances, webhooks|
| `quoteId` (`id`)      | Create quote            | Create transfer                      |
| recipient `id`        | Create recipient        | Update quote, create transfer        |
| `transferId`          | Create transfer         | Fund transfer, status tracking       |
| balance account `id`  | Open balance            | Statements, funding by balance       |

Plan your data model so these IDs are persisted and correlated — your reconciliation and
webhook handling depend on them.

### HTTP Conventions

- **Methods**: `GET` (read), `POST` (create/act), `PUT`/`PATCH` (update), `DELETE`.
- **Content type**: `application/json` for request bodies.
- **Success**: `200 OK` / `201 Created`. A body is returned for most creates.

### Error Format

Errors return a non-2xx status and a structured body. A typical validation error:

```json
{
  "timestamp": "2026-05-29T10:15:00.000Z",
  "errors": [
    {
      "code": "NOT_VALID",
      "message": "Target amount must be greater than zero",
      "path": "targetAmount",
      "arguments": ["targetAmount"]
    }
  ]
}
```

Common statuses you must handle:

| Status | Meaning                                                       |
|--------|--------------------------------------------------------------|
| `400`  | Validation error — inspect `errors[]`                         |
| `401`  | Missing/invalid token                                        |
| `403`  | Forbidden — often an **SCA challenge** (see file 09)          |
| `404`  | Resource (e.g. wrong `profileId`) not found                  |
| `422`  | Business rule violation                                      |
| `429`  | Rate limited — back off and retry                           |

### Idempotency

Idempotency in Wise is **per-operation**, not global:

- **Create transfer** uses a `customerTransactionId` (a UUID you generate) in the
  request body to prevent duplicates.
- **Convert / move money between balances** uses the `X-idempotence-uuid` header.

Always check the API reference for the specific operation to learn which mechanism (if
any) applies, and reuse the same idempotency value on retries.

### Pagination

List endpoints that can return many records support cursor or offset/limit style
parameters (for example balance statements accept an interval and limit). Read the
reference for each list endpoint and never assume an unbounded list.

### Key Takeaways

- A **profile** (`PERSONAL` or `BUSINESS`) is the entity that owns money; its `id` is
  the `profileId` used across the API.
- Most resources nest under `/profiles/{profileId}/...`; recipients and account
  requirements are **global** under `/v1/accounts`.
- Persist and correlate the key IDs: `profileId`, `quoteId`, recipient `id`,
  `transferId`, and balance account `id`.
- Errors are structured (`errors[]` with `code`, `message`, `path`); handle `400`,
  `401`, `403` (SCA), `429` explicitly.
- **Idempotency is per-operation**: `customerTransactionId` for transfers,
  `X-idempotence-uuid` for balance conversions.
