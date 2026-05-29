# Valkey
## 9. Security & Monitoring

Valkey is fast precisely because it does little by default — including little security. Hardening and observability are **your** responsibility. This chapter covers authentication, ACLs, TLS, network hardening, and monitoring.

### 9.1 Network Hardening

The single most important step: **don't expose Valkey to the open internet.**

```conf
# Listen only on trusted interfaces
bind 127.0.0.1 10.0.1.5 -::1

# Refuse external connections unless authenticated/bound
protected-mode yes

# Optionally move off the well-known port
port 6379
```

Combine with a firewall and security group that restricts port 6379 (and 16379 cluster bus) to your application subnet only.

### 9.2 Authentication

**Legacy single password** (still useful for simple setups):

```conf
requirepass change-me-to-a-long-random-secret
masterauth change-me-to-a-long-random-secret   # for replicas to auth to primary
```

```bash
valkey-cli -a 'change-me-to-a-long-random-secret' PING
# Better: avoid leaking on the process list
export REDISCLI_AUTH='change-me-to-a-long-random-secret'
valkey-cli PING
```

### 9.3 ACLs — Fine-Grained Access Control

The Valkey **ACL system** lets you define multiple users with granular permissions over commands and key patterns — far safer than one shared password. Each rule controls allowed commands, command categories, key patterns, and pub/sub channels.

```bash
# Create an app user limited to read/write on app:* keys
ACL SETUSER appuser on '>app-strong-pass' \
  ~app:* +@read +@write -@dangerous

# A read-only reporting user
ACL SETUSER readonly on '>ro-pass' ~stats:* +@read

# Inspect and manage
ACL LIST
ACL GETUSER appuser
ACL CAT                 # list command categories
ACL WHOAMI
ACL DELUSER readonly
```

Persist ACLs in a dedicated file so they survive restarts and `ACL SAVE`/`ACL LOAD`:

```conf
aclfile /etc/valkey/users.acl
```

Rule syntax essentials:

| Token | Meaning |
|-------|---------|
| `on` / `off` | Enable/disable the user |
| `>password` | Add a (cleartext) password |
| `~pattern` | Allow keys matching pattern |
| `+command` / `-command` | Allow/deny a specific command |
| `+@category` | Allow a whole category (e.g., `@read`, `@write`) |
| `-@dangerous` | Deny dangerous commands (`FLUSHALL`, `KEYS`, `CONFIG`, ...) |
| `&channel` | Allow a pub/sub channel pattern |
| `allkeys` / `allcommands` | Shorthands (use sparingly) |

> Always restrict or rename **dangerous commands** for application users — deny `@dangerous`, or rename via `rename-command`.

### 9.4 Disabling / Renaming Dangerous Commands

```conf
rename-command FLUSHALL ""                 # fully disable
rename-command CONFIG  "CONFIG_a8f3b2"     # obscure the name
rename-command KEYS    ""
```

### 9.5 Encryption in Transit (TLS)

TLS is **not enabled by default**. Enable it whenever traffic crosses untrusted networks (cloud, shared environments). Valkey 8.1 also offloads TLS handshakes to I/O threads, raising new-connection accept rate by ~300%.

```conf
port 0                       # disable the plaintext port
tls-port 6379
tls-cert-file /etc/valkey/tls/valkey.crt
tls-key-file  /etc/valkey/tls/valkey.key
tls-ca-cert-file /etc/valkey/tls/ca.crt
tls-auth-clients yes         # require client certificates (mutual TLS)
tls-protocols "TLSv1.2 TLSv1.3"
tls-replication yes          # encrypt replication traffic
tls-cluster yes              # encrypt cluster bus
```

```bash
valkey-cli --tls \
  --cert /etc/valkey/tls/client.crt \
  --key  /etc/valkey/tls/client.key \
  --cacert /etc/valkey/tls/ca.crt -h cache.example.com PING
```

### 9.6 Monitoring with INFO

`INFO` is the primary monitoring surface; scrape it periodically:

```bash
valkey-cli INFO                # all sections
valkey-cli INFO stats          # ops/sec, hits/misses, expired/evicted keys
valkey-cli INFO clients        # connected_clients, blocked_clients
valkey-cli INFO replication    # role, lag, link status
valkey-cli INFO persistence    # last save status, AOF state
valkey-cli INFO memory         # used_memory, fragmentation
```

Key metrics to alert on:

| Metric | Why it matters |
|--------|----------------|
| `instantaneous_ops_per_sec` | Throughput trend |
| `keyspace_hits` / `keyspace_misses` | Cache hit ratio |
| `evicted_keys` | Memory pressure / undersized cache |
| `expired_keys` | TTL churn |
| `used_memory` vs `maxmemory` | Headroom |
| `mem_fragmentation_ratio` | Fragmentation |
| `connected_clients`, `blocked_clients` | Connection health |
| `master_link_status` / `master_repl_offset` lag | Replication health |
| `rdb_last_bgsave_status`, `aof_last_write_status` | Persistence health |

### 9.7 Real-Time Observability

```bash
valkey-cli MONITOR              # live stream of every command (debug only, high overhead)
valkey-cli --stat              # rolling stats dashboard
valkey-cli CLIENT LIST          # all connections with details
valkey-cli CLIENT KILL ID 42    # terminate a misbehaving client

# Slow query log
valkey-cli CONFIG SET slowlog-log-slower-than 10000   # microseconds
valkey-cli CONFIG SET slowlog-max-len 256
valkey-cli SLOWLOG GET 10
valkey-cli SLOWLOG RESET

# Latency monitoring framework
valkey-cli LATENCY DOCTOR
valkey-cli LATENCY HISTORY command
```

### 9.8 Metrics Pipelines

For dashboards and alerting, export `INFO` metrics with an exporter (e.g., a Prometheus Valkey/Redis exporter) and visualize in Grafana. Track the metrics in 9.6 plus per-command latency from `LATENCY`/`SLOWLOG`. Forward `valkey.log` to your central log system and watch for replication, save, and OOM warnings.

### 9.9 Security Checklist

- [ ] `bind` to private interfaces; `protected-mode yes`; firewall the ports.
- [ ] Enforce auth — prefer **ACL users** over a single `requirepass`.
- [ ] Deny `@dangerous`; rename/disable `FLUSHALL`, `CONFIG`, `KEYS`.
- [ ] Enable **TLS** (and mTLS) for client, replication, and cluster traffic.
- [ ] Run Valkey as a **non-root** user with least-privilege filesystem access.
- [ ] Keep up to date (run a maintained 8.x release) and rotate credentials.

### Key Takeaways

- Valkey ships **insecure by default** — you must `bind`, enable `protected-mode`, firewall ports, and require authentication.
- Prefer the **ACL system** (per-user command/key/channel rules, `+@read -@dangerous`) over a single shared `requirepass`.
- **Disable or rename dangerous commands** and enable **TLS** (client, replication, cluster) for untrusted networks.
- Monitor via **`INFO`** sections — alert on hit ratio, `evicted_keys`, memory headroom, fragmentation, and replication lag.
- Use **`SLOWLOG`**, **`LATENCY DOCTOR`**, `CLIENT LIST`, and a metrics exporter for ongoing observability; `MONITOR` only for short debugging.
