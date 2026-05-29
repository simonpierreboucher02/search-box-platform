# AWS Cognito
## 1. Introduction and Fundamentals

Amazon Cognito is AWS's managed **identity platform** for web and mobile applications. It lets you add user sign-up, sign-in, and access control without operating your own identity infrastructure. Cognito scales to millions of users, integrates natively with other AWS services, and implements open standards such as **OAuth 2.0**, **OpenID Connect (OIDC)**, and **SAML 2.0**.

This document establishes the mental model you need before building anything: the two core components of Cognito, how they differ, and how they cooperate.

### The Two Pillars: User Pools and Identity Pools

Cognito is built around two distinct services that are frequently confused. The single most important concept to internalize is:

> **User pools are for *authentication* (who you are). Identity pools are for *authorization* to AWS resources (temporary AWS credentials).**

| Aspect | User Pool | Identity Pool (Federated Identities) |
|--------|-----------|--------------------------------------|
| Primary purpose | Authentication + user directory | Authorization to AWS services |
| What it manages | Usernames, passwords, attributes, MFA | IAM role assignment |
| What it returns | **JWTs** (ID, access, refresh tokens) | Temporary **AWS credentials** (STS) |
| Standards | OAuth 2.0, OIDC, SAML | AWS STS `AssumeRoleWithWebIdentity` |
| Typical consumer | Your app, API Gateway, ALB | AWS SDK calls to S3, DynamoDB, etc. |
| Resource prefix | `cognito-idp` | `cognito-identity` |

#### User Pool

A **user pool** is a fully managed user directory. It handles:

- Self-service **sign-up** and **sign-in**
- Password policies and password reset
- **Multi-factor authentication (MFA)** — TOTP, SMS, email, and passkeys
- **Federation** with social (Google, Apple, Facebook, Amazon) and enterprise (SAML, OIDC) identity providers
- **Customization** through Lambda triggers
- Issuance of standards-based **JSON Web Tokens (JWTs)**

When a user authenticates against a user pool, Cognito returns up to three JWTs that the application uses to establish a session.

#### Identity Pool

An **identity pool** (also historically called *Cognito Federated Identities*) exchanges a token from a trusted identity provider for **temporary, limited-privilege AWS credentials**. Those credentials come from AWS STS and are scoped by an IAM role. The trusted provider can be:

- A Cognito **user pool**
- A social or OIDC provider directly
- A SAML 2.0 provider
- Your own **developer-authenticated identities** backend

Identity pools also support **unauthenticated (guest) identities**, granting a restricted role to users who have not signed in.

### How They Work Together

The canonical full-stack pattern chains both services:

```
User → User Pool (authenticate) → JWTs
     → Identity Pool (exchange ID token) → Temporary AWS credentials
     → Direct, signed calls to AWS services (S3, DynamoDB, ...)
```

1. The user signs in to the **user pool** and receives an ID token.
2. The app passes that ID token to the **identity pool**.
3. The identity pool validates the token, selects an IAM role, and calls STS.
4. The app receives temporary AWS credentials and calls AWS services directly.

You do not always need both. Common decision guidance:

- **User pool only** — You only need authentication and JWTs for your own API/backend. Most modern web apps fit here.
- **Identity pool only** — You already have an external IdP and just need AWS credentials for clients.
- **Both** — Mobile/SPA clients that must call AWS services (e.g., upload to S3) directly from the device.

### Common Scenarios

| Scenario | Use |
|----------|-----|
| Add login to a web/mobile app | User pool |
| Protect an API Gateway / ALB endpoint | User pool (JWT authorizer) |
| Let signed-in users upload to their own S3 prefix | User pool + identity pool |
| Grant guests read-only access to AWS resources | Identity pool (unauthenticated role) |
| Single sign-on across multiple apps | User pool + managed login + OAuth |
| Federate corporate AD via SAML | User pool or identity pool |

### Managed Login and the Hosted Sign-In Experience

Cognito provides a hosted, AWS-operated sign-in experience so you do not have to build authentication screens yourself. As of 2024–2026 there are two generations:

- **Classic hosted UI** — the original hosted pages (still supported).
- **Managed login** — the modern, responsive replacement with a no-code visual editor (branding designer), broader auth options including **passwordless and passkeys**, and full **threat protection** support.

Both are covered in depth in document 04.

### Pricing Model (High Level)

Cognito user pools are billed primarily on **monthly active users (MAUs)** with a free tier, plus additional charges for advanced features such as **threat protection** and certain federation types. Identity pools themselves have no per-user charge; you pay for the downstream AWS services your credentials access. Always confirm current rates on the official pricing page, as tiers change.

### Regional and Endpoint Basics

A user pool lives in a single AWS Region and has:

- A **User Pool ID** like `us-east-1_aB3cD4eF5`
- An **OIDC issuer / JWKS** endpoint:
  `https://cognito-idp.<region>.amazonaws.com/<userPoolId>/.well-known/jwks.json`
- An **OpenID configuration** document:
  `https://cognito-idp.<region>.amazonaws.com/<userPoolId>/.well-known/openid-configuration`

An identity pool has an **Identity Pool ID** like `us-east-1:1234abcd-12ab-34cd-56ef-1234567890ab`.

### Quick CLI Sanity Check

Confirm your credentials can reach the Cognito Identity Provider API:

```bash
# List user pools in the current region (max 20)
aws cognito-idp list-user-pools --max-results 20

# List identity pools
aws cognito-identity list-identity-pools --max-results 20
```

### Key Takeaways

- Cognito has **two services**: **user pools** (authentication, returns JWTs) and **identity pools** (authorization to AWS, returns temporary credentials).
- "User pool = who you are; identity pool = what AWS resources you may touch."
- Use a **user pool alone** for app login and API protection; add an **identity pool** only when clients must call AWS services directly.
- Cognito speaks open standards: **OAuth 2.0, OIDC, SAML 2.0**.
- **Managed login** is the modern hosted sign-in experience that supersedes the classic hosted UI and unlocks passkeys and threat protection.
- Each user pool exposes standard OIDC **JWKS** and **openid-configuration** discovery endpoints.
