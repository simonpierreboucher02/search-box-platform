# Milvus
## 30. Production Best Practices and Performance Tuning

This final topic consolidates everything into a practical playbook for running Milvus reliably and efficiently in production, including performance tuning and the managed option, **Zilliz Cloud**.

### Deployment and Capacity

- **Choose the right mode**: Lite for prototypes, Standalone for small/dev, **Distributed (K8s)** for production scale and HA.
- **Externalize dependencies**: managed etcd, S3/GCS, and (pre-2.6) Kafka/Pulsar — or adopt 2.6's **Woodpecker** WAL to drop the message queue entirely.
- **Plan query-node memory**: `loaded ≈ (vectors + index overhead) × replicas`. Use quantization or DiskANN when RAM-bound.
- **Set resource requests/limits**, anti-affinity, and **PodDisruptionBudgets**.

### Schema and Data Modeling

| Practice | Why |
|----------|-----|
| Declare + index hot filter fields | Fast filtered search |
| Use dynamic field for sparse/evolving metadata | Flexibility without sprawl |
| Right-size VARCHAR/ARRAY capacities | Save memory |
| Use partition key for multi-tenancy | Automatic pruning at scale |
| Match `dim` and `metric_type` to your model | Correct results |

### Index and Search Tuning

A disciplined recall-vs-latency loop:

1. Build a **ground-truth** set with FLAT on a sample.
2. Choose an index: **HNSW** (in-memory default), **DiskANN** (RAM-bound billions), **IVF_RABITQ** (2.6, memory-tight), **GPU_CAGRA** (max QPS on GPU).
3. Raise search params (`ef` / `nprobe` / `search_list`) until recall hits target, then stop.
4. Re-measure p99 latency under realistic concurrency.

```python
index_params.add_index(field_name="vector", index_type="HNSW",
                       metric_type="COSINE",
                       params={"M": 16, "efConstruction": 200})
# search
search_params = {"params": {"ef": 64}}     # tune ef to your recall target
```

### Consistency and Throughput

- Default to **Bounded** consistency; use **Strong** only where correctness demands it; **Eventual** for max-speed analytics.
- **Batch** inserts (1k–10k rows); use **bulk import** for large initial loads.
- Avoid manual flush; let **auto-compaction** keep segment counts healthy. Compact after large deletes.

### Reliability and Operations

| Pillar | Action |
|--------|--------|
| HA | Multi-replica loads; spread replicas across nodes |
| Backups | Scheduled `milvus-backup` to a separate region; test restores |
| DR | Object-storage replication + etcd snapshots |
| Security | AuthN on, RBAC least-privilege, TLS, change root password |
| Observability | Prometheus + Grafana, alerts on p99/memory/backlog, OTel tracing |
| Upgrades | Use the Operator's orchestrated rolling upgrades; read migration notes (e.g., 2.5 → 2.6) |

### Common Pitfalls Checklist

- Forgot to **`load_collection`** before searching → empty results.
- **Metric mismatch** between index build and search → poor recall.
- **Too many tiny segments** from frequent flushing → slow search (fix: batch + compact).
- Search params **too high** → unnecessary latency.
- **Default root password** left in place → security risk.
- Under-provisioned **query-node memory** → load failures/OOM.

### Cost Optimization (2.6 Features)

- **RaBitQ / IVF_RABITQ** and INT8 vectors → up to ~72% memory reduction.
- **Tiered storage** → cold data to cheap object storage, ~50% storage savings.
- **Woodpecker WAL** → eliminates Kafka/Pulsar infrastructure cost.
- **DiskANN** → trade SSD for RAM at billion scale.

### Zilliz Cloud (Managed Milvus)

**Zilliz Cloud** is the fully managed Milvus service from the creators of Milvus. It removes operational burden — provisioning, scaling, upgrades, backups, monitoring, and security are handled for you, with serverless and dedicated tiers, multi-cloud support (AWS/GCP/Azure), and enterprise SLAs. Use it when you want Milvus's capabilities without running the infrastructure; self-host when you need full control or on-prem deployment.

### Production Readiness Checklist

```text
[ ] Distributed deployment on K8s via Operator
[ ] External/managed etcd + object storage (or Woodpecker on 2.6)
[ ] Schema: indexed hot fields, partition key for tenancy, right-sized types
[ ] Index chosen + search params tuned to a recall target
[ ] Multi-replica for HA; resource groups for isolation
[ ] AuthN + RBAC + TLS enabled; root password rotated
[ ] Prometheus/Grafana dashboards + alerts; tracing
[ ] Automated backups to separate region; restore tested
[ ] Capacity/memory planned; autoscaling policies set
[ ] Upgrade/runbook documented
```

### Key Takeaways

- Run Distributed on Kubernetes with externalized (or Woodpecker-free) dependencies and planned memory.
- Tune indexes and search params against a recall target; default to Bounded consistency.
- Enforce HA (replicas), backups/DR, security (RBAC/TLS), and full observability.
- Exploit 2.6 cost features (RaBitQ, tiered storage, Woodpecker), or offload operations to Zilliz Cloud.
