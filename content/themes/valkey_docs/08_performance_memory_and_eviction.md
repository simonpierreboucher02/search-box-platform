# Valkey
## 8. Performance, Memory Management & Eviction

Getting the most out of Valkey means controlling **memory**, choosing the right **eviction policy**, and tuning for **throughput and latency**. This chapter covers all three.

### 8.1 Setting a Memory Limit

If `maxmemory` is unset, Valkey keeps allocating until it can exhaust the host's RAM. **Always set a limit** in production:

```conf
maxmemory 4gb
maxmemory-policy allkeys-lru
```

```bash
valkey-cli CONFIG SET maxmemory 4gb
valkey-cli CONFIG GET maxmemory-policy
```

When replication or AOF is enabled, set `maxmemory` **lower than the host's RAM** to leave headroom for the **replication backlog**, **AOF buffers**, and **client output buffers**. A common starting point is ~70-75% of RAM.

### 8.2 Eviction Policies

When `maxmemory` is reached, the **eviction policy** decides what to drop:

| Policy | Eviction behavior |
|--------|-------------------|
| `noeviction` | Reject writes with an error (default); reads still work |
| `allkeys-lru` | Evict least-recently-used keys among **all** keys |
| `allkeys-lfu` | Evict least-**frequently**-used keys among all keys |
| `allkeys-random` | Evict random keys |
| `volatile-lru` | LRU eviction, **only keys with a TTL** |
| `volatile-lfu` | LFU eviction, only keys with a TTL |
| `volatile-random` | Random eviction among keys with a TTL |
| `volatile-ttl` | Evict keys with the **nearest expiry** first |

Guidance:

- **Pure cache** → `allkeys-lru` or `allkeys-lfu` (LFU resists one-hit scans polluting the cache).
- **Mixed cache + persistent data** → `volatile-*` so only expirable keys are evicted.
- **Data store you must not lose** → `noeviction` (and provision enough memory).

```conf
maxmemory-policy allkeys-lfu
# LFU tuning
lfu-log-factor 10
lfu-decay-time 1
# Eviction sampling accuracy (higher = more accurate, more CPU)
maxmemory-samples 5
```

> Valkey's LRU/LFU are **approximate** — it samples `maxmemory-samples` keys per eviction rather than scanning the whole keyspace, trading exactness for speed.

### 8.3 Key Expiration

Independent of eviction, keys can carry a **TTL** and expire automatically:

```bash
SET session:abc data EX 3600     # expire in 1 hour
TTL session:abc
EXPIRE cart:42 1800
```

Valkey removes expired keys two ways: **lazily** (on access) and **actively** (a background cycle samples and purges expired keys). The active cycle keeps memory from filling with logically-expired-but-not-yet-freed keys.

### 8.4 Memory Optimization

- **Use the right type & encoding.** Small hashes, lists, sets, and zsets use compact **listpack/intset** encodings; keep collections small to benefit.

```conf
hash-max-listpack-entries 128
hash-max-listpack-value 64
list-max-listpack-size 128
set-max-intset-entries 512
set-max-listpack-entries 128
zset-max-listpack-entries 128
```

- **Set TTLs** on cache keys so dead data is reclaimed.
- **Prefer hashes** over many top-level keys for grouped fields (lower per-key overhead).
- **`UNLINK` instead of `DEL`** for large objects to free memory off the main thread.

### 8.5 Inspecting Memory

```bash
valkey-cli INFO memory          # used_memory, used_memory_rss, maxmemory, evicted_keys
valkey-cli MEMORY USAGE user:1  # bytes a specific key consumes
valkey-cli MEMORY DOCTOR        # human-readable diagnosis
valkey-cli MEMORY STATS         # detailed breakdown

# Find large keys without blocking the server
valkey-cli --bigkeys
valkey-cli --memkeys
# Find frequently-accessed keys
valkey-cli --hotkeys
```

Watch `mem_fragmentation_ratio` (RSS / used_memory): persistently high values indicate fragmentation.

### 8.6 Active Defragmentation

Online compaction reclaims fragmented memory without a restart. Valkey 8.1 reduced P100 latency from defrag by up to ~90%:

```conf
activedefrag yes
active-defrag-ignore-bytes 100mb
active-defrag-threshold-lower 10    # start defrag at 10% fragmentation
active-defrag-threshold-upper 100
active-defrag-cycle-min 5           # min CPU % for defrag
active-defrag-cycle-max 75
```

### 8.7 Throughput Tuning

- **I/O threads (8.0+).** Offload socket I/O to scale a single node past ~1M req/s:

```conf
io-threads 4
```

- **Pipelining.** Batch many commands per round trip to amortize network latency:

```bash
valkey-cli -r 1 eval "for i=1,1000 do redis.call('set','k'..i,i) end" 0
```

```python
pipe = client.pipeline(transaction=False)
for i in range(1000):
    pipe.set(f"k{i}", i)
pipe.execute()         # one round trip instead of 1000
```

- **Avoid O(N) commands** on big keys (`KEYS *`, `SMEMBERS` on huge sets, `LRANGE 0 -1`); they block the main thread. Use `SCAN`/`HSCAN`/`SSCAN`/`ZSCAN` and ranged access.
- **Reuse connections / connection pools** rather than reconnecting per request.

### 8.8 Benchmarking & Latency

```bash
# Throughput per command type
valkey-benchmark -h 127.0.0.1 -p 6379 -t get,set -n 1000000 -c 100 -P 16 -q

# Latency baseline (intrinsic, no commands)
valkey-cli --intrinsic-latency 30

# Live latency and spike attribution
valkey-cli --latency
valkey-cli LATENCY LATEST
valkey-cli LATENCY RESET

# Find slow commands
valkey-cli CONFIG SET slowlog-log-slower-than 10000   # microseconds
valkey-cli SLOWLOG GET 10
```

### 8.9 Client Output Buffer Limits

Slow consumers (especially pub/sub and replicas) can balloon memory. Cap them:

```conf
client-output-buffer-limit normal 0 0 0
client-output-buffer-limit replica 256mb 64mb 60
client-output-buffer-limit pubsub 32mb 8mb 60

# Protect against runaway client memory (5% of maxmemory is a good start)
maxmemory-clients 5%
```

### Key Takeaways

- **Always set `maxmemory`** (leave headroom for buffers when replicating/persisting) and an appropriate **`maxmemory-policy`**.
- Choose eviction by workload: **`allkeys-lru`/`allkeys-lfu`** for caches, **`volatile-*`** for mixed data, **`noeviction`** for must-keep data.
- Eviction and TTL expiry are **approximate/sampled** — tune `maxmemory-samples` and listpack thresholds for memory efficiency.
- Use **I/O threads**, **pipelining**, connection pools, and **avoid O(N) commands** to maximize throughput.
- Diagnose with `INFO memory`, `MEMORY DOCTOR`, `--bigkeys`, `--hotkeys`, `SLOWLOG`, and `--latency`.
- Enable **active defragmentation** and cap **client output buffers** / `maxmemory-clients` to keep memory predictable.
