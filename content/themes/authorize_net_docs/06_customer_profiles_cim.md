# Authorize.net
## 6. Customer Profiles (Customer Information Manager / CIM)

The **Customer Information Manager (CIM)** lets you store customers and their payment methods securely on Authorize.Net's servers, then charge them later **without re-handling card data**. This is the foundation for repeat purchases, one-click checkout, and saved cards. Because the card lives in the vault, your PCI scope stays minimal.

### The Three Building Blocks

| Object | What it stores | ID returned |
|--------|----------------|-------------|
| **Customer Profile** | The customer (id, email, description) | `customerProfileId` |
| **Customer Payment Profile** | A card or bank account + billTo | `customerPaymentProfileId` |
| **Customer Shipping Address** | A shipTo address | `customerAddressId` |

A profile can hold up to multiple payment profiles and shipping addresses, all referenced by their IDs.

### Profile Types: regular vs. guest

The `profileType` field accepts **`regular`** (persisted indefinitely) or **`guest`** (retained for **90 days** after last transaction use). Use `guest` for express checkout where you do not need a long-lived account.

### Creating a Profile with a Payment Method

The recommended pattern is to create the profile from an Accept.js **nonce** so no raw card touches your server:

```bash
curl -s https://apitest.authorize.net/xml/v1/request.api \
  -H "Content-Type: application/json" \
  -d '{
  "createCustomerProfileRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "profile": {
      "merchantCustomerId": "cust-555",
      "description": "Primary account",
      "email": "buyer@example.com",
      "paymentProfiles": {
        "customerType": "individual",
        "billTo": {
          "firstName": "Ada", "lastName": "Lovelace",
          "address": "1 Analytical Way", "city": "London",
          "state": "CA", "zip": "94016", "country": "US"
        },
        "payment": {
          "opaqueData": {
            "dataDescriptor": "COMMON.ACCEPT.INAPP.PAYMENT",
            "dataValue": "9471056021205027705001"
          }
        }
      }
    },
    "validationMode": "testMode"
  }
}'
```

Response (abbreviated):

```json
{
  "customerProfileId": "1812345678",
  "customerPaymentProfileIdList": ["1698765432"],
  "customerShippingAddressIdList": [],
  "validationDirectResponseList": ["1,1,1,This transaction has been approved...."],
  "messages": { "resultCode": "Ok", "message": [ { "code": "I00001", "text": "Successful." } ] }
}
```

#### validationMode

When you add a payment profile, the gateway can validate the card:

| validationMode | Behavior |
|----------------|----------|
| **none** | No validation. |
| **testMode** | Validates without sending to the processor. |
| **liveMode** | Sends a small validation transaction (auto-voided) to the processor. |

### Charging a Stored Profile

Once stored, charge the customer by referencing the profile and payment profile IDs — **no card data needed**:

```json
{
  "createTransactionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "transactionRequest": {
      "transactionType": "authCaptureTransaction",
      "amount": "29.99",
      "profile": {
        "customerProfileId": "1812345678",
        "paymentProfile": { "paymentProfileId": "1698765432" }
      }
    }
  }
}
```

The response is identical to a normal charge (with `transId`, `responseCode`, etc.).

### Adding a Payment Profile to an Existing Customer

```json
{
  "createCustomerPaymentProfileRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "customerProfileId": "1812345678",
    "paymentProfile": {
      "billTo": { "firstName": "Ada", "lastName": "Lovelace", "zip": "94016", "country": "US" },
      "payment": { "opaqueData": {
        "dataDescriptor": "COMMON.ACCEPT.INAPP.PAYMENT",
        "dataValue": "NEW_NONCE"
      } }
    },
    "validationMode": "liveMode"
  }
}
```

### Retrieving and Managing Profiles

| Operation | Request object | Purpose |
|-----------|----------------|---------|
| Get one profile | `getCustomerProfileRequest` | Returns profile + masked payment profiles |
| List all profile IDs | `getCustomerProfileIdsRequest` | Bulk reconciliation |
| Update profile | `updateCustomerProfileRequest` | Change email/description |
| Update payment | `updateCustomerPaymentProfileRequest` | Change card/billTo |
| Delete profile | `deleteCustomerProfileRequest` | Remove customer + all children |
| Delete payment | `deleteCustomerPaymentProfileRequest` | Remove one card |

Example fetch:

```json
{
  "getCustomerProfileRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "customerProfileId": "1812345678",
    "includeIssuerInfo": "true"
  }
}
```

Returned card numbers are always **masked** (e.g. `XXXX1111`); the real PAN is never exposed.

### Creating a Profile From a Past Transaction

If you already charged a card (Chapter 4) and want to vault it afterward, use `createCustomerProfileFromTransactionRequest` with the original `transId`:

```json
{
  "createCustomerProfileFromTransactionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "transId": "60123456789",
    "customer": { "merchantCustomerId": "cust-555", "email": "buyer@example.com" }
  }
}
```

### Common CIM Errors

| Code | Meaning |
|------|---------|
| `E00039` | A duplicate record (profile already exists for that merchantCustomerId). |
| `E00040` | The record (profile/payment profile) cannot be found. |
| `E00041` | Required field is missing (e.g. name or email). |

For `E00039`, the error text usually includes the existing `customerProfileId` so you can reuse it.

### Key Takeaways

- **CIM** vaults customers (Customer Profile) and their cards (Customer Payment Profile) on Authorize.Net, keeping cards off your server.
- Create profiles from an **Accept.js nonce** (`opaqueData`) to preserve low PCI scope.
- Charge stored customers by referencing **`customerProfileId` + `paymentProfileId`** — no card data needed.
- Use **`validationMode`** (none/testMode/liveMode) to control card validation when storing.
- Profiles are **`regular`** (permanent) or **`guest`** (90-day); returned card numbers are always masked.
