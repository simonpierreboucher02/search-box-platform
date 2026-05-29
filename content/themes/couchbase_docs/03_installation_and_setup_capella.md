# Couchbase
## 3. Installation & Setup (including Capella)

You can run Couchbase three ways: as a fully managed cloud service (**Capella**), self-managed (**Couchbase Server**), or on Kubernetes (**Autonomous Operator**). This chapter covers all three, plus the SDK connection patterns you'll use in every case.

### Path A: Couchbase Capella (Managed DBaaS)

Capella runs Couchbase on AWS, GCP, or Azure with the database operations handled for you.

**Steps:**
1. Sign up at `cloud.couchbase.com` and create an **Organization**.
2. Deploy a **cluster**: choose cloud provider, region, and node specs (services + RAM/CPU).
3. Configure **Allowed IPs** (allowlist) under the cluster's Connectivity settings.
4. Create **Database Credentials** (a username/password scoped to buckets/scopes with read/write).
5. Load the bundled `travel-sample` to explore, or import your own data.

Capella enforces **TLS 1.2+** on all connections (cannot be disabled), so you connect with the secure `couchbases://` scheme:

```python
from datetime import timedelta
from couchbase.cluster import Cluster
from couchbase.options import ClusterOptions
from couchbase.auth import PasswordAuthenticator

auth = PasswordAuthenticator("db_user", "db_password")
# Capella uses TLS + SRV-based connection string
cluster = Cluster(
    "couchbases://cb.xxxxxxxx.cloud.couchbase.com",
    ClusterOptions(auth)
)
cluster.wait_until_ready(timedelta(seconds=10))
```

### Path B: Self-Managed Couchbase Server

**Docker (fastest local start):**

```bash
docker run -d --name couchbase \
  -p 8091-8097:8091-8097 \
  -p 9123:9123 -p 11207:11207 -p 11210:11210 -p 11280:11280 \
  -p 18091-18097:18091-18097 \
  couchbase:enterprise-8.0.0

# Open the Web Console at http://localhost:8091
```

**Linux (RHEL/CentOS):**

```bash
# Install the repo and package
sudo rpm --import https://packages.couchbase.com/releases/couchbase-release/couchbase-release-1.0-x86_64.rpm
sudo yum install -y couchbase-server

sudo systemctl start couchbase-server
sudo systemctl enable couchbase-server
```

**Linux (Ubuntu/Debian):**

```bash
curl -fsSL https://packages.couchbase.com/releases/couchbase-release/couchbase-release-1.0-amd64.deb -o cb.deb
sudo dpkg -i cb.deb
sudo apt-get update && sudo apt-get install -y couchbase-server
```

### Initializing a New Cluster (CLI)

After installation, initialize the cluster with the `couchbase-cli`:

```bash
couchbase-cli cluster-init -c localhost:8091 \
  --cluster-username Administrator \
  --cluster-password password \
  --cluster-name my-cluster \
  --cluster-ramsize 4096 \
  --cluster-index-ramsize 1024 \
  --cluster-fts-ramsize 1024 \
  --services data,query,index,fts
```

Load the sample dataset:

```bash
cbimport json -c localhost:8091 -u Administrator -p password \
  -b travel-sample -d file:///opt/couchbase/samples/travel-sample.zip \
  -f sample -g "%type%_%id%"
```

### Path C: Kubernetes via the Autonomous Operator

The **Couchbase Autonomous Operator** manages clusters declaratively. After installing the Operator and Admission Controller, you define a `CouchbaseCluster` resource:

```yaml
apiVersion: couchbase.com/v2
kind: CouchbaseCluster
metadata:
  name: cb-prod
spec:
  image: couchbase/server:enterprise-8.0.0
  security:
    adminSecret: cb-admin-auth
  servers:
    - name: data-nodes
      size: 3
      services: [data]
      volumeMounts:
        default: pvc-data        # persistent volumes recommended for prod
    - name: query-nodes
      size: 2
      services: [query, index]
```

```bash
kubectl apply -f couchbase-cluster.yaml
kubectl get couchbaseclusters
```

> Production tip: always back nodes with **persistent volumes (PVCs)** so a failed pod recovers via delta-recovery instead of a full rebalance.

### Verifying the Install

```bash
# Connect the interactive SQL++ shell
cbq -e http://localhost:8093 -u Administrator -p password

cbq> SELECT "Hello, Couchbase" AS greeting;

# Check node and service health (REST)
curl -u Administrator:password http://localhost:8091/pools/default | python3 -m json.tool
```

### SDK Connection Cheat-Sheet

| Language | Connect Snippet |
|----------|-----------------|
| Python | `Cluster("couchbase://host", ClusterOptions(PasswordAuthenticator(u,p)))` |
| Java | `Cluster.connect("couchbase://host", u, p)` |
| Node.js | `await couchbase.connect("couchbase://host", { username:u, password:p })` |
| Go | `gocb.Connect("couchbase://host", gocb.ClusterOptions{Username:u, Password:p})` |
| .NET | `await Cluster.ConnectAsync("couchbase://host", u, p)` |

Use `couchbase://` for local/unencrypted and `couchbases://` for TLS (always for Capella).

### Choosing Hardware (Self-Managed Starting Points)

| Service | RAM | CPU | Disk |
|---------|-----|-----|------|
| Data | High (resident working set + replicas) | Moderate | NVMe/SSD |
| Index | Moderate–high | Moderate | Fast NVMe |
| Query | Low | High (many cores) | Minimal |
| Search | Moderate | High | SSD |

### Key Takeaways

- **Capella** is the fastest, ops-free path; it enforces **TLS (`couchbases://`)** and uses IP allowlists plus scoped database credentials.
- **Self-managed Server** installs via **Docker**, RPM/DEB packages, and is initialized with `couchbase-cli cluster-init`.
- On **Kubernetes**, the **Autonomous Operator** manages clusters declaratively—use **persistent volumes** in production.
- Load `travel-sample` to learn; verify installs with `cbq`, the Web Console, and the REST `/pools/default` endpoint.
- All SDKs connect with a connection string + `PasswordAuthenticator`; pick `couchbase://` vs `couchbases://` based on TLS.
