# Google Pay
## 2. Setup & the Google Pay Business Console

Before you write integration code, you must prepare two things: a **development environment** that uses the `TEST` mode (no account required), and a **production registration** in the **Google Pay & Wallet Console** (often called the *Google Pay Business Console*). This document walks through both, plus the merchant identifiers your code will reference.

### The Two Environments

The Google Pay API exposes an **`environment`** setting that controls everything downstream:

| Environment | Value | Purpose | Real charges? | Merchant ID required? |
|-------------|-------|---------|---------------|------------------------|
| Test | `TEST` | Development & QA | No | No |
| Production | `PRODUCTION` | Live customers | Yes | Yes |

In `TEST` mode, Google's payment sheet returns **dummy, non-chargeable cards**, and `isReadyToPay()` works without any registration. You can build and demo your entire flow before ever opening the Console. **Always start in `TEST`.**

```js
const paymentsClient = new google.payments.api.PaymentsClient({
  environment: 'TEST' // switch to 'PRODUCTION' only after Console approval
});
```

### Step 1 — Build & Test First

You do **not** need a Google Pay Business Console account to develop. Implement the whole flow (files 03–08) against `environment: 'TEST'`. This avoids blocking engineering on business onboarding.

### Step 2 — Create a Google Pay Business Console Account

Go to **pay.google.com/business/console**. Sign in with the Google Account that should own the integration. You will:

1. Accept the **Google Pay API Terms of Service**.
2. Create a **business profile** (legal business name, support contact, business website, customer support email/phone). This information is shown to users and must be accurate.
3. Receive a **Merchant ID** — a numeric identifier (sometimes shown as `BCR2DN...` style) used in your production `merchantInfo`.

### Step 3 — Configure the Integration

Inside the Console, under your business, you register your **integration(s)**:

- **Web integration** — you declare the domain(s) where Google Pay will run. Google verifies you control the domain.
- **Android integration** — you declare the app's **package name** and **SHA-256 signing certificate fingerprint** (the same one you use for Play signing).

You then specify your **processor / gateway** so Google knows your tokenization setup matches a supported gateway.

### Step 4 — Request Production Access

Production access for **web** requires submitting your integration for review. Google checks that:

- The **Google Pay button** follows brand guidelines (see file 05).
- The checkout flow behaves correctly.
- `isReadyToPay()` gates the button correctly.
- Screenshots of the live integration are provided.

Android integrations also go through a review/allowlisting step before `PRODUCTION` returns real cards. Until approved, `PRODUCTION` on Android returns only test-eligible data.

### The Merchant Identifiers Your Code Uses

Your `merchantInfo` block ties code to the Console registration:

```js
const merchantInfo = {
  merchantId: '12345678901234567890',   // from the Console; required in PRODUCTION
  merchantName: 'Example Merchant'       // shown in the payment sheet
};
```

| Field | TEST | PRODUCTION |
|-------|------|------------|
| `merchantId` | Ignored / optional | **Required** (must match Console) |
| `merchantName` | Shown ("Pay (US$1.00)" style in test) | Shown to the user; should be your trading name |

> Note: `merchantId` is distinct from your **gateway merchant ID** (e.g. your Stripe/Adyen account ID), which lives inside `tokenizationSpecification.parameters` (see file 04). Do not confuse the two.

### Loading the Library

**Web** — add the script once, near the end of `<body>`, and only load Google Pay logic after it resolves:

```html
<script
  async
  src="https://pay.google.com/gp/p/js/pay.js"
  onload="onGooglePayLoaded()">
</script>
```

```js
function onGooglePayLoaded() {
  // google.payments.api.PaymentsClient is now available
}
```

**Android** — add the Wallet dependency in `build.gradle`:

```kotlin
dependencies {
    implementation("com.google.android.gms:play-services-wallet:19.4.0")
}
```

And enable the Wallet metadata in `AndroidManifest.xml`:

```xml
<application ...>
  <meta-data
      android:name="com.google.android.gms.wallet.api.enabled"
      android:value="true" />
</application>
```

### Environment Promotion Checklist

When you flip from `TEST` to `PRODUCTION`, change **all** of the following, ideally driven by a single config flag:

- [ ] `environment` set to `PRODUCTION`
- [ ] Real `merchantId` from the Console present in `merchantInfo`
- [ ] Gateway/processor credentials in `tokenizationSpecification` point to your live account
- [ ] Domain (web) verified / app fingerprint (Android) registered
- [ ] Production access granted by Google review
- [ ] Backend processing path points to PSP **live** keys, not sandbox

A common production outage is mixing a `PRODUCTION` Google Pay environment with **sandbox PSP keys** (or vice versa). Keep these in sync via environment variables.

### Roles & Permissions in the Console

The Console supports multiple users with roles (Admin, Developer, Viewer, etc.). Grant least privilege: developers rarely need full admin. The owning Google Account should be a shared/service account your organization controls, not an individual employee's personal account.

### Key Takeaways

- Develop entirely in **`TEST`** mode — no Console account needed; cards returned are non-chargeable dummies.
- Open the **Google Pay & Wallet (Business) Console** to get a **Merchant ID** and register a business profile shown to users.
- Register a **web domain** or an Android **package name + SHA-256 fingerprint**, then **request production access** (subject to Google review).
- `merchantInfo.merchantId` (Google's ID) is **different** from the **gateway merchant ID** in your tokenization spec.
- Load `pay.js` on web or `play-services-wallet` (19.x+) plus the Wallet manifest `meta-data` on Android.
- Promote `TEST → PRODUCTION` atomically and keep **PSP keys in sync** with the Google Pay environment.
