# AWS Cognito
## 8. User Management with the API and SDK (Admin Operations)

Beyond self-service flows, Cognito exposes a rich set of **administrative APIs** for managing users programmatically from a trusted backend. These `Admin*` operations require AWS credentials (IAM), not user tokens, and bypass the public client restrictions. This document covers user CRUD, group management, attribute updates, and bulk operations with the AWS SDK for JavaScript v3 and the CLI.

### Public vs. Admin APIs

| Aspect | Public APIs (e.g., `SignUp`, `InitiateAuth`) | Admin APIs (e.g., `AdminCreateUser`) |
|--------|----------------------------------------------|--------------------------------------|
| Credential | App client ID (+ SecretHash) | **IAM credentials** |
| Caller | Browser/mobile (untrusted) | **Backend only** |
| Confirmation | User must confirm | Admin can create confirmed users |
| Naming | No prefix | `Admin*` prefix |

> Never expose Admin APIs to the browser. They require IAM permissions and act with elevated privilege.

### The SDK Client

```js
import {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminGetUserCommand,
  AdminUpdateUserAttributesCommand,
  AdminDeleteUserCommand,
  AdminSetUserPasswordCommand,
  ListUsersCommand,
} from "@aws-sdk/client-cognito-identity-provider";

const client = new CognitoIdentityProviderClient({ region: "us-east-1" });
const UserPoolId = "us-east-1_aB3cD4eF5";
```

### Create a User (Admin)

```js
await client.send(new AdminCreateUserCommand({
  UserPoolId,
  Username: "bob@example.com",
  UserAttributes: [
    { Name: "email", Value: "bob@example.com" },
    { Name: "email_verified", Value: "true" },
    { Name: "name", Value: "Bob" },
  ],
  DesiredDeliveryMediums: ["EMAIL"],   // send invite email
  // MessageAction: "SUPPRESS",        // omit to suppress the invite email
  // TemporaryPassword: "Temp-Pass-123!", // otherwise Cognito generates one
}));
```

The user is created in status `FORCE_CHANGE_PASSWORD`; on first sign-in they must set a permanent password (the `NEW_PASSWORD_REQUIRED` challenge from document 03). To create a ready-to-use account, follow with `AdminSetUserPassword ... --permanent`.

CLI equivalent:

```bash
aws cognito-idp admin-create-user \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --username bob@example.com \
  --user-attributes Name=email,Value=bob@example.com Name=email_verified,Value=true \
  --message-action SUPPRESS
```

### Set a Permanent Password

```js
await client.send(new AdminSetUserPasswordCommand({
  UserPoolId,
  Username: "bob@example.com",
  Password: "Perm-Pass-99!",
  Permanent: true,   // skips FORCE_CHANGE_PASSWORD
}));
```

### Get a User

```js
const user = await client.send(new AdminGetUserCommand({
  UserPoolId,
  Username: "bob@example.com",
}));

console.log(user.UserStatus);   // CONFIRMED, FORCE_CHANGE_PASSWORD, etc.
console.log(user.Enabled);
const attrs = Object.fromEntries(
  (user.UserAttributes || []).map((a) => [a.Name, a.Value])
);
console.log(attrs.email, attrs.sub);
```

### Update and Delete Attributes

```js
await client.send(new AdminUpdateUserAttributesCommand({
  UserPoolId,
  Username: "bob@example.com",
  UserAttributes: [
    { Name: "name", Value: "Bob Smith" },
    { Name: "custom:tenant_id", Value: "tenant-42" },
  ],
}));
```

Use `AdminDeleteUserAttributesCommand` to remove attributes, and `AdminDeleteUserCommand` to delete the user entirely. To soft-disable instead of delete, use `AdminDisableUserCommand` / `AdminEnableUserCommand`.

### Listing and Searching Users

`ListUsers` supports a **filter** syntax and pagination.

```js
let token;
const all = [];
do {
  const page = await client.send(new ListUsersCommand({
    UserPoolId,
    Limit: 60,
    Filter: 'email ^= "bob"',   // starts-with; use = for exact
    PaginationToken: token,
  }));
  all.push(...(page.Users || []));
  token = page.PaginationToken;
} while (token);
```

Filter operators:

| Operator | Meaning | Example |
|----------|---------|---------|
| `=` | Exact match | `email = "bob@example.com"` |
| `^=` | Starts with | `name ^= "Bo"` |

Searchable attributes include `username`, `email`, `phone_number`, `name`, `given_name`, `family_name`, `preferred_username`, `sub`, `cognito:user_status`, and `status`.

### Groups (Coarse-Grained Roles)

Groups carry an optional **IAM role** and **precedence**, which feed `cognito:groups`, `cognito:roles`, and `cognito:preferred_role` claims (used by identity-pool role mapping, document 06).

```bash
# Create a group with a role and precedence
aws cognito-idp create-group \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --group-name admins \
  --precedence 1 \
  --role-arn arn:aws:iam::111122223333:role/Acme_Admins_Role
```

```js
import { AdminAddUserToGroupCommand, AdminListGroupsForUserCommand }
  from "@aws-sdk/client-cognito-identity-provider";

await client.send(new AdminAddUserToGroupCommand({
  UserPoolId, Username: "bob@example.com", GroupName: "admins",
}));

const groups = await client.send(new AdminListGroupsForUserCommand({
  UserPoolId, Username: "bob@example.com",
}));
```

Lower **precedence** wins when a user belongs to multiple groups (determines `cognito:preferred_role`).

### Admin Sign-Out and MFA

```js
import { AdminUserGlobalSignOutCommand, AdminSetUserMFAPreferenceCommand }
  from "@aws-sdk/client-cognito-identity-provider";

// Force sign-out everywhere (invalidates refresh tokens)
await client.send(new AdminUserGlobalSignOutCommand({ UserPoolId, Username: "bob@example.com" }));

// Set TOTP as the preferred MFA factor for a user
await client.send(new AdminSetUserMFAPreferenceCommand({
  UserPoolId,
  Username: "bob@example.com",
  SoftwareTokenMfaSettings: { Enabled: true, PreferredMfa: true },
}));
```

### Bulk Import

For migrating thousands of users at once, use **CSV import jobs** rather than looping `AdminCreateUser`:

```bash
# 1. Get the CSV header expected by your pool
aws cognito-idp get-csv-header --user-pool-id us-east-1_aB3cD4eF5

# 2. Create an import job (you upload the CSV to the returned pre-signed URL)
aws cognito-idp create-user-import-job \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --job-name "initial-migration" \
  --cloud-watch-logs-role-arn arn:aws:iam::111122223333:role/CognitoImportLogs

# 3. Start it
aws cognito-idp start-user-import-job \
  --user-pool-id us-east-1_aB3cD4eF5 --job-id import-abc123
```

Imported users are created without passwords; they go through forgot-password (or migration) to set one.

### Required IAM Permissions

Scope backend permissions tightly. Example policy for a user-management service:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": [
      "cognito-idp:AdminCreateUser",
      "cognito-idp:AdminGetUser",
      "cognito-idp:AdminUpdateUserAttributes",
      "cognito-idp:AdminDeleteUser",
      "cognito-idp:AdminSetUserPassword",
      "cognito-idp:AdminAddUserToGroup",
      "cognito-idp:ListUsers"
    ],
    "Resource": "arn:aws:cognito-idp:us-east-1:111122223333:userpool/us-east-1_aB3cD4eF5"
  }]
}
```

### Key Takeaways

- **Admin APIs** require **IAM credentials** and must run only on a trusted backend — never the browser.
- `AdminCreateUser` makes users in `FORCE_CHANGE_PASSWORD`; pair with `AdminSetUserPassword --permanent` for ready accounts.
- Read with `AdminGetUser`, update with `AdminUpdateUserAttributes`, disable with `AdminDisableUser`, remove with `AdminDeleteUser`.
- `ListUsers` supports `=`/`^=` **filters** and **pagination** via `PaginationToken`.
- **Groups** carry an IAM role and **precedence** and populate `cognito:groups`/`cognito:preferred_role` claims.
- Use **CSV import jobs** for bulk migration instead of looping create calls.
- Grant **least-privilege IAM** scoped to the specific user pool ARN.
