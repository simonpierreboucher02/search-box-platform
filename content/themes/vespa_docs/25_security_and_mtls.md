# Vespa
## 25. Security And mTLS

Vespa secures both the **data plane** (client traffic to your endpoints) and the **control/internal plane** (communication between Vespa services) using **mutually authenticated TLS (mTLS)**. On Vespa Cloud this is fully automated; self-hosted operators configure it explicitly. This chapter covers the security model, certificate management, and access control.

### The Security Model

| Plane | What it protects | Mechanism |
|-------|------------------|-----------|
| **Internal** | Service-to-service RPC and HTTP between container, content, config nodes | mTLS — every service has an identity; mutual auth required |
| **Data** | Client → application endpoints (`/search`, `/document/v1`) | mTLS certificates and/or token authentication |
| **Control** | Deploy / management operations | Authenticated CLI/API access |

In Vespa Cloud, **all communication is secured with mTLS**: inter-service traffic is encrypted and authenticated, and every endpoint requires a client certificate (optionally plus token auth).

### Why mTLS Everywhere

Unlike one-sided TLS (server proves identity only), **mutual** TLS requires the *client* to present a valid certificate too. This means no service or client can talk to Vespa without a trusted identity — a strong default against unauthorized access and lateral movement.

### Data-Plane Certificates (Vespa Cloud)

Generate a client certificate/key pair and register it with the deployment:

```bash
vespa auth cert        # creates data-plane cert + private key
```

This produces a certificate that is added to the application's trusted clients, and a private key kept locally. The CLI then uses it automatically:

```bash
vespa query 'select * from doc where userQuery()'
```

For programmatic access, present the client cert on every request:

```bash
curl --cert data-plane-public-cert.pem \
     --key  data-plane-private-key.pem \
     https://my-app.my-tenant.aws-us-east-1c.z.vespa-app.cloud/search/ \
     --data-urlencode 'yql=select * from doc where true'
```

### Declaring Trusted Clients

The trusted clients and their permissions are declared in the application package's `security/clients.pem` (Vespa Cloud) or a `clients` block, controlling who may read/write:

```xml
<clients>
  <client id="default" permissions="read,write">
    <certificate file="security/clients.pem"/>
  </client>
  <client id="read-only" permissions="read">
    <token id="readonly-token"/>
  </client>
</clients>
```

This enables **role separation**: a write identity for feeders, a read identity for query services.

### Token Authentication

In addition to mTLS, Vespa Cloud supports **token authentication** on endpoints — convenient for clients that can't easily present certificates. Tokens are created per application and scoped to read or write.

```bash
curl -H "Authorization: Bearer $VESPA_TOKEN" \
     https://.../search/ --data-urlencode 'yql=...'
```

### Self-Hosted mTLS

Self-hosted clusters configure mTLS via a **TLS config file** referenced by environment variables on every node, specifying the CA, certificate, and private key, plus an authorization policy mapping certificate fields to capabilities.

```json
{
  "files": {
    "ca-certificates": "/etc/vespa/tls/ca.pem",
    "certificates":    "/etc/vespa/tls/host.pem",
    "private-key":     "/etc/vespa/tls/host.key"
  },
  "authorized-peers": [
    { "required-credentials": [
        { "field": "CN", "must-match": "*.internal.example.com" } ],
      "name": "internal", "capabilities": ["vespa.all"] }
  ]
}
```

```bash
export VESPA_TLS_CONFIG_FILE=/etc/vespa/tls/tls-config.json
```

Rotate certificates before expiry; Vespa supports reloading TLS material without full restarts.

### Capabilities And Least Privilege

mTLS peer policies can grant **fine-grained capabilities** (e.g., content-node-only, config-only) rather than blanket access, enforcing least privilege between internal services. Data-plane clients should similarly be scoped to read or write only.

### Operational Security Practices

- Keep private keys out of the application package and off content nodes (use agent forwarding / secret stores).
- Use **separate identities** for feed vs. query.
- Enforce HTTPS-only; Vespa upgrades and requires TLS on secured deployments.
- Audit endpoint access; rotate tokens and certificates on a schedule.

### Key Takeaways

- Vespa secures **internal** and **data** planes with **mTLS**; Vespa Cloud automates this end-to-end.
- Generate data-plane certs with **`vespa auth cert`**; clients present **cert+key** (or a **token**) on every request.
- Declare **trusted clients with read/write permissions** for role separation and least privilege.
- Self-hosted mTLS uses a **TLS config file** + `VESPA_TLS_CONFIG_FILE` with capability-based peer authorization.

### References

- Securing Vespa with mTLS: https://docs.vespa.ai/en/security/mtls.html
- Security whitepaper: https://docs.vespa.ai/en/security/whitepaper.html
