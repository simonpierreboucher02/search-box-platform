# Milvus
## 5. Kubernetes Deployment: Operator and Helm

Production Milvus runs in **Distributed** mode on **Kubernetes**. There are two officially supported paths: the **Milvus Operator** (recommended for production) and **Helm charts** (simplest to start).

### Prerequisites

- A Kubernetes cluster (1.20+), `kubectl`, and `helm` (v3).
- A default **StorageClass** with dynamic provisioning for PersistentVolumeClaims.
- Sufficient CPU/RAM; production query nodes are memory-hungry.

### Path A: Milvus Operator

The **Milvus Operator** defines a `Milvus` Custom Resource (CRD) and reconciles the entire stack — Milvus components plus dependencies (etcd, Pulsar/Kafka, MinIO) — toward a declarative spec. It automates scaling, rolling upgrades, and failure recovery.

```bash
# 1. Install cert-manager (required by the operator's webhooks)
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml

# 2. Install the Milvus Operator
helm install milvus-operator \
  -n milvus-operator --create-namespace \
  --wait --wait-for-jobs \
  https://github.com/zilliztech/milvus-operator/releases/download/v1.0.1/milvus-operator-1.0.1.tgz
```

Then declare a cluster with a `Milvus` resource:

```yaml
apiVersion: milvus.io/v1beta1
kind: Milvus
metadata:
  name: my-milvus
  namespace: milvus
spec:
  mode: cluster          # 'cluster' (distributed) or 'standalone'
  components:
    queryNode:
      replicas: 3
    dataNode:
      replicas: 2
    indexNode:
      replicas: 2
    proxy:
      replicas: 2
  dependencies:
    etcd:
      inCluster:
        values:
          replicaCount: 3
    storage:
      inCluster:
        values:
          mode: distributed
```

```bash
kubectl apply -f my-milvus.yaml
kubectl get milvus -n milvus -w   # watch until HEALTHY
```

### Path B: Helm Charts

Helm packages Milvus components and dependencies as a **chart**. It is easier for beginners but you manage scaling and upgrades yourself.

```bash
# Add the repository
helm repo add milvus https://zilliztech.github.io/milvus-helm/
helm repo update

# Install a distributed cluster
helm install my-release milvus/milvus \
  --set cluster.enabled=true \
  --set queryNode.replicas=3 \
  --set dataNode.replicas=2 \
  --namespace milvus --create-namespace
```

To deploy Standalone on K8s instead:

```bash
helm install my-release milvus/milvus \
  --set cluster.enabled=false \
  --set etcd.replicaCount=1 \
  --set minio.mode=standalone
```

### Operator vs Helm

| Feature | Operator | Helm |
|---------|----------|------|
| Recommended for | Production | Beginners / quick start |
| Scaling | Automatic, declarative | Manual (`helm upgrade --set`) |
| Rolling upgrades | Orchestrated with rollback | Manual sequencing |
| Failure recovery | Continuous reconciliation | Kubernetes defaults |
| Setup complexity | Higher (install operator first) | Lower |

### Connecting to the Cluster

```bash
# Expose the proxy locally for testing
kubectl port-forward -n milvus svc/my-release-milvus 19530:19530
```

```python
from pymilvus import MilvusClient
client = MilvusClient(uri="http://localhost:19530", token="root:Milvus")
```

### Production Tips

- Use **external** managed etcd, S3/GCS, and (if needed) Kafka rather than in-cluster defaults.
- Set **resource requests/limits** and use anti-affinity so query node replicas spread across nodes.
- Enable **PodDisruptionBudgets** to keep replicas available during maintenance.

### Key Takeaways

- The Operator (declarative CRD) is recommended for production; Helm is the fastest start.
- Both deploy Milvus components plus etcd, object storage, and a log broker.
- Scale by adjusting component `replicas` in the CR or via `helm upgrade --set`.
- Externalize dependencies and set resource limits for reliable production clusters.
