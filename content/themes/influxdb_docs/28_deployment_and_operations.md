# InfluxDB
## 28. Deployment and Operations

### Deployment Targets

InfluxDB 3 deploys as a single Rust binary, making it portable across:

- **Bare metal / VMs** (systemd service)
- **Docker / containers**
- **Kubernetes** (Core/Enterprise; **Clustered** for the full multi-component architecture)
- **Managed cloud** (Cloud Serverless, Cloud Dedicated, Amazon Timestream for InfluxDB)

### Containerized Deployment

```bash
docker run -d --name influxdb3 \
  -p 8181:8181 \
  -v influxdb3-data:/var/lib/influxdb3 \
  -e INFLUXDB3_AUTH_TOKEN \
  influxdb:3-core \
  influxdb3 serve \
    --node-id node0 \
    --object-store file \
    --data-dir /var/lib/influxdb3
```

Pin explicit image tags in production; do not rely on `latest`.

### Kubernetes Deployment Sketch

A minimal StatefulSet for a single Enterprise/Core node backed by S3:

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: influxdb3
spec:
  serviceName: influxdb3
  replicas: 1
  selector:
    matchLabels: { app: influxdb3 }
  template:
    metadata:
      labels: { app: influxdb3 }
    spec:
      containers:
        - name: influxdb3
          image: influxdb:3-enterprise
          args:
            - influxdb3
            - serve
            - --node-id=$(POD_NAME)
            - --cluster-id=prod
            - --object-store=s3
            - --bucket=influx-prod
          env:
            - name: POD_NAME
              valueFrom: { fieldRef: { fieldPath: metadata.name } }
            - name: AWS_ACCESS_KEY_ID
              valueFrom: { secretKeyRef: { name: s3-creds, key: access } }
            - name: AWS_SECRET_ACCESS_KEY
              valueFrom: { secretKeyRef: { name: s3-creds, key: secret } }
          ports: [ { containerPort: 8181 } ]
          readinessProbe:
            httpGet: { path: /ping, port: 8181 }
          livenessProbe:
            httpGet: { path: /health, port: 8181 }
```

For multi-node Enterprise, run separate StatefulSets/Deployments per **mode** (ingest, query, compact), all sharing `cluster-id` and `bucket`.

### Object Storage Configuration

Production deployments almost always use object storage:

```bash
# Amazon S3
influxdb3 serve --node-id n1 --object-store s3 --bucket influx-prod \
  --aws-access-key-id "$AWS_ACCESS_KEY_ID" \
  --aws-secret-access-key "$AWS_SECRET_ACCESS_KEY" --aws-default-region us-east-1

# Google Cloud Storage
influxdb3 serve --node-id n1 --object-store google --bucket influx-prod \
  --google-service-account /etc/influx/gcp-sa.json

# Azure Blob
influxdb3 serve --node-id n1 --object-store azure --bucket influx-prod \
  --azure-storage-account acct --azure-storage-access-key "$AZURE_KEY"

# S3-compatible (MinIO)
influxdb3 serve --node-id n1 --object-store s3 --bucket influx \
  --aws-endpoint http://minio:9000 --aws-allow-http
```

### Configuration Management

Prefer environment variables (`INFLUXDB3_*`) for containers and IaC. Keep configuration in version control (excluding secrets). Manage secrets (tokens, object-store keys) via a secrets manager (Vault, AWS Secrets Manager, Kubernetes Secrets).

### Capacity Planning

| Resource | Guidance |
|----------|----------|
| CPU | More cores → faster parallel queries and compaction |
| Memory | Size for the Arrow ingest buffer at peak write rate |
| WAL disk | Fast NVMe/SSD; size for flush interval × write rate |
| Object store | Scales independently; budget for retention |
| Network | Low latency to object store; same region/zone |

### Load Balancing

Place a load balancer (NGINX, HAProxy, cloud LB) in front of ingest and query nodes. Use the `/health` and `/ping` endpoints for health checks and route by mode (writes → ingest nodes, reads → query nodes).

### Routine Operations

```bash
# Service management (systemd)
sudo systemctl restart influxdb3
journalctl -u influxdb3 -f

# Database lifecycle
influxdb3 create database app
influxdb3 update database app --retention-period 90d
influxdb3 show databases

# Token lifecycle
influxdb3 create token --admin
influxdb3 show tokens
influxdb3 delete token --name old-token
```

### Upgrades

- Within v3, upgrade by replacing the binary/image with a newer compatible version; verify against release notes.
- In multi-node Enterprise, roll upgrades node-by-node behind the load balancer to avoid downtime.
- Always read **release notes** for breaking changes before upgrading; test in staging first.

### Disaster Recovery

- Rely on **object-store durability and cross-region replication** for data.
- Keep consistent **catalog** backups.
- Document and **rehearse** restore procedures.
- Maintain infrastructure-as-code so nodes can be rebuilt quickly.

### Operational Runbook Essentials

| Scenario | Action |
|----------|--------|
| Node down | LB removes it; verify object store intact; replace node |
| Disk full (WAL) | Expand volume; check flush/compaction health |
| Compaction backlog | Scale compactor vertically; check object-store latency |
| Token leak | Revoke/rotate the token immediately |
| Slow queries | Inspect with `EXPLAIN`; ensure time bounds; scale query nodes |

### Key Takeaways

- Deploy via systemd, Docker, Kubernetes, or managed cloud; pin image versions and use **object storage** in production.
- Configure via `INFLUXDB3_*` env vars; manage secrets externally and keep config in version control.
- Front nodes with a **load balancer** using `/health` and `/ping`; roll upgrades node-by-node in Enterprise.
- Build DR around **object-store replication + catalog backups**, and rehearse restores with documented runbooks.
