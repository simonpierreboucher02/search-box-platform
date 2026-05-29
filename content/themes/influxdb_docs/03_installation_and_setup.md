# InfluxDB
## 3. Installation and Setup

### Choosing What to Install

In 2026 the recommended path for new projects is **InfluxDB 3 Core** (free, open source, single node) or **InfluxDB 3 Enterprise** (multi-node, commercial). Existing deployments may still run **InfluxDB 2.x** (Flux/InfluxQL) or **1.x** (InfluxQL). This chapter focuses on InfluxDB 3 with notes for v2.

### Installing InfluxDB 3 Core

InfluxData provides a one-line installer, native packages, and Docker images.

```bash
# Quick install script (Linux / macOS)
curl -O https://www.influxdata.com/d/install_influxdb3.sh && sh install_influxdb3.sh
```

```bash
# Verify
influxdb3 --version
```

### Running with Docker

```bash
docker pull influxdb:3-core
```

> Note: As of late May 2026, the `latest` tag for the InfluxDB Docker image points to **InfluxDB 3 Core**. Pin an explicit tag (for example `influxdb:3-core` or a specific version) in production to avoid surprises.

```bash
docker run -d \
  --name influxdb3 \
  -p 8181:8181 \
  -v influxdb3-data:/var/lib/influxdb3 \
  influxdb:3-core \
  influxdb3 serve \
    --node-id node0 \
    --object-store file \
    --data-dir /var/lib/influxdb3
```

### Starting the Server

InfluxDB 3 runs as a server you start with `influxdb3 serve`. Two parameters are always required: a unique **node ID** and an **object store** target.

```bash
# Local file-based object store (simplest)
influxdb3 serve \
  --node-id host01 \
  --object-store file \
  --data-dir ~/.influxdb3
```

```bash
# In-memory (for testing only — data is lost on restart)
influxdb3 serve --node-id test01 --object-store memory
```

The server listens on **port 8181** by default and exposes the HTTP API and CLI endpoints there.

### Object Store Options

| `--object-store` value | Backend |
|------------------------|---------|
| `file` | Local filesystem (use `--data-dir`) |
| `memory` | RAM only, ephemeral |
| `s3` | Amazon S3 or S3-compatible (MinIO) |
| `google` | Google Cloud Storage |
| `azure` | Azure Blob Storage |

### Creating Your First Admin Token

Authorization is **enabled by default**. After starting the server, create the **operator (admin) token** before you can write or query.

```bash
influxdb3 create token --admin
```

The token string is displayed **only once** at creation and cannot be retrieved later — store it securely. Provide it to subsequent commands via flag or environment variable:

```bash
export INFLUXDB3_AUTH_TOKEN="apiv3_your_token_here"
# Now CLI commands authenticate automatically
```

### Creating a Database and Writing a First Point

```bash
# Create a database
influxdb3 create database sensors

# Write a point with line protocol
influxdb3 write \
  --database sensors \
  "home,room=kitchen temp=21.5,hum=45.0"

# Query it back
influxdb3 query --database sensors \
  "SELECT * FROM home ORDER BY time DESC LIMIT 10"
```

### Installing InfluxDB 2.x (for legacy/Flux workloads)

```bash
# Docker
docker run -d -p 8086:8086 \
  -v influxdb2-data:/var/lib/influxdb2 \
  influxdb:2
```

```bash
# Initial setup (interactive or via CLI)
influx setup \
  --username admin \
  --password 'StrongPass!' \
  --org my-org \
  --bucket my-bucket \
  --retention 30d \
  --force
```

InfluxDB 2.x listens on **port 8086** and ships a built-in web UI.

### System Requirements and Sizing

- **CPU**: InfluxDB 3 benefits from multiple cores for parallel query execution and compaction.
- **Memory**: The ingester buffers in Arrow; allocate generously for high write rates. 8 GB is a reasonable starting point for Core; Enterprise nodes scale higher.
- **Disk**: With object storage backends, local disk is used for the WAL and caches. Provision fast SSD/NVMe for the WAL.
- **Network**: For S3/GCS backends, low-latency connectivity to the object store matters.

### Running as a Service

On systemd Linux, the package installer typically registers an `influxdb3` service:

```bash
sudo systemctl enable --now influxdb3
sudo systemctl status influxdb3
journalctl -u influxdb3 -f
```

### Configuration File and Environment Variables

Most flags have environment-variable equivalents (prefixed `INFLUXDB3_`). This is convenient for containers and orchestration:

```bash
export INFLUXDB3_NODE_IDENTIFIER_PREFIX=host01
export INFLUXDB3_OBJECT_STORE=file
export INFLUXDB3_DB_DIR=/var/lib/influxdb3
influxdb3 serve
```

### Key Takeaways

- For new work, install **InfluxDB 3 Core** (free) or **Enterprise**; legacy systems use **2.x** (port 8086).
- Start the server with `influxdb3 serve`, supplying a **node ID** and an **object store**.
- Authorization is on by default — create an **admin token** immediately and store it securely; it is shown only once.
- Object store backends include local file, memory, S3, GCS, and Azure.
