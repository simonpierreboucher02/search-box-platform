# QuestDB
## 28. Deployment Docker Kubernetes And Cloud

This section covers deploying QuestDB in production environments: **Docker / Docker Compose**, **Kubernetes (Helm)**, **cloud VMs**, and the fully managed **QuestDB Cloud**, with attention to persistence, resources, and configuration injection.

### Docker (Single Node)

```bash
docker run -d --name questdb \
  -p 9000:9000 -p 8812:8812 -p 9009:9009 -p 9003:9003 \
  -v /data/questdb:/var/lib/questdb \
  -e QDB_SHARED_WORKER_COUNT=8 \
  -e QDB_PG_PASSWORD=strong-secret \
  --ulimit nofile=1048576:1048576 \
  questdb/questdb:9.4.0
```

Production essentials:

- **Pin a version tag** (not `latest`).
- **Mount a persistent volume** at `/var/lib/questdb`.
- Set **`--ulimit nofile`** high; set `vm.max_map_count` on the host.
- Inject config/secrets via `QDB_*` env vars.

### Docker Compose (With Monitoring)

```yaml
services:
  questdb:
    image: questdb/questdb:9.4.0
    ports: ["9000:9000","8812:8812","9009:9009","9003:9003"]
    volumes: ["./qdb_data:/var/lib/questdb"]
    environment:
      QDB_METRICS_ENABLED: "true"
      QDB_PG_PASSWORD: "strong-secret"
    ulimits:
      nofile: { soft: 1048576, hard: 1048576 }

  prometheus:
    image: prom/prometheus
    volumes: ["./prometheus.yml:/etc/prometheus/prometheus.yml"]
    ports: ["9090:9090"]

  grafana:
    image: grafana/grafana
    ports: ["3000:3000"]
```

### Kubernetes With Helm

```bash
helm repo add questdb https://helm.questdb.io/
helm repo update
helm install questdb questdb/questdb -f values.yaml
```

A representative `values.yaml`:

```yaml
image:
  tag: "9.4.0"

persistence:
  enabled: true
  size: 500Gi
  storageClass: fast-ssd

resources:
  requests: { cpu: "8", memory: "32Gi" }
  limits:   { cpu: "12", memory: "48Gi" }

metrics:
  enabled: true

# Override server.conf settings
questdb:
  serverConf: |
    shared.worker.count=8
    cairo.wal.enabled.default=true
    cairo.sql.jit.mode=on
```

Kubernetes considerations:

- Use a **StatefulSet** with a fast-SSD **PersistentVolumeClaim** (the Helm chart handles this).
- Set node `vm.max_map_count` and high **fd limits** (via a privileged init container or node tuning DaemonSet).
- Use **file-based secrets** for credentials/keys (supported for Kubernetes deployments) rather than plaintext env.
- Add a **ServiceMonitor** to scrape `/metrics` if using Prometheus Operator.
- Mount config via ConfigMap or `serverConf` override.

### Health And Readiness Probes

```yaml
livenessProbe:
  httpGet: { path: /status, port: 9003 }
  initialDelaySeconds: 30
readinessProbe:
  httpGet: { path: /status, port: 9003 }
  periodSeconds: 10
```

The `/status` endpoint on port 9003 reports server health.

### Cloud VM Deployment

On a cloud VM (EC2/Compute Engine/Azure VM):

- Attach a dedicated **NVMe SSD** volume for `/var/lib/questdb`.
- Set OS limits (`nofile`, `vm.max_map_count`) persistently in `/etc/security/limits.conf` and `/etc/sysctl.conf`.
- Run QuestDB under **systemd** for restart-on-failure.
- Front with a TLS-terminating load balancer (OSS) or enable native TLS (Enterprise).
- Schedule **volume snapshots** bracketed by `CHECKPOINT CREATE/RELEASE`.

### Enterprise: Object Storage And Replication

For HA, configure replication to object storage in each node's config:

```ini
replication.role=primary           # or replica
replication.object.store=s3::bucket=questdb-wal;region=us-east-1;
```

Replicas can run as separate StatefulSets/instances pointed at the same bucket, serving read traffic and enabling failover.

### QuestDB Cloud (Managed)

**QuestDB Cloud** provisions managed instances with built-in monitoring, automated backups/snapshots, TLS, and scaling—removing OS tuning and capacity-management toil. Choose it when you want to focus on data, not operations.

### Deployment Checklist

| Item | Why |
|------|-----|
| Pinned version | Reproducible deploys |
| Persistent volume (fast SSD) | Durability + performance |
| `nofile` + `vm.max_map_count` | Avoid fd/mmap failures |
| Resource requests/limits | Stable scheduling |
| Metrics + probes | Observability + self-healing |
| Secrets via env/file/IdP | No plaintext credentials |
| Snapshots + (Enterprise) object-store WAL | Backups + DR |

### Key Takeaways

- **Docker**: pin versions, mount volumes, raise fd limits, inject config via `QDB_*`.
- **Kubernetes (Helm)**: StatefulSet + fast-SSD PVC, resource limits, metrics, probes, and **file-based secrets**; tune node `vm.max_map_count`/fd limits.
- **Cloud VMs**: dedicated NVMe, persistent OS limits, systemd, TLS, scheduled snapshots.
- **Enterprise**: configure **replication via object storage** for HA and read scaling.
- **QuestDB Cloud** is the managed option with built-in monitoring, backups, TLS, and scaling.
