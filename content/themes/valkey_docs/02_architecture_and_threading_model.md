# Valkey
## 2. Architecture & Threading Model

Valkey's architecture combines a **single-threaded command execution core** with an **asynchronous multi-threaded I/O layer** (introduced in 8.0). Understanding this hybrid model is essential for capacity planning and tuning.

### 2.1 The Event Loop

At its heart Valkey runs an **event-driven, non-blocking event loop** built on the `ae` event library (epoll on Linux, kqueue on BSD/macOS). The **main thread**:

1. Polls registered file descriptors for readability/writability.
2. Reads incoming bytes and parses RESP commands.
3. **Executes commands one at a time, serially** — this is why every individual command is atomic.
4. Writes responses back to client sockets.
5. Fires time events (expiry sampling, `serverCron` housekeeping).

Because command execution is serial, there are **no data races inside the keyspace** and no locks on the hot path — a major reason for Valkey's low and predictable latency.

### 2.2 Single-Threaded Command Execution

The **command dispatch and keyspace mutation always happen on the main thread**, even in multi-threaded builds. Consequences:

- Commands are atomic with respect to one another; you never see a half-applied `HSET` or `ZADD`.
- A single **slow command** (e.g., `KEYS *`, large `SMEMBERS`, an expensive Lua script) blocks all other clients. Avoid O(N) commands on large keys in production.
- Throughput of a single instance is ultimately bounded by one CPU core's command-processing rate — which is why **clustering** is used to scale writes horizontally.

### 2.3 Multi-Threaded I/O (Valkey 8.0+)

Valkey 8.0 introduced a redesigned **asynchronous I/O threading** model. Rather than the main thread doing all socket reads/writes, a pool of **I/O threads** runs concurrently with the main thread to offload:

- **Reading and parsing** incoming commands from sockets.
- **Writing responses** back to clients.
- **Polling** for I/O readiness events.
- **TLS negotiation** (added in 8.1).

The command execution itself remains on the main thread, preserving atomicity. This design lifted single-node throughput dramatically:

| Metric (AWS r7g, vs Valkey 7.2) | Improvement |
|---------------------------------|-------------|
| Throughput | ~360K → ~1.19M requests/sec (~230%) |
| Average latency | 1.792 ms → 0.542 ms (~70% lower) |
| TLS connection accept rate (8.1) | ~+300% |
| GET throughput with TLS (8.1) | ~+22% |

Enable I/O threads in `valkey.conf`:

```conf
# Number of I/O threads (1 = disabled / main-thread only).
# Set to number of physical cores you want to dedicate to I/O.
io-threads 4
```

```bash
valkey-cli CONFIG GET io-threads
valkey-cli CONFIG SET io-threads 4   # some changes require restart
```

> Rule of thumb: start with `io-threads` ~= number of available cores minus one or two; benchmark with `valkey-benchmark` before committing.

### 2.4 Background Threads & Child Processes

Beyond I/O threads, Valkey offloads several long-running tasks so they don't block the event loop:

- **BIO (Background I/O) threads** handle `close(2)` of large files, `fsync` for AOF, and lazy freeing of large objects (`UNLINK`, `lazyfree-*`).
- **Forked child processes** perform:
  - **RDB snapshotting** (`BGSAVE`) — the child writes the dump while the parent keeps serving.
  - **AOF rewrite** (`BGREWRITEAOF`).
  - The fork relies on **copy-on-write** memory so the parent's writes don't corrupt the child's view.

```bash
valkey-cli BGSAVE          # fork child, snapshot in background
valkey-cli INFO persistence  # rdb_bgsave_in_progress, aof_rewrite_in_progress
```

### 2.5 Memory Architecture

Valkey uses **jemalloc** as its default allocator on Linux (chosen for low fragmentation). Key concepts:

- **`used_memory`** — bytes allocated by the dataset and overhead.
- **`used_memory_rss`** — resident set size as seen by the OS.
- **`mem_fragmentation_ratio`** = RSS / used_memory; values well above 1 indicate fragmentation.
- **Active defragmentation** compacts memory online; 8.1 reduced P100 latency from defrag by up to ~90%.

```conf
activedefrag yes
active-defrag-ignore-bytes 100mb
active-defrag-threshold-lower 10
```

### 2.6 Client Connections

Each client connection consumes a file descriptor and buffers. The main loop multiplexes thousands of connections via the event loop.

```conf
maxclients 10000
# Per-client output buffer limits (class hard soft seconds)
client-output-buffer-limit normal 0 0 0
client-output-buffer-limit replica 256mb 64mb 60
client-output-buffer-limit pubsub 32mb 8mb 60
```

### 2.7 Deployment Topologies

| Topology | Threads/Processes | Purpose |
|----------|-------------------|---------|
| **Standalone** | 1 server process + I/O threads | Cache, dev, single-node |
| **Primary–Replica** | Multiple servers | Read scaling, redundancy |
| **Sentinel** | Servers + sentinel processes | Automatic failover for non-clustered HA |
| **Cluster** | Many primaries + replicas | Horizontal sharding of the keyspace |

### Key Takeaways

- Valkey **executes all commands serially on a single main thread**, guaranteeing per-command atomicity and avoiding locks.
- **Multi-threaded I/O (8.0+)** offloads socket read/parse/write and (in 8.1) TLS handshakes, pushing single-node throughput past **1M requests/sec**.
- Enable with **`io-threads N`**; command logic still runs on the main thread.
- **Avoid O(N) commands on large keys** — one slow command blocks everyone.
- Heavy tasks (RDB snapshot, AOF rewrite, large frees) are offloaded to **forked children and BIO threads** using copy-on-write.
- **jemalloc** plus **active defragmentation** keep memory fragmentation in check.
