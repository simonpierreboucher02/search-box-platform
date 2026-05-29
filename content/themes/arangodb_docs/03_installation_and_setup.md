# ArangoDB
## 3. Installation and Setup

This chapter walks through getting a working ArangoDB **3.12** instance running — using Docker, native packages, and the arangodb starter — then connecting with **arangosh** and the **Web UI**, creating your first database and user, and loading sample data.

### Installation Options Overview

| Method | Best for | Notes |
|--------|----------|-------|
| **Docker** | Quick start, dev, CI | Official `arangodb/arangodb` image |
| **Native packages** | Linux servers | `.deb` / `.rpm` from official repos |
| **arangodb starter** | Clusters, active failover | Bootstraps multi-node topologies |
| **Kubernetes operator** | Production on K8s | `kube-arangodb` |
| **Homebrew / binaries** | macOS, manual installs | Tarball downloads |

### Quick Start with Docker

The fastest way to a running server:

```bash
docker run -d \
  --name arangodb \
  -p 8529:8529 \
  -e ARANGO_ROOT_PASSWORD=openSesame \
  arangodb/arangodb:3.12.9
```

For a no-auth dev container (never in production):

```bash
docker run -d --name arangodb-dev -p 8529:8529 \
  -e ARANGO_NO_AUTH=1 \
  arangodb/arangodb:3.12.9
```

Persist data by mounting a volume to the data directory:

```bash
docker run -d --name arangodb \
  -p 8529:8529 \
  -e ARANGO_ROOT_PASSWORD=openSesame \
  -v arangodb_data:/var/lib/arangodb3 \
  -v arangodb_apps:/var/lib/arangodb3-apps \
  arangodb/arangodb:3.12.9
```

### Native Installation on Linux (Debian/Ubuntu)

```bash
# Add the official repository key and source
curl -OL https://download.arangodb.com/arangodb312/DEBIAN/Release.key
sudo apt-key add Release.key
echo 'deb https://download.arangodb.com/arangodb312/DEBIAN/ /' \
  | sudo tee /etc/apt/sources.list.d/arangodb.list

sudo apt-get update
sudo apt-get install arangodb3=3.12.9-1

# The installer prompts for the root password and storage engine.
sudo systemctl enable --now arangodb3
sudo systemctl status arangodb3
```

On RHEL/CentOS/Fedora use the equivalent `.rpm` repo and `dnf install arangodb3`.

### Key Configuration File

The main config lives at `/etc/arangodb3/arangod.conf`. Important sections:

```ini
[server]
endpoint = tcp://0.0.0.0:8529
authentication = true
storage-engine = rocksdb

[database]
directory = /var/lib/arangodb3

[rocksdb]
block-cache-size = 2147483648   # 2 GiB read cache

[log]
level = info
file = /var/log/arangodb3/arangod.log
```

Always set `authentication = true` and bind to a specific interface rather than `0.0.0.0` in production.

### Bootstrapping a Cluster with the Starter

The **arangodb starter** simplifies multi-node deployments. On three machines, point each at the others:

```bash
# On node1 (repeat on node2/node3 with their own --starter.address)
arangodb \
  --starter.address=node1.example.com \
  --starter.join=node1.example.com,node2.example.com,node3.example.com \
  --starter.mode=cluster \
  --auth.jwt-secret=/etc/arangodb3/jwtsecret \
  --ssl.auto-key
```

This automatically launches the right mix of agents, coordinators, and DB-Servers and wires up TLS.

### Connecting with arangosh

`arangosh` is the interactive JavaScript shell:

```bash
arangosh \
  --server.endpoint tcp://127.0.0.1:8529 \
  --server.username root \
  --server.password openSesame
```

Inside the shell:

```js
// Show the version and current database
db._version();
db._name();

// Create a new database and switch to it
db._createDatabase("shop");
db._useDatabase("shop");

// Create collections
db._create("products");
db._createEdgeCollection("bought_with");
```

### Creating Users and Permissions

Never run applications as `root`. Create scoped users via the `@arangodb/users` module:

```js
const users = require("@arangodb/users");

users.save("app_user", "strongPassword!");
users.grantDatabase("app_user", "shop", "rw");      // read-write on shop db
users.grantCollection("app_user", "shop", "products", "rw");
users.grantDatabase("app_user", "_system", "none"); // deny _system access
```

Permission levels are **`rw`** (read-write), **`ro`** (read-only), and **`none`**.

### The Web UI

Open `http://localhost:8529` in a browser, log in as `root`, and you get a dashboard for:

- Browsing collections and documents
- Running and profiling AQL queries
- Visualizing graphs interactively
- Managing users, databases, and indexes
- Monitoring metrics, logs, and running queries

### Loading Sample Data

ArangoDB ships example datasets you can import with `arangoimport`:

```bash
# Import a JSONL file of documents
arangoimport \
  --file products.jsonl \
  --type jsonl \
  --collection products \
  --server.password openSesame

# Import a CSV with headers
arangoimport \
  --file customers.csv \
  --type csv \
  --collection customers \
  --server.password openSesame
```

### Verifying the Installation

```bash
# Health check via the REST API
curl -u root:openSesame http://localhost:8529/_api/version

# Expected JSON: {"server":"arango","license":"community","version":"3.12.9"}
```

### Key Takeaways

- **Docker** is the quickest path; use a persistent volume on `/var/lib/arangodb3` to keep data.
- Native packages install via the official **3.12** apt/dnf repositories and run under `systemd`.
- The **arangodb starter** bootstraps clusters and active-failover topologies with TLS.
- Connect via **arangosh**, the **Web UI** on port `8529`, or the REST API; create scoped **users** instead of using `root`.
- Always enable `authentication = true` and load data with **arangoimport**.
