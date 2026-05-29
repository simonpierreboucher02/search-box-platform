# Berkeley DB
## 10. Production Best Practices

This final chapter consolidates operational guidance for running Berkeley DB reliably in production: **cache sizing**, **lock and log tuning**, **concurrency patterns**, **checkpoint/backup discipline**, **monitoring**, **security/encryption**, **deployment**, and a pre-flight checklist.

### 1. Size the Cache Deliberately

The Berkeley DB cache defaults to a **small size**; almost every performance-sensitive application must set it explicitly. The goal is a cache large enough to hold the **working set** so the hit rate approaches 100%.

```c
/* gbytes, bytes, ncache (number of cache regions) */
env->set_cachesize(env, 1 /*GB*/, 0, 1);
```

Or via `DB_CONFIG`:

```text
set_cachesize 1 0 1
```

Measure effectiveness with `db_stat`:

```bash
db_stat -h /var/lib/app/env -m | grep -i 'requested\|not found\|hit'
```

Increase the cache until the **hit rate levels off**. For **Btree**, the cache must at minimum hold one root page + internal pages (per tree depth) + a leaf page for a single access. With **MVCC** enabled, allow extra headroom — multiple page versions multiply cache demand.

### 2. Tune Locks Before You Run Out

Lock tables are **fixed-size** at environment creation. Running out yields **`DB_LOCK_NOTGRANTED`** errors. Size them for your peak concurrency:

```text
# DB_CONFIG
set_lk_max_locks    50000
set_lk_max_lockers  10000
set_lk_max_objects  50000
```

Monitor utilization:

```bash
db_stat -h /var/lib/app/env -c   # locking subsystem stats
```

### 3. Handle Deadlocks Everywhere

Every transaction that can contend MUST be wrapped in a **retry-on-`DB_LOCK_DEADLOCK`** loop (see file 06). Run a deadlock detector continuously:

```c
env->set_lk_detect(env, DB_LOCK_DEFAULT);   /* detect on every conflict */
```

or as a background utility:

```bash
db_deadlock -h /var/lib/app/env -a d -t 0.5
```

### 4. Tune the Log

```text
# DB_CONFIG
set_lg_bsize  4194304     # 4 MB in-memory log buffer (more = higher throughput)
set_lg_max    33554432    # 32 MB per log file
set_lg_dir    /fastdisk/logs   # put logs on a separate, fast device
```

Placing the **log on a separate physical device** from data files reduces head contention and improves commit latency. A larger **log buffer** raises throughput for write-heavy workloads.

### 5. Choose a Durability Posture

| Need | Setting |
|------|---------|
| Maximum safety (default) | Synchronous log flush on commit. |
| Higher throughput, survive process crash | `DB_TXN_WRITE_NOSYNC`. |
| Highest throughput, may lose recent commits | `DB_TXN_NOSYNC`. |

Document the chosen posture; it determines how many recently committed transactions you can lose on a crash.

### 6. Checkpoint and Archive on a Schedule

- Run **checkpoints** (thread or `db_checkpoint`) to bound recovery time and free logs.
- Run **`db_archive`** to identify and remove (or archive) logs no longer needed — but **keep logs needed for catastrophic recovery** if you rely on backups.

```bash
db_checkpoint -h /var/lib/app/env -p 5 -k 4096   # every 5 min or 4 MB log
db_archive   -h /var/lib/app/env -d              # remove safe-to-delete logs
```

### 7. Backup and Test Restore

- Use **`db_hotbackup`** for online, consistent backups; schedule full + incremental.
- **Regularly rehearse restore + catastrophic recovery** (`db_recover -c`). An untested backup is not a backup.

```bash
db_hotbackup -h /var/lib/app/env -b /backup/$(date +%F) -v
```

### 8. Concurrency and Handle-Sharing Patterns

- Open the environment with **`DB_THREAD`** for multi-threaded access; share one `DB_ENV` and `DB` handle across threads, give each thread its **own transactions and cursors**.
- **Close every cursor** promptly — open cursors hold locks and pin pages.
- For pure read scaling, consider **read-committed** or **MVCC snapshot** transactions so readers don't block writers.
- Prefer the **Queue** access method (record-level locking) for high-concurrency FIFO workloads.

### 9. Run Recovery Correctly on Startup

- Exactly **one** process runs recovery (`DB_RECOVER`) before others attach.
- Treat **`DB_RUNRECOVERY`** as fatal: close all handles, run recovery, reopen.
- Consider a **watchdog / supervisor** that detects crashes and triggers recovery before restart.

### 10. Security and Encryption

Berkeley DB supports **AES encryption** of data and logs (built unless `--with-cryptography=no`):

```c
env->set_encrypt(env, "my-secret-passphrase", DB_ENCRYPT_AES);
/* Each database must be opened/created with DB_ENCRYPT. */
dbp->set_flags(dbp, DB_ENCRYPT);
```

Additional measures:
- Restrict environment-home **filesystem permissions** (e.g., `0700`).
- Protect **shared memory regions** (`DB_PRIVATE` avoids on-disk regions for single-process apps).
- Secure **replication transport** at the network layer (VPN/TLS tunnel) — the Base API allows custom encrypted transports.

### 11. Monitoring in Production

```bash
db_stat -h ENV -m   # memory pool / cache hit rate
db_stat -h ENV -c   # locking: lock/lockers/objects utilization
db_stat -h ENV -l   # logging: log size, flushes
db_stat -h ENV -t   # transactions: active, committed, aborted
db_stat -h ENV -r   # replication: role, LSNs, lag
db_stat -h ENV -e   # environment summary
```

Alert on: rising cache misses, lock-table saturation, replication lag, growing log directory, frequent deadlocks.

### 12. Version and License Hygiene

- Pin a specific version (**18.1.40** current); test upgrades and run **`db_upgrade`** when the file format changes between major versions.
- Confirm your distribution complies with the **AGPLv3** (since 6.0.21) or obtain a **commercial license**; many deployments deliberately stay on **5.3.x** (Sleepycat license).

### Production Pre-Flight Checklist

- [ ] Cache sized to working set; hit rate verified with `db_stat -m`.
- [ ] Lock tables sized for peak concurrency; monitored.
- [ ] All transactions retry on `DB_LOCK_DEADLOCK`; deadlock detector running.
- [ ] Log buffer/size tuned; logs on a fast, separate device.
- [ ] Durability posture chosen and documented.
- [ ] Checkpoints + log archival scheduled.
- [ ] Hot backups scheduled; **restore tested**.
- [ ] Recovery runs on startup; `DB_RUNRECOVERY` handled.
- [ ] Encryption + filesystem permissions configured.
- [ ] Monitoring/alerting on cache, locks, log, txn, replication.
- [ ] Version pinned; license obligations confirmed.

### Key Takeaways

- **Cache sizing is the #1 tuning lever** — set it explicitly and verify the hit rate with `db_stat -m`.
- **Pre-size lock and log resources**, place logs on a fast separate device, and always **retry on deadlock** with a detector running.
- Operate a disciplined **checkpoint → archive → hot-backup → tested-restore** cycle, and run **recovery** correctly at startup.
- Use **`DB_THREAD`**, per-thread cursors/transactions, and **MVCC/read-committed** for read scaling; **close cursors** promptly.
- Configure **encryption** and tight permissions; **monitor** all subsystems via `db_stat`; and keep **version and AGPL license** obligations in order.
