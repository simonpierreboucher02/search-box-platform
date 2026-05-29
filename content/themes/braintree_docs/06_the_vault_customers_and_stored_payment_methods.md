# Braintree
## 6. The Vault (Customers & Stored Payment Methods)

The **Vault** is Braintree's secure storage for **customers** and their **payment methods**. Vaulting lets you charge a returning customer without asking them to re-enter card details, and it is a prerequisite for **recurring billing**. This chapter covers customers, payment method tokens, and the full create/read/update/delete lifecycle.

### Why Use the Vault

- **Repeat purchases** without re-collecting card data.
- **Recurring billing / subscriptions** (chapter 07) require a vaulted payment method.
- **Reduced friction** and higher conversion for returning users.
- Data is **encrypted by Braintree** and referenced by a permanent **payment method token**, so your PCI scope stays minimal.

### Core Objects

| Object | Purpose | Identifier |
|--------|---------|------------|
| **Customer** | A person/account; can hold many payment methods and addresses. | `customer.id` |
| **Payment method** | A vaulted card, PayPal account, etc. | `paymentMethod.token` |
| **Address** | A billing/shipping address attached to a customer. | `address.id` |

A nonce is one-time; a **payment method token is permanent** and reusable across many transactions.

### Creating a Customer (with a payment method)

You can create a customer and vault a payment method in a single call by passing a nonce.

**Node.js:**

```javascript
const result = await gateway.customer.create({
  firstName: "Jane",
  lastName: "Doe",
  email: "jane@example.com",
  paymentMethodNonce: nonceFromClient,
  creditCard: { options: { verifyCard: true } },
});

if (result.success) {
  const customerId = result.customer.id;
  const token = result.customer.paymentMethods[0].token; // reusable
}
```

**Ruby:**

```ruby
result = Braintree::Customer.create(
  first_name: "Jane",
  last_name: "Doe",
  email: "jane@example.com",
  payment_method_nonce: nonce_from_client
)
customer_id = result.customer.id if result.success?
```

### Adding a Payment Method to an Existing Customer

Use `paymentMethod.create` to vault additional cards or wallets onto a customer.

```javascript
const result = await gateway.paymentMethod.create({
  customerId: "the_customer_id",
  paymentMethodNonce: nonceFromClient,
  options: {
    verifyCard: true,
    makeDefault: true, // become the customer's default method
  },
});

const token = result.paymentMethod.token;
```

> **`verifyCard: true`** runs a zero/low-value verification to confirm the card is valid **before** it is stored — strongly recommended when vaulting.

### Charging a Stored Payment Method

Once vaulted, charge by **token** instead of a nonce.

```javascript
const result = await gateway.transaction.sale({
  amount: "49.00",
  paymentMethodToken: "the_stored_token",
  options: { submitForSettlement: true },
});
```

Alternatively charge by **customer** using their default method:

```javascript
const result = await gateway.transaction.sale({
  amount: "49.00",
  customerId: "the_customer_id",
  options: { submitForSettlement: true },
});
```

### Finding and Reading Vault Records

```javascript
// Look up a customer
const customer = await gateway.customer.find("the_customer_id");
console.log(customer.email);
customer.paymentMethods.forEach((pm) => {
  console.log(pm.token, pm.constructor.name); // e.g. CreditCard, PayPalAccount
});

// Look up a single payment method
const pm = await gateway.paymentMethod.find("the_stored_token");
```

### Updating Vault Records

```javascript
// Update customer details
await gateway.customer.update("the_customer_id", {
  email: "new-email@example.com",
});

// Update a card (e.g. new expiration) — pass a new nonce or fields
await gateway.paymentMethod.update("the_stored_token", {
  billingAddress: { postalCode: "94107" },
  options: { verifyCard: true },
});
```

### Deleting Vault Records

```javascript
// Remove a single payment method
await gateway.paymentMethod.delete("the_stored_token");

// Remove a customer (and all their payment methods)
await gateway.customer.delete("the_customer_id");
```

> Deleting a customer also deletes their stored payment methods. If active **subscriptions** reference a payment method, deletion may fail or cancel them — handle this case explicitly.

### Vaulting from a Sale

You can store the payment method as a side effect of a successful charge instead of vaulting separately:

```javascript
const result = await gateway.transaction.sale({
  amount: "49.00",
  paymentMethodNonce: nonceFromClient,
  customerId: "the_customer_id",       // attach to this customer
  options: {
    submitForSettlement: true,
    storeInVaultOnSuccess: true,        // vault only if the sale succeeds
  },
});
```

### Showing Saved Methods in the Client

When you generate a **client token** scoped to a `customerId` (chapter 02), the **Drop-in UI** automatically displays that customer's saved payment methods, letting them pick a stored card or add a new one — no extra UI work required.

```javascript
// server
gateway.clientToken.generate({ customerId: "the_customer_id" }, (err, response) => {
  // pass response.clientToken to Drop-in; saved methods appear automatically
});
```

### Vault Object Relationships

```
Customer (id)
  ├── PaymentMethod (token)  ── default
  ├── PaymentMethod (token)
  ├── Address (id)
  └── Subscription (id)  ──> references a PaymentMethod token
```

### Key Takeaways

- The **Vault** stores **customers** and **payment methods**, referenced by a permanent, reusable **payment method token**.
- Vaulting exchanges a one-time **nonce** for a token via `customer.create` or `paymentMethod.create`; use **`verifyCard: true`** to validate cards on store.
- Charge stored methods with `paymentMethodToken` (or `customerId` for the default method).
- Full lifecycle is supported: **find**, **update**, and **delete** customers and payment methods.
- `storeInVaultOnSuccess` vaults a payment method as part of a successful sale.
- A **customer-scoped client token** makes Drop-in show saved methods automatically; the Vault is the foundation for **subscriptions** (chapter 07).
