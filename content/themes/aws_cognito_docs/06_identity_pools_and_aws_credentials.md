# AWS Cognito
## 6. Identity Pools and AWS Credentials

While user pools authenticate users and issue JWTs, **identity pools** (Cognito Federated Identities) solve a different problem: granting authenticated (or guest) users **temporary AWS credentials** so client applications can call AWS services like S3, DynamoDB, or Lambda directly. This document covers the identity pool authentication flows, IAM role mapping, and federation.

### What an Identity Pool Does

An identity pool takes a **proof of authentication** from a trusted provider and exchanges it—via AWS STS `AssumeRoleWithWebIdentity`—for short-lived AWS credentials scoped by an **IAM role**. Trusted providers include:

- Cognito **user pools**
- Social/OIDC providers directly (Google, Apple, etc.)
- **SAML 2.0** providers
- **Developer-authenticated identities** (your own backend)
- **Unauthenticated (guest)** access

### The Two Authentication Flows

| Flow | API calls | STS handling | Recommendation |
|------|-----------|--------------|----------------|
| **Enhanced (simplified)** | `GetId` → `GetCredentialsForIdentity` | Cognito calls STS for you | **Recommended** |
| **Basic (classic)** | `GetId` → `GetOpenIdToken` → `AssumeRoleWithWebIdentity` | You call STS directly | More control, more steps |

#### Enhanced Flow

1. `GetId` — present the provider token, receive a Cognito **identity ID**.
2. `GetCredentialsForIdentity` — present the identity ID + token, receive **AWS credentials**.

The `GetCredentialsForIdentity` operation is functionally equivalent to calling `GetOpenIdToken` then `AssumeRoleWithWebIdentity`, but Cognito performs the STS step for you. Cognito also applies a **scope-down policy** to unauthenticated credentials for extra protection. Enhanced flow is required for SAML-based IdPs.

### Creating an Identity Pool

```bash
aws cognito-identity create-identity-pool \
  --identity-pool-name "AcmeAppIdentities" \
  --no-allow-unauthenticated-identities \
  --cognito-identity-providers \
    ProviderName=cognito-idp.us-east-1.amazonaws.com/us-east-1_aB3cD4eF5,ClientId=1example23456789,ServerSideTokenCheck=true
```

- `ProviderName` for a user pool is `cognito-idp.<region>.amazonaws.com/<userPoolId>`.
- `--no-allow-unauthenticated-identities` disables guest access (enable only if you need it).
- `ServerSideTokenCheck=true` makes Cognito verify the token has not been revoked.

### Associating IAM Roles

For Cognito to call `AssumeRoleWithWebIdentity`, the identity pool needs IAM roles. The role's trust policy must trust `cognito-identity.amazonaws.com` and restrict by the identity pool ID and `amr` (authenticated vs. unauthenticated).

**Trust policy for the authenticated role:**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Federated": "cognito-identity.amazonaws.com" },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "cognito-identity.amazonaws.com:aud": "us-east-1:1234abcd-12ab-34cd-56ef-1234567890ab"
        },
        "ForAnyValue:StringLike": {
          "cognito-identity.amazonaws.com:amr": "authenticated"
        }
      }
    }
  ]
}
```

Attach roles to the pool (the role must be in the **same account** as the pool for enhanced flow):

```bash
aws cognito-identity set-identity-pool-roles \
  --identity-pool-id us-east-1:1234abcd-12ab-34cd-56ef-1234567890ab \
  --roles authenticated=arn:aws:iam::111122223333:role/Acme_Auth_Role,unauthenticated=arn:aws:iam::111122223333:role/Acme_Guest_Role
```

### Per-User Resource Isolation

A powerful pattern: scope each user to **their own** S3 prefix or DynamoDB items using **policy variables** that resolve to the Cognito identity ID.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::acme-user-uploads/${cognito-identity.amazonaws.com:sub}/*"
    }
  ]
}
```

Each authenticated user can read/write only objects under a prefix matching their own identity ID — true multi-tenant isolation enforced by IAM.

### Role Mapping (Choosing a Role per User)

Beyond the single authenticated role, you can map users to **different roles based on token claims** (e.g., `cognito:groups` or custom claims). This is **role-based access control via role mapping**.

```bash
aws cognito-identity set-identity-pool-roles \
  --identity-pool-id us-east-1:1234abcd-... \
  --roles authenticated=arn:aws:iam::111122223333:role/Default_Auth_Role \
  --role-mappings '{
    "cognito-idp.us-east-1.amazonaws.com/us-east-1_aB3cD4eF5:1example23456789": {
      "Type": "Token",
      "AmbiguousRoleResolution": "AuthenticatedRole"
    }
  }'
```

- `Type: Token` uses the `cognito:preferred_role` / `cognito:roles` claims set by user-pool group configuration.
- `Type: Rules` lets you write claim-matching rules to pick a role.
- For SAML, the role can come from the `https://aws.amazon.com/SAML/Attributes/Role` attribute.

### End-to-End: User Pool + Identity Pool in Code

```js
import {
  CognitoIdentityClient,
  GetIdCommand,
  GetCredentialsForIdentityCommand,
} from "@aws-sdk/client-cognito-identity";

const identity = new CognitoIdentityClient({ region: "us-east-1" });
const poolId = "us-east-1:1234abcd-12ab-34cd-56ef-1234567890ab";
const loginKey = "cognito-idp.us-east-1.amazonaws.com/us-east-1_aB3cD4eF5";

// idToken comes from a prior user-pool sign-in (document 03/04)
const { IdentityId } = await identity.send(
  new GetIdCommand({ IdentityPoolId: poolId, Logins: { [loginKey]: idToken } })
);

const { Credentials } = await identity.send(
  new GetCredentialsForIdentityCommand({
    IdentityId,
    Logins: { [loginKey]: idToken },
  })
);

console.log(Credentials.AccessKeyId, Credentials.SecretKey, Credentials.SessionToken);
```

The simplest approach in practice is the AWS SDK credential provider `fromCognitoIdentityPool`, which wires this up automatically:

```js
import { fromCognitoIdentityPool } from "@aws-sdk/credential-providers";
import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: "us-east-1",
  credentials: fromCognitoIdentityPool({
    identityPoolId: "us-east-1:1234abcd-12ab-34cd-56ef-1234567890ab",
    logins: { [loginKey]: idToken },
    clientConfig: { region: "us-east-1" },
  }),
});

await s3.send(new ListObjectsV2Command({ Bucket: "acme-user-uploads" }));
```

### Guest (Unauthenticated) Access

If `--allow-unauthenticated-identities` is enabled, call `GetId`/`GetCredentialsForIdentity` **without** a `Logins` map to obtain guest credentials bound to the unauthenticated role. Keep the guest role's permissions minimal; Cognito additionally scopes them down.

### Key Takeaways

- **Identity pools** exchange a trusted token for **temporary AWS credentials** via STS `AssumeRoleWithWebIdentity`.
- Prefer the **enhanced flow** (`GetId` → `GetCredentialsForIdentity`); Cognito performs the STS call and scopes down guest credentials.
- Attach **authenticated** and (optionally) **unauthenticated** IAM roles with a trust policy that pins the **identity pool ID** and **`amr`**.
- Use the policy variable **`${cognito-identity.amazonaws.com:sub}`** for per-user resource isolation.
- **Role mapping** (Token or Rules type) selects different IAM roles based on claims/groups; SAML uses the Role attribute.
- In code, use **`fromCognitoIdentityPool`** to wire credentials into AWS SDK clients automatically.
- The IAM role must be in the **same account** as the identity pool for the enhanced flow.
