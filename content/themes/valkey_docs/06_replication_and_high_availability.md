# Valkey
## 6. Replication & High Availability (Sentinel)

Replication and **Valkey Sentinel** provide redundancy and **automatic failover** for non-clustered deployments. This chapter covers primary–replica replication and Sentinel-managed HA.

### 6.1 Primary–Replica Replication

Valkey uses **asynchronous, leader-follower replication**. One **primary** accepts writes; one or more **replicas** maintain copies and typically serve reads.

How a replica syncs:

1. The replica connects and requests synchronization (`PSYNC`).
2. **Full resync:** the primary forks, produces an RDB stream, and ships it; the replica loads it.
3. **Command propagation:** the primary streams all subsequent writes to the replica.
4. **Partial resync:** after a brief disconnect, the replica catches up from the primary's **replication backlog** instead of doing a full resync.

### 6.2 Configuring a Replica

In `valkey.conf` on the replica:

```conf
replicaof 192.168.1.10 6379       # address of the primary
masterauth change-me-strong-password  # if primary requires auth
replica-read-only yes             # default: replicas reject writes
replica-serve-stale-data yes      # serve data while syncing
```

At runtime:

```bash
valkey-cli REPLICAOF 192.168.1.10 6379   # make this node a replica
valkey-cli REPLICAOF NO ONE              # promote to standalone primary
valkey-cli INFO replication              # role, connected_slaves, master_link_status, offsets
```

Example `INFO replication` on a primary:

```
role:master
connected_slaves:2
slave0:ip=192.168.1.11,port=6379,state=online,offset=1024,lag=0
master_repl_offset:1024
```

### 6.3 Replication Tuning

```conf
repl-backlog-size 64mb            # bigger backlog tolerates longer disconnects
repl-backlog-ttl 3600
repl-diskless-sync yes            # stream RDB over socket, skip disk write
repl-diskless-sync-delay 5
min-replicas-to-write 1           # refuse writes unless >=1 replica is connected
min-replicas-max-lag 10           # ...and lag <= 10s (data-safety guard)
```

> `min-replicas-to-write` + `min-replicas-max-lag` reduce the window for losing acknowledged writes during a failover.

### 6.4 The Problem Replication Alone Doesn't Solve

Plain replication gives you **read scaling and redundancy**, but if the primary dies, **nothing automatically promotes a replica** — you must intervene manually. That is what **Sentinel** automates.

### 6.5 Valkey Sentinel

**Valkey Sentinel** provides high availability for Valkey when you are *not* using Cluster mode. Its responsibilities:

- **Monitoring** — continuously checks that primaries and replicas are alive.
- **Notification** — alerts operators/systems when something fails.
- **Automatic failover** — promotes a replica to primary, reconfigures the other replicas to follow the new primary, and informs clients of the new address.
- **Configuration provider** — clients ask Sentinel for the current primary address instead of hard-coding it.

### 6.6 Sentinel Configuration

A minimal `sentinel.conf`:

```conf
port 26379
sentinel monitor mymaster 192.168.1.10 6379 2
sentinel down-after-milliseconds mymaster 60000
sentinel failover-timeout mymaster 180000
sentinel parallel-syncs mymaster 1
sentinel auth-pass mymaster change-me-strong-password
```

| Directive | Meaning |
|-----------|---------|
| `monitor mymaster <ip> <port> <quorum>` | Watch this primary; `<quorum>` Sentinels must agree it's down |
| `down-after-milliseconds` | How long without a reply before a primary is "subjectively down" |
| `failover-timeout` | Max time a failover attempt may take before retry |
| `parallel-syncs` | How many replicas resync from the new primary at once |

Note: **replicas are auto-discovered** — you only list the primary. Sentinel rewrites its own config file to remember discovered topology across restarts.

Start Sentinel:

```bash
valkey-sentinel /etc/valkey/sentinel.conf
# or
valkey-server /etc/valkey/sentinel.conf --sentinel
```

### 6.7 Quorum vs. Majority

These are two distinct safeguards:

- **Quorum** — the number of Sentinels that must agree the primary is unreachable to *declare* it failed. Used only for **detection**.
- **Majority** — to *perform* the failover, one Sentinel must be elected leader by a **majority** of all Sentinel processes.

To avoid **split-brain** and survive a Sentinel failure, deploy **at least three Sentinel instances** on independent hosts.

### 6.8 Querying & Driving Sentinel

```bash
valkey-cli -p 26379 SENTINEL MASTER mymaster        # primary details
valkey-cli -p 26379 SENTINEL REPLICAS mymaster      # known replicas
valkey-cli -p 26379 SENTINEL SENTINELS mymaster     # peer Sentinels
valkey-cli -p 26379 SENTINEL GET-MASTER-ADDR-BY-NAME mymaster   # current primary
valkey-cli -p 26379 SENTINEL FAILOVER mymaster      # force a manual failover
```

### 6.9 Sentinel-Aware Clients

Clients should connect *through* Sentinel so they always reach the current primary:

```python
from valkey.sentinel import Sentinel

sentinel = Sentinel(
    [("10.0.0.1", 26379), ("10.0.0.2", 26379), ("10.0.0.3", 26379)],
    socket_timeout=0.5,
)
primary = sentinel.master_for("mymaster", password="change-me-strong-password")
replica = sentinel.slave_for("mymaster", password="change-me-strong-password")

primary.set("k", "v")     # writes go to the current primary
replica.get("k")          # reads can be served by a replica
```

After a failover the client transparently rediscovers the new primary via Sentinel.

### 6.10 Sentinel vs. Cluster

| Aspect | Sentinel | Cluster |
|--------|----------|---------|
| Purpose | HA / auto-failover | HA **plus** horizontal sharding |
| Keyspace | Single primary holds it all | Sharded across 16384 slots |
| Write scaling | No (one primary) | Yes (many primaries) |
| Use when | Dataset fits one node, need failover | Dataset/throughput exceeds one node |

### Key Takeaways

- Valkey replication is **asynchronous primary–replica**; replicas are read-only by default and support **partial resync** via a backlog.
- Replication alone gives redundancy and read scaling but **no automatic failover**.
- **Sentinel** adds monitoring, notification, automatic failover, and acts as a client-facing **configuration provider**.
- Deploy **at least 3 Sentinels**; **quorum** detects failure, a **majority** authorizes the failover.
- Use **Sentinel-aware clients** so applications follow the primary across failovers automatically.
- Harden writes with **`min-replicas-to-write`** / **`min-replicas-max-lag`**; choose **Cluster** instead when you need sharding.
