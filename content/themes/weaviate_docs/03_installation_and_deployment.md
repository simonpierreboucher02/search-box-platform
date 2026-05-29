# Weaviate
## 3. Installation and Deployment

Weaviate can run as a single container, an embedded process, a Kubernetes cluster, or a fully managed cloud service. This topic covers the self-hosted options; **Weaviate Cloud** is covered separately in topic 27.

### Docker (Single Node)

The fastest way to run Weaviate locally is with Docker Compose. Weaviate publishes official images on Docker Hub as `cr.weaviate.io/semitechnologies/weaviate` (and `semitechnologies/weaviate`).

```yaml
# docker-compose.yml
services:
  weaviate:
    image: cr.weaviate.io/semitechnologies/weaviate:1.35.0
    ports:
      - "8080:8080"   # REST + GraphQL
      - "50051:50051" # gRPC
    restart: on-failure:0
    volumes:
      - weaviate_data:/var/lib/weaviate
    environment:
      QUERY_DEFAULTS_LIMIT: 25
      AUTHENTICATION_ANONYMOUS_ACCESS_ENABLED: 'true'
      PERSISTENCE_DATA_PATH: '/var/lib/weaviate'
      ENABLE_MODULES: 'text2vec-openai,generative-openai'
      DEFAULT_VECTORIZER_MODULE: 'text2vec-openai'
      CLUSTER_HOSTNAME: 'node1'
volumes:
  weaviate_data:
```

```bash
docker compose up -d
curl http://localhost:8080/v1/.well-known/ready   # readiness probe
```

> Always **pin a version** (avoid `latest`) and mount a **persistent volume** so data survives restarts.

### Embedded Weaviate

Embedded Weaviate downloads and runs a Weaviate binary inside your Python or JS process — ideal for notebooks, tests, and demos. No Docker required.

```python
import weaviate

client = weaviate.connect_to_embedded(
    version="1.35.0",
    environment_variables={"ENABLE_MODULES": "text2vec-openai"},
)
print(client.is_ready())
client.close()
```

Embedded mode is **not** recommended for production: it is a single process with no replication.

### Kubernetes (Helm)

For production, deploy with the official **Helm chart**, which provisions a StatefulSet, headless service, and persistent volumes.

```bash
helm repo add weaviate https://weaviate.github.io/weaviate-helm
helm repo update

helm upgrade --install weaviate weaviate/weaviate \
  --namespace weaviate --create-namespace \
  --set image.tag=1.35.0 \
  --set replicas=3 \
  --set resources.requests.memory=8Gi \
  --set storage.size=100Gi \
  --set env.ENABLE_MODULES="text2vec-openai\,generative-openai"
```

Key Helm values:

| Value | Purpose |
|-------|---------|
| `replicas` | Number of Weaviate pods (cluster nodes). |
| `storage.size` | PVC size per pod. |
| `resources.requests/limits` | CPU/memory guarantees. |
| `env.*` | Environment variables (modules, auth). |
| `service.type` | `LoadBalancer`, `NodePort`, or `ClusterIP`. |

### Connecting from a Client

```python
import weaviate
from weaviate.classes.init import Auth

# Local Docker
client = weaviate.connect_to_local()

# Custom host / Kubernetes service
client = weaviate.connect_to_custom(
    http_host="weaviate.example.com", http_port=443, http_secure=True,
    grpc_host="grpc.weaviate.example.com", grpc_port=443, grpc_secure=True,
    auth_credentials=Auth.api_key("YOUR-API-KEY"),
)
client.close()
```

### Sizing Guidance

- **Memory** is the primary constraint: HNSW graphs are in-memory. Budget roughly `vectors x dimensions x 4 bytes` plus graph overhead, divided by your quantization ratio.
- **CPU** drives import throughput and query concurrency.
- **Disk** must hold object data, inverted indexes, and commit logs.

### Resource Planning Example

For 10M objects of 768-dim float32 vectors with default 8-bit RQ quantization (~4x compression):

```
raw = 10,000,000 * 768 * 4 bytes  ≈ 30.7 GB
with 4x RQ                         ≈ 7.7 GB + graph overhead
```

Plan headroom (1.5–2x) for the HNSW graph links and operations.

### Key Takeaways

- Docker Compose is best for local development; pin versions and persist volumes.
- Embedded Weaviate runs in-process for tests and notebooks only.
- Kubernetes via the Helm chart is the production-grade option.
- Memory is the dominant resource because HNSW graphs are in-memory.

### References

- Docker install: https://docs.weaviate.io/deploy/installation-guides/docker-installation
- Kubernetes: https://docs.weaviate.io/deploy/installation-guides/k8s-installation
- Embedded: https://docs.weaviate.io/weaviate/installation/embedded
