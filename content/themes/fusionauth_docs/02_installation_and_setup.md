# FusionAuth
## 2. Installation and Setup

FusionAuth runs anywhere a JVM and a supported database run. For local development and most
small-to-medium deployments, **Docker Compose** is the fastest reliable path, and combining it
with **Kickstart** lets you boot a fully-configured instance — applications, API keys, users —
on first run. This chapter walks through both.

### Architecture and Prerequisites

A FusionAuth deployment has three pieces:

| Component | Purpose | Options |
|-----------|---------|---------|
| **fusionauth-app** | The Java application (Admin UI + APIs + OAuth) | Runs on port `9011` by default |
| **Database** | Persistent storage | **PostgreSQL** (recommended) or MySQL/MariaDB |
| **Search** | User search index | Database search (default, simple) or **Elasticsearch/OpenSearch** (scalable) |

Minimums for a dev box: ~1 GB RAM for the app plus the database. Production wants more
(see chapter 10). You need Docker installed for the steps below.

### Docker Compose Install

Download the official compose and environment files, then start:

```bash
mkdir fusionauth && cd fusionauth

curl -o docker-compose.yml \
  https://raw.githubusercontent.com/FusionAuth/fusionauth-containers/main/docker/fusionauth/docker-compose.yml

curl -o .env \
  https://raw.githubusercontent.com/FusionAuth/fusionauth-containers/main/docker/fusionauth/.env

docker compose up -d
```

A representative `docker-compose.yml` (PostgreSQL + database search) looks like:

```yaml
services:
  db:
    image: postgres:16-bookworm
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - db_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 5s
      timeout: 5s
      retries: 10

  fusionauth:
    image: fusionauth/fusionauth-app:latest
    depends_on:
      db:
        condition: service_healthy
    environment:
      DATABASE_URL: jdbc:postgresql://db:5432/fusionauth
      DATABASE_ROOT_USERNAME: ${POSTGRES_USER}
      DATABASE_ROOT_PASSWORD: ${POSTGRES_PASSWORD}
      DATABASE_USERNAME: ${DATABASE_USERNAME}
      DATABASE_PASSWORD: ${DATABASE_PASSWORD}
      FUSIONAUTH_APP_MEMORY: 512M
      FUSIONAUTH_APP_RUNTIME_MODE: development
      SEARCH_TYPE: database
    ports:
      - "9011:9011"
    volumes:
      - fa_config:/usr/local/fusionauth/config

volumes:
  db_data:
  fa_config:
```

> Pin to an explicit version tag (e.g. `fusionauth/fusionauth-app:1.66.0`) in real
> environments instead of `latest`.

Once up, visit `http://localhost:9011/admin`. On a non-Kickstart install, you complete the
**Setup Wizard** to create the first admin user.

### Kickstart: Reproducible, Code-Defined Setup

**Kickstart** is a JSON file that FusionAuth applies **only on first run** (when the database
is empty). It lets you commit your entire initial configuration to version control. Enable it
by setting the environment variable:

```yaml
    environment:
      FUSIONAUTH_APP_KICKSTART_FILE: /usr/local/fusionauth/kickstart/kickstart.json
    volumes:
      - ./kickstart:/usr/local/fusionauth/kickstart
```

A minimal `kickstart/kickstart.json` that creates an admin user, an API key, and an
application:

```json
{
  "variables": {
    "defaultTenantId": "#{ENV.FUSIONAUTH_TENANT_ID}",
    "apiKey": "this-is-a-dev-only-key-change-me",
    "adminEmail": "admin@example.com",
    "adminPassword": "password",
    "appId": "e9fdb985-9173-4e01-9d73-ac2d60d1dc8e"
  },
  "apiKeys": [
    { "key": "#{apiKey}", "description": "Bootstrap key" }
  ],
  "requests": [
    {
      "method": "POST",
      "url": "/api/user/registration/#{adminUserId}",
      "tenantId": "#{defaultTenantId}",
      "body": {
        "user": {
          "email": "#{adminEmail}",
          "password": "#{adminPassword}"
        },
        "registration": {
          "applicationId": "#{FUSIONAUTH_APPLICATION_ID}",
          "roles": ["admin"]
        }
      }
    },
    {
      "method": "POST",
      "url": "/api/application/#{appId}",
      "body": {
        "application": {
          "name": "Example App",
          "oauthConfiguration": {
            "authorizedRedirectURLs": ["http://localhost:3000/oauth-callback"],
            "logoutURL": "http://localhost:3000/",
            "enabledGrants": ["authorization_code", "refresh_token"],
            "clientSecret": "super-secret-secret-that-should-be-regenerated-for-production"
          }
        }
      }
    }
  ]
}
```

Kickstart `requests` are simply API calls executed in order; anything the REST API can do,
Kickstart can do. Variables and `#{...}` interpolation let you parameterize via environment
variables.

### FusionAuth CLI

The CLI wraps Kickstart for an even faster loop:

```bash
npx fusionauth kickstart:start   # start container + apply kickstart
npx fusionauth kickstart:stop    # pause (non-destructive)
npx fusionauth kickstart:kill    # remove the container
```

It generates a compose file and a starter kickstart for you, giving an instance with an API
key and an application ready to use.

### Verifying the Install

```bash
# Liveness / readiness
curl -s http://localhost:9011/api/status | jq '.version'

# Confirm your API key works (lists applications)
curl -s http://localhost:9011/api/application \
  -H "Authorization: this-is-a-dev-only-key-change-me" | jq '.applications[].name'
```

### Runtime Modes

| Mode | Behavior |
|------|----------|
| `development` | Allows schema migrations and Setup Wizard; convenient locally. |
| `production` | Disables automatic maintenance-mode schema changes; safer for live systems. |

Set via `FUSIONAUTH_APP_RUNTIME_MODE`. Use `production` once you stop iterating on the DB.

### Key Takeaways

- FusionAuth = app container + database (PostgreSQL recommended) + optional search engine.
- Docker Compose is the standard local/SMB install; pin image versions in real deployments.
- **Kickstart** applies a JSON config only on first run, making setup reproducible and
  version-controlled; its `requests` are ordinary API calls.
- The **FusionAuth CLI** (`npx fusionauth kickstart:*`) automates the dev loop.
- Verify with `/api/status` and an authenticated API call before moving on.
- Switch `FUSIONAUTH_APP_RUNTIME_MODE` to `production` once your schema is stable.
