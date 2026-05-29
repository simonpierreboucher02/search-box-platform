# Apache CouchDB
## 8. Clustering and Sharding

A CouchDB **cluster** presents a single logical database server across multiple nodes, providing **higher capacity** and **high availability** without changing the HTTP API. Clustering relies on **sharding** (splitting a database into pieces), **replication of shards** (redundant copies), and **quorum** reads/writes. This design originates from Cloudant's BigCouch and was merged into CouchDB 2.0+.

### 8.1 The Cluster Model

- A database is divided into **Q shards** (shard ranges over the hash of `_id`).
- Each shard is stored in **N copies** (shard replicas) spread across nodes.
- Any node can act as a **coordinating node**: it receives a client request and proxies it to the nodes holding the relevant shard replicas, then assembles the response once a **quorum** answers.

There is no single master. Every node is equal; the coordinator role is per-request.

### 8.2 Q and N

| Parameter | Meaning | Default |
|---|---|---|
| **q** | Number of shards per database. | **2** |
| **n** | Number of replicas (copies) of each shard. | **3** |

A database created with `q=4, n=2` has 4 shards × 2 replicas = **8 shard files** distributed across the cluster. `q` is effectively fixed at creation (changing it requires **resharding**); `n` governs durability and availability.

```bash
# Create a database with explicit sharding
curl -X PUT 'http://admin:secret@127.0.0.1:5984/bigdb?q=8&n=3'

# Inspect a database's shard map
curl http://admin:secret@127.0.0.1:5984/bigdb/_shards
# {"shards":{"00000000-7fffffff":["couchdb@node1","couchdb@node2","couchdb@node3"], ...}}

# Which nodes hold a specific document's shard?
curl http://admin:secret@127.0.0.1:5984/bigdb/_shards/user:alice
```

**Choosing q:** aim for shards in roughly the 10 GB range and `q` ≥ number of nodes so shards spread evenly; too-high `q` wastes resources (each shard has overhead and its own view indexes). The cluster-wide default is set in `[cluster] q` / `n` config.

### 8.3 Read/Write Quorum (r and w)

Within a cluster, consistency is tunable per request via **quorum**:

- **w** — number of shard replicas that must acknowledge a **write**.
- **r** — number of shard replicas that must respond to a **read**.

Defaults: `r = w = (n div 2) + 1`. With `n=3`, that is **2** (a majority).

```bash
# Write requiring all 3 replicas to ack (stronger durability, lower availability)
curl -X PUT 'http://admin:secret@127.0.0.1:5984/bigdb/doc1?w=3' \
  -H 'Content-Type: application/json' -d '{"x":1}'

# Read from a single replica (faster, may be slightly stale)
curl 'http://admin:secret@127.0.0.1:5984/bigdb/doc1?r=1'
```

A write returns **201 Created** when the quorum is met, or **202 Accepted** when the document was stored on at least one node but the full quorum was not reached (it will converge via internal replication). Treat **202** as "accepted but not yet fully durable to quorum."

> **Important:** `_view`, `_find`, and search (`_search`/Nouveau) read from only **one** shard replica regardless of `r` — effectively `r=1`. Index reads favor performance over quorum.

### 8.4 Eventual Consistency Within a Cluster

Even within one cluster, with default `n=3, w=2`, a write that satisfies quorum may not yet be on the third replica. A subsequent `r=1` read hitting that lagging replica could miss it briefly. Internal (intra-cluster) replication reconciles shard replicas continuously, so the cluster is **eventually consistent** at the replica level even though individual document writes are atomic. Use higher `r`/`w` if you need read-your-writes guarantees, accepting reduced availability.

### 8.5 Building a Cluster

All nodes must share the same **Erlang cookie** and resolve each other's hostnames. Steps:

```bash
# On EACH node, set the same Erlang cookie and a node name in vm.args:
#   -setcookie <shared-secret>
#   -name couchdb@node1.example.com   (use the others' real FQDNs/IPs)

# 1. Enable the cluster on the setup coordinator node:
curl -X POST http://admin:secret@node1:5984/_cluster_setup \
  -H 'Content-Type: application/json' \
  -d '{"action":"enable_cluster","bind_address":"0.0.0.0",
       "username":"admin","password":"secret","node_count":3}'

# 2. Add each remote node:
curl -X POST http://admin:secret@node1:5984/_cluster_setup \
  -H 'Content-Type: application/json' \
  -d '{"action":"add_node","host":"node2.example.com","port":5984,
       "username":"admin","password":"secret"}'
# (repeat for node3)

# 3. Finish setup (creates system DBs cluster-wide):
curl -X POST http://admin:secret@node1:5984/_cluster_setup \
  -H 'Content-Type: application/json' \
  -d '{"action":"finish_cluster"}'

# 4. Verify membership
curl http://admin:secret@node1:5984/_membership
# {"all_nodes":["couchdb@node1...","couchdb@node2...","couchdb@node3..."],
#  "cluster_nodes":[...]}
```

`all_nodes` are nodes this node knows about; `cluster_nodes` are nodes actively connected. They should match in a healthy cluster.

### 8.6 Required Network Ports for Clustering

| Port | Purpose |
|---|---|
| **5984** | Clustered HTTP API. |
| **4369** | `epmd` — Erlang Port Mapper Daemon. |
| **9100–9200** (configurable) | Erlang inter-node distribution traffic. |

These must be open **between cluster nodes**; only 5984 needs to face clients (behind a load balancer). A **3-node cluster is the recommended minimum** for `n=3` quorum.

### 8.7 Resharding (Splitting Shards)

CouchDB 3.x supports **online resharding** to split shards and rebalance without downtime (the `reshard` feature). You split a shard range into two and let the cluster redistribute:

```bash
# Check resharding state
curl http://admin:secret@node1:5984/_reshard

# Start a split job for a database
curl -X POST http://admin:secret@node1:5984/_reshard/jobs \
  -H 'Content-Type: application/json' \
  -d '{"type":"split","db":"bigdb"}'

# Monitor jobs
curl http://admin:secret@node1:5984/_reshard/jobs
```

Resharding only **splits** shards (increasing `q`); you cannot merge shards. Plan `q` conservatively but know you can grow it later.

### 8.8 Placement and Zones

For multi-rack or multi-AZ deployments, tag nodes with **zones** and configure **placement** so each shard's replicas land in distinct zones, improving fault tolerance:

```bash
# Tag a node with a zone attribute
curl -X PUT http://admin:secret@node1:5984/_node/couchdb@node1.example.com/_config/cluster/zone -d '"az-1"'

# Create a DB with a placement policy (2 copies in az-1, 1 in az-2)
curl -X PUT 'http://admin:secret@node1:5984/zoned-db?placement=az-1:2,az-2:1'
```

### 8.9 Load Balancing

Put a reverse proxy / load balancer (HAProxy, Nginx) in front of port 5984 across all nodes, health-checking **`/_up`**. Because any node can coordinate any request, simple round-robin works. Pin nothing — there is no leader to route to.

### Key Takeaways

- A cluster shards each database into **q** pieces, each replicated **n** times (defaults **q=2, n=3**); any node **coordinates** any request.
- **Quorum** is tunable per request: **w** for writes, **r** for reads, defaulting to a majority `(n div 2)+1`; **`_view`/`_find`/search read from one replica**.
- A write returns **201** at quorum or **202** when stored but below quorum (converges later) — the cluster is **eventually consistent at the replica level**.
- Build a cluster with the **`_cluster_setup`** API (`enable_cluster` → `add_node` → `finish_cluster`), a shared **Erlang cookie**, and ports **4369 / 9100–9200** open between nodes; verify with **`_membership`**.
- Grow capacity with **online resharding** (`_reshard`, split only) and improve fault tolerance with **zones/placement**.
- Front the cluster with a **load balancer health-checking `/_up`**; a **3-node minimum** suits `n=3`.
