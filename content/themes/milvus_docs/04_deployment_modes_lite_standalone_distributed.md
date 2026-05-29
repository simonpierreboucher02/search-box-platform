# Milvus
## 4. Deployment Modes: Lite, Standalone, and Distributed

Milvus offers three deployment modes that share an identical API surface, so you can prototype on a laptop and scale to a cluster without rewriting application code.

### Milvus Lite

**Milvus Lite** is an **embedded, in-process** version of Milvus packaged inside the PyMilvus library. It stores everything in a single local file — no Docker, no servers.

```python
from pymilvus import MilvusClient

# Just pass a local file path — Milvus Lite runs in-process
client = MilvusClient("./my_local.db")
```

- **Best for**: prototyping, unit tests, notebooks, small datasets (< a few million vectors), edge/offline use.
- **Limits**: single process, no horizontal scaling, Linux/macOS Python only.

### Milvus Standalone

**Standalone** runs all Milvus components inside a **single Docker container** (with bundled etcd and MinIO). It is a real server you connect to over the network.

```bash
# Download and start Milvus Standalone with the official script
curl -sfL https://raw.githubusercontent.com/milvus-io/milvus/master/scripts/standalone_embed.sh -o standalone_embed.sh
bash standalone_embed.sh start
# Milvus now listens on localhost:19530
```

```python
client = MilvusClient(uri="http://localhost:19530", token="root:Milvus")
```

- **Best for**: development, staging, small-to-medium production (up to ~100M vectors on one beefy machine).
- **Limits**: one node — vertical scaling only, no high availability.

### Milvus Distributed

**Distributed** runs the full microservice architecture on **Kubernetes**, with each component (proxy, coordinator, query/data/index/streaming nodes) independently scalable, plus external etcd, object storage, and (pre-2.6) a message queue.

- **Best for**: production at scale — billions of vectors, high QPS, HA, elastic scaling.
- **Deployed via** the **Milvus Operator** (recommended) or **Helm charts**.

### Comparison

| Aspect | Lite | Standalone | Distributed |
|--------|------|-----------|-------------|
| Infrastructure | None (in-process) | 1 Docker container | Kubernetes cluster |
| Scaling | None | Vertical | Horizontal + vertical |
| High availability | No | No | Yes (multi-replica) |
| Typical scale | < few M | up to ~100M | billions |
| Dependencies | Bundled in file | Bundled (etcd, MinIO) | External etcd, S3, MQ |
| Use case | Prototype / edge | Dev / small prod | Production at scale |

### A Smooth Upgrade Path

Because the SDK is identical across modes, a common workflow is:

1. **Prototype** with Milvus Lite in a notebook.
2. **Iterate** on a shared **Standalone** instance for the team.
3. **Promote** to **Distributed** on Kubernetes for production — only the connection URI changes.

```python
# Same code, different target — that's the whole change
client = MilvusClient(uri="http://milvus.prod.svc.cluster.local:19530",
                      token="root:StrongPassword")
```

### Choosing a Mode

- Start with **Lite** if you are exploring or building a demo.
- Use **Standalone** when multiple developers or services need a shared instance.
- Move to **Distributed** when you need HA, elasticity, or scale beyond a single machine.

### Key Takeaways

- Three modes — Lite (embedded), Standalone (single container), Distributed (Kubernetes) — share one API.
- Lite needs zero infrastructure; Standalone bundles etcd + MinIO; Distributed externalizes all dependencies.
- Scaling capability increases from none → vertical → horizontal across the three modes.
- Promotion between modes typically only requires changing the connection URI.
