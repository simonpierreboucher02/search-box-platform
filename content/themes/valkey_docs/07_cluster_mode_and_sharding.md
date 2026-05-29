# Valkey
## 7. Cluster Mode & Sharding

**Valkey Cluster** provides automatic **horizontal sharding** of the keyspace across multiple primaries, with replicas for redundancy and built-in failover — all without a central coordinator.

### 7.1 Why Cluster

A single Valkey instance is bounded by one node's RAM and one core's command throughput. Cluster mode solves both:

- **Capacity** — the dataset is split across many primaries, so total memory scales linearly.
- **Throughput** — writes and reads spread across primaries; benchmarks have scaled clusters past **1 billion requests/sec**.
- **Availability** — each shard has replicas that auto-promote on primary failure.

### 7.2 Hash Slots

Valkey Cluster shards the keyspace into exactly **16,384 hash slots**. Each key maps to a slot:

```
slot = CRC16(key) mod 16384
```

Every primary owns a contiguous or arbitrary subset of slots. Clients compute the slot client-side and connect directly to the owning node (or follow a redirect).

**Hash tags** force related keys onto the same slot so multi-key operations work:

```bash
# {user:1000} is hashed; both keys land in the same slot
SET {user:1000}:profile "..."
SET {user:1000}:sessions "..."
MGET {user:1000}:profile {user:1000}:sessions   # allowed: same slot
```

Multi-key commands across different slots return a `CROSSSLOT` error.

### 7.3 Cluster Topology

A production cluster needs **at least 3 primaries** (for quorum-based failover) plus replicas:

```
Shard A: primary A0  ── replica A1
Shard B: primary B0  ── replica B1
Shard C: primary C0  ── replica C1
```

The minimum recommended cluster is **3 primaries + 3 replicas = 6 nodes**.

### 7.4 Enabling Cluster Mode

Each node's `valkey.conf`:

```conf
port 7000
cluster-enabled yes
cluster-config-file nodes-7000.conf   # auto-managed, do not edit by hand
cluster-node-timeout 15000            # ms before a node is suspected down
appendonly yes
dir /var/lib/valkey/7000
```

Start all six nodes, then create the cluster with one command:

```bash
valkey-cli --cluster create \
  127.0.0.1:7000 127.0.0.1:7001 127.0.0.1:7002 \
  127.0.0.1:7003 127.0.0.1:7004 127.0.0.1:7005 \
  --cluster-replicas 1
```

`--cluster-replicas 1` tells `valkey-cli` to attach one replica per primary, assigning each new replica to a random primary among those with the fewest replicas.

### 7.5 The Cluster Bus & Gossip

Nodes form a **mesh of persistent TCP links** on the cluster bus port (data port + 10000). A node joins by sending a **`MEET`** message to a seed; from there, lightweight **gossip** piggybacked on periodic **PING/PONG heartbeats** spreads membership and slot ownership until every node converges — **with no central coordinator**.

### 7.6 Failover

1. A node missing heartbeats beyond `cluster-node-timeout` is marked **PFAIL** (subjectively failed) by peers.
2. If a **quorum of primaries** observes the timeout, the node is declared **FAIL**.
3. A **replica** of the failed primary becomes a candidate and requests votes from all primaries.
4. The replica that wins a **majority vote** is promoted and takes over the failed primary's slots.

```conf
cluster-require-full-coverage no   # keep serving reachable slots if some are down
cluster-replica-validity-factor 10
cluster-migration-barrier 1        # min replicas a primary keeps before donating one
```

### 7.7 Inspecting the Cluster

```bash
valkey-cli -c -p 7000 CLUSTER INFO       # cluster_state, slots assigned/ok
valkey-cli -c -p 7000 CLUSTER NODES      # full topology with slot ranges
valkey-cli -c -p 7000 CLUSTER SHARDS     # shards with their slot ranges & nodes
valkey-cli -c -p 7000 CLUSTER SLOTS      # slot-to-node mapping
valkey-cli --cluster check 127.0.0.1:7000   # consistency check
valkey-cli --cluster info  127.0.0.1:7000
```

The `-c` flag makes `valkey-cli` **follow `MOVED`/`ASK` redirects** automatically.

### 7.8 Resharding & Scaling

**Resharding** moves hash slots between shards — used to rebalance or to onboard a new primary.

```bash
# Add a new primary node
valkey-cli --cluster add-node 127.0.0.1:7006 127.0.0.1:7000

# Add a replica to an existing shard
valkey-cli --cluster add-node 127.0.0.1:7007 127.0.0.1:7000 \
  --cluster-slave --cluster-master-id <primary-node-id>

# Move slots interactively
valkey-cli --cluster reshard 127.0.0.1:7000

# Rebalance slots evenly across primaries
valkey-cli --cluster rebalance 127.0.0.1:7000

# Remove a node (must hold no slots first)
valkey-cli --cluster del-node 127.0.0.1:7000 <node-id>
```

**Atomic Slot Migration** (a newer Valkey improvement) batches slot moves and uses a replication-like transfer, lowering end-to-end migration latency by **up to ~9x** versus legacy `valkey-cli` slot-by-slot migration, while keeping the keyspace consistent during the move.

### 7.9 Client Considerations

- Use a **cluster-aware client** (e.g., `valkey-py` cluster mode, `Jedis Cluster`, `lettuce`, `go-redis` cluster). It caches the slot map and routes each command to the right node.
- Expect occasional `MOVED`/`ASK` redirects during resharding — clients refresh their slot map in response.
- Design keys with **hash tags** when you need multi-key atomic operations.

```python
from valkey.cluster import ValkeyCluster

rc = ValkeyCluster(host="127.0.0.1", port=7000)
rc.set("{user:1000}:name", "Ada")
print(rc.get("{user:1000}:name"))
```

### 7.10 Cluster Limitations

- Multi-key commands require all keys in the **same slot** (use hash tags).
- Only **database 0** is usable in cluster mode (no `SELECT`).
- Some commands behave differently or are restricted across shards.

### Key Takeaways

- Valkey Cluster shards the keyspace into **16,384 hash slots** (`CRC16(key) mod 16384`) across multiple primaries.
- Run **at least 3 primaries** (6 nodes with replicas); create with `valkey-cli --cluster create ... --cluster-replicas 1`.
- Nodes self-organize via the **cluster bus and gossip** — there is **no central coordinator**.
- Failover is **quorum-based**: peers mark PFAIL/FAIL, then a replica wins a majority vote and is promoted.
- Scale online with `--cluster add-node`, `reshard`, and `rebalance`; **Atomic Slot Migration** speeds resharding up to ~9x.
- Use **hash tags** for multi-key ops and a **cluster-aware client** that follows `MOVED`/`ASK` redirects.
