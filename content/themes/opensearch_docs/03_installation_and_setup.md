# OpenSearch
## 3. Installation and Setup

OpenSearch can run on a laptop for development or across many nodes in production. This chapter covers the main installation methods, initial configuration, and security bootstrapping.

### Installation Options

| Method | Best for |
|--------|----------|
| **Docker / Docker Compose** | Local dev, quick evaluation, single-host clusters |
| **Tarball** | Manual installs, custom environments |
| **RPM / DEB packages** | Production on RHEL/CentOS, Debian/Ubuntu |
| **Helm / Kubernetes Operator** | Cloud-native, orchestrated production deployments |
| **Managed (AWS OpenSearch Service, OCI, Aiven)** | Fully managed, no ops overhead |

### Quick Start with Docker

The fastest way to get a single node running. Since OpenSearch 2.12, you **must set an initial admin password** via `OPENSEARCH_INITIAL_ADMIN_PASSWORD` (it must meet complexity requirements).

```bash
docker run -d \
  -p 9200:9200 -p 9600:9600 \
  -e "discovery.type=single-node" \
  -e "OPENSEARCH_INITIAL_ADMIN_PASSWORD=MyStr0ng!Passw0rd" \
  --name opensearch-node \
  opensearchproject/opensearch:3.6.0
```

Verify:

```bash
curl -k -u admin:'MyStr0ng!Passw0rd' https://localhost:9200
```

### Docker Compose: Two Nodes + Dashboards

```yaml
version: "3"
services:
  opensearch-node1:
    image: opensearchproject/opensearch:3.6.0
    container_name: opensearch-node1
    environment:
      - cluster.name=opensearch-cluster
      - node.name=opensearch-node1
      - discovery.seed_hosts=opensearch-node1,opensearch-node2
      - cluster.initial_cluster_manager_nodes=opensearch-node1,opensearch-node2
      - bootstrap.memory_lock=true
      - "OPENSEARCH_JAVA_OPTS=-Xms1g -Xmx1g"
      - "OPENSEARCH_INITIAL_ADMIN_PASSWORD=MyStr0ng!Passw0rd"
    ulimits:
      memlock: { soft: -1, hard: -1 }
      nofile: { soft: 65536, hard: 65536 }
    volumes:
      - osdata1:/usr/share/opensearch/data
    ports:
      - 9200:9200
      - 9600:9600
  opensearch-node2:
    image: opensearchproject/opensearch:3.6.0
    container_name: opensearch-node2
    environment:
      - cluster.name=opensearch-cluster
      - node.name=opensearch-node2
      - discovery.seed_hosts=opensearch-node1,opensearch-node2
      - cluster.initial_cluster_manager_nodes=opensearch-node1,opensearch-node2
      - bootstrap.memory_lock=true
      - "OPENSEARCH_JAVA_OPTS=-Xms1g -Xmx1g"
      - "OPENSEARCH_INITIAL_ADMIN_PASSWORD=MyStr0ng!Passw0rd"
    ulimits:
      memlock: { soft: -1, hard: -1 }
      nofile: { soft: 65536, hard: 65536 }
    volumes:
      - osdata2:/usr/share/opensearch/data
  opensearch-dashboards:
    image: opensearchproject/opensearch-dashboards:3.6.0
    container_name: opensearch-dashboards
    ports:
      - 5601:5601
    environment:
      - 'OPENSEARCH_HOSTS=["https://opensearch-node1:9200"]'
volumes:
  osdata1:
  osdata2:
```

```bash
docker compose up -d
```

### System Prerequisites

OpenSearch memory-maps Lucene indices and needs OS-level tuning.

```bash
# Required: increase max virtual memory areas
sudo sysctl -w vm.max_map_count=262144
# Persist it
echo "vm.max_map_count=262144" | sudo tee -a /etc/sysctl.conf

# Disable swap (recommended) or enable memory lock
sudo swapoff -a
```

- **Java:** OpenSearch 3.x bundles its own JDK (JDK 21+); no separate install needed for packaged installs.
- **File descriptors:** at least 65536.
- **Heap:** set `-Xms` and `-Xmx` to the **same value**, ~50% of RAM, and **never above ~32 GB** (compressed object pointers boundary).

### Tarball Installation (Linux)

```bash
curl -O https://artifacts.opensearch.org/releases/bundle/opensearch/3.6.0/opensearch-3.6.0-linux-x64.tar.gz
tar -xzf opensearch-3.6.0-linux-x64.tar.gz
cd opensearch-3.6.0

# Set the admin password and run the security demo config installer (non-prod)
export OPENSEARCH_INITIAL_ADMIN_PASSWORD='MyStr0ng!Passw0rd'
./opensearch-tar-install.sh
```

### Key Configuration Files

Located in `config/` (tarball) or `/etc/opensearch/` (packages):

| File | Purpose |
|------|---------|
| `opensearch.yml` | Main cluster/node configuration |
| `jvm.options` | Heap size and JVM flags |
| `log4j2.properties` | Logging configuration |
| `opensearch-security/*.yml` | Security plugin config (users, roles, TLS) |

A minimal production `opensearch.yml`:

```yaml
cluster.name: opensearch-prod
node.name: ${HOSTNAME}
node.roles: [ data, ingest ]
network.host: 0.0.0.0
http.port: 9200
discovery.seed_hosts: ["cm-1.example.com", "cm-2.example.com", "cm-3.example.com"]
cluster.initial_cluster_manager_nodes: ["cm-1", "cm-2", "cm-3"]
path.data: /var/lib/opensearch
path.logs: /var/log/opensearch
bootstrap.memory_lock: true
```

Set heap in `jvm.options`:

```
-Xms16g
-Xmx16g
```

### Installing OpenSearch Dashboards

Configure `opensearch_dashboards.yml`:

```yaml
server.host: "0.0.0.0"
server.port: 5601
opensearch.hosts: ["https://localhost:9200"]
opensearch.username: "kibanaserver"
opensearch.password: "kibanaserver"
opensearch.ssl.verificationMode: certificate
```

Access the UI at `http://localhost:5601`. Use **Dev Tools** (a console for running REST queries) to test the rest of this guide.

### Applying Security Configuration Changes

After editing the YAML security config files, push them into the cluster's security index with `securityadmin.sh`:

```bash
cd plugins/opensearch-security/tools
./securityadmin.sh -cd ../../../config/opensearch-security/ \
  -icl -nhnv \
  -cacert ../../../config/root-ca.pem \
  -cert ../../../config/kirk.pem \
  -key ../../../config/kirk-key.pem
```

### Key Takeaways

- Use Docker/Compose for dev and packages, Helm, or the Kubernetes Operator for production.
- Since 2.12 you must supply `OPENSEARCH_INITIAL_ADMIN_PASSWORD`; security (TLS + auth) is on by default.
- Set `vm.max_map_count=262144`, raise file descriptors, disable swap, and pin heap to ~50% of RAM (max ~32 GB) with equal `-Xms`/`-Xmx`.
- Core config lives in `opensearch.yml`, `jvm.options`, and `opensearch-security/*.yml`.
- Apply security YAML changes to the cluster with `securityadmin.sh`.
