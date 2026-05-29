# Zitadel
## 8. The Management / Auth / Admin APIs (gRPC & REST)

Zitadel is **API-first**: everything the Console does is available programmatically. This chapter maps the API surface — the modern **resource-based v2 APIs** and the legacy **v1 service APIs** (Auth, Management, Admin, System) — and shows how to call them over **gRPC**, **Connect RPC**, and **REST/HTTP**.

### 8.1 API Versions

| Version | Style | Status |
|---------|-------|--------|
| **v2 APIs** | Resource-based (User, Session, Org, Project, App, IDP, Settings, Action, …) | **Recommended** for new integrations |
| **v1 APIs** | Service-based (Auth, Management, Admin, System) | Fully supported, not extended |

The v2 resource APIs cover **User, Session, Organization, Instance, Project, Application, IDP, Group, Settings, Feature, Authorization, Action, WebKey**, plus **OIDC** and **SAML** services for custom login flows.

### 8.2 The Four Legacy Service APIs

| API | Scope | Base path |
|-----|-------|-----------|
| **Auth API** | Acts on behalf of the *authenticated user* (profile, own MFA, own grants) | `/auth/v1/` |
| **Management API** | Acts on a specific *organization* (users, projects, apps, grants) | `/management/v1/` |
| **Admin API** | Acts on the *instance* (default policies, instance IdPs, settings) | `/admin/v1/` |
| **System API** | Manages *multiple instances* (create/delete instances) | `/system/v1/` |

The **Management API** is the workhorse for org-scoped automation; the **System API** is how you operate a multi-instance platform.

### 8.3 Three Protocols, One Domain

All APIs live under a single domain (`{instance}.zitadel.cloud` or your custom domain) and can be reached three ways:

| Protocol | Description | Path example |
|----------|-------------|--------------|
| **gRPC** | Native binary RPC | `/zitadel.user.v2.UserService/GetUserByID` |
| **Connect RPC** | gRPC over plain HTTP/1.1 with JSON — the new official way | same service paths, HTTP/JSON |
| **REST / HTTP transcoding** | JSON endpoints | `/v2/users/{userId}` or `/management/v1/...` |

> v2 services interact via **gRPC** directly or **Connect RPC** (familiar HTTP/1.1 + JSON); REST transcoding is also available for v2 (`/v2/...`) and the v1 services (`/auth/v1/`, `/management/v1/`, `/admin/v1/`, `/system/v1/`).

### 8.4 Authentication & Headers

Every call needs a **Bearer token**, and org-scoped operations specify the target organization with the `x-zitadel-orgid` header.

| Header | Purpose |
|--------|---------|
| `Authorization: Bearer <token>` | Access token, PAT, or JWT-issued token |
| `x-zitadel-orgid: <orgId>` | Target organization for Management-style calls |
| `Content-Type: application/json` | For REST/Connect JSON bodies |

To call Zitadel's own APIs, a service account's token needs the **Zitadel project audience** scope:

```
scope=openid urn:zitadel:iam:org:project:id:zitadel:aud
```

### 8.5 REST Examples

Get a user (v2 resource API):

```bash
curl https://my-instance.zitadel.cloud/v2/users/271000000000000123 \
  -H "Authorization: Bearer $TOKEN"
```

Create a project (Management v1):

```bash
curl -X POST https://my-instance.zitadel.cloud/management/v1/projects \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: 287654321987654321" \
  -H "Content-Type: application/json" \
  -d '{ "name": "Billing Service" }'
```

Read the authenticated user's own profile (Auth v1):

```bash
curl https://my-instance.zitadel.cloud/auth/v1/users/me \
  -H "Authorization: Bearer $USER_TOKEN"
```

Set an instance default policy (Admin v1):

```bash
curl -X PUT https://my-instance.zitadel.cloud/admin/v1/policies/password/complexity \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "minLength": "12", "hasUppercase": true, "hasLowercase": true, "hasNumber": true, "hasSymbol": true }'
```

### 8.6 Managing Instances with the System API

The **System API** authenticates differently — with a **system user** whose JWT is signed by a key registered in the server config — and lets you create or delete entire instances:

```bash
curl -X POST https://my-instance.zitadel.cloud/system/v1/instances \
  -H "Authorization: Bearer $SYSTEM_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "instanceName": "tenant-eu-1",
    "customDomain": "auth.tenant-eu1.example.com",
    "owner": {
      "human": {
        "userName": "admin",
        "email": { "email": "admin@tenant-eu1.example.com", "isEmailVerified": true },
        "password": { "password": "Init!Passw0rd2026" }
      }
    }
  }'
```

### 8.7 Calling over gRPC / Connect RPC

For high-throughput or strongly-typed clients, use the gRPC/Connect services with the generated stubs from the official SDKs (Go, Java, Python, PHP, Ruby, .NET, JS). Example with `grpcurl`:

```bash
grpcurl \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: 287654321987654321" \
  -d '{"userId":"271000000000000123"}' \
  my-instance.zitadel.cloud:443 \
  zitadel.user.v2.UserService/GetUserByID
```

### 8.8 Pagination, Search & Errors

- **Search** endpoints (e.g. `POST /v2/users`) take a `query` (offset/limit/asc) plus typed `queries` filters and return `result` + total count.
- **Errors** follow gRPC status codes mapped to HTTP (e.g. `INVALID_ARGUMENT` → 400, `PERMISSION_DENIED` → 403, `NOT_FOUND` → 404) with a JSON `{ code, message, details }` body.
- Responses include a **details** object with the object's `sequence`, `creationDate`, and `changeDate` for optimistic handling and auditing.

### 8.9 Choosing v1 vs. v2

- Prefer **v2 resource APIs** for new work — they are consistent, scalable, and actively developed.
- Use **v1 Management/Admin/System** where a needed operation is not yet on v2; both are fully supported.
- The official **migration guide** maps v1 calls to their v2 equivalents.

### Key Takeaways

- Zitadel exposes **resource-based v2 APIs** (recommended) and legacy **Auth, Management, Admin, System** v1 APIs.
- **Auth** acts as the user, **Management** per org, **Admin** per instance, **System** across instances.
- Call them via **gRPC**, **Connect RPC** (HTTP/1.1 + JSON), or **REST/HTTP transcoding** under one domain.
- Authenticate with a **Bearer token**; scope org operations with **`x-zitadel-orgid`** and include the **Zitadel audience** scope.
- The **System API** uses a signed **system-user JWT** and manages whole instances.
- Use the **v2 search** pattern for listing; errors map gRPC status codes to HTTP with a JSON body.
