# Lemon Squeezy
## 4. Checkouts & the Lemon.js Overlay

A **checkout** is the purchase session a customer completes. Lemon Squeezy gives you three ways to present one: a static **buy-now URL**, a fully **custom checkout created via the API**, and the **Lemon.js overlay** that opens the checkout in a modal on top of your own page. This chapter covers all three plus passing custom data and pre-filling fields.

### Three Ways to Sell

| Approach | When to use |
|----------|-------------|
| Buy-now URL | Simplest links, marketing pages, no backend needed |
| API-created checkout | Per-customer pricing, custom data, prefilled fields, expiry |
| Lemon.js overlay | Keep users on your site; modal checkout over any link |

### Buy-Now URLs

Every variant has a hosted checkout link of the form:

```
https://{store}.lemonsqueezy.com/checkout/buy/{variant_id}
```

You can append query parameters to prefill and configure it without any API call:

```
https://my-store.lemonsqueezy.com/checkout/buy/100
  ?checkout[email]=jane@example.com
  &checkout[name]=Jane%20Doe
  &checkout[custom][user_id]=42
  &embed=1               # use embedded/overlay-friendly mode
  &media=0               # hide product media
  &discount=0            # hide the discount field
```

### Creating a Checkout via the API

For dynamic scenarios (custom price, server-known user IDs, expiring links), POST to `/v1/checkouts`. The response includes a unique `url` you redirect to or open in the overlay.

```bash
curl -X POST "https://api.lemonsqueezy.com/v1/checkouts" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "data": {
      "type": "checkouts",
      "attributes": {
        "custom_price": 2500,
        "product_options": {
          "name": "Pro Plan (Launch Offer)",
          "description": "Limited-time launch pricing",
          "redirect_url": "https://app.example.com/welcome",
          "receipt_button_text": "Go to dashboard",
          "receipt_thank_you_note": "Thanks for going Pro!",
          "enabled_variants": [100]
        },
        "checkout_options": {
          "embed": true,
          "media": false,
          "logo": true,
          "dark": false,
          "locale": "en"
        },
        "checkout_data": {
          "email": "jane@example.com",
          "name": "Jane Doe",
          "custom": {
            "user_id": "42",
            "plan": "pro"
          }
        },
        "expires_at": "2026-06-30T23:59:59Z",
        "preview": false,
        "test_mode": true
      },
      "relationships": {
        "store":   { "data": { "type": "stores",   "id": "1" } },
        "variant": { "data": { "type": "variants", "id": "100" } }
      }
    }
  }'
```

The response:

```json
{
  "data": {
    "type": "checkouts",
    "id": "c1a2b3c4-...",
    "attributes": {
      "store_id": 1,
      "variant_id": 100,
      "custom_price": 2500,
      "url": "https://my-store.lemonsqueezy.com/checkout/custom/c1a2b3c4-...",
      "expires_at": "2026-06-30T23:59:59Z",
      "test_mode": true
    }
  }
}
```

### Important Checkout Attributes

| Field | Purpose |
|-------|---------|
| `custom_price` | Override price (cents). For subscriptions, applies to all renewals |
| `product_options.enabled_variants` | Restrict which variants appear; empty = all |
| `product_options.redirect_url` | Where to send the buyer after success |
| `checkout_options.embed` | `true` to make the URL overlay-ready |
| `checkout_options.locale` | ISO 639 code (`en`, `fr`, `de`…); overrides store/browser locale |
| `checkout_data.email` / `name` | Prefilled customer fields |
| `checkout_data.discount_code` | Auto-apply a discount |
| `checkout_data.variant_quantities` | Set quantities for multi-item checkouts |
| `checkout_data.custom` | Your own key/values, echoed back in webhooks |
| `expires_at` | Auto-expire the link (great for time-limited offers) |
| `preview` | `true` returns price/tax preview data without a live link |

### Passing Custom Data (Critical for Provisioning)

The **`checkout_data.custom`** object is how you connect a purchase back to a user in your own system. Whatever you put there is returned in the resulting order/subscription and in **webhook payloads** under `meta.custom_data`. This is the canonical way to answer "which of my users just paid?"

```js
checkout_data: {
  custom: { user_id: "42", workspace_id: "ws_88" }
}
```

> Custom data is **string key/values**. Send your internal IDs, not sensitive data. Always validate it server-side when you receive the webhook.

### Lemon.js: The Checkout Overlay

**Lemon.js** is a tiny (~2.3 kB) client library that opens checkouts in a modal overlay on top of your own page, so buyers never visually leave your site. Include it via CDN:

```html
<script src="https://app.lemonsqueezy.com/js/lemon.js" defer></script>
```

#### Declarative usage

Any anchor tag with the class **`lemonsqueezy-button`** automatically opens as an overlay when clicked. Point it at an `embed`-enabled checkout URL:

```html
<a
  href="https://my-store.lemonsqueezy.com/checkout/buy/100?embed=1"
  class="lemonsqueezy-button"
>
  Buy Pro Plan
</a>
```

#### Programmatic usage

Open any checkout URL from code with `LemonSqueezy.Url.Open()`:

```html
<script src="https://app.lemonsqueezy.com/js/lemon.js" defer></script>
<button id="buy">Upgrade</button>
<script>
  document.getElementById("buy").addEventListener("click", async () => {
    // Get a per-user checkout URL from YOUR backend (which calls the API)
    const res = await fetch("/api/create-checkout", { method: "POST" });
    const { url } = await res.json();
    window.LemonSqueezy.Url.Open(url);
  });
</script>
```

#### Using Lemon.js with frameworks (React/Vue/etc.)

In SPA frameworks, the script may load before your component mounts, so the auto-init misses your buttons. Re-initialize after render with **`window.createLemonSqueezy()`**:

```jsx
import { useEffect } from "react";

export default function BuyButton({ checkoutUrl }) {
  useEffect(() => {
    // Safe to call multiple times
    window.createLemonSqueezy?.();
  }, []);

  return (
    <a href={`${checkoutUrl}?embed=1`} className="lemonsqueezy-button">
      Buy now
    </a>
  );
}
```

#### Handling overlay events

Lemon.js emits events you can hook for analytics or in-app UX. Initialize with an event callback:

```html
<script>
  window.lemonSqueezyConfig = {
    eventHandler: (event) => {
      // event.event is e.g. "Checkout.Success", "PaymentMethodUpdate.*"
      if (event.event === "Checkout.Success") {
        // Optimistically update UI; still wait for the webhook for fulfillment
        console.log("Order:", event.data?.order);
      }
    },
  };
</script>
<script src="https://app.lemonsqueezy.com/js/lemon.js" defer></script>
```

You can also close the overlay programmatically with `window.LemonSqueezy.Url.Close()`.

> **Do not provision on `Checkout.Success` alone.** The overlay event is a UX signal. Actual fulfillment must be driven by the `order_created` / `subscription_created` **webhook** (chapter 8), which is verified and authoritative.

### Affiliate & Marketing Notes

Checkout URLs respect store-level affiliate tracking and accept discount codes. Use API-created checkouts when you need per-customer discounts or pricing that shouldn't be guessable in a public URL.

### Key Takeaways

- Sell via **buy-now URLs**, **API-created checkouts**, or the **Lemon.js overlay** — pick by how dynamic the purchase needs to be.
- **API checkouts** let you set `custom_price`, prefill `checkout_data`, restrict `enabled_variants`, set a `redirect_url`, and `expires_at`, and return a unique `url`.
- **`checkout_data.custom`** is the bridge between a purchase and your user; it round-trips into orders, subscriptions, and webhook `meta.custom_data`.
- **Lemon.js** opens an overlay for any `embed=1` URL via the `lemonsqueezy-button` class or `LemonSqueezy.Url.Open()`; call **`createLemonSqueezy()`** after render in SPA frameworks.
- Overlay events (e.g. `Checkout.Success`) are for UX only — **fulfillment is driven by verified webhooks**, never the browser event.
