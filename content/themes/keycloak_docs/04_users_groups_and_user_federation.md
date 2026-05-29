# Keycloak
## 4. Users, Groups & User Federation (LDAP)

Keycloak can store users in its own database or read them from external directories. This chapter covers managing local users and groups, then federating an existing **LDAP** or **Active Directory** store and synchronizing it into the Keycloak user model.

### Local Users

A **user** owns a username, optional email, credentials, attributes, role assignments, and group memberships. Users live inside a single realm.

```bash
# Create a user
UID=$(bin/kcadm.sh create users -r acme \
  -s username=alice \
  -s email=alice@example.com \
  -s firstName=Alice -s lastName=Doe \
  -s enabled=true \
  -s emailVerified=true -i)

# Set a (non-temporary) password
bin/kcadm.sh set-password -r acme --username alice \
  --new-password 'S3cur3Pass!' --temporary=false

# Add a custom attribute
bin/kcadm.sh update users/$UID -r acme \
  -s 'attributes.tenant=["north"]'
```

#### Required actions

A **required action** is a task the user must complete at next login: `VERIFY_EMAIL`, `UPDATE_PASSWORD`, `CONFIGURE_TOTP`, `UPDATE_PROFILE`, and `webauthn-register`. They are central to onboarding and credential rotation.

```bash
# Force password reset and TOTP enrollment at next login
bin/kcadm.sh update users/$UID -r acme \
  -s 'requiredActions=["UPDATE_PASSWORD","CONFIGURE_TOTP"]'
```

### Groups

A **group** is a hierarchical collection of users. Groups can carry **role mappings** and **attributes**, which all members inherit. This is the cleanest way to manage permissions at scale: assign roles to groups, then move users in and out of groups.

```bash
# Create a top-level group with a sub-group
GID=$(bin/kcadm.sh create groups -r acme -s name=engineering -i)
bin/kcadm.sh create groups/$GID/children -r acme -s name=backend

# Grant a realm role to the group (all members inherit it)
bin/kcadm.sh add-roles -r acme --gname engineering --rolename auditor

# Add a user to the group
bin/kcadm.sh update users/$UID/groups/$GID -r acme \
  -s realm=acme -s userId=$UID -s groupId=$GID -n
```

To expose group membership in tokens, add a **group membership protocol mapper** (`oidc-group-membership-mapper`) to a client scope so the `groups` claim is issued.

### User Federation Overview

**User federation** connects Keycloak to an external user store so those users can authenticate without being copied into Keycloak permanently. Keycloak ships built-in providers for **LDAP** and **Active Directory**, and the **User Storage SPI** (chapter 7) lets you federate any other source.

Federation providers are configured **per realm** under **User Federation**. At login, Keycloak queries the external store, maps the external representation into its common user model, and (optionally) caches the result.

### Configuring an LDAP Provider

The key LDAP connection settings:

| Setting | Purpose |
|---------|---------|
| **Connection URL** | `ldap://` or `ldaps://` host and port |
| **Bind DN / Bind credential** | Service account used to search the directory |
| **Users DN** | Base DN where user entries live |
| **Username LDAP attribute** | e.g. `uid` (LDAP) or `sAMAccountName` (AD) |
| **RDN / UUID attributes** | Relative DN and stable unique identifier |
| **User object classes** | e.g. `inetOrgPerson, organizationalPerson` |
| **Edit mode** | `READ_ONLY`, `WRITABLE`, or `UNSYNCED` |
| **Import users** | Whether to copy users into the Keycloak DB |

```bash
# Create an LDAP user-federation component for realm "acme"
LDAP=$(bin/kcadm.sh create components -r acme \
  -s name=corp-ldap \
  -s providerId=ldap \
  -s providerType=org.keycloak.storage.UserStorageProvider \
  -s parentId=acme \
  -s 'config.enabled=["true"]' \
  -s 'config.vendor=["other"]' \
  -s 'config.connectionUrl=["ldaps://ldap.internal:636"]' \
  -s 'config.bindDn=["cn=svc-keycloak,ou=services,dc=corp,dc=example"]' \
  -s 'config.bindCredential=["svcsecret"]' \
  -s 'config.usersDn=["ou=people,dc=corp,dc=example"]' \
  -s 'config.usernameLDAPAttribute=["uid"]' \
  -s 'config.rdnLDAPAttribute=["uid"]' \
  -s 'config.uuidLDAPAttribute=["entryUUID"]' \
  -s 'config.userObjectClasses=["inetOrgPerson, organizationalPerson"]' \
  -s 'config.editMode=["READ_ONLY"]' \
  -s 'config.importEnabled=["true"]' \
  -s 'config.syncRegistrations=["false"]' \
  -i)
echo "LDAP provider id: $LDAP"
```

For **Active Directory** set `vendor=ad`, `usernameLDAPAttribute=sAMAccountName`, `uuidLDAPAttribute=objectGUID`, and `userObjectClasses=person, organizationalPerson, user`.

#### Edit modes

- **READ_ONLY**: Keycloak never writes back to LDAP. Password changes are rejected.
- **WRITABLE**: changes in Keycloak are propagated to LDAP (requires write permission for the bind DN).
- **UNSYNCED**: users are imported once; subsequent changes (including passwords) stay in the Keycloak database.

### LDAP Mappers

**LDAP mappers** translate directory attributes into Keycloak user fields. The provider auto-creates common ones (username, email, first/last name). Add custom mappers for additional attributes or group synchronization.

```bash
# Map an LDAP attribute "departmentNumber" to a Keycloak attribute "department"
bin/kcadm.sh create components -r acme \
  -s name=department-mapper \
  -s providerId=user-attribute-ldap-mapper \
  -s providerType=org.keycloak.storage.ldap.mappers.LDAPStorageMapper \
  -s parentId=$LDAP \
  -s 'config."ldap.attribute"=["departmentNumber"]' \
  -s 'config."user.model.attribute"=["department"]' \
  -s 'config."read.only"=["true"]'
```

The **group-ldap-mapper** synchronizes LDAP groups into Keycloak groups, and the **role-ldap-mapper** maps LDAP roles/memberOf attributes onto Keycloak roles.

### Synchronization

When **Import users** is enabled, Keycloak keeps a local copy that can be refreshed:

- **Periodic full sync**: re-imports all users on a schedule.
- **Periodic changed-users sync**: imports only entries modified since the last run.

```bash
# Trigger a full sync for the LDAP provider
bin/kcadm.sh create user-storage/$LDAP/sync?action=triggerFullSync -r acme
```

### Kerberos / SPNEGO

Keycloak can layer **Kerberos** authentication onto an LDAP/AD provider, enabling desktop SSO via SPNEGO. Provide a keytab and server principal, then enable the Kerberos integration on the federation provider so browsers can authenticate transparently inside the corporate network.

### Key Takeaways

- Users and **groups** live per realm; assign roles and attributes to **groups** so members inherit them at scale.
- **Required actions** drive onboarding and credential lifecycle (email verification, TOTP enrollment, forced password reset).
- **User federation** lets Keycloak authenticate against external stores; LDAP and Active Directory are built in.
- Choose an **edit mode** deliberately: `READ_ONLY`, `WRITABLE`, or `UNSYNCED`.
- **LDAP mappers** translate directory attributes/groups/roles into the Keycloak model; sync can be full or incremental.
- For other data sources or desktop SSO, use the **User Storage SPI** or **Kerberos/SPNEGO** respectively.
