# Authentik
## 9. The API, Automation, and Security

Everything you can do in the authentik UI you can also do programmatically. This chapter covers the **REST API**, **service accounts and tokens**, **Blueprints** (configuration-as-code), the **Terraform provider**, and the security considerations that come with automating an identity platform.

### The REST API

authentik exposes a fully documented **REST API** under `/api/v3/`. It is auto-generated and self-describing:

| Endpoint | Purpose |
|----------|---------|
| `/api/v3/` | API root |
| `/api/v3/schema/` | OpenAPI 3 schema (machine-readable) |
| `/api/v3/admin/version/` | Running version |
| `/api/v3/core/users/` | Users CRUD |
| `/api/v3/core/groups/` | Groups CRUD |
| `/api/v3/core/applications/` | Applications CRUD |
| `/api/v3/providers/oauth2/` | OAuth2 providers |
| `/api/v3/flows/instances/` | Flows |
| `/api/v3/events/events/` | Audit events |

An interactive browser is available at `/if/api/` (Swagger-style), driven by the OpenAPI schema. Because the schema is published, you can **generate typed client libraries** in any language.

### Authentication: Tokens

API calls authenticate with a **Bearer token** in the `Authorization` header. authentik distinguishes two token intents:

| Token type | Default lifespan | Use |
|------------|------------------|-----|
| **API token** | ~30 minutes (auto-rotated on expiry) | Programmatic API access |
| **App password** | ~1 year | Logging in via a flow executor (e.g., legacy clients) |

When an API token expires, authentik **automatically rotates** it to maintain security.

#### Example: list users

```bash
curl https://auth.example.com/api/v3/core/users/ \
  -H "Authorization: Bearer ak-XXXXXXXXXXXXXXXXXXXXXXXX" \
  -H "Accept: application/json"
```

#### Example: create a user

```bash
curl -X POST https://auth.example.com/api/v3/core/users/ \
  -H "Authorization: Bearer ak-XXXX..." \
  -H "Content-Type: application/json" \
  -d '{
        "username": "jdoe",
        "name": "Jane Doe",
        "email": "jdoe@example.com",
        "is_active": true,
        "groups": [],
        "attributes": {"department": "engineering"}
      }'
```

#### Example: add a user to a group

```bash
curl -X POST \
  https://auth.example.com/api/v3/core/groups/<group_uuid>/add_user/ \
  -H "Authorization: Bearer ak-XXXX..." \
  -H "Content-Type: application/json" \
  -d '{"pk": 42}'
```

### Service Accounts

For automation you should use a **service account**, not a human admin. Service accounts are users of type `service_account` with no interactive login. Create one under **Directory → Users → Create Service Account**; authentik can generate an associated token immediately.

Follow the **principle of least privilege**: grant the service account only the **RBAC permissions** it needs (e.g., manage users but not edit flows) rather than making it a superuser.

```bash
# Create a service account via API
curl -X POST https://auth.example.com/api/v3/core/users/service_account/ \
  -H "Authorization: Bearer ak-XXXX..." \
  -H "Content-Type: application/json" \
  -d '{"name": "ci-provisioner", "create_group": false, "expiring": false}'
```

### Role-Based Access Control (RBAC)

authentik supports fine-grained **RBAC**. Permissions can be assigned to **roles**, which are bound to **groups**, and also assigned to **objects** (object-level permissions). This lets you delegate, for example, "manage users in this group" to a help-desk role without granting global admin. Always model automation identities through RBAC rather than the all-powerful superuser flag.

### Blueprints: Configuration as Code

**Blueprints** are YAML files that **template, automate, and distribute** authentik configuration. They let you manage your instance as **infrastructure-as-code without external tools**, because the worker applies them directly against the internal API.

#### Example blueprint

```yaml
version: 1
metadata:
  name: example-app-blueprint
entries:
  - model: authentik_core.group
    identifiers:
      name: grafana-users
    attrs:
      is_superuser: false

  - model: authentik_providers_oauth2.oauth2provider
    identifiers:
      name: grafana-provider
    attrs:
      client_type: confidential
      authorization_flow: !Find [authentik_flows.flow, [slug, default-provider-authorization-implicit-consent]]
      redirect_uris:
        - matching_mode: strict
          url: https://grafana.example.com/login/generic_oauth

  - model: authentik_core.application
    identifiers:
      slug: grafana
    attrs:
      name: Grafana
      provider: !KeyOf grafana-provider
      policy_engine_mode: any
```

Blueprints support **tags** (`!Find`, `!KeyOf`, `!Env`, `!Context`, `!Format`) for references and dynamic values. They can be:

- **File-based**: placed in `/blueprints` and applied automatically by the worker.
- **OCI**: pulled from a container registry.
- **API/Instance**: uploaded and applied through the UI/API.

This makes deployments **reproducible** and reviewable in Git.

### Terraform Provider

authentik publishes an official **Terraform provider** (`goauthentik/authentik`) for teams that already use Terraform:

```hcl
terraform {
  required_providers {
    authentik = {
      source  = "goauthentik/authentik"
      version = "~> 2026.5"
    }
  }
}

provider "authentik" {
  url   = "https://auth.example.com"
  token = var.authentik_token
}

resource "authentik_application" "grafana" {
  name              = "Grafana"
  slug              = "grafana"
  protocol_provider = authentik_provider_oauth2.grafana.id
}
```

### Security Considerations

Automating an IdP concentrates power, so the security model matters.

#### Blueprint and expression trust

- **Blueprints interact with the API at a low level** and can create arbitrary objects. Only **superusers** (or users with explicit permission) may create/edit them.
- **Never import a blueprint from an untrusted source without reviewing it first** — importing untrusted blueprints is exploitable.
- **Expressions** (in policies and property mappings) run Python. For maximum hardening, you can configure the deployment to **block API requests to expression-editing endpoints**, so expressions can only be changed via **file-system Blueprints** — putting all logic under code review.

#### Token hygiene

- Prefer **short-lived API tokens** (the 30-minute default) for interactive automation.
- Store tokens in a secrets manager, never in source control.
- Scope tokens to **least-privilege service accounts** via RBAC.
- Audit and rotate tokens; revoke immediately on compromise.

#### Auditing

Every meaningful action is recorded in the **event log** (`/api/v3/events/events/`). Build **Event Matcher** policies and **Notification rules** to alert on suspicious activity (failed logins, permission changes, new admin grants).

#### 2026 security features

The **2026.5** release adds an **Account Lockdown** panic button (Enterprise): an admin or the user can instantly deactivate the account, invalidate its password, end active sessions, revoke tokens and grants, log the reason, and notify admins — invaluable during an incident.

### Key Takeaways

- The full platform is driven by a self-describing **REST API** at `/api/v3/`, with an OpenAPI schema for client generation.
- Authenticate with **Bearer tokens**; use short-lived **API tokens** and least-privilege **service accounts** governed by **RBAC**.
- **Blueprints** deliver configuration-as-code (file/OCI/API) with reference tags; an official **Terraform provider** is also available.
- **Blueprints and expressions are powerful and trusted** — review untrusted blueprints, and consider locking expression edits to file-system blueprints.
- Rely on the **event log** for auditing and the **Account Lockdown** feature for incident response.
