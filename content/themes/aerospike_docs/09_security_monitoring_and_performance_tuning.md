# Aerospike
## 9. Security, Monitoring, and Performance Tuning

Running Aerospike in production means securing access, observing the cluster continuously, and tuning the few parameters that matter. This chapter covers authentication and RBAC, encryption, monitoring with asadm/Prometheus, key metrics, and tuning levers.

### 9.1 Security: Authentication and RBAC

Enterprise Edition provides **authentication** and **Role-Based Access Control (RBAC)**. Enable security in the config:

```ini
security {
    # Security is enabled simply by including this stanza in EE.
    log {
        report-authentication true
        report-violation true
    }
    # Optional: enable LDAP integration
    # ldap { ... }
}
```

Manage users and roles with asadm:

```bash
# Create a role with specific privileges, scoped to a namespace
asadm -e "enable; manage acl create role analyst priv read-write ns ssd"

# Create a user and assign the role
asadm -e "enable; manage acl create user alice password S3cret roles analyst"

# Grant an additional privilege / list users and roles
asadm -e "enable; manage acl grant user alice roles data-admin"
asadm -e "enable; show users"
asadm -e "enable; show roles"
```

Built-in roles include `read`, `read-write`, `read-write-udf`, `data-admin`, `sys-admin`, `user-admin`, and `read-write` scoped by namespace/set. Clients authenticate by supplying credentials:

```python
config = {
    "hosts": [("10.0.0.1", 3000)],
    "user": "alice",
    "password": "S3cret",
}
client = aerospike.client(config).connect()
```

### 9.2 Security: Encryption

| Layer | Mechanism |
| --- | --- |
| **In transit** | **TLS** for client-server, intra-cluster (fabric/heartbeat), and XDR connections |
| **At rest** | **Encryption-at-rest** for data on device, with key management (file or external KMS) |

```ini
network {
    tls mytls {
        cert-file /etc/aerospike/cert.pem
        key-file  /etc/aerospike/key.pem
        ca-file   /etc/aerospike/ca.pem
    }
    service {
        tls-port 4333
        tls-name mytls
    }
}

namespace ssd {
    storage-engine device {
        device /dev/nvme0n1
        encryption aes-256
        encryption-key-file /etc/aerospike/enc.key
    }
}
```

### 9.3 Monitoring with asadm

`asadm` is the primary live monitoring and admin tool.

```bash
asadm -h 10.0.0.1 -e "info"                 # one-shot cluster summary
asadm -h 10.0.0.1                            # interactive
```

```
Admin> info network        # nodes, build, uptime, cluster size
Admin> info namespace      # objects, used disk/memory, evictions, stop-writes
Admin> show statistics like latency
Admin> show latencies      # read/write/query latency histograms
Admin> show config namespace
Admin> watch 5 info namespace   # refresh every 5s
```

Raw metrics via `asinfo`:

```bash
asinfo -v "statistics"                 # node-level stats
asinfo -v "namespace/ssd"              # namespace stats
asinfo -v "latencies:"                 # latency histograms
asinfo -v "sindex"                     # secondary index status
```

### 9.4 Prometheus and Dashboards

For continuous, alertable monitoring, run the **Aerospike Prometheus Exporter** on each node and visualize in **Grafana** (Aerospike publishes a monitoring stack). The exporter surfaces the same metrics in Prometheus format for scraping and alerting.

### 9.5 Key Metrics to Watch

| Metric | Why it matters |
| --- | --- |
| **cluster_size / cluster_key** | Must be consistent across nodes; mismatch = split or instability |
| **migrate_partitions_remaining** | Should reach 0 after a cluster change; nonzero = migration in progress |
| **client_read/write latency histograms** | The core SLA; watch the tail (p99) |
| **device_used_pct / available_pct** | Disk pressure; approaching stop-writes thresholds |
| **defrag_q** | Defrag backlog; growing = reclaim falling behind writes |
| **memory_used_bytes / index memory** | RAM headroom for the primary index |
| **evicted_objects / expired_objects** | Data being removed due to TTL/eviction pressure |
| **fail_* / err_* counters** | Errors, timeouts, hot keys, stop-writes |
| **stop_writes** | If 1, the namespace is rejecting writes |

### 9.6 Performance Tuning Levers

**Threading and concurrency.** Aerospike scales with cores via service threads.

```ini
service {
    service-threads 16        # ~ number of CPU cores (tune to workload)
    proto-fd-max 100000       # max client file descriptors
}
```

> Modern versions (5+) auto-manage transaction queues; `service-threads` is the primary CPU lever. Older versions exposed `transaction-queues` / `transaction-threads-per-queue`.

**Storage / defragmentation** (see also chapter 5):

```ini
storage-engine device {
    device /dev/nvme0n1
    defrag-sleep 1000         # lower (e.g. 500) temporarily to speed reclaim
    post-write-cache 256      # serve hot reads from RAM, avoid device I/O
}
```

**Migrations** — balance rebalance speed vs. impact on live traffic:

```ini
service {
    migrate-threads 1         # raise to migrate faster, lower to reduce load
}
```

**Network / batching** — use **batch operations** and **expressions** (chapter 6) to cut round trips and push filtering server-side. Use **prefer-rack** reads to keep traffic local.

**OS-level tuning:**

- Disable transparent huge pages (THP).
- Raise file-descriptor and memory-lock limits for the `aerospike` user.
- Tune the network stack (e.g., increase socket buffers) and pin IRQs for NIC throughput.
- Use the `performance` CPU governor; ensure clocks/NUMA are configured for low latency.

### 9.7 A Tuning Workflow

1. **Establish a baseline** with `show latencies` and the exporter.
2. **Find the bottleneck**: CPU (service-threads), disk (defrag_q, device latency), or network (round trips).
3. **Change one parameter at a time**, prefer **dynamic** changes (`asadm manage config`), and observe.
4. **Watch the tail** (p99/p999), not just averages.
5. **Don't tune reactively** — e.g., leave `defrag-lwm-pct` at 50; adjust `defrag-sleep` for speed instead.

```bash
# Apply a dynamic config change without restart
asadm -e "enable; manage config namespace ssd storage-engine param defrag-sleep to 500"
```

### Key Takeaways

- Enterprise security provides **authentication + RBAC** (managed via `asadm manage acl`), **TLS** in transit, and **encryption-at-rest**.
- **asadm** and **asinfo** give live cluster, namespace, and latency views; the **Prometheus exporter + Grafana** provide continuous, alertable monitoring.
- Watch **cluster_size/key**, **migrations remaining**, **read/write latency tails**, **device/memory usage**, **defrag_q**, and **stop_writes**.
- Primary tuning levers: **service-threads** (CPU), **defrag-sleep/post-write-cache** (storage), **migrate-threads** (rebalance), and **batch + expressions** (network).
- Tune methodically: baseline, isolate the bottleneck, change one dynamic parameter at a time, and watch p99 — avoid reactive `defrag-lwm-pct` changes.
