# Authorize.net
## 4. Charging a Credit Card with createTransactionRequest

`createTransactionRequest` is the workhorse of the API. The same request object handles **sales, authorizations, captures, voids, and refunds** — you switch behavior with the `transactionType` field. This chapter walks through each one with real requests and responses.

> The examples send raw card numbers for clarity. In production you should replace the `creditCard` block with **opaqueData** from Accept.js (Chapter 5) so card data never touches your server.

### Auth-and-Capture (a Standard Sale)

`authCaptureTransaction` authorizes and captures in a single step. This is the most common "charge the card now" operation.

```bash
curl -s https://apitest.authorize.net/xml/v1/request.api \
  -H "Content-Type: application/json" \
  -d '{
  "createTransactionRequest": {
    "merchantAuthentication": {
      "name": "YOUR_API_LOGIN_ID",
      "transactionKey": "YOUR_TRANSACTION_KEY"
    },
    "refId": "order-1001",
    "transactionRequest": {
      "transactionType": "authCaptureTransaction",
      "amount": "49.99",
      "payment": {
        "creditCard": {
          "cardNumber": "4111111111111111",
          "expirationDate": "2037-12",
          "cardCode": "123"
        }
      },
      "order": { "invoiceNumber": "INV-1001", "description": "Pro plan" },
      "customer": { "id": "cust-555", "email": "buyer@example.com" },
      "billTo": {
        "firstName": "Ada", "lastName": "Lovelace",
        "address": "1 Analytical Way", "city": "London",
        "state": "CA", "zip": "94016", "country": "US"
      }
    }
  }
}'
```

Successful response (abbreviated):

```json
{
  "transactionResponse": {
    "responseCode": "1",
    "authCode": "UGEXC4",
    "avsResultCode": "Y",
    "cvvResultCode": "P",
    "transId": "60123456789",
    "accountNumber": "XXXX1111",
    "accountType": "Visa",
    "messages": [
      { "code": "1", "description": "This transaction has been approved." }
    ]
  },
  "messages": { "resultCode": "Ok", "message": [ { "code": "I00001", "text": "Successful." } ] }
}
```

Capture the **`transId`** — you need it to void or refund later.

### Authorize Only, Capture Later

Use `authOnlyTransaction` to reserve funds without capturing (common for "charge on ship"):

```json
{
  "createTransactionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "transactionRequest": {
      "transactionType": "authOnlyTransaction",
      "amount": "49.99",
      "payment": { "creditCard": {
        "cardNumber": "4111111111111111",
        "expirationDate": "2037-12", "cardCode": "123"
      } }
    }
  }
}
```

Then capture it with `priorAuthCaptureTransaction`, referencing the auth's `transId` via `refTransId`. You may capture for the same or a **lesser** amount:

```json
{
  "createTransactionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "transactionRequest": {
      "transactionType": "priorAuthCaptureTransaction",
      "amount": "49.99",
      "refTransId": "60123456789"
    }
  }
}
```

### Voiding an Unsettled Transaction

A **void** cancels a transaction that has **not yet settled** (before nightly batch close). It needs only the `refTransId`:

```json
{
  "createTransactionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "transactionRequest": {
      "transactionType": "voidTransaction",
      "refTransId": "60123456789"
    }
  }
}
```

### Refunding a Settled Transaction

A **refund** (credit) applies after the original transaction has **settled**. You must supply the `refTransId`, the amount, and the **last four digits** of the card plus the original expiration (or `XXXX` when refunding via a stored profile / token):

```json
{
  "createTransactionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "transactionRequest": {
      "transactionType": "refundTransaction",
      "amount": "49.99",
      "payment": { "creditCard": {
        "cardNumber": "1111",
        "expirationDate": "XXXX"
      } },
      "refTransId": "60123456789"
    }
  }
}
```

> Rule of thumb: **void** before settlement, **refund** after. Trying to refund an unsettled transaction returns an error; void it instead.

### Void vs. Refund Cheat Sheet

| Situation | Use |
|-----------|-----|
| Transaction not yet settled | `voidTransaction` |
| Transaction already settled | `refundTransaction` |
| Cancel an authOnly hold | `voidTransaction` |
| Partial money back after settlement | `refundTransaction` (lesser amount) |

### Address Verification (AVS) and CVV

In the response, inspect:

- **`avsResultCode`** — `Y` (match), `N` (no match), `Z` (zip only), etc. Decline mismatches per your risk policy.
- **`cvvResultCode`** — `M` (match), `N` (no match), `P` (not processed).

You can configure the gateway to auto-reject certain AVS/CVV results in the Merchant Interface's Fraud Detection Suite.

### Reading a Decline

A declined card still returns `messages.resultCode = "Ok"` at the request level, but:

```json
{
  "transactionResponse": {
    "responseCode": "2",
    "transId": "0",
    "errors": [ { "errorCode": "2", "errorText": "This transaction has been declined." } ]
  },
  "messages": { "resultCode": "Ok", "message": [ { "code": "I00001", "text": "Successful." } ] }
}
```

Always branch on `transactionResponse.responseCode` (`1` approved, `2` declined, `3` error, `4` held).

### Idempotency and Duplicate Detection

Authorize.Net automatically rejects **near-duplicate** transactions (same card/amount within a short window) with a duplicate-transaction error. To intentionally allow a retry, set `transactionRequest.transactionSettings` with `duplicateWindow` (in seconds), but prefer designing retries around the returned `transId`.

### Key Takeaways

- One object, `createTransactionRequest`, handles sales, auths, captures, voids, and refunds via **`transactionType`**.
- **`authCaptureTransaction`** is the standard immediate sale; **`authOnlyTransaction`** + **`priorAuthCaptureTransaction`** splits authorize and capture.
- **Void** before settlement, **refund** after — both reference the original **`transId`** via `refTransId`.
- Always inspect **`responseCode`** (approve/decline/error/held) plus **AVS/CVV** result codes.
- In production, swap raw `creditCard` for **opaqueData** tokens (next chapter).
