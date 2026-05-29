# Authorize.net
## 1. Introduction and Fundamentals

Authorize.Net is one of the longest-running **payment gateways** in the United States. Founded in 1996 and now part of **Visa** (operated under the Cybersource/Visa Acceptance family), it provides the infrastructure that connects an online or in-person merchant to the card-processing networks and banks. This first chapter explains what the gateway does, the core vocabulary, and the mental model you need before writing any code.

### What a Payment Gateway Does

A payment gateway is the secure pipe between your application and the financial system. When a customer pays, the gateway:

1. Receives the payment data (card number, expiration, CVV, or a token).
2. Encrypts and forwards the request to the appropriate **card network** (Visa, Mastercard, Amex, Discover).
3. Routes the request to the customer's **issuing bank** for authorization.
4. Returns an approve/decline response to your application.
5. Moves approved funds to your **merchant account** during **settlement** (batch close).

Authorize.Net is the gateway. It is **not** the merchant account itself. You need a separate merchant account (or use Authorize.Net's all-in-one merchant + gateway option) for funds to actually land in your bank.

### Key Roles in a Transaction

| Role | Description |
|------|-------------|
| **Cardholder** | The customer paying with a card or bank account. |
| **Merchant** | You — the business accepting payment. |
| **Issuing bank** | The bank that issued the cardholder's card. |
| **Acquiring bank** | The merchant's bank that receives settled funds. |
| **Card network** | Visa, Mastercard, Amex, Discover — the rails. |
| **Payment gateway** | Authorize.Net — authorizes and routes transactions. |
| **Processor** | The back-end platform that talks to the networks. |

### What You Can Build with Authorize.Net

The gateway exposes a single, versatile API surface. The main capabilities are:

- **Card and eCheck transactions** — authorize, capture, refund, void.
- **Accept.js / Accept Hosted** — client-side tokenization to shrink PCI scope.
- **Customer Information Manager (CIM)** — store customers and their payment methods as **Customer Profiles** for repeat billing.
- **Automated Recurring Billing (ARB)** — subscription and installment schedules billed automatically by the gateway.
- **Transaction reporting** — query settled, unsettled, and historical transactions.
- **Webhooks** — receive asynchronous event notifications (payment created, subscription charged, fraud held).
- **Fraud Detection Suite (FDS)** — configurable filters and rules.

### The Single-Endpoint, JSON-over-XML Model

A crucial fundamental: the Authorize.Net API is **not** a REST API. It is an XML-based API that **also accepts and returns JSON**. The JSON is internally translated to XML, so element **order matters even in JSON**. There is essentially one transactional endpoint per environment, and you select the operation by the **root request object** you send (for example `createTransactionRequest`, `createCustomerProfileRequest`, `ARBCreateSubscriptionRequest`).

```
Production  : https://api.authorize.net/xml/v1/request.api
Sandbox     : https://apitest.authorize.net/xml/v1/request.api
```

The Webhooks management API is the one genuinely RESTful surface:

```
Production  : https://api.authorize.net/rest/v1/...
Sandbox     : https://apitest.authorize.net/rest/v1/...
```

### A Minimal Conceptual Request

Every transactional request carries a **merchantAuthentication** block (your API Login ID + Transaction Key) and then an operation-specific body. Here is the skeleton in JSON:

```json
{
  "createTransactionRequest": {
    "merchantAuthentication": {
      "name": "YOUR_API_LOGIN_ID",
      "transactionKey": "YOUR_TRANSACTION_KEY"
    },
    "transactionRequest": {
      "transactionType": "authCaptureTransaction",
      "amount": "25.00",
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

You will rarely send raw card numbers like this in production — Chapter 5 shows how tokenization replaces them. But the shape is the same throughout the API.

### Transaction Types You Will Use Most

| transactionType | Meaning |
|-----------------|---------|
| **authCaptureTransaction** | Authorize and capture in one step (most common sale). |
| **authOnlyTransaction** | Reserve funds now, capture later. |
| **priorAuthCaptureTransaction** | Capture a previous authOnly. |
| **voidTransaction** | Cancel an unsettled transaction. |
| **refundTransaction** | Refund a settled transaction (credit). |

### Sandbox vs. Production

Authorize.Net provides a fully separate **sandbox** environment with its own credentials and its own endpoints. Sandbox transactions are never sent to real banks and never move money. You **must** use the endpoint that matches your credentials — sandbox credentials on the production URL (or vice versa) returns an authentication error (`E00007`). Always build and test against the sandbox first.

### SDKs vs. Raw HTTP

Authorize.Net publishes official SDKs for **PHP, Java, .NET, Python, Ruby, and Node.js**. The SDKs wrap the XML/JSON marshalling and handle element ordering for you. For learning and for languages without an SDK, you can call the endpoint directly with `curl` or any HTTP client — this guide shows raw requests so you understand exactly what is on the wire.

### Key Takeaways

- Authorize.Net is a **payment gateway** (now part of Visa), not a merchant account; you still need somewhere for funds to settle.
- The transactional API is **one endpoint per environment** that accepts XML or JSON, where **element order matters** even in JSON.
- You choose the operation by the **root request object** (e.g. `createTransactionRequest`).
- Core capabilities: transactions, Accept.js/Hosted tokenization, CIM profiles, ARB subscriptions, reporting, and webhooks.
- Always develop against the **sandbox** with matching credentials and endpoints before going live.
