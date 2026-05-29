# Valkey
## 1. Introduction & Fundamentals

**Valkey** is an open-source, high-performance, in-memory **key-value data store** maintained under the stewardship of the **Linux Foundation**. It is a community-driven fork of **Redis** created in March 2024, and it remains a drop-in replacement for Redis OSS 7.2.x in the vast majority of deployments.

### 1.1 What Is Valkey?

Valkey is a **flexible distributed key-value database** optimized for caching, session storage, message queuing, leaderboards, rate limiting, and other real-time workloads. It keeps the entire dataset in **RAM** for microsecond-latency access while offering optional **durability** through snapshotting (RDB) and an append-only log (AOF).

Core characteristics:

- **In-memory first** — data lives in RAM; disk is used only for persistence and replication.
- **Single logical keyspace** per database, with up to 16 numbered logical databases by default in standalone mode.
- **Rich data structures** — strings, hashes, lists, sets, sorted sets, streams, bitmaps, HyperLogLog, and geospatial indexes.
- **Atomic operations** — every command executes atomically; multi-command atomicity is available via transactions and scripting.
- **Pluggable durability** — choose no persistence, snapshots, append-only log, or both.

### 1.2 The Fork: Origin & History

Valkey exists because of a **licensing change at Redis Inc.**

| Date | Event |
|------|-------|
| **2024-03-20** | Redis Inc. announced Redis would move from the permissive **BSD 3-Clause** license to a dual **RSALv2 / SSPLv1** source-available model starting with Redis 7.4. |
| **2024-03-28** | Former maintainers and major contributors began organizing a fork. |
| **2024-04-01** | The **Linux Foundation** announced **Valkey**, forked from the last BSD-licensed Redis release, **Redis 7.2.4**. |
| **2024-09** | **Valkey 8.0** released — introduced asynchronous multi-threaded I/O. |
| **2025-03/04** | **Valkey 8.1** reached general availability — memory and TLS improvements. |

Valkey is backed by industry participants including **AWS**, **Google Cloud**, **Oracle**, **Ericsson**, and **Snap Inc.** Because it lives under Linux Foundation governance, **no single vendor can unilaterally relicense it** — decision-making is distributed across contributing organizations.

### 1.3 Licensing

Valkey is released under the **BSD 3-Clause License**, the same permissive license Redis used through 7.2.4. This permits commercial use, modification, and redistribution with minimal obligations, in contrast to Redis's later **SSPLv1/RSALv2** source-available terms.

### 1.4 Redis Compatibility

Valkey forked from Redis 7.2.4, so it preserves:

- The **RESP2** and **RESP3** wire protocols.
- The full **command set** and command semantics of Redis 7.2.
- **RDB and AOF file formats** — existing Redis dump files load directly.
- **Replication protocol** — a Valkey replica can replicate from a Redis 7.2 primary in most cases.
- **Client library compatibility** — existing Redis clients (`redis-py`, `Jedis`, `go-redis`, `ioredis`, etc.) work against Valkey unchanged.

Migration is typically as simple as pointing existing clients at a Valkey endpoint or restoring an RDB snapshot:

```bash
# Stop Redis, copy its dump file, start Valkey against it
cp /var/lib/redis/dump.rdb /var/lib/valkey/dump.rdb
valkey-server /etc/valkey/valkey.conf
```

### 1.5 Tooling & Naming

Binaries and tools are renamed from `redis-*` to `valkey-*`, with **compatibility symlinks** provided so legacy automation keeps working:

| Valkey binary | Purpose | Redis equivalent |
|---------------|---------|------------------|
| `valkey-server` | The server daemon | `redis-server` |
| `valkey-cli` | Interactive/script CLI client | `redis-cli` |
| `valkey-benchmark` | Throughput/latency benchmarking | `redis-benchmark` |
| `valkey-check-rdb` | Validate/repair RDB files | `redis-check-rdb` |
| `valkey-check-aof` | Validate/repair AOF files | `redis-check-aof` |
| `valkey-sentinel` | High-availability monitor | `redis-sentinel` |

### 1.6 First Contact

```bash
# Start a server with defaults on port 6379
valkey-server

# In another terminal, connect with the CLI
valkey-cli
127.0.0.1:6379> PING
PONG
127.0.0.1:6379> SET greeting "hello valkey"
OK
127.0.0.1:6379> GET greeting
"hello valkey"
127.0.0.1:6379> INFO server
# server section with valkey_version, redis_version (compat), os, etc.
```

The `INFO server` output reports both a `valkey_version` field and a `redis_version` compatibility field — the latter exists so version-sniffing client libraries continue to function.

### 1.7 When to Use Valkey

| Use case | Why Valkey fits |
|----------|-----------------|
| **Cache** | Sub-millisecond reads, TTL expiry, LRU/LFU eviction |
| **Session store** | Fast key access, atomic updates, expiry |
| **Rate limiting** | Atomic `INCR` + `EXPIRE` |
| **Leaderboards** | Sorted sets with `ZADD`/`ZRANGE` |
| **Queues / streams** | Lists and Streams with consumer groups |
| **Pub/Sub & messaging** | Channel-based and stream-based delivery |
| **Distributed locks** | Atomic `SET key val NX PX` |

### Key Takeaways

- Valkey is a **BSD-3-Clause**, Linux-Foundation-governed **fork of Redis 7.2.4**, created in April 2024 in response to Redis's move to a source-available license.
- It is a **drop-in replacement** for Redis OSS 7.2: same protocol, commands, file formats, and client libraries.
- It is an **in-memory key-value store** with rich data structures and optional durability via RDB and AOF.
- Binaries are renamed `valkey-*` with backward-compatible behavior; existing Redis clients and dump files work unchanged.
- Multi-vendor governance means the project **cannot be unilaterally relicensed** by any single company.
