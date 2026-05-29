# Google Pay
## 5. Rendering the Google Pay Button & Branding

The Google Pay button is **brand-controlled**. You may not draw your own; you must use the official asset via **`createButton()`** (web) or the supported button view (Android), and follow the **brand guidelines**. This document shows how to render the button correctly and stay compliant — non-compliant buttons are a common reason production access is rejected.

### Web: createButton()

The **`createButton()`** method returns a styled `<button>` element with the current Google Pay branding, the correct SVG mark from Google's CDN, and a click handler.

```js
function addGooglePayButton() {
  const client = getGooglePaymentsClient();
  const button = client.createButton({
    onClick: onGooglePaymentButtonClicked,   // your handler -> loadPaymentData
    allowedPaymentMethods: [baseCardPaymentMethod], // enables dynamic card art
    buttonColor: 'default',     // 'default' | 'black' | 'white'
    buttonType: 'buy',          // see table below
    buttonRadius: 4,            // corner radius in px (optional)
    buttonSizeMode: 'static'    // 'static' | 'fill'
  });
  document.getElementById('gpay-container').appendChild(button);
}
```

> Passing **`allowedPaymentMethods`** to `createButton()` lets the button show **dynamic card art** — when the user has an eligible card, the button can display the card network and last four digits.

#### buttonType Values

| `buttonType` | Rendered text | Use when |
|--------------|---------------|----------|
| `buy` | "Buy with [G Pay]" | Standard product purchase |
| `book` | "Book with [G Pay]" | Reservations / travel |
| `checkout` | "Checkout with [G Pay]" | Cart checkout |
| `donate` | "Donate with [G Pay]" | Donations |
| `order` | "Order with [G Pay]" | Food / ordering |
| `pay` | "Pay with [G Pay]" | Generic pay |
| `subscribe` | "Subscribe with [G Pay]" | Subscriptions |
| `plain` | Logo only | When context already says "pay" |

#### buttonColor Values

| `buttonColor` | Appearance | Recommended background |
|---------------|------------|------------------------|
| `default` | Google's recommended color for the theme | Any |
| `black` | Dark button | Light backgrounds |
| `white` | Light button (with border) | Dark/colored backgrounds |

Choose the color with the **highest contrast** against your page. On a white page use `black`; on a dark page use `white`.

### Brand Compliance Rules

These are enforced during review. Violating them blocks production access.

- **Use the official button only.** Never recreate the mark, recolor it, change the font, rotate, add effects, or alter proportions.
- **Minimum clear space:** keep at least **8 dp** of empty space on all sides of the button. No graphics or text may intrude.
- **Minimum size:** the button must remain legible; do not shrink it below the minimum the asset defines. `buttonSizeMode: 'fill'` lets it match a container width but respect minimums.
- **Do not crop or distort** the button or its mark.
- **Call to action consistency:** the button text (`buttonType`) should match the action it performs.
- **Equal prominence:** if you offer other express checkout buttons (e.g., another wallet), the Google Pay button should not be visually de-emphasized relative to them.
- **High contrast:** the chosen `buttonColor` must contrast clearly with the background.

### Android: the Button

On Android, add the Google Pay button via the provided layout asset. With Play Services Wallet, you include the button resource and toggle visibility based on `isReadyToPay()`.

```xml
<!-- res/layout/activity_checkout.xml -->
<include
    android:id="@+id/googlePayButton"
    layout="@layout/buy_with_googlepay_button"
    android:visibility="gone" />
```

```kotlin
// Show only after isReadyToPay() returns true
fun setGooglePayAvailable(available: Boolean) {
    binding.googlePayButton.root.visibility =
        if (available) View.VISIBLE else View.GONE
}

binding.googlePayButton.root.setOnClickListener { requestPayment() }
```

#### Jetpack Compose

For Compose, Google provides a **`PayButton`** composable in the `com.google.pay.button:compose-pay-button` artifact:

```kotlin
import com.google.pay.button.PayButton
import com.google.pay.button.ButtonType
import com.google.pay.button.ButtonTheme

PayButton(
    onClick = { requestPayment() },
    allowedPaymentMethods = allowedPaymentMethodsJson, // JSON string
    type = ButtonType.Buy,
    theme = ButtonTheme.Dark,
    radius = 8.dp,
    modifier = Modifier.fillMaxWidth()
)
```

### Placement & Visibility Logic

The golden rule: **render the button only when `isReadyToPay()` is true.** Pattern:

```js
client.isReadyToPay(getIsReadyToPayRequest())
  .then(res => {
    if (res.result) {
      addGooglePayButton();
    } else {
      showStandardCardForm(); // graceful fallback
    }
  });
```

Place the button **above the fold** in the checkout where express payment is expected, and provide a **fallback** (regular card form, other methods) for users who are not ready to pay.

### Common Mistakes

| Mistake | Fix |
|---------|-----|
| Hand-drawn / restyled button | Use `createButton()` / official asset |
| Button shown when `isReadyToPay()` is false | Gate visibility on the result |
| `buttonColor: 'white'` on white background | Use `black` for contrast |
| No clear space around button | Maintain 8 dp margin |
| `buttonType` mismatched to action | Match text to the actual flow |

### Key Takeaways

- Always render the button with **`createButton()`** (web), the **button layout** (Android Views), or the **`PayButton`** composable (Compose) — never a custom recreation.
- Pass **`allowedPaymentMethods`** to `createButton()` to enable **dynamic card art**.
- Pick **`buttonType`** to match the action and **`buttonColor`** for **maximum contrast** with your background.
- Maintain **8 dp clear space**, respect minimum size, and never distort the mark.
- **Gate button visibility** on `isReadyToPay()` and provide a graceful fallback.
- Non-compliant branding is a leading cause of **production-access rejection**.
