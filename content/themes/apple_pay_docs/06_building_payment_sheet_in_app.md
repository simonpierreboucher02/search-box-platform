# Apple Pay
## 6. Building the Payment Sheet In-App (PKPaymentRequest)

In-app Apple Pay uses the **PassKit** framework. You build a `PKPaymentRequest`, present it with **`PKPaymentAuthorizationController`**, and receive an encrypted `PKPaymentToken` when the user authorizes. This chapter builds a complete in-app flow in Swift. (Web flows are in Chapters 4 and 5; token processing is in Chapter 7.)

### PassKit Building Blocks

| Type | Role |
|------|------|
| `PKPaymentRequest` | Describes the payment (amount, networks, capabilities, required fields) |
| `PKPaymentAuthorizationController` | Presents the system sheet; UIKit-free, works in watchOS/SiriKit |
| `PKPaymentAuthorizationViewController` | UIKit view-controller variant |
| `PKPaymentButton` | Official Apple Pay / "Set up Apple Pay" button |
| `PKPayment` | Result delivered on authorization (contains the token) |
| `PKPaymentToken` | Holds `paymentData` (the encrypted token) |

Prefer **`PKPaymentAuthorizationController`** for new code: it does not depend on UIKit, so it works in watchOS apps and app extensions.

### Checking Capability and Showing the Button

```swift
import PassKit

let supportedNetworks: [PKPaymentNetwork] = [.visa, .masterCard, .amex, .discover]

func canMakePayments() -> Bool {
    PKPaymentAuthorizationController.canMakePayments()
}

func canPayWithCard() -> Bool {
    PKPaymentAuthorizationController
        .canMakePayments(usingNetworks: supportedNetworks)
}
```

- `canMakePayments()` — device supports Apple Pay.
- `canMakePayments(usingNetworks:)` — user has a usable card on a supported network. If `false` but `canMakePayments()` is `true`, show a **"Set up Apple Pay"** button instead of a buy button.

Use the official button:

```swift
let button: PKPaymentButton
if canPayWithCard() {
    button = PKPaymentButton(paymentButtonType: .buy, paymentButtonStyle: .black)
} else {
    button = PKPaymentButton(paymentButtonType: .setUp, paymentButtonStyle: .black)
}
button.addTarget(self, action: #selector(startPayment), for: .touchUpInside)
```

In SwiftUI, use `PayWithApplePayButton`:

```swift
import PassKit
import SwiftUI

PayWithApplePayButton(.buy) {
    // configure and present the controller here
} onPaymentAuthorizationChange: { phase in
    // handle phases
}
.frame(height: 48)
.payWithApplePayButtonStyle(.black)
```

### Building the PKPaymentRequest

```swift
func makePaymentRequest() -> PKPaymentRequest {
    let request = PKPaymentRequest()
    request.merchantIdentifier = "merchant.com.example.store"
    request.supportedNetworks = supportedNetworks
    request.merchantCapabilities = [.threeDSecure] // .credit, .debit also available
    request.countryCode = "US"
    request.currencyCode = "USD"

    request.paymentSummaryItems = [
        PKPaymentSummaryItem(label: "Subtotal", amount: NSDecimalNumber(string: "38.00")),
        PKPaymentSummaryItem(label: "Shipping", amount: NSDecimalNumber(string: "4.00")),
        // The LAST item is the grand total shown to the user
        PKPaymentSummaryItem(label: "Example Store", amount: NSDecimalNumber(string: "42.00")),
    ]

    request.requiredShippingContactFields = [.postalAddress, .name, .emailAddress]
    request.requiredBillingContactFields = [.postalAddress]
    return request
}
```

Key points:

- **`merchantIdentifier`** must match an entitled Merchant ID (Chapter 2).
- The **last** `paymentSummaryItem` is treated as the **grand total**; its `amount` must equal the sum of the others.
- `merchantCapabilities` must include **`.threeDSecure`**.
- Use `NSDecimalNumber` for money — never `Double`.

### Presenting the Sheet

```swift
@objc func startPayment() {
    let request = makePaymentRequest()
    let controller = PKPaymentAuthorizationController(paymentRequest: request)
    controller.delegate = self
    controller.present { presented in
        if !presented { /* failed to present; fall back to other checkout */ }
    }
}
```

### Implementing the Delegate

```swift
extension CheckoutViewController: PKPaymentAuthorizationControllerDelegate {

    // Called when the user authorizes (Face ID / Touch ID succeeded).
    func paymentAuthorizationController(
        _ controller: PKPaymentAuthorizationController,
        didAuthorizePayment payment: PKPayment,
        handler completion: @escaping (PKPaymentAuthorizationResult) -> Void
    ) {
        let tokenData = payment.token.paymentData // encrypted EC_v1 token
        let base64 = tokenData.base64EncodedString()

        sendToBackend(base64Token: base64,
                      billing: payment.billingContact,
                      shipping: payment.shippingContact) { success in
            let status: PKPaymentAuthorizationStatus = success ? .success : .failure
            completion(PKPaymentAuthorizationResult(status: status, errors: nil))
        }
    }

    // Always implement: dismiss the controller when finished.
    func paymentAuthorizationControllerDidFinish(
        _ controller: PKPaymentAuthorizationController
    ) {
        controller.dismiss()
    }
}
```

- The **`completion`/handler** is mandatory; the sheet shows a spinner until you call it, then shows a check or error. Return within a few seconds.
- `paymentAuthorizationControllerDidFinish` is where you **dismiss** the controller, whether the user paid or cancelled.

### Returning Granular Errors

If your backend rejects the payment because of, say, an unsupported shipping address, surface a `PKPaymentError` so the sheet highlights the field:

```swift
let error = PKPaymentRequest.paymentShippingAddressUnserviceableError(
    withLocalizedDescription: "We do not deliver to this address."
)
completion(PKPaymentAuthorizationResult(status: .failure, errors: [error]))
```

Helper factories include `paymentBillingAddressInvalidError`, `paymentShippingAddressInvalidError`, and `paymentContactInvalidError`.

### Recurring and Deferred Payments

For subscriptions or scheduled charges, use **`PKRecurringPaymentRequest`** (set on `request.recurringPaymentRequest`) or `PKDeferredPaymentRequest`. These present the recurring terms in the sheet and are required by Apple for merchant-initiated future charges.

### Key Takeaways

- In-app Apple Pay uses **PassKit**; prefer **`PKPaymentAuthorizationController`** (UIKit-free) over the view-controller variant.
- Check **`canMakePayments()`** vs **`canMakePayments(usingNetworks:)`** to choose **buy** vs **set up** buttons.
- The **last** `paymentSummaryItem` is the **grand total**; use `NSDecimalNumber` for amounts.
- The encrypted token is at **`payment.token.paymentData`**; base64-encode and send it to your backend.
- You **must** call the authorization **handler** and dismiss in **`...DidFinish`**.
- Use **`PKPaymentError`** factories to highlight specific field problems; use **`PKRecurringPaymentRequest`** for subscriptions.
