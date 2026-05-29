# Plaid
## 6. Transactions & Investments

This chapter covers the two products most used for financial analysis: **Transactions**, which delivers up to 24 months of categorized spending history, and **Investments**, which exposes brokerage holdings and securities. The modern Transactions integration is built around `/transactions/sync` — a cursor-based endpoint that you should use for all new builds.

### Transactions: The Sync Model

Older integrations used `/transactions/get` with date ranges, which forced you to reconcile changes manually. The current best practice is `/transactions/sync`, which returns **incremental deltas** since a cursor you store.

```bash
curl -X POST https://sandbox.plaid.com/transactions/sync \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef...",
    "cursor": null,
    "count": 100
  }'
```

Response shape:

```json
{
  "accounts": [ /* current account snapshots */ ],
  "added": [ /* new transactions since cursor */ ],
  "modified": [ /* transactions changed since cursor */ ],
  "removed": [ { "transaction_id": "abc123" } ],
  "next_cursor": "cursor-value-to-store",
  "has_more": true,
  "transactions_update_status": "HISTORICAL_UPDATE_COMPLETE",
  "request_id": "..."
}
```

| Field | Meaning |
|-------|---------|
| `added` | Transactions new since the supplied cursor, ordered by ascending modified time. |
| `modified` | Transactions whose data changed (e.g. pending → posted). |
| `removed` | Transaction IDs that no longer exist; delete these from your store. |
| `next_cursor` | Opaque cursor to pass on the next call. |
| `has_more` | If `true`, immediately call again with `next_cursor` to drain remaining pages. |

### The Sync Pagination Loop

On first sync you pass `cursor: null`. You keep calling until `has_more` is `false`, applying each page's changes and persisting the latest `next_cursor`.

```js
async function syncTransactions(itemId, accessToken) {
  let cursor = await db.getCursor(itemId); // null on first run
  let added = [], modified = [], removed = [];
  let hasMore = true;

  while (hasMore) {
    const resp = await plaidClient.transactionsSync({
      access_token: accessToken,
      cursor: cursor ?? undefined,
      count: 100,
    });
    const data = resp.data;
    added.push(...data.added);
    modified.push(...data.modified);
    removed.push(...data.removed);
    hasMore = data.has_more;
    cursor = data.next_cursor;
  }

  await db.applyTransactionChanges({ added, modified, removed });
  await db.saveCursor(itemId, cursor); // persist only after success
}
```

> Persist the cursor **only after** you have committed the changes. If a run fails mid-way, re-running with the old cursor safely replays the same deltas (the operation is idempotent on your side if you upsert by `transaction_id`).

### A Transaction Object

```json
{
  "transaction_id": "lPNjeW1nR6CDn5okmGQ6hEpMo4lLNoSrzqDje",
  "account_id": "BxBXxLj1m4HMXBm9WZZmCWVbPjX16EHwv99vp",
  "amount": 12.75,
  "iso_currency_code": "USD",
  "date": "2026-05-28",
  "authorized_date": "2026-05-27",
  "name": "STARBUCKS STORE 1234",
  "merchant_name": "Starbucks",
  "pending": false,
  "payment_channel": "in store",
  "personal_finance_category": {
    "primary": "FOOD_AND_DRINK",
    "detailed": "FOOD_AND_DRINK_COFFEE",
    "confidence_level": "VERY_HIGH"
  }
}
```

Note the **sign convention**: positive `amount` means money leaving the account (a debit/expense); negative means money coming in.

### Categorization

Plaid enriches transactions with a `personal_finance_category` taxonomy (`primary`, `detailed`, `confidence_level`). Request the v2 taxonomy via the request `options.personal_finance_category_version`. Use these categories for budgeting, spend analysis, and underwriting rather than parsing the raw `name`.

### Keeping Transactions Fresh

Do not poll on a fixed timer. Instead, listen for the **`SYNC_UPDATES_AVAILABLE`** webhook (chapter 8) and run your sync loop only when it fires. When using `/transactions/sync`, ignore the legacy `INITIAL_UPDATE`, `HISTORICAL_UPDATE`, `DEFAULT_UPDATE`, and `TRANSACTIONS_REMOVED` webhooks — they are sent only for backward compatibility.

### Investments

The Investments product exposes brokerage and retirement account data through two endpoints.

#### Holdings

`/investments/holdings/get` returns current positions plus the securities metadata they reference:

```bash
curl -X POST https://sandbox.plaid.com/investments/holdings/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef..."
  }'
```

```json
{
  "accounts": [ /* investment accounts */ ],
  "holdings": [
    {
      "account_id": "...",
      "security_id": "JDdP7XPMklt5vwPmDN45t3KAoWAPmjtpaW7DP",
      "quantity": 10,
      "institution_price": 150.25,
      "institution_value": 1502.5,
      "cost_basis": 1400.0,
      "iso_currency_code": "USD"
    }
  ],
  "securities": [
    {
      "security_id": "JDdP7XPMklt5vwPmDN45t3KAoWAPmjtpaW7DP",
      "name": "Example Growth Fund",
      "ticker_symbol": "EXGF",
      "type": "etf"
    }
  ]
}
```

Each holding references a `security_id`; resolve it against the `securities` array to get the name and ticker.

#### Investment Transactions

`/investments/transactions/get` returns buys, sells, dividends, and fees over a date range:

```bash
curl -X POST https://sandbox.plaid.com/investments/transactions/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef...",
    "start_date": "2026-01-01",
    "end_date": "2026-05-29"
  }'
```

This endpoint is paginated via `offset`/`count` and `total_investment_transactions`. Note that Investments transactions use date-range pagination, **not** the sync cursor model used by core Transactions.

### Key Takeaways

- Use **`/transactions/sync`** (cursor-based) for all new Transactions integrations; loop while `has_more`, applying `added`/`modified`/`removed`.
- Persist `next_cursor` **only after** committing changes; upsert by `transaction_id` for idempotency.
- Transaction `amount` is positive for outflows; rely on `personal_finance_category` for categorization.
- Trigger syncs from the **`SYNC_UPDATES_AVAILABLE`** webhook, not a polling timer.
- Investments uses `/investments/holdings/get` (positions + securities) and `/investments/transactions/get` (date-range paginated).
