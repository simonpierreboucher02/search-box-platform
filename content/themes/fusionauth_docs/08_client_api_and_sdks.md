# FusionAuth
## 8. The FusionAuth Client API and SDKs

Everything FusionAuth does is exposed over a single, consistent **REST API**. The Admin UI is
just one client of it. To integrate from code, you can call the API directly or use an official
**client library** or **SDK**. This chapter covers the API conventions, the difference between
client libraries and SDKs, and how to use them.

### REST API Conventions

| Aspect | Convention |
|--------|------------|
| **Base URL** | Your instance, e.g. `https://auth.acme.com` (`http://localhost:9011` locally). |
| **Auth (admin)** | `Authorization: <API_KEY>` header — **no** `Bearer` prefix. |
| **Auth (user token)** | `Authorization: Bearer <access_token>` for endpoints acting as the user. |
| **Tenant scoping** | `X-FusionAuth-TenantId: <id>` when multiple tenants exist (unless the key is tenant-scoped). |
| **Content type** | `application/json` for request/response bodies. |
| **Methods** | `POST` create, `GET` read, `PUT` full replace, `PATCH` partial update, `DELETE` remove. |
| **Errors** | `400` returns a structured `fieldErrors` object; `401` invalid key; `404` not found. |

A representative error body:

```json
{
  "fieldErrors": {
    "user.email": [
      { "code": "[duplicate]user.email", "message": "A user with email already exists." }
    ]
  }
}
```

### Creating and Managing API Keys

API keys are the credential for server-to-server calls. Create one (super keys can manage other
keys), and prefer **scoping** keys to a tenant and limiting permissions:

```bash
curl -X POST http://localhost:9011/api/api-key \
  -H "Authorization: ${SUPER_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "apiKey": {
      "description": "User-service read/write",
      "tenantId": "8f8e...",
      "permissions": {
        "endpoints": {
          "/api/user": ["GET", "POST", "PUT", "PATCH"],
          "/api/user/registration": ["POST", "DELETE"]
        }
      }
    }
  }'
```

### Client Libraries vs SDKs

FusionAuth distinguishes two kinds of integration packages:

- A **client library** is a **thin wrapper over the REST API** with complete coverage. Use it
  on your backend to manage users, applications, tenants, etc.
- An **SDK** is a higher-level, opinionated set of constructs focused on common **frontend**
  tasks: login, logout, registration, and token handling.

### Official Languages

| Type | Available for |
|------|---------------|
| **Client libraries** | Java, .NET Core, Go, Python, Ruby, PHP, TypeScript, plus an OpenAPI-generated client |
| **SDKs** | React, Angular, Vue (and frontend-focused helpers) |

Because there is an **OpenAPI** description, you can also generate a client for languages
without an official library.

### Using the TypeScript Client Library

```bash
npm install @fusionauth/typescript-client
```

```typescript
import { FusionAuthClient } from '@fusionauth/typescript-client';

const client = new FusionAuthClient(
  'YOUR_API_KEY',
  'https://auth.acme.com'
);

// Retrieve a user
const res = await client.retrieveUser('00000000-0000-0000-0000-000000000001');
console.log(res.response.user.email);

// Create a user + registration in one call
const created = await client.register(null, {
  user: { email: 'new@example.com', password: 's3cret-passw0rd' },
  registration: { applicationId: 'e9fdb985-9173-4e01-9d73-ac2d60d1dc8e', roles: ['user'] },
});
console.log(created.response.user.id);
```

The first constructor argument is the **API key**; the library attaches it to every request's
`Authorization` header. Pass a tenant id as a third argument when needed.

### Using the Python Client Library

```bash
pip install fusionauth-client
```

```python
from fusionauth.fusionauth_client import FusionAuthClient

client = FusionAuthClient("YOUR_API_KEY", "https://auth.acme.com")

resp = client.retrieve_user_by_email("john@example.com")
if resp.was_successful():
    print(resp.success_response["user"]["id"])
else:
    print(resp.error_response)
```

### Using the Java Client Library

```xml
<dependency>
  <groupId>io.fusionauth</groupId>
  <artifactId>fusionauth-java-client</artifactId>
  <version>1.66.0</version>
</dependency>
```

```java
FusionAuthClient client =
    new FusionAuthClient("YOUR_API_KEY", "https://auth.acme.com");

ClientResponse<UserResponse, Errors> response =
    client.retrieveUserByEmail("john@example.com");

if (response.wasSuccessful()) {
    System.out.println(response.successResponse.user.id);
} else {
    System.out.println(response.errorResponse);
}
```

### A Frontend SDK (React)

The React SDK wraps the OAuth flow so your components do not handle tokens manually:

```bash
npm install @fusionauth/react-sdk
```

```jsx
import { FusionAuthProvider, useFusionAuth } from '@fusionauth/react-sdk';

function App() {
  return (
    <FusionAuthProvider
      clientId="e9fdb985-9173-4e01-9d73-ac2d60d1dc8e"
      serverUrl="https://auth.acme.com"
      redirectUri="https://app.acme.com/oauth-callback"
      scope="openid profile email offline_access"
    >
      <Dashboard />
    </FusionAuthProvider>
  );
}

function Dashboard() {
  const { isAuthenticated, startLogin, startLogout, user } = useFusionAuth();
  return isAuthenticated
    ? <button onClick={() => startLogout()}>Logout {user?.email}</button>
    : <button onClick={() => startLogin()}>Login</button>;
}
```

The SDK redirects to the **hosted login pages**, then manages the session, keeping client
secrets and raw tokens out of your component code (it relies on a backend or token-handler
pattern for confidential exchange).

### Response Pattern

Across all client libraries the response object exposes:

- A **success path** (`successResponse` / `success_response`) with the parsed body.
- An **error path** (`errorResponse`) with `fieldErrors`.
- A **status code** and a `wasSuccessful()` helper.

Always branch on success before reading the body.

### Key Takeaways

- One **REST API** backs everything; admin calls use an API key in `Authorization` (no
  `Bearer`), user-context calls use `Bearer <access_token>`.
- **Client libraries** (Java, .NET, Go, Python, Ruby, PHP, TypeScript, OpenAPI) are thin,
  full-coverage backend wrappers; **SDKs** (React, Angular, Vue) handle frontend login/logout.
- Initialize a client with `(apiKey, baseUrl)`; add a tenant id when multiple tenants exist.
- Scope and limit API key permissions per endpoint and per tenant for least privilege.
- All libraries share a success/error/status response pattern — branch on `wasSuccessful()`.
- An OpenAPI spec lets you generate clients for unsupported languages.
