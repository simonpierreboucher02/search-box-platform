# AWS Cognito
## 2. Creating a User Pool and App Clients

This document walks through provisioning a **user pool** and one or more **app clients**, the two foundational resources for authentication. We cover the key configuration decisions, the AWS CLI commands, and an Infrastructure-as-Code example so your setup is reproducible.

### What Is a User Pool?

A **user pool** is the user directory plus all of its authentication configuration: sign-in identifiers, password policy, attribute schema, MFA settings, account recovery, and Lambda triggers. Almost every setting except a few (notably **sign-in aliases** and required attributes) can be changed after creation, so design the immutable ones carefully up front.

### Critical Up-Front Decisions

| Decision | Why it matters | Mutable later? |
|----------|----------------|----------------|
| **Sign-in identifier** (username, email, phone, preferred_username) | Determines how users log in | **No** — fixed at creation |
| **Required attributes** | Enforced at sign-up | **No** |
| **Case sensitivity** of username | Affects login matching | **No** |
| Password policy | Security baseline | Yes |
| MFA configuration | Security baseline | Yes |
| Account recovery mechanism | Password reset UX | Yes |

> Because the sign-in alias and required attributes are immutable, the most common mistake is choosing username-only sign-in and later wanting email sign-in. If in doubt, configure **email** as a sign-in alias from the start.

### Creating a User Pool with the CLI

```bash
aws cognito-idp create-user-pool \
  --pool-name "AcmeAppUsers" \
  --username-attributes email \
  --auto-verified-attributes email \
  --policies '{
    "PasswordPolicy": {
      "MinimumLength": 12,
      "RequireUppercase": true,
      "RequireLowercase": true,
      "RequireNumbers": true,
      "RequireSymbols": true,
      "TemporaryPasswordValidityDays": 7
    }
  }' \
  --mfa-configuration OPTIONAL \
  --account-recovery-setting '{
    "RecoveryMechanisms": [
      { "Priority": 1, "Name": "verified_email" }
    ]
  }' \
  --schema '[
    { "Name": "email", "Required": true, "Mutable": true },
    { "Name": "tenant_id", "AttributeDataType": "String", "Mutable": false }
  ]' \
  --deletion-protection ACTIVE
```

Key options explained:

- `--username-attributes email` makes **email** the sign-in identifier.
- `--auto-verified-attributes email` triggers automatic email verification (a code or link is sent on sign-up).
- `--mfa-configuration` accepts `OFF`, `OPTIONAL`, or `ON`.
- Custom attributes (e.g., `tenant_id`) are stored as `custom:tenant_id` and cannot be made `Required`.
- `--deletion-protection ACTIVE` prevents accidental deletion.

The response includes the **User Pool ID** (`Id`), which you will reference everywhere.

### App Clients

An **app client** represents an application that talks to the user pool. A single user pool can have many app clients — for example one for your SPA, one for your mobile app, and one for a machine-to-machine backend. Each app client controls:

- Which **authentication / OAuth flows** are allowed
- **Token lifetimes** (ID, access, refresh)
- Whether a **client secret** is generated
- Allowed **callback** and **sign-out URLs** (for hosted login)
- Read/write permissions on user attributes
- Token revocation and the **prevent user existence errors** setting

#### Public vs. Confidential Clients

| Type | Client secret? | Use case |
|------|----------------|----------|
| **Public** | No | SPAs, mobile apps (cannot keep a secret) |
| **Confidential** | Yes | Server-side web apps, backend services |

A browser-based SPA or a mobile app must be a **public client** (no secret), because a secret embedded in client code is not secret. Use **PKCE** with public clients for the authorization code flow.

### Creating an App Client

#### Public SPA client (Authorization Code + PKCE, no secret)

```bash
aws cognito-idp create-user-pool-client \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --client-name "acme-spa" \
  --no-generate-secret \
  --explicit-auth-flows ALLOW_USER_SRP_AUTH ALLOW_REFRESH_TOKEN_AUTH \
  --supported-identity-providers COGNITO \
  --callback-urls "https://app.example.com/callback" \
  --logout-urls "https://app.example.com/logout" \
  --allowed-o-auth-flows code \
  --allowed-o-auth-scopes openid email profile \
  --allowed-o-auth-flows-user-pool-client \
  --access-token-validity 60 \
  --id-token-validity 60 \
  --refresh-token-validity 30 \
  --token-validity-units '{
    "AccessToken": "minutes",
    "IdToken": "minutes",
    "RefreshToken": "days"
  }'
```

#### Confidential server client (with secret)

```bash
aws cognito-idp create-user-pool-client \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --client-name "acme-backend" \
  --generate-secret \
  --explicit-auth-flows ALLOW_USER_PASSWORD_AUTH ALLOW_REFRESH_TOKEN_AUTH \
  --enable-token-revocation
```

Retrieve the secret (it is only fully shown via `describe-user-pool-client`):

```bash
aws cognito-idp describe-user-pool-client \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --client-id 1example23456789 \
  --query 'UserPoolClient.ClientSecret' --output text
```

### Auth Flow Flags Reference

| Flag | Meaning |
|------|---------|
| `ALLOW_USER_SRP_AUTH` | SRP password auth (recommended; password never sent) |
| `ALLOW_USER_PASSWORD_AUTH` | Plain password auth (requires TLS; avoid if SRP possible) |
| `ALLOW_ADMIN_USER_PASSWORD_AUTH` | Server-side admin password auth |
| `ALLOW_CUSTOM_AUTH` | Custom challenge flow via Lambda |
| `ALLOW_REFRESH_TOKEN_AUTH` | Required to use refresh tokens |

Disable `ALLOW_USER_PASSWORD_AUTH` unless you specifically need it.

### A Domain for Hosted Login

To use managed login / hosted UI, attach a domain to the pool:

```bash
# Cognito prefix domain (fastest to set up)
aws cognito-idp create-user-pool-domain \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --domain "acme-app" \
  --managed-login-version 2
```

`--managed-login-version 2` opts into **managed login**; version `1` is the classic hosted UI. Custom domains (`auth.example.com`) require an ACM certificate in `us-east-1`.

### Infrastructure as Code (Terraform)

```hcl
resource "aws_cognito_user_pool" "acme" {
  name                     = "AcmeAppUsers"
  username_attributes      = ["email"]
  auto_verified_attributes = ["email"]
  deletion_protection      = "ACTIVE"

  password_policy {
    minimum_length    = 12
    require_uppercase = true
    require_lowercase = true
    require_numbers   = true
    require_symbols   = true
  }

  mfa_configuration = "OPTIONAL"
}

resource "aws_cognito_user_pool_client" "spa" {
  name            = "acme-spa"
  user_pool_id    = aws_cognito_user_pool.acme.id
  generate_secret = false

  explicit_auth_flows                  = ["ALLOW_USER_SRP_AUTH", "ALLOW_REFRESH_TOKEN_AUTH"]
  allowed_oauth_flows                  = ["code"]
  allowed_oauth_scopes                 = ["openid", "email", "profile"]
  allowed_oauth_flows_user_pool_client = true
  supported_identity_providers         = ["COGNITO"]
  callback_urls                        = ["https://app.example.com/callback"]
  logout_urls                          = ["https://app.example.com/logout"]
}
```

### Key Takeaways

- A **user pool** holds users and auth config; **sign-in alias** and **required attributes** are **immutable**, so choose them carefully.
- Create separate **app clients** per application; SPAs/mobile must be **public clients with no secret**, servers can be **confidential clients with a secret**.
- Enable only the **auth flows** you need; prefer `ALLOW_USER_SRP_AUTH` and avoid plaintext password flows.
- Configure **callback/logout URLs**, **OAuth scopes**, and **token lifetimes** on the app client.
- Attach a **domain** with `--managed-login-version 2` to use modern managed login.
- Manage everything as **IaC** (Terraform/CloudFormation/CDK) for reproducibility, and enable **deletion protection** in production.
