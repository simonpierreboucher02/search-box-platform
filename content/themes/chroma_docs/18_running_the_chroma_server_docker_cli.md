# Chroma
## 18. Running The Chroma Server Docker CLI

To use Chroma in **client/server** mode you run a **Chroma server** that holds the data and serves an HTTP API. This topic covers the two main ways to run it: the **CLI** (`chroma run`) and **Docker** (image and `docker-compose`).

### The chroma CLI

Installing `chromadb` provides the `chroma` command-line tool.

```bash
chroma --help
chroma run --help
```

#### Starting a Server

```bash
chroma run --path ./chroma_data --host 0.0.0.0 --port 8000
```

| Flag | Purpose |
|------|---------|
| `--path` | Directory for persistent data (SQLite + index files) |
| `--host` | Interface to bind (`0.0.0.0` to accept remote connections) |
| `--port` | Listening port (default 8000) |

The server persists to `--path`, so data survives restarts. Connect with `HttpClient`:

```python
import chromadb
client = chromadb.HttpClient(host="localhost", port=8000)
print(client.heartbeat())
```

#### Other Useful CLI Commands

```bash
chroma utils vacuum --path ./chroma_data   # compact SQLite, enable WAL pruning
chroma --version                            # show version
```

### Running With Docker

Chroma publishes an official image (`chromadb/chroma`). The simplest run:

```bash
docker pull chromadb/chroma:latest

docker run -d \
  --name chroma \
  -p 8000:8000 \
  -v $(pwd)/chroma_data:/data \
  chromadb/chroma:latest
```

- `-p 8000:8000` exposes the API port.
- `-v .../chroma_data:/data` mounts a host directory as a **persistent volume** so data outlives the container.

By default the Docker image runs with **no authentication** — secure it before exposing it (topic 19).

### docker-compose

A `docker-compose.yml` keeps configuration declarative:

```yaml
services:
  chroma:
    image: chromadb/chroma:latest
    container_name: chroma
    ports:
      - "8000:8000"
    volumes:
      - ./chroma_data:/data
    environment:
      - IS_PERSISTENT=TRUE
      - ANONYMIZED_TELEMETRY=FALSE
    restart: unless-stopped
```

Run it:

```bash
docker compose up -d
docker compose logs -f chroma
docker compose down
```

### Environment Variables

The server reads configuration from environment variables, which is the idiomatic way to configure Docker deployments:

| Variable | Purpose |
|----------|---------|
| `IS_PERSISTENT` | `TRUE` to persist data |
| `PERSIST_DIRECTORY` | Where data is stored inside the container |
| `ANONYMIZED_TELEMETRY` | `FALSE` to disable usage telemetry |
| `ALLOW_RESET` | `TRUE` to permit `reset()` |
| `CHROMA_SERVER_AUTHN_PROVIDER` | Authentication provider (topic 19) |
| `CHROMA_SERVER_AUTHN_CREDENTIALS` | Token or credentials file |

Provide them via an `.env` file next to `docker-compose.yml` or with `-e` flags on `docker run`.

### Verifying the Server

```bash
curl http://localhost:8000/api/v2/heartbeat
```

A healthy server returns a JSON heartbeat with a nanosecond timestamp. From Python, `client.heartbeat()` does the same.

### Deploying to a Cloud VM

A common single-node production setup:

1. Provision a VM (AWS EC2, GCP Compute Engine, Azure VM, etc.).
2. Install Docker.
3. Run the Chroma container with a persistent volume on durable disk.
4. Put it behind a reverse proxy (nginx/Caddy) terminating **TLS**.
5. Enable **token authentication**.
6. Back up the volume regularly.

### Resource Sizing

- Allocate enough RAM to hold the active collections' HNSW indexes.
- Use fast SSD storage for the data directory.
- Monitor disk growth (vectors + WAL) and run `vacuum` after major upgrades.

### Key Takeaways

- Start a server with **`chroma run --path ... --host 0.0.0.0 --port 8000`** and connect via `HttpClient`.
- The official **`chromadb/chroma`** Docker image plus a mounted **volume** gives persistent server deployment.
- Use **`docker-compose`** with **environment variables** (`IS_PERSISTENT`, `ANONYMIZED_TELEMETRY`, auth vars) for declarative config.
- The default Docker image has **no auth** — secure it, terminate TLS at a proxy, and back up the volume.
