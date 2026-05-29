# Apple Pay
## 8. Handling Shipping, Contacts and Events

A great Apple Pay checkout is **dynamic**: when the user changes a shipping address or method inside the sheet, you recalculate totals, taxes, and available options in real time. This chapter covers requesting contact data, responding to selection events, and doing so privately and correctly on both web and in-app.

### Requesting the Right Data

Only ask for what you need — extra fields slow the user and raise privacy concerns.

| Web (Apple Pay JS) | In-app (PassKit) | Provides |
|--------------------|------------------|----------|
| `requiredShippingContactFields` | `requiredShippingContactFields` | Shipping name/address/email/phone |
| `requiredBillingContactFields` | `requiredBillingContactFields` | Billing address (for AVS) |
| `shippingMethods` | `shippingMethods` | Selectable delivery options |
| `shippingType` | `shippingType` | `shipping`, `delivery`, `storePickup`, `servicePickup` |

Field values (web): `'postalAddress'`, `'name'`, `'phone'`, `'email'`. In-app: `PKContactField.postalAddress`, `.name`, `.phoneNumber`, `.emailAddress`.

### Privacy: Coarse Address Before Authorization

Before the user authorizes, Apple gives you a **redacted** shipping contact — typically only **country, locality (city), administrative area (state), and postal code**, not the full street address. This is enough to compute tax and shipping. You receive the **full address only after authorization**. Design your tax/shipping logic to work from the coarse address.

### Web: Shipping Contact Selected

```javascript
session.onshippingcontactselected = (event) => {
  const contact = event.shippingContact; // coarse: country, postalCode, etc.

  if (!shipsTo(contact.countryCode)) {
    session.completeShippingContactSelection({
      errors: [new ApplePayError(
        'shippingContactInvalid', 'country',
        'We do not ship to this country.')],
      newTotal: currentTotal(),
      newLineItems: currentLineItems(),
    });
    return;
  }

  const methods = shippingMethodsFor(contact);
  const { lineItems, total } = recalc(contact, methods[0]);

  session.completeShippingContactSelection({
    newShippingMethods: methods,
    newLineItems: lineItems,
    newTotal: total,
  });
};
```

### Web: Shipping Method Selected

```javascript
session.onshippingmethodselected = (event) => {
  const method = event.shippingMethod; // { identifier, label, amount, detail }
  const { lineItems, total } = recalcForMethod(method);
  session.completeShippingMethodSelection({
    newLineItems: lineItems,
    newTotal: total,
  });
};
```

A shipping method is:

```javascript
{
  label: 'Express',
  detail: 'Arrives in 1-2 days',
  amount: '9.99',
  identifier: 'express',
}
```

### Web: Payment Method Selected (Card Changed)

Useful for surcharge/discount logic by card type (where permitted):

```javascript
session.onpaymentmethodselected = (event) => {
  const pm = event.paymentMethod; // { type: 'debit'|'credit'|..., network, displayName }
  const { lineItems, total } = recalcForCard(pm);
  session.completePaymentMethodSelection({ newLineItems: lineItems, newTotal: total });
};
```

### Web: Coupon Code (v15+)

```javascript
session.oncouponcodechanged = (event) => {
  const result = applyCoupon(event.couponCode);
  session.completeCouponCodeChange({
    newTotal: result.total,
    newLineItems: result.lineItems,
    newShippingMethods: result.methods,
    errors: result.error ? [result.error] : [],
  });
};
```

### In-App: Equivalent Delegate Methods

PassKit mirrors every web event with a delegate callback whose handler returns an **update object**.

```swift
func paymentAuthorizationController(
    _ controller: PKPaymentAuthorizationController,
    didSelectShippingContact contact: PKContact,
    handler completion: @escaping (PKPaymentRequestShippingContactUpdate) -> Void
) {
    guard let country = contact.postalAddress?.isoCountryCode,
          shipsTo(country) else {
        let err = PKPaymentRequest.paymentShippingAddressUnserviceableError(
            withLocalizedDescription: "We do not ship to this country.")
        completion(PKPaymentRequestShippingContactUpdate(
            errors: [err],
            paymentSummaryItems: currentSummaryItems(),
            shippingMethods: []))
        return
    }

    let methods = shippingMethods(for: contact)
    completion(PKPaymentRequestShippingContactUpdate(
        errors: nil,
        paymentSummaryItems: recalc(contact, methods.first),
        shippingMethods: methods))
}

func paymentAuthorizationController(
    _ controller: PKPaymentAuthorizationController,
    didSelectShippingMethod method: PKShippingMethod,
    handler completion: @escaping (PKPaymentRequestShippingMethodUpdate) -> Void
) {
    completion(PKPaymentRequestShippingMethodUpdate(
        paymentSummaryItems: recalc(forMethod: method)))
}
```

In-app shipping methods are `PKShippingMethod` (a `PKPaymentSummaryItem` subclass) with an `identifier` and `detail`:

```swift
let express = PKShippingMethod(label: "Express", amount: NSDecimalNumber(string: "9.99"))
express.identifier = "express"
express.detail = "Arrives in 1-2 days"
```

### Event/Handler Cross-Reference

| Concern | Web handler | In-app delegate method |
|---------|-------------|------------------------|
| Address changed | `onshippingcontactselected` | `didSelectShippingContact` |
| Method changed | `onshippingmethodselected` | `didSelectShippingMethod` |
| Card changed | `onpaymentmethodselected` | `didSelectPaymentMethod` |
| Coupon changed | `oncouponcodechanged` | `didChangeCouponCode` |
| Authorized | `onpaymentauthorized` | `didAuthorizePayment` |

### Rules That Prevent Hangs

- **Always resolve every event** by calling its `complete...`/handler, even when nothing changes. An unresolved event freezes the sheet.
- Keep recalculation **fast and synchronous where possible**; the user is waiting.
- Recompute the **grand total** every time line items change; the last summary item (in-app) and `newTotal` (web) must equal the sum.
- Use the provided **error objects** (`ApplePayError`, `PKPaymentError`) so the sheet highlights the offending field rather than failing opaquely.

### Key Takeaways

- Request only the **contact fields you need**; you receive a **coarse (redacted) address before authorization** and the full one only after.
- Every selection event (**shipping contact, method, card, coupon**) must be **resolved** with an update or the sheet hangs.
- Web uses `complete...Selection` updates; in-app uses **`PKPaymentRequest...Update`** objects via the handler.
- Recompute and return the **new total + line items + shipping methods** on each change.
- Surface field-specific problems with **`ApplePayError`** / **`PKPaymentError`** factories.
