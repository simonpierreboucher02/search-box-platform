# FusionAuth
## 5. Users, Registrations and the User API

Users and their registrations are the heart of FusionAuth. This chapter covers the **User
API** and **Registration API**: creating, retrieving, updating, searching, and deleting users,
plus how registrations connect users to applications. Every operation here is performed with an
**API key** in the `Authorization` header (no `Bearer` prefix).

### The User Object

A user has core identity fields plus a free-form `data` object for anything custom.

| Field | Notes |
|-------|-------|
| `id` | UUID. Auto-generated unless you supply one. |
| `email` | Required unless `username` or `phoneNumber` is set. |
| `username` | Alternative login identifier. |
| `phoneNumber` | First-class identity (recent versions): can be the sole identifier and used for SMS passwordless login. |
| `password` | Plaintext on input; FusionAuth hashes it and never returns it. |
| `firstName`, `lastName`, `fullName`, `birthDate`, `imageUrl` | Profile fields. |
| `data` | Arbitrary JSON for your custom attributes. |
| `registrations[]` | The user's application memberships. |

### Create a User

```bash
curl -X POST http://localhost:9011/api/user \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "user": {
      "email": "john@example.com",
      "username": "johnny123",
      "password": "supersecret-passw0rd",
      "firstName": "John",
      "lastName": "Doe",
      "data": { "plan": "pro", "favoriteColor": "blue" }
    },
    "skipVerification": false
  }'
```

You may also pin the UUID by posting to `/api/user/{userId}`. The response returns the created
`user` (no password) and, depending on configuration, a `token`.

### Retrieve a User

```bash
# By ID
curl http://localhost:9011/api/user/${USER_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}"

# By login id (email, username, or phone)
curl "http://localhost:9011/api/user?loginId=john@example.com" \
  -H "Authorization: ${FUSIONAUTH_API_KEY}"

# By email / username explicitly
curl "http://localhost:9011/api/user?email=john@example.com" \
  -H "Authorization: ${FUSIONAUTH_API_KEY}"
```

Other lookup parameters include `verificationId` and `changePasswordId` for handling
verification and password-reset workflows.

### Update a User

`PUT` replaces the user; use it carefully or fetch-modify-write to avoid clobbering fields.

```bash
curl -X PUT http://localhost:9011/api/user/${USER_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "user": {
      "firstName": "Jonathan",
      "data": { "plan": "enterprise" }
    }
  }'
```

To change only specific fields without a full replace, use `PATCH`:

```bash
curl -X PATCH http://localhost:9011/api/user/${USER_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{ "user": { "data": { "plan": "enterprise" } } }'
```

### Delete a User

```bash
# Soft delete (deactivate, recoverable)
curl -X DELETE "http://localhost:9011/api/user/${USER_ID}" \
  -H "Authorization: ${FUSIONAUTH_API_KEY}"

# Hard delete (permanent)
curl -X DELETE "http://localhost:9011/api/user/${USER_ID}?hardDelete=true" \
  -H "Authorization: ${FUSIONAUTH_API_KEY}"
```

### Registrations: Linking Users to Applications

A **registration** records that a user belongs to an application and which roles they hold
there. A combined endpoint creates the user and registration at once — ideal for sign-up:

```bash
curl -X POST http://localhost:9011/api/user/registration \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "user": {
      "email": "newuser@example.com",
      "password": "another-passw0rd!"
    },
    "registration": {
      "applicationId": "'"${APP_ID}"'",
      "roles": ["user"],
      "data": { "newsletter": true }
    }
  }'
```

Register an existing user to another application:

```bash
curl -X POST http://localhost:9011/api/user/registration/${USER_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{ "registration": { "applicationId": "'"${OTHER_APP_ID}"'", "roles": ["editor"] } }'
```

Inspecting a user's registrations:

```
user.registrations[i].applicationId    # which app
user.registrations[i].roles            # app-specific roles
user.registrations[i].verified         # registration verified flag
```

### Logging Users In (Login API)

Beyond the hosted OAuth flow, the **Login API** authenticates credentials directly (useful for
native flows where you own the UI):

```bash
curl -X POST http://localhost:9011/api/login \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "loginId": "john@example.com",
    "password": "supersecret-passw0rd",
    "applicationId": "'"${APP_ID}"'"
  }'
```

A successful response returns the `user` and a JWT `token`. A `202` indicates the user
authenticated but is not registered to the application; a `203` indicates a change-password
requirement; a `242` indicates a two-factor challenge is required.

### Searching Users

The Search API supports query strings (Elasticsearch syntax when using a search engine) or
structured queries:

```bash
curl -X POST http://localhost:9011/api/user/search \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "search": {
      "queryString": "email:*@example.com",
      "numberOfResults": 25,
      "startRow": 0,
      "sortFields": [{ "name": "insertInstant", "order": "desc" }]
    }
  }'
```

### Common Status Codes

| Code | Meaning |
|------|---------|
| `200` | Success. |
| `202` | Authenticated but not registered to the application (Login API). |
| `400` | Validation error (response body lists field errors). |
| `401` | Missing/invalid API key. |
| `404` | User/object not found. |
| `503` | Search engine unavailable. |

### Bulk and Import

For migrations, the **Import API** (`POST /api/user/import`) loads many users at once and can
accept pre-hashed passwords with a specified hashing scheme, so you can migrate without forcing
password resets.

### Key Takeaways

- Users carry core identity fields plus a free-form `data` object; **phone number** is now a
  first-class identity.
- Create with `POST /api/user`, retrieve by id or `loginId`/`email`/`username`, update with
  `PUT` (full) or `PATCH` (partial), delete soft or `hardDelete=true`.
- **Registrations** link a user to an application and hold app-scoped roles; the combined
  `/api/user/registration` endpoint is ideal for sign-up.
- The **Login API** authenticates credentials directly and returns nuanced status codes
  (`202`, `203`, `242`) for not-registered, change-password, and MFA-required cases.
- Use the **Search API** for queries and the **Import API** for migrations with pre-hashed
  passwords.
- All admin operations authenticate via an API key in the `Authorization` header — no `Bearer`
  prefix.
