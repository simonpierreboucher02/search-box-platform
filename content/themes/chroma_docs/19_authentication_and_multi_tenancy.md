# Chroma
## 19. Authentication And Multi Tenancy

A Chroma server with no authentication is open to anyone who can reach it. This topic covers how to **secure** a server and how Chroma's **tenant** and **database** hierarchy provides logical multi-tenancy.

### Authentication Methods

In client/server mode Chroma supports two built-in authentication schemes:

| Method | How the client authenticates |
|--------|------------------------------|
| **Static token** | `Authorization: Bearer <token>` (or a custom header) |
| **Basic auth** | RFC 7617 `Authorization: Basic <base64(user:pass)>` |

By default the Docker image and `chroma run` start with **no authentication** — you must enable it explicitly.

### Static Token Authentication

#### Server Configuration

Set environment variables (e.g., in `.chroma_env` or `docker-compose`):

```bash
CHROMA_SERVER_AUTHN_PROVIDER=chromadb.auth.token_authn.TokenAuthenticationServerProvider
CHROMA_SERVER_AUTHN_CREDENTIALS=test-token
```

This makes the server require `Authorization: Bearer test-token` on every request.

#### Custom Header

To use `X-Chroma-Token` instead of the standard `Authorization` header:

```bash
CHROMA_AUTH_TOKEN_TRANSPORT_HEADER=X-Chroma-Token
```

#### Client Configuration

```python
import chromadb
from chromadb.config import Settings

client = chromadb.HttpClient(
    host="chroma.example.com",
    port=443,
    ssl=True,
    headers={"Authorization": "Bearer test-token"},
)
```

Or, when using a custom header:

```python
client = chromadb.HttpClient(
    host="chroma.example.com", port=443, ssl=True,
    headers={"X-Chroma-Token": "test-token"},
)
```

### Basic Authentication

Basic auth validates against a bcrypt-hashed credentials file (htpasswd-style).

#### Generate Credentials

```bash
htpasswd -Bbn admin "my-strong-password" > server.htpasswd
```

The username is stored plaintext; the password is a **bcrypt** hash.

#### Server Configuration

```bash
CHROMA_SERVER_AUTHN_PROVIDER=chromadb.auth.basic_authn.BasicAuthenticationServerProvider
CHROMA_SERVER_AUTHN_CREDENTIALS_FILE=/chroma/server.htpasswd
```

#### Client Configuration

```python
import base64, chromadb

creds = base64.b64encode(b"admin:my-strong-password").decode()
client = chromadb.HttpClient(
    host="chroma.example.com", port=443, ssl=True,
    headers={"Authorization": f"Basic {creds}"},
)
```

### Tenants and Databases (Logical Multi-Tenancy)

Chroma organizes data as **Tenant → Database → Collection**. This provides logical separation between teams, customers, or environments.

```python
from chromadb import DEFAULT_TENANT, DEFAULT_DATABASE
import chromadb

client = chromadb.HttpClient(host="localhost", port=8000)

# Create a tenant and a database within it
client.create_tenant("customer-a")
client.create_database("prod", tenant="customer-a")

# Connect scoped to that tenant/database
client = chromadb.HttpClient(
    host="localhost", port=8000,
    tenant="customer-a", database="prod",
)
col = client.get_or_create_collection("docs")   # isolated to customer-a/prod
```

Collections in different tenant/database scopes are isolated from one another.

### Multi-Tenancy Strategies

| Strategy | Isolation level | Notes |
|----------|------------------|-------|
| One collection per tenant | Logical | Simple; filter not required between tenants |
| One database per tenant | Stronger logical | Clean separation, easy bulk delete per tenant |
| Metadata tag per tenant | Weakest | Single collection + `where={"tenant": ...}`; requires discipline to avoid leakage |
| Chroma Cloud tenants | Managed | Cloud handles tenant isolation natively |

A naive single-collection-with-tenant-tag approach is easy to start with but is generally **not** suited for hard multi-tenant isolation in production — prefer database- or collection-level separation, and enforce authorization at the application layer.

### Production Security Checklist

- Enable **token or basic auth**; never expose an unauthenticated server.
- Terminate **TLS** (reverse proxy) so credentials are not sent in cleartext.
- Use strong, rotated tokens; store them in a secrets manager, not in code.
- Restrict network access (security groups / firewall) to known clients.
- Use **separate tenants/databases** per customer for isolation.

### Key Takeaways

- Chroma servers support **static token** and **basic** authentication; both are off by default.
- Configure auth via `CHROMA_SERVER_AUTHN_PROVIDER` / `CHROMA_SERVER_AUTHN_CREDENTIALS(_FILE)` and pass headers from the client.
- The **Tenant → Database → Collection** hierarchy provides logical multi-tenancy.
- For real isolation, separate tenants/databases and enforce authorization in your app; always run behind TLS.
