# Plaid
## 3. Plaid Link & the Token Exchange

**Plaid Link** is the drop-in client component that handles the user-facing connection flow: choosing an institution, logging in (including OAuth redirects and multi-factor auth), and granting consent. This chapter covers the full token handshake — from creating a `link_token` on your server, to opening Link, to exchanging the resulting `public_token` for a permanent `access_token`.

### The Three-Token Handshake

The flow is deliberately split so that secrets stay server-side and short-lived tokens stay client-side.

| Token | Created by | Lifetime | Used for |
|-------|-----------|----------|----------|
| **link_token** | `/link/token/create` (server) | 4 hours (30 min in update mode) | Initializing Link in the client |
| **public_token** | Returned by Link `onSuccess` | 30 minutes | One-time exchange on your server |
| **access_token** | `/item/public_token/exchange` (server) | Does not expire | All product API calls |

> Note: The legacy static `public_key` was deprecated and stopped working for launching Link in February 2025. Always use a `link_token`.

### Step 1 — Create a link_token (Server)

Your backend calls `/link/token/create`. You specify the products, supported countries, a stable `client_user_id`, and a `language`.

```bash
curl -X POST https://sandbox.plaid.com/link/token/create \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "client_name": "My Finance App",
    "language": "en",
    "country_codes": ["US"],
    "user": { "client_user_id": "user-internal-id-12345" },
    "products": ["auth", "transactions"],
    "webhook": "https://api.myapp.com/plaid/webhook",
    "redirect_uri": "https://app.myapp.com/oauth-return"
  }'
```

Response:

```json
{
  "link_token": "link-sandbox-abc123...",
  "expiration": "2026-05-29T20:00:00Z",
  "request_id": "xrCs8..."
}
```

Key request fields:

| Field | Notes |
|-------|-------|
| `user.client_user_id` | **Your** stable identifier for the user. Keep it consistent across re-links. |
| `products` | Products to initialize the Item with. |
| `webhook` | Where Plaid sends async notifications (chapter 8). |
| `redirect_uri` | Required for OAuth institutions; must be registered in the Dashboard (chapter 9). |

### Step 2 — Open Link (Client)

On the web, load the Plaid Link script and initialize it with the `link_token`:

```html
<script src="https://cdn.plaid.com/link/v2/stable/link-initialize.js"></script>
<script>
  const handler = Plaid.create({
    token: 'link-sandbox-abc123...', // fetched from your server
    onSuccess: (public_token, metadata) => {
      // Send public_token to your server to exchange
      fetch('/api/plaid/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ public_token }),
      });
    },
    onExit: (err, metadata) => {
      if (err != null) console.error('Link exit error', err);
    },
    onEvent: (eventName, metadata) => {
      console.log('Link event:', eventName);
    },
  });

  document.getElementById('connect-button').onclick = () => handler.open();
</script>
```

#### React

```jsx
import { usePlaidLink } from 'react-plaid-link';

function ConnectButton({ linkToken, onExchange }) {
  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: (public_token) => onExchange(public_token),
  });
  return <button onClick={() => open()} disabled={!ready}>Connect a bank</button>;
}
```

Mobile uses the native `LinkKit` (iOS) and Android SDKs, initialized with the same `link_token`.

### Step 3 — Exchange the public_token (Server)

When your server receives the `public_token`, exchange it immediately (it expires in 30 minutes):

```bash
curl -X POST https://sandbox.plaid.com/item/public_token/exchange \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "public_token": "public-sandbox-xyz789..."
  }'
```

Response:

```json
{
  "access_token": "access-sandbox-de3ce8ef...",
  "item_id": "M5eVJqLnv3tbzdngLDp9FL5OlDNxlNhlE55op",
  "request_id": "Aim3b..."
}
```

Node.js equivalent:

```js
app.post('/api/plaid/exchange', async (req, res) => {
  const { public_token } = req.body;
  const resp = await plaidClient.itemPublicTokenExchange({ public_token });
  const accessToken = resp.data.access_token;
  const itemId = resp.data.item_id;
  await db.saveItem({ userId: req.user.id, accessToken, itemId });
  res.json({ ok: true });
});
```

### Storing the access_token

The `access_token` is the keys to the kingdom for that Item. Persist it **encrypted** in your database, keyed by your user. Never return it to the client. (Security details in chapter 9.)

### Update Mode

When an Item's connection breaks (e.g. the user changed their bank password), you re-create a `link_token` with the existing `access_token` to launch Link in **update mode**, which re-authenticates the same Item without creating a new one:

```json
{
  "user": { "client_user_id": "user-internal-id-12345" },
  "access_token": "access-sandbox-de3ce8ef...",
  "country_codes": ["US"],
  "language": "en"
}
```

The `public_token` from update mode does **not** need to be exchanged again — the existing `access_token` remains valid.

### Key Takeaways

- The handshake is **link_token → public_token → access_token**, splitting secrets (server) from UI (client).
- `/link/token/create` runs server-side and declares products, user id, webhook, and redirect_uri.
- Link runs client-side; its `onSuccess` returns a short-lived `public_token`.
- Exchange the `public_token` within 30 minutes via `/item/public_token/exchange`; store the `access_token` encrypted.
- Broken connections are repaired with **update mode**, which reuses the same Item and access_token.
