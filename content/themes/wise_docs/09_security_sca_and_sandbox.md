# Wise API
## 9. Security, Strong Customer Authentication (2FA) & Sandbox

Moving money demands more than a bearer token. In the EU/UK, **Strong Customer
Authentication (SCA)** under **PSD2** legally requires extra verification for sensitive
actions. Wise enforces this over the API using a challenge-and-sign flow. This file
covers SCA/2FA, message-level security (JOSE), mTLS, and how to develop safely in the
**Sandbox**.

### What SCA Is and When It Triggers

**Strong Customer Authentication** requires multiple factors before high-risk actions.
Under **PSD2**, Wise API users in the **UK/EU/EEA** must clear an SCA challenge when
they **move money** or **read account statements**.

The flow is challenge-based:

1. You call a protected endpoint (e.g. funding a transfer, or a balance statement).
2. Wise rejects it with **HTTP `403 Forbidden`** and returns a **one-time token** in the
   **`x-2fa-approval`** response header (the token lists available challenges).
3. You **sign** that one-time token with your **private key** (whose public key you
   uploaded to Wise).
4. You **retry the same request**, adding the cleared credential in the **`x-2fa-approval`**
   request header.
5. The request now succeeds.

### Setting Up Personal-Token SCA (Signature Approach)

For personal tokens, SCA is satisfied by signing the one-time token with an RSA key pair.

```bash
# 1. Generate a 2048-bit RSA key pair
openssl genrsa -out wise_private.pem 2048
openssl rsa -in wise_private.pem -pubout -out wise_public.pem
# 2. Upload wise_public.pem in the Developer Hub (public keys management page)
```

The challenge/retry, in pseudocode:

```python
import base64
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding

def call_with_sca(do_request, private_key_pem):
    resp = do_request(extra_headers={})          # first attempt
    if resp.status_code != 403:
        return resp

    one_time_token = resp.headers["x-2fa-approval"]   # challenge token

    key = serialization.load_pem_private_key(private_key_pem, password=None)
    signature = key.sign(
        one_time_token.encode("utf-8"),
        padding.PKCS1v15(),
        hashes.SHA256(),
    )
    signed = base64.b64encode(signature).decode("utf-8")

    # retry SAME request with the cleared challenge
    return do_request(extra_headers={
        "x-2fa-approval": one_time_token,
        "X-Signature": signed,
    })
```

Endpoints commonly behind SCA include funding a transfer
(`POST /v3/profiles/{id}/transfers/{tid}/payments`) and reading balance statements.

### Message Security: JOSE Signing & Encryption

For partner/enterprise integrations Wise supports the **JOSE** framework so requests are
**tamper-proof and confidential** end-to-end. You can implement **signing keys**
(integrity/authenticity), **encryption keys** (confidentiality), or both, registered via
the Developer Hub. This is layered on top of TLS for high-assurance payment traffic.

### Transport Security: mTLS

Beyond standard TLS, Wise offers **mutual TLS (mTLS)** for partner endpoints and for
**webhook delivery**, so both client and server present certificates. mTLS for webhooks
ensures the real-time notifications you receive originate from Wise over a mutually
authenticated channel.

### Credential Hygiene (Non-Negotiable)

| Rule                                                      | Why                          |
|----------------------------------------------------------|------------------------------|
| Never put tokens/secrets in client code, logs, or URLs   | Prevents leakage             |
| Store secrets in a **secrets manager**                   | Centralized, auditable       |
| **Encrypt refresh tokens at rest**                       | Limits blast radius          |
| **Rotate** client secret periodically                    | Reduces standing risk        |
| Keep **private keys** off all nodes; protect at rest     | Keys clear SCA — guard them  |

### The Sandbox Environment

| Environment    | Base URL                                  |
|----------------|-------------------------------------------|
| **Sandbox**    | `https://api.sandbox.transferwise.tech`   |
| **Production** | `https://api.transferwise.com`            |

Sandbox behavior to know:

- By default in Sandbox, **SCA is disabled** — but you can **enable** it for your account
  on the public keys management page to test the full 2FA flow before production.
- The Sandbox **does not simulate real transfer processing** end-to-end. Use the
  **Simulation endpoints** to advance a funded transfer through its states.

### Simulating Transfer Status in Sandbox

After funding a transfer in Sandbox, drive it forward with the simulation API to test
your webhook handlers and reconciliation:

```bash
curl -X GET \
  'https://api.sandbox.transferwise.tech/v1/simulation/transfers/50000777/processing' \
  -H 'Authorization: Bearer <TOKEN>'

curl -X GET \
  'https://api.sandbox.transferwise.tech/v1/simulation/transfers/50000777/funds_converted' \
  -H 'Authorization: Bearer <TOKEN>'

curl -X GET \
  'https://api.sandbox.transferwise.tech/v1/simulation/transfers/50000777/outgoing_payment_sent' \
  -H 'Authorization: Bearer <TOKEN>'
```

Each call moves the transfer to the named state and (if subscribed) fires the
corresponding `transfers#state-change` webhook.

### Key Takeaways

- **SCA (PSD2)** applies in the UK/EU/EEA for **moving money** and **reading statements**;
  Wise signals it with `403` + an **`x-2fa-approval`** one-time token.
- Clear the challenge by **signing the one-time token** with your private key (public key
  uploaded to Wise) and **retrying the same request**.
- Use **JOSE** (signing/encryption) and **mTLS** (including for webhooks) for
  partner-grade tamper-proof, confidential traffic.
- Practice credential hygiene: secrets manager, encrypted refresh tokens, rotation, and
  protected private keys.
- In **Sandbox**, SCA is off by default (can be enabled), and transfers don't auto-process
  — use the **Simulation endpoints** to advance states and test webhooks.
