# Typesense
## 3. Installation & Setup

Typesense can be installed as a native binary, run via Docker, deployed on Kubernetes, or consumed as a managed service (Typesense Cloud). This chapter covers each path, the key configuration flags, and verifying a healthy server.

### Option A: Docker (Recommended for Local Dev)

```bash
# Create a persistent data directory
mkdir -p ./typesense-data

docker run -d --name typesense \
  -p 8108:8108 \
  -v "$(pwd)/typesense-data:/data" \
  typesense/typesense:30.2 \
  --data-dir /data \
  --api-key=xyz \
  --enable-cors
```

- `--data-dir /data` — directory inside the container (mounted to a host volume) where the WAL/RocksDB store lives. **Always mount a volume** or data is lost on container removal.
- `--api-key` — the **bootstrap/admin** key. Treat it as a root secret; never ship it to clients.
- `--enable-cors` — allows browser frontends (e.g. InstantSearch.js) to call the server directly. In production, scope CORS to specific origins with `--enable-cors-domains`.

### Option B: Docker Compose

```yaml
# docker-compose.yml
services:
  typesense:
    image: typesense/typesense:30.2
    restart: on-failure
    ports:
      - "8108:8108"
    volumes:
      - ./typesense-data:/data
    command:
      - "--data-dir=/data"
      - "--api-key=${TYPESENSE_API_KEY}"
      - "--enable-cors"
```

```bash
# .env
TYPESENSE_API_KEY=super-secret-admin-key
```

```bash
docker compose up -d
```

Keep the real key in `.env` (git-ignored); the compose file references `${TYPESENSE_API_KEY}` so secrets never live in version control.

### Option C: Native Binary (Linux)

```bash
# Download (example for v30.2 on linux amd64)
curl -O https://dl.typesense.org/releases/30.2/typesense-server-30.2-linux-amd64.tar.gz
tar -xzf typesense-server-30.2-linux-amd64.tar.gz

./typesense-server \
  --data-dir=/var/lib/typesense \
  --api-key=$TYPESENSE_API_KEY \
  --api-port=8108
```

DEB/RPM packages are also published for systemd-managed installs. With the package, configuration lives in `/etc/typesense/typesense-server.ini`.

### Configuration File (`.ini`)

Instead of long command lines, use a config file referenced with `--config`:

```ini
; /etc/typesense/typesense-server.ini
[server]
api-key = super-secret-admin-key
data-dir = /var/lib/typesense
api-address = 0.0.0.0
api-port = 8108
peering-port = 8107
enable-cors = true
log-dir = /var/log/typesense
```

Configuration precedence: **command-line flags > environment variables > config file**. Environment variables use the `TYPESENSE_` prefix (e.g. `TYPESENSE_API_KEY`, `TYPESENSE_DATA_DIR`).

### Key Configuration Flags

| Flag | Purpose | Typical value |
|------|---------|---------------|
| `--api-key` | Bootstrap/admin key | a long random secret |
| `--data-dir` | On-disk store location | `/data` or `/var/lib/typesense` |
| `--api-port` | Client HTTP port | `8108` |
| `--peering-port` | Internal Raft port (clusters) | `8107` |
| `--nodes` | Cluster nodes file | `/etc/typesense/nodes` |
| `--enable-cors` | Allow browser access | `true` for client-side search |
| `--enable-cors-domains` | Restrict CORS origins | `https://app.example.com` |
| `--ssl-certificate` / `--ssl-certificate-key` | Native TLS | PEM file paths |
| `--thread-pool-size` | Worker threads | defaults to CPU count |
| `--max-memory-ratio` | Cap index RAM usage | `1.0` |

### Option D: Kubernetes (HA)

A production HA deployment uses a **StatefulSet** of 3 replicas, each with its own PersistentVolumeClaim for `--data-dir`, plus a headless Service for peer discovery and a ClientIP/LoadBalancer Service for API traffic. A sidecar or init logic generates the `nodes` file from the StatefulSet's stable pod DNS names (e.g. `ts-0.ts-headless`, `ts-1.ts-headless`, `ts-2.ts-headless`).

```yaml
# Sketch of the StatefulSet container args
args:
  - "--data-dir=/data"
  - "--api-key=$(TYPESENSE_API_KEY)"
  - "--api-port=8108"
  - "--peering-port=8107"
  - "--nodes=/usr/share/typesense/nodes"
volumeClaimTemplates:
  - metadata: { name: data }
    spec:
      accessModes: ["ReadWriteOnce"]
      resources: { requests: { storage: 20Gi } }
```

### Option E: Typesense Cloud

The managed offering provisions HA clusters, TLS, backups, and the Search Delivery Network with no server administration. You receive a hostname and an admin key, then use the same REST API and SDKs.

### Verifying the Installation

```bash
# Liveness
curl http://localhost:8108/health
# => {"ok":true}

# Authenticated metadata (should list collections, empty at first)
curl http://localhost:8108/collections \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
# => []
```

Quick SDK smoke test:

```python
import typesense

client = typesense.Client({
    'nodes': [{'host': 'localhost', 'port': '8108', 'protocol': 'http'}],
    'api_key': 'xyz',
    'connection_timeout_seconds': 2,
})

print(client.operations.is_healthy())  # True
```

### Upgrading

Because each node holds a full replica, upgrade an HA cluster **one node at a time** (rolling upgrade): drain/stop a follower, replace the binary/image, restart, wait for it to re-sync and rejoin the quorum, then proceed to the next node, upgrading the leader last. Always snapshot before upgrading.

### Key Takeaways

- Docker / Docker Compose is the fastest local path; **always mount a volume** to `--data-dir` for persistence.
- The three essential settings are `--api-key`, `--data-dir`, and `--api-port`; add `--enable-cors` for browser clients.
- Config precedence is **CLI flags > env vars (`TYPESENSE_*`) > `.ini` file**.
- Production HA on Kubernetes uses a **StatefulSet of 3 replicas** with per-pod PVCs and a generated nodes file.
- **Typesense Cloud** removes operational burden for teams that prefer managed infrastructure.
- Verify with `/health` and an authenticated `/collections` call; upgrade clusters **one node at a time** after snapshotting.
