# Plaid
## 7. Identity & Income Verification

This chapter covers the products used to **confirm who a user is** and **how much they earn**. **Identity** returns the account holder's contact details straight from the bank. **Identity Verification (IDV)** is a standalone KYC flow with document and selfie checks. **Income** verifies earnings from payroll providers or bank deposits. Together they power onboarding, lending, and compliance use cases.

### Identity: Account Holder Data

The `/identity/get` endpoint returns the name, email, phone, and address on file at the institution for each account. This is the cheapest way to confirm an account belongs to your user.

```bash
curl -X POST https://sandbox.plaid.com/identity/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef..."
  }'
```

```json
{
  "accounts": [
    {
      "account_id": "BxBXxLj1m4HMXBm9WZZmCWVbPjX16EHwv99vp",
      "owners": [
        {
          "names": ["Alberta Bobbeth Charleson"],
          "emails": [{ "data": "accountholder0@example.com", "primary": true, "type": "primary" }],
          "phone_numbers": [{ "data": "1112223333", "primary": true, "type": "home" }],
          "addresses": [
            {
              "data": {
                "street": "2992 Cameron Road",
                "city": "Malakoff",
                "region": "NY",
                "postal_code": "14236",
                "country": "US"
              },
              "primary": true
            }
          ]
        }
      ]
    }
  ],
  "item": { "item_id": "M5eVJq..." }
}
```

A common onboarding check is **name matching**: compare the bank-provided `owners[].names` to the name your user entered, normalizing case and punctuation. Plaid also offers `/identity/match` to score the similarity automatically.

```js
const resp = await plaidClient.identityGet({ access_token: accessToken });
const bankName = resp.data.accounts[0].owners[0].names[0];
const matches = normalize(bankName) === normalize(user.fullName);
```

### Identity Verification (IDV)

Identity Verification is a **separate, KYC-focused** product — distinct from the bank-data `Identity` product above. It runs a hosted flow that can include government ID document capture, selfie/liveness checks, data source verification, and watchlist (AML/sanctions) screening.

IDV uses its own session model rather than the standard access_token. You create a session, the user completes it in Link or a hosted page, and you read the result:

```bash
curl -X POST https://sandbox.plaid.com/identity_verification/create \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "template_id": "idvtmp_4FrXJvfQU3zGUR",
    "gave_consent": true,
    "is_shareable": true,
    "user": {
      "client_user_id": "user-internal-id-12345",
      "email_address": "user@example.com"
    }
  }'
```

The response includes an `id` and a `status`. You then retrieve the outcome:

```bash
curl -X POST https://sandbox.plaid.com/identity_verification/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "identity_verification_id": "idv_52xR9LKo77r1Np"
  }'
```

The `status` field progresses through values such as `active`, `success`, and `failed`, with detailed sub-steps (`documentary_verification`, `selfie_check`, `kyc_check`, `watchlist_screening`) each carrying their own status. Configure which steps run via a **template** in the Dashboard.

### Income Verification

Plaid Income verifies a user's earnings, which is essential for lending, leasing, and underwriting. There are two complementary sources.

#### Payroll Income

Pulls structured pay data directly from payroll providers (employer, gross/net pay, pay frequency):

```bash
curl -X POST https://sandbox.plaid.com/credit/payroll_income/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "user_token": "user-sandbox-..."
  }'
```

#### Bank Income

Derives income by analyzing recurring deposits in a connected bank account — useful when payroll connectivity is unavailable:

```bash
curl -X POST https://sandbox.plaid.com/credit/bank_income/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "user_token": "user-sandbox-..."
  }'
```

Note that Income products use a **`user_token`** (representing a person across multiple Items) rather than a single `access_token`. You create one with `/user/create` and pass it when generating the `link_token` for income flows. Plaid's Income Insights engine adds categorization accuracy, automatic refresh, and configurable rules for treating different income sources.

### Choosing the Right Product

| Need | Product | Endpoint |
|------|---------|----------|
| Confirm name/address on a bank account | Identity | `/identity/get` |
| Score name match automatically | Identity | `/identity/match` |
| Full KYC with ID + selfie + AML | Identity Verification | `/identity_verification/create` |
| Verify employer & paycheck data | Payroll Income | `/credit/payroll_income/get` |
| Estimate income from deposits | Bank Income | `/credit/bank_income/get` |

### Compliance Considerations

Identity and income data are highly sensitive PII. Only request these products when you have a legitimate, disclosed purpose, capture explicit user consent (`gave_consent: true` for IDV), minimize what you store, and respect data-retention limits. These obligations are expanded in chapter 9.

### Key Takeaways

- **Identity** (`/identity/get`) returns bank-held name, email, phone, and address — ideal for cheap name-match onboarding.
- **Identity Verification** is a separate KYC product (document, selfie, watchlist) using `/identity_verification/create` and `/identity_verification/get` with Dashboard templates.
- **Income** verifies earnings via **payroll** (`/credit/payroll_income/get`) or **bank deposits** (`/credit/bank_income/get`), both keyed by a **user_token**.
- Pick the product that matches your assurance need; bank Identity is lightweight, IDV is full KYC.
- All identity/income data is sensitive PII — require consent, minimize storage, and follow retention rules.
