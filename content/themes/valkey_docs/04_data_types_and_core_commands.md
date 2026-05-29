# Valkey
## 4. Data Types & Core Commands

Valkey is far more than a string cache. It provides a set of **server-side data structures**, each with purpose-built atomic commands. This chapter covers the core types and the commands you will use daily.

### 4.1 Keys & Expiration

Keys are binary-safe strings. Common key-management commands apply to every type:

```bash
EXISTS user:1                 # 1 if present
TYPE user:1                   # returns: string | hash | list | set | zset | stream
DEL user:1                    # synchronous delete
UNLINK user:1                 # async delete (non-blocking, frees in background)
EXPIRE session:abc 3600       # TTL in seconds
PEXPIRE session:abc 3600000   # TTL in milliseconds
TTL session:abc               # remaining seconds (-1 no expiry, -2 missing)
PERSIST session:abc           # remove expiry
RENAME old new
SCAN 0 MATCH user:* COUNT 100 # cursor-based, production-safe iteration
```

> Use **`SCAN`**, never `KEYS *`, in production — `KEYS` is O(N) and blocks the server.

### 4.2 Strings

The simplest type: a key mapped to a binary-safe value up to 512 MB. Useful for caching, counters, and flags.

```bash
SET page:home "<html>...</html>"
SET counter 0
GET page:home
SETEX token 300 "abc123"          # value with 300s TTL
SET lock:job1 owner NX PX 30000   # set only if absent, 30s TTL (distributed lock)
MSET a 1 b 2 c 3                   # multiple keys atomically
MGET a b c

# Atomic numeric operations
INCR counter                      # -> 1
INCRBY counter 10                 # -> 11
DECR counter
INCRBYFLOAT price 4.99

# Bit operations
SETBIT online:2026-05-29 100 1    # mark user 100 as online
BITCOUNT online:2026-05-29        # population count
```

### 4.3 Hashes

A hash is a map of field→value pairs under one key — ideal for objects.

```bash
HSET user:1 name "Ada" email "ada@example.com" age 36
HGET user:1 email
HMGET user:1 name age
HGETALL user:1
HDEL user:1 age
HEXISTS user:1 email
HINCRBY user:1 login_count 1
HLEN user:1
HSCAN user:1 0 MATCH "e*"
```

Hashes are memory-efficient: small hashes use a compact **listpack** encoding.

### 4.4 Lists

Ordered sequences of strings, implemented as a quicklist. Great for queues, stacks, and timelines.

```bash
LPUSH queue:jobs job1 job2     # push to head
RPUSH queue:jobs job3          # push to tail
LRANGE queue:jobs 0 -1         # all elements
LLEN queue:jobs
LPOP queue:jobs                # pop from head
RPOP queue:jobs 2              # pop 2 from tail
LMOVE src dst LEFT RIGHT       # atomic transfer between lists
BLPOP queue:jobs 5             # blocking pop, 5s timeout (consumer pattern)
LTRIM timeline:1 0 99          # keep only newest 100 items
```

### 4.5 Sets

Unordered collections of unique strings, with set algebra.

```bash
SADD tags:post1 redis valkey database
SMEMBERS tags:post1
SISMEMBER tags:post1 valkey    # 1
SCARD tags:post1               # cardinality
SREM tags:post1 redis
SRANDMEMBER tags:post1 2       # random sample
SPOP tags:post1                # pop random member

# Set algebra
SINTER tags:post1 tags:post2   # intersection
SUNION tags:post1 tags:post2   # union
SDIFF  tags:post1 tags:post2   # difference
SINTERCARD 2 tags:post1 tags:post2  # cardinality of intersection
```

### 4.6 Sorted Sets (ZSets)

Sets where each member has a **floating-point score**, kept ordered by score. The backbone of leaderboards, priority queues, and rate limiters.

```bash
ZADD leaderboard 100 alice 250 bob 175 carol
ZSCORE leaderboard bob              # 250
ZINCRBY leaderboard 50 alice        # bump score
ZRANK leaderboard alice             # ascending rank
ZREVRANK leaderboard alice          # descending rank

# Range queries
ZRANGE leaderboard 0 -1 WITHSCORES          # ascending
ZRANGE leaderboard 0 2 REV WITHSCORES       # top 3
ZRANGEBYSCORE leaderboard 150 300           # by score range
ZRANGEBYLEX names "[a" "[m"                 # lexicographic

ZCARD leaderboard
ZCOUNT leaderboard 100 200
ZPOPMAX leaderboard                 # highest-scored member
ZREMRANGEBYRANK leaderboard 0 0     # drop lowest
```

### 4.7 Streams

An **append-only log** data type for event sourcing and messaging, with consumer groups for at-least-once delivery. A Stream is replicated to replicas and persisted to both AOF and RDB; consumer-group state is propagated too.

```bash
# Append entries (auto ID with *)
XADD events '*' type login user 42
XADD events '*' type purchase user 42 amount 19.99

XLEN events
XRANGE events - +                   # all entries
XREAD COUNT 10 STREAMS events 0     # read from start

# Consumer groups
XGROUP CREATE events workers 0
XREADGROUP GROUP workers worker1 COUNT 5 STREAMS events '>'
XACK events workers 1716000000000-0 # acknowledge processing
XPENDING events workers             # un-acked entries
XAUTOCLAIM events workers worker2 60000 0  # reclaim stalled entries
XTRIM events MAXLEN '~' 10000       # cap stream length
```

### 4.8 Other Specialized Types

```bash
# HyperLogLog — probabilistic cardinality (~0.81% error, ~12KB max)
PFADD visitors:2026-05-29 user1 user2 user3
PFCOUNT visitors:2026-05-29
PFMERGE visitors:week visitors:2026-05-29 visitors:2026-05-28

# Geospatial — built on sorted sets
GEOADD cities 2.3522 48.8566 "Paris" -0.1276 51.5072 "London"
GEODIST cities Paris London km
GEOSEARCH cities FROMMEMBER Paris BYRADIUS 500 km ASC
```

### 4.9 Transactions & Scripting

```bash
# Optimistic transactions
WATCH balance
MULTI
DECRBY balance 100
INCRBY savings 100
EXEC                 # nil if WATCHed key changed

# Server-side Lua (atomic, no other command interleaves)
EVAL "return redis.call('INCR', KEYS[1])" 1 counter
```

### 4.10 Type Selection Cheat Sheet

| Need | Type | Key commands |
|------|------|--------------|
| Cache / counter / flag | String | `SET`, `GET`, `INCR` |
| Object with fields | Hash | `HSET`, `HGETALL` |
| Queue / timeline | List | `LPUSH`, `BLPOP`, `LRANGE` |
| Unique membership / tags | Set | `SADD`, `SINTER` |
| Leaderboard / priority | Sorted Set | `ZADD`, `ZRANGE` |
| Event log / message bus | Stream | `XADD`, `XREADGROUP` |
| Unique visitor counts | HyperLogLog | `PFADD`, `PFCOUNT` |
| Location queries | Geo | `GEOADD`, `GEOSEARCH` |

### Key Takeaways

- Valkey offers **strings, hashes, lists, sets, sorted sets, and streams**, plus HyperLogLog and geospatial structures — pick the type that matches the access pattern.
- Every command is **atomic**; use `MULTI/EXEC` with `WATCH` or **Lua scripts** for multi-step atomicity.
- Prefer **`SCAN`** over `KEYS`, and **`UNLINK`** over `DEL` for large keys.
- **Streams** with consumer groups provide durable, at-least-once messaging that survives restarts and replication.
- Atomic counters (`INCR`/`INCRBY`) and conditional `SET ... NX PX` power rate limiters and distributed locks.
