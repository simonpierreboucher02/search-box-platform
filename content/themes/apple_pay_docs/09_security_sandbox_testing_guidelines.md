# Apple Pay
## 9. Security, Sandbox Testing and Apple Guidelines

This chapter covers the security model you must respect, how to test safely in Apple's **sandbox** environment, and the **Human Interface Guidelines (HIG)** and review requirements that govern how Apple Pay may be presented. Following these is required for App Store approval and for keeping merchant validation working.

### Security Model Essentials

| Principle | Why | How |
|-----------|-----|-----|
| Server-only merchant validation | Identity cert is a secret | Never call the validation URL from the browser |
| Server-only token decryption | Card data must not touch the client | Decrypt server-side or via PSP |
| Secret management | Leaked keys = fraud | Store keys in a vault/HSM, never in source |
| Amount integrity | Prevent tampering | Compare decrypted `transactionAmount` to your order |
| Replay protection | Tokens are single-use | Track `transactionId`, reject duplicates |
| SSRF protection | Server makes outbound calls | Whitelist the Apple validation host |
| TLS everywhere | Apple Pay JS requires HTTPS | Valid cert, modern TLS |

#### Don'ts

- Don't log the raw token, decrypted PAN, or cryptogram.
- Don't ship the merchant identity certificate or payment processing private key to the client or a public repo.
- Don't trust client-supplied amounts; always price the order server-side.
- Don't reuse a merchant session — it is single-use and expires in **5 minutes**.

### Sandbox Testing

Apple provides a **sandbox** so you can run full Apple Pay flows without moving real money.

#### Set Up a Sandbox Tester

1. In **App Store Connect** → **Users and Access** → **Sandbox** → **Testers**, click **+** and create a sandbox Apple Account (use an email you control, not a real Apple ID).
2. On the test device, **sign out** of the production Apple Account and sign in to the **sandbox account** (for Apple Pay, set it in Settings; recent iOS uses the sandbox account in the App Store/media settings while the device's Wallet enters sandbox mode automatically when the developer-provisioned merchant config is detected).
3. Add a **test card** to Wallet using Apple's published sandbox **test card numbers (FPANs)** for each network (Visa, Mastercard, Amex, Discover). Apple keeps an up-to-date list on the Apple Pay Sandbox Testing page; the current FPANs were refreshed in 2025.

#### What Sandbox Lets You Verify

- The payment sheet renders with your line items, shipping methods, and required fields.
- Merchant validation succeeds against Apple's sandbox gateway.
- Your backend receives a **real, decryptable sandbox token** so you can test decryption/PSP submission end to end (PSPs have matching test modes).
- Selection events (address, method, coupon) recalculate correctly.

#### Web Sandbox Notes

- Test in **Safari** on a sandbox-signed-in device or Mac with a paired iPhone.
- Your domain must still be **verified** (sandbox uses the same domain registration).
- Use your PSP's test keys so charges land in their test dashboards.

### Apple Pay on the Web Requirements Recap

| Requirement | Detail |
|-------------|--------|
| HTTPS | Mandatory for the JS API |
| Verified domain | Each subdomain registered |
| User gesture | Session must begin in a click handler |
| Supported browser | Safari (macOS/iOS/iPadOS) |
| Official button | Use Apple's button styles/component |

### Human Interface Guidelines

Apple enforces presentation rules; violating them can fail App Store review or marketing approval.

- **Use the provided buttons** (`PKPaymentButton`, `PayWithApplePayButton`, `<apple-pay-button>`). Don't draw your own Apple Pay button or alter the logo/wording.
- **Pick the right button type** — `buy`, `checkout`, `book`, `donate`, `subscribe`, `reload`, `addMoney`, `topUp`, `order`, `rent`, `support`, `contribute`, `tip`, `setUp`, `inStore`, `plain`. Use `setUp` when the user has no card.
- **Choose a style** (`black`, `white`, `whiteOutline`) with sufficient contrast against the background.
- **Respect sizing/padding** — don't shrink below the minimum or crowd the button.
- **Prominence** — Apple recommends presenting Apple Pay as the **first / express** option, above the fold, larger than or visually separated from other methods. Offer express checkout on product and cart pages.
- **Gather options first** — let users choose size/color/quantity before they reach the button, since Apple Pay completes immediately.
- **Localize** — the button auto-localizes via its `locale`/`type`.

### App Store Review Notes

- The **Merchant ID must be entitled** to the app; mismatches cause failures.
- Don't use Apple Pay to sell **digital goods/services consumed within the app** that require **In-App Purchase** — Apple Pay is for **physical goods and services** (e.g. groceries, ride-hailing, tickets, donations). Putting IAP-eligible content behind Apple Pay will be rejected.
- Provide working test instructions / sandbox details to reviewers if needed.

### Marketing Guidelines

When advertising acceptance, follow Apple's **Marketing Guidelines** for the Apple Pay mark and "Buy with Apple Pay" lockups; don't modify Apple's artwork.

### Key Takeaways

- Keep **validation and decryption server-side**, secrets in a vault, and protect against **replay, amount tampering, and SSRF**.
- Use **App Store Connect sandbox testers** plus Apple's **test card FPANs** to run full flows without real money; PSPs provide matching test modes.
- Web still needs **HTTPS, a verified domain, a user gesture, and Safari**.
- Always use **Apple's official buttons** with the correct **type and style**, presented **prominently**.
- Apple Pay is for **physical goods/services**, not content that requires **In-App Purchase**.
- Follow the **HIG and Marketing Guidelines** to pass review and protect the brand.
