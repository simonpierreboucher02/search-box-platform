# Meilisearch
## 3. Installation & Setup

This chapter covers the ways to get Meilisearch running — locally for development, in Docker, on a
server, and via the managed Cloud — plus the essential configuration and the official SDKs.

### Quick Install (Local Binary)

The fastest way to try Meilisearch is the install script, which downloads the right binary for your
platform:

```bash
# macOS / Linux
curl -L https://install.meilisearch.com | sh

# Run it
./meilisearch --master-key="aSampleMasterKey"
```

On macOS you can also use Homebrew:

```bash
brew install meilisearch
meilisearch --master-key="aSampleMasterKey"
```

Once running, the server listens on `http://localhost:7700` by default.

### Docker

The official image is the recommended way to run Meilisearch in containers. Pin a version tag
rather than relying on `latest`:

```bash
docker run -it --rm \
  -p 7700:7700 \
  -e MEILI_ENV='development' \
  -e MEILI_MASTER_KEY='aSampleMasterKey' \
  -v $(pwd)/meili_data:/meili_data \
  getmeili/meilisearch:v1.41
```

- `-v $(pwd)/meili_data:/meili_data` persists the database across container restarts.
- `MEILI_ENV='development'` exposes the bundled search preview UI and disrupts nothing; use
  `production` for live deployments.

A minimal `docker-compose.yml` for production:

```yaml
services:
  meilisearch:
    image: getmeili/meilisearch:v1.41
    ports:
      - "7700:7700"
    environment:
      MEILI_ENV: production
      MEILI_MASTER_KEY: ${MEILI_MASTER_KEY}
    volumes:
      - ./meili_data:/meili_data
    restart: unless-stopped
```

### Configuration: Environment Variables, Flags, and Config File

Every option can be set three ways (precedence: CLI flag > environment variable > config file).
Common options:

| CLI flag           | Environment variable      | Purpose                                   |
|--------------------|---------------------------|-------------------------------------------|
| `--master-key`     | `MEILI_MASTER_KEY`        | Secures the instance and unlocks API keys |
| `--env`            | `MEILI_ENV`               | `development` or `production`              |
| `--http-addr`      | `MEILI_HTTP_ADDR`         | Bind address (default `localhost:7700`)   |
| `--db-path`        | `MEILI_DB_PATH`           | Database directory (default `./data.ms`)  |
| `--no-analytics`   | `MEILI_NO_ANALYTICS`      | Disable anonymous telemetry               |
| `--log-level`      | `MEILI_LOG_LEVEL`         | `OFF`/`ERROR`/`WARN`/`INFO`/`DEBUG`/`TRACE`|
| `--max-indexing-memory` | `MEILI_MAX_INDEXING_MEMORY` | Cap memory used while indexing       |

You can also use a TOML config file passed with `--config-file-path`:

```toml
# config.toml
env = "production"
master_key = "aSampleMasterKey"
http_addr = "0.0.0.0:7700"
db_path = "./data.ms"
no_analytics = true
```

### development vs. production

When `MEILI_ENV=production`:
- A **master key of at least 16 bytes is required** — Meilisearch refuses to start without one.
- The bundled web search preview is **disabled**.

When `MEILI_ENV=development`:
- The master key is optional.
- The search preview UI is served at the root URL.

### Verify the Installation

```bash
# Health check
curl 'http://localhost:7700/health'
# => {"status":"available"}

# Version
curl 'http://localhost:7700/version' \
  -H 'Authorization: Bearer aSampleMasterKey'
```

### Meilisearch Cloud

For a managed experience, **Meilisearch Cloud** provides provisioning, automatic backups,
monitoring, sharding, and replication without operating servers. The high-level flow:

1. Create an account at cloud.meilisearch.com.
2. Create a **project** and choose a region.
3. Copy the project **URL** and **API keys** from the dashboard.
4. Point your client at the project URL and start indexing — the API is identical to self-hosted.

### Official SDKs

Meilisearch maintains first-party SDKs. Installation examples:

```bash
# JavaScript / TypeScript
npm install meilisearch

# Python
pip install meilisearch

# PHP
composer require meilisearch/meilisearch-php

# Ruby
gem install meilisearch

# Go
go get github.com/meilisearch/meilisearch-go
```

Connecting a client (JavaScript):

```javascript
import { MeiliSearch } from 'meilisearch'

const client = new MeiliSearch({
  host: 'http://localhost:7700',
  apiKey: 'aSampleMasterKey',
})

const health = await client.health()
console.log(health) // { status: 'available' }
```

Connecting a client (Python):

```python
import meilisearch

client = meilisearch.Client('http://localhost:7700', 'aSampleMasterKey')
print(client.health())  # {'status': 'available'}
```

### Running Behind a Reverse Proxy

In production, place Meilisearch behind Nginx/Caddy/Traefik for TLS termination. A minimal Nginx
location block:

```nginx
location / {
    proxy_pass http://127.0.0.1:7700;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
}
```

### Key Takeaways

- Install via the **script**, **Homebrew**, the **Docker image**, or use **Meilisearch Cloud**.
- Always **persist the data volume** and **pin a version tag** in production.
- Configure via CLI flags, env vars, or a TOML file (flags > env > file precedence).
- **Production mode requires a 16-byte master key** and disables the preview UI.
- Use the **official SDKs** for your language; the REST API is identical across self-hosted and Cloud.
