# AWS Cognito
## 5. Tokens and JWT Validation

When a user signs in to a Cognito **user pool**, Cognito creates a session and returns up to three **JSON Web Tokens (JWTs)**. Understanding what each token contains, how long it lives, and—critically—how to **validate** it on the server is essential to building a secure application.

### The Three Tokens

| Token | Purpose | Contains | Send it to |
|-------|---------|----------|------------|
| **ID token** | Proves identity; carries user attributes | `sub`, `email`, `name`, custom attrs | Your own app / frontend |
| **Access token** | Authorizes API access | `sub`, `scope`, `client_id`, groups | Your APIs / resource servers |
| **Refresh token** | Obtains new ID/access tokens | Opaque (encrypted) | Cognito token endpoint only |

Key rule of thumb:

> Use the **access token** to authorize calls to your APIs. Use the **ID token** to learn *who* the user is (attributes). Never send the **ID token** to a third-party API as an authorization credential.

### Token Lifetimes

Configured per app client (see document 02).

| Token | Allowed range | Default |
|-------|---------------|---------|
| ID token | 5 min – 1 day | 1 hour |
| Access token | 5 min – 1 day | 1 hour |
| Refresh token | 1 hour – 10 years | 30 days |

Shorter access/ID token lifetimes reduce the blast radius of a leaked token. Refresh tokens enable long sessions without re-prompting.

### Anatomy of a Cognito JWT

A JWT has three Base64URL parts: `header.payload.signature`.

**Header** identifies the signing key and algorithm:

```json
{
  "kid": "abcd1234EXAMPLE=",
  "alg": "RS256"
}
```

**Access token payload** (example):

```json
{
  "sub": "a1b2c3d4-...",
  "iss": "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_aB3cD4eF5",
  "client_id": "1example23456789",
  "token_use": "access",
  "scope": "openid email aws.cognito.signin.user.admin",
  "cognito:groups": ["admins"],
  "auth_time": 1716998400,
  "exp": 1717002000,
  "iat": 1716998400,
  "jti": "f1e2d3...",
  "username": "alice@example.com"
}
```

**ID token payload** differs by including user attributes and `"token_use": "id"`, plus `aud` (the client ID) and `at_hash`.

### Validating a JWT: The Required Checks

Cognito signs tokens with **RS256** using rotating keys. To trust a token you must:

1. **Verify the signature** against the correct public key from the JWKS endpoint.
2. **Check `exp`** — token not expired (and `iat`/`nbf` if present).
3. **Check `iss`** — equals `https://cognito-idp.<region>.amazonaws.com/<userPoolId>`.
4. **Check `token_use`** — `access` for API access tokens, `id` for ID tokens.
5. **Check the audience** — for ID tokens, `aud` equals your client ID; for access tokens, validate `client_id`.

The JWKS (JSON Web Key Set) endpoint:

```
https://cognito-idp.<region>.amazonaws.com/<userPoolId>/.well-known/jwks.json
```

It returns the public keys; match the token header's `kid` to a key.

### Key Rotation and Caching

Cognito may **rotate signing keys**. The JWKS endpoint can return more than one key at a time. Best practices:

- **Cache** the JWKS keyed by `kid`.
- On encountering an unknown `kid`, **re-fetch** the JWKS and update the cache.
- Refresh the cache periodically (the keys themselves do not expire, but new ones appear on rotation).
- Never hardcode a single public key.

### Validating with aws-jwt-verify (Recommended)

AWS publishes `aws-jwt-verify`, a zero-dependency library that handles JWKS fetching, caching, rotation, and all the required checks.

```bash
npm install aws-jwt-verify
```

```js
import { CognitoJwtVerifier } from "aws-jwt-verify";

const verifier = CognitoJwtVerifier.create({
  userPoolId: "us-east-1_aB3cD4eF5",
  tokenUse: "access",          // "access" or "id"
  clientId: "1example23456789",
});

try {
  const payload = await verifier.verify(incomingToken);
  console.log("Valid token for", payload.sub, "scopes:", payload.scope);
} catch (err) {
  console.error("Token rejected:", err.message);
}
```

`aws-jwt-verify` automatically downloads and caches the JWKS, validates signature, `exp`, `iss`, `token_use`, and `aud`/`client_id`. It works in Node.js and the browser, and supports RS256 plus other algorithms for generic OIDC IdPs.

### Manual Verification with a Generic JWT Library

If you must verify manually (e.g., another runtime), any reputable JWT library works because Cognito follows OIDC closely. Example using `jose`:

```js
import { createRemoteJWKSet, jwtVerify } from "jose";

const region = "us-east-1";
const userPoolId = "us-east-1_aB3cD4eF5";
const issuer = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;

const JWKS = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));

const { payload } = await jwtVerify(token, JWKS, { issuer });

if (payload.token_use !== "access") throw new Error("Not an access token");
if (payload.client_id !== "1example23456789") throw new Error("Wrong client");
```

`createRemoteJWKSet` handles caching and key rotation for you.

### Using Tokens with AWS Services (No Code)

You often do not have to validate tokens yourself:

| Service | How it validates Cognito JWTs |
|---------|-------------------------------|
| **API Gateway (REST)** | Cognito User Pools authorizer (ID token) |
| **API Gateway (HTTP API)** | JWT authorizer pointing at the issuer + audience |
| **Application Load Balancer** | Native OIDC authenticate action |
| **AppSync** | `AMAZON_COGNITO_USER_POOLS` auth mode |

Example HTTP API JWT authorizer (CloudFormation snippet):

```yaml
Authorizer:
  Type: AWS::ApiGatewayV2::Authorizer
  Properties:
    ApiId: !Ref HttpApi
    AuthorizerType: JWT
    IdentitySource: ["$request.header.Authorization"]
    JwtConfiguration:
      Issuer: "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_aB3cD4eF5"
      Audience: ["1example23456789"]
    Name: CognitoJwtAuthorizer
```

### Refreshing Tokens

When the access/ID token expires, exchange the refresh token (no re-login):

```js
import { InitiateAuthCommand } from "@aws-sdk/client-cognito-identity-provider";

const res = await client.send(
  new InitiateAuthCommand({
    AuthFlow: "REFRESH_TOKEN_AUTH",
    ClientId: "1example23456789",
    AuthParameters: { REFRESH_TOKEN: refreshToken },
  })
);
// res.AuthenticationResult.AccessToken / IdToken (refresh token is reused)
```

### Revocation

You can **revoke refresh tokens** (which also invalidates the access tokens issued from them) via `RevokeToken` or `GlobalSignOut`. You **cannot revoke ID tokens** — they remain valid until `exp`. This is why ID token lifetimes should be short.

### Key Takeaways

- Cognito returns three JWTs: **ID** (identity/attributes), **access** (API authorization), **refresh** (renewal).
- Authorize APIs with the **access token**; identify users with the **ID token**; never use the ID token as an API credential.
- Always validate **signature (RS256 via JWKS)**, **`exp`**, **`iss`**, **`token_use`**, and **audience/client_id**.
- **Cache JWKS by `kid`** and re-fetch on unknown keys because Cognito **rotates signing keys**.
- Prefer **`aws-jwt-verify`** (or `jose`) over hand-rolled verification.
- Offload validation to **API Gateway**, **ALB**, or **AppSync** when possible.
- **Refresh tokens** renew sessions; refresh/access tokens can be **revoked**, ID tokens cannot — keep them short-lived.
