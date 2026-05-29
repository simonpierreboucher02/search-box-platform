# Apache CouchDB
## 3. Installation and Setup

This chapter gets a working **CouchDB 3.5.x** instance running — single node for development and a quick path to a clustered single-node ("standalone") setup — then walks through the mandatory post-install configuration. CouchDB 3.x ships **secure by default**: there is no anonymous admin ("Admin Party" was removed in 3.0), so you must create an admin during setup.

### 3.1 Installation Options

| Method | Best for |
|---|---|
| **Docker** | Fast local dev, reproducible, CI. |
| **OS packages (apt/yum)** | Production on Linux servers. |
| **Homebrew** | macOS development. |
| **Snap** | Quick install on many Linux distros. |
| **From source** | Custom builds, contributing. |

### 3.2 Docker (Recommended for Development)

```bash
docker run -d --name couchdb \
  -p 5984:5984 \
  -e COUCHDB_USER=admin \
  -e COUCHDB_PASSWORD=secret \
  -v couchdb-data:/opt/couchdb/data \
  couchdb:3.5.2

# Verify
curl http://admin:secret@127.0.0.1:5984/
# {"couchdb":"Welcome","version":"3.5.2", ...}
```

A `docker-compose.yml` for a reproducible dev setup:

```yaml
services:
  couchdb:
    image: couchdb:3.5.2
    restart: unless-stopped
    environment:
      COUCHDB_USER: admin
      COUCHDB_PASSWORD: secret
    ports:
      - "5984:5984"
    volumes:
      - couchdb-data:/opt/couchdb/data
      - ./local.d:/opt/couchdb/etc/local.d
volumes:
  couchdb-data:
```

### 3.3 Debian / Ubuntu (APT)

```bash
# Add the Apache CouchDB repository and key
sudo apt-get update && sudo apt-get install -y curl gnupg ca-certificates
curl https://couchdb.apache.org/repo/keys.asc | gpg --dearmor \
  | sudo tee /usr/share/keyrings/couchdb-archive-keyring.gpg >/dev/null
source /etc/os-release
echo "deb [signed-by=/usr/share/keyrings/couchdb-archive-keyring.gpg] \
  https://apache.jfrog.io/artifactory/couchdb-deb/ ${VERSION_CODENAME} main" \
  | sudo tee /etc/apt/sources.list.d/couchdb.list

sudo apt-get update
sudo apt-get install -y couchdb   # interactive: choose standalone/clustered, set admin pass
```

The installer asks whether you want **standalone** or **clustered** mode, the bind address, the **Erlang cookie**, and the admin password.

### 3.4 macOS (Homebrew)

```bash
brew install couchdb
brew services start couchdb
# Config lives at: $(brew --prefix)/etc/couchdb/
```

### 3.5 The Single-Node Setup Wizard

A fresh node starts in an unconfigured state. Finalize it with the Cluster Setup API for a **single node**:

```bash
# Create the admin (if not set via env/installer)
curl -X PUT http://127.0.0.1:5984/_node/_local/_config/admins/admin \
  -d '"secret"'

# Tell CouchDB this is an intentional single node:
curl -X POST http://admin:secret@127.0.0.1:5984/_cluster_setup \
  -H 'Content-Type: application/json' \
  -d '{"action":"enable_single_node","bind_address":"0.0.0.0",
       "username":"admin","password":"secret"}'
```

This step creates the required **system databases** (`_users`, `_replicator`, `_global_changes`). Verify:

```bash
curl http://admin:secret@127.0.0.1:5984/_all_dbs
# ["_replicator","_users","_global_changes"]
```

### 3.6 Configuration Files and the Config API

CouchDB layers configuration files, later ones overriding earlier:

```
default.ini      # shipped defaults — DO NOT EDIT
local.ini        # your overrides
local.d/*.ini    # drop-in fragments (recommended for automation)
```

Inspect or change config at runtime via HTTP (changes persist to `local.ini`):

```bash
# Read a value
curl http://admin:secret@127.0.0.1:5984/_node/_local/_config/chttpd/bind_address
# "0.0.0.0"

# Set a value
curl -X PUT http://admin:secret@127.0.0.1:5984/_node/_local/_config/chttpd/max_http_request_size \
  -d '"4294967296"'
```

> `_local` is an alias for the node handling the request. In a cluster, target a specific node by its name (e.g. `_node/couchdb@node1.example.com`).

### 3.7 Key Ports

| Port | Purpose |
|---|---|
| **5984** | Main HTTP API (`chttpd`, the clustered interface). |
| **5986** | Per-node "backdoor" API — **removed in 3.x**; use `_node/{name}/...` instead. |
| **4369** | Erlang Port Mapper Daemon (`epmd`) — for clustering. |
| **9100-9200** | Erlang inter-node distribution (clustering). |

For a single node you only expose **5984**. For clustering, nodes additionally need 4369 and the distribution range reachable between them (see file 08).

### 3.8 First Database and Document

```bash
# Create a database (names: lowercase letters, digits, and _$()+-/ )
curl -X PUT http://admin:secret@127.0.0.1:5984/mydb
# {"ok":true}

# Add a document with a server-generated ID
curl -X POST http://admin:secret@127.0.0.1:5984/mydb \
  -H 'Content-Type: application/json' \
  -d '{"type":"note","text":"Hello CouchDB"}'
# {"ok":true,"id":"a1b2...","rev":"1-..."}

# List databases
curl http://admin:secret@127.0.0.1:5984/_all_dbs
```

### 3.9 Fauxton: The Admin UI

CouchDB bundles **Fauxton**, a web UI:

```
http://127.0.0.1:5984/_utils/
```

From Fauxton you can browse databases and documents, run Mango queries, build views, configure replication, and inspect node config. It is convenient for exploration but everything it does is also available via the HTTP API for automation.

### 3.10 Health Checks

```bash
# Liveness probe — does NOT require auth even with require_valid_user
curl http://127.0.0.1:5984/_up
# {"status":"ok","seeds":{}}

# Active tasks (compaction, indexing, replication)
curl http://admin:secret@127.0.0.1:5984/_active_tasks
```

The `/_up` endpoint is the canonical readiness/liveness probe for load balancers, Kubernetes, and monitoring.

### Key Takeaways

- CouchDB 3.x is **secure by default**; you must create an admin — there is no anonymous "Admin Party".
- **Docker** (`couchdb:3.5.2` with `COUCHDB_USER`/`COUCHDB_PASSWORD`) is the fastest reliable dev setup.
- Finalize a node with the **`_cluster_setup`** API (`enable_single_node`), which creates the **`_users`**, **`_replicator`**, **`_global_changes`** system databases.
- Configure via **`local.ini` / `local.d/*.ini`** or the runtime **`_node/_local/_config`** API.
- The main port is **5984**; the per-node 5986 backdoor was removed in 3.x in favor of `_node/{name}/...`.
- Use **`/_utils`** (Fauxton) for the UI and **`/_up`** for health checks.
