# Authorize.net
## 3. The API Model: JSON and XML Requests

The Authorize.Net API has an unusual shape that trips up many newcomers. It is an **XML-first API that also speaks JSON**, with a single transactional endpoint and strict element ordering. Understanding this model up front saves hours of debugging.

### One Endpoint, Many Operations

Unlike REST APIs where the URL path identifies the resource and the HTTP verb identifies the action, Authorize.Net uses a **single POST endpoint** and identifies the operation by the **root element/object** of the request body.

```
Sandbox    : POST https://apitest.authorize.net/xml/v1/request.api
Production : POST https://api.authorize.net/xml/v1/request.api
```

Some root objects you will use:

| Root object | Operation |
|-------------|-----------|
| `authenticateTestRequest` | Verify credentials |
| `createTransactionRequest` | Charge / authorize / refund / void |
| `createCustomerProfileRequest` | Create a CIM customer profile |
| `ARBCreateSubscriptionRequest` | Create a recurring subscription |
| `getTransactionDetailsRequest` | Look up one transaction |
| `getTransactionListRequest` | Reporting / list transactions |

### JSON Is Translated to XML — Order Matters

This is the single most important rule. Authorize.Net's engine is XML. When you POST JSON, it is **converted to XML internally**. XML schemas require elements in a **specific sequence**, so even though JSON objects are conceptually unordered, you **must emit the keys in the documented order**. Sending `amount` before `transactionType`, or putting `payment` in the wrong slot, produces schema errors such as `E00003`.

Practical consequence: build your JSON with an ordered structure (most languages preserve insertion order in objects/maps) and follow the field order shown in the API Reference exactly.

### Content-Type Selection

| Format | Header |
|--------|--------|
| JSON | `Content-Type: application/json` |
| XML | `Content-Type: text/xml` (or `application/xml`) |

The response format mirrors the request format you send.

### Anatomy of a Request

Every request has two parts: **authentication** and the **operation body**.

```json
{
  "createTransactionRequest": {
    "merchantAuthentication": {
      "name": "YOUR_API_LOGIN_ID",
      "transactionKey": "YOUR_TRANSACTION_KEY"
    },
    "refId": "ref-2026-0001",
    "transactionRequest": {
      "transactionType": "authCaptureTransaction",
      "amount": "10.00",
      "payment": {
        "creditCard": {
          "cardNumber": "4111111111111111",
          "expirationDate": "2037-12",
          "cardCode": "123"
        }
      }
    }
  }
}
```

The optional **`refId`** is a free-form string (max 20 chars) you supply to correlate a request with your own records; it is echoed back in the response.

### The Same Request in XML

```xml
<?xml version="1.0" encoding="utf-8"?>
<createTransactionRequest xmlns="AnetApi/xml/v1/schema/AnetApiSchema.xsd">
  <merchantAuthentication>
    <name>YOUR_API_LOGIN_ID</name>
    <transactionKey>YOUR_TRANSACTION_KEY</transactionKey>
  </merchantAuthentication>
  <refId>ref-2026-0001</refId>
  <transactionRequest>
    <transactionType>authCaptureTransaction</transactionType>
    <amount>10.00</amount>
    <payment>
      <creditCard>
        <cardNumber>4111111111111111</cardNumber>
        <expirationDate>2037-12</expirationDate>
        <cardCode>123</cardCode>
      </creditCard>
    </payment>
  </transactionRequest>
</createTransactionRequest>
```

Note the XML **namespace** `AnetApi/xml/v1/schema/AnetApiSchema.xsd` is required on the root element. JSON requests do not need it.

### Anatomy of a Response

Every response contains a top-level **`messages`** block with a `resultCode` (`Ok` or `Error`) and one or more coded messages, plus operation-specific data.

```json
{
  "transactionResponse": {
    "responseCode": "1",
    "authCode": "ABC123",
    "avsResultCode": "Y",
    "cvvResultCode": "P",
    "transId": "60012345678",
    "accountNumber": "XXXX1111",
    "accountType": "Visa",
    "messages": [
      { "code": "1", "description": "This transaction has been approved." }
    ]
  },
  "refId": "ref-2026-0001",
  "messages": {
    "resultCode": "Ok",
    "message": [ { "code": "I00001", "text": "Successful." } ]
  }
}
```

### Two Levels of Result Codes

There is a critical distinction:

- **`messages.resultCode`** — was the API request itself well-formed and authenticated? (`Ok` vs `Error`).
- **`transactionResponse.responseCode`** — was the *payment* approved?

| transactionResponse.responseCode | Meaning |
|---------------------------------|---------|
| `1` | Approved |
| `2` | Declined |
| `3` | Error |
| `4` | Held for review (e.g. FDS) |

A request can return `messages.resultCode = "Ok"` while the transaction was **declined** (`responseCode = "2"`). Always check both layers.

### Common Top-Level Error Codes

| Code | Meaning |
|------|---------|
| `E00003` | Schema validation error (often field order/format). |
| `E00007` | User authentication failed (bad credentials or wrong endpoint). |
| `E00027` | The transaction was unsuccessful (declined / processor error). |
| `E00040` | Record not found (e.g. unknown profile ID). |

### Making the Call with curl

```bash
curl -s https://apitest.authorize.net/xml/v1/request.api \
  -H "Content-Type: application/json" \
  --data @request.json | sed '1s/^\xEF\xBB\xBF//'
```

The trailing `sed` strips the leading **UTF-8 BOM** that Authorize.Net prepends to JSON, which otherwise breaks `jq` and strict parsers.

### Key Takeaways

- The transactional API is **one endpoint**; the **root object** selects the operation.
- JSON is **converted to XML internally**, so **field order matters** even in JSON — follow the Reference order exactly.
- Set `Content-Type` to `application/json` or `text/xml`; the response matches.
- Check **two** result layers: `messages.resultCode` (request validity) and `transactionResponse.responseCode` (payment outcome).
- Strip the **BOM** from JSON responses before parsing.
