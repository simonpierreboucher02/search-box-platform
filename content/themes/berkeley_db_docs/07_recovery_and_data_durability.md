# Berkeley DB
## 7. Recovery and Data Durability

Durability is only meaningful if the database can return to a **consistent state after a crash**. This chapter covers Berkeley DB's **recovery** mechanisms, **checkpoints**, **log management and archival**, **backups**, and the operational procedures that keep data safe.

### How Recovery Works

Berkeley DB recovery is built on **write-ahead logging (WAL)** and **checkpoints**. After a failure, recovery:

1. Finds the **last checkpoint** recorded in the log.
2. **Rolls forward (redo)** all committed changes logged after that checkpoint, reapplying them to the database files.
3. **Rolls back (undo)** any changes belonging to transactions that did **not** commit before the crash.

The result is a database reflecting exactly the set of **committed** transactions — atomicity and durability preserved.

### Normal vs. Catastrophic Recovery

| Type | Flag / command | When to use |
|------|----------------|-------------|
| **Normal recovery** | `DB_RECOVER` / `db_recover` | After an application or system crash; replays from the last checkpoint using existing log + data files. |
| **Catastrophic recovery** | `DB_RECOVER_FATAL` / `db_recover -c` | When data files are restored from backup; replays the **entire** available log to bring restored files current. |

### Running Recovery in Code

The standard pattern is to run recovery **at startup** on the first (or only) process to open the environment:

```c
DB_ENV *env;
db_env_create(&env, 0);
env->open(env, "/var/lib/app/env",
          DB_CREATE | DB_INIT_MPOOL | DB_INIT_LOCK |
          DB_INIT_LOG | DB_INIT_TXN |
          DB_RECOVER,            /* normal recovery on open */
          0664);
```

Only **one** process should run recovery, and it must be the only one attached to the environment at that moment. If any API call returns **`DB_RUNRECOVERY`**, the environment is corrupt in memory and **must** be closed and recovered before reuse.

### Running Recovery with the Utility

```bash
# Normal recovery on an environment home.
db_recover -h /var/lib/app/env -v

# Catastrophic recovery after restoring data files from backup.
db_recover -h /var/lib/app/env -c -v
```

### Checkpoints

A **checkpoint** flushes all dirty pages from the memory pool to the data files and writes a checkpoint record to the log. Checkpoints bound recovery time (recovery only replays log after the last checkpoint) and allow old log files to be archived/removed.

```c
/* Checkpoint if 1 MB of log has been written or 5 minutes elapsed. */
env->txn_checkpoint(env, 1024 /* kbytes */, 5 /* minutes */, 0);
```

Checkpoints are **expensive** (they force I/O), so their frequency is a key tuning parameter — too frequent hurts throughput, too rare lengthens recovery and grows the log. Run them from a dedicated thread or the utility:

```bash
# Checkpoint every 60s or when 1 MB of log accumulates.
db_checkpoint -h /var/lib/app/env -p 1 -k 1024
```

### Log File Management and Archival

Log files (`log.0000000001`, …) accumulate as transactions run. After a checkpoint, logs older than the checkpoint are no longer needed for **normal** recovery (but ARE needed for catastrophic recovery, so archive them before deleting).

```bash
# List log files no longer needed for normal recovery.
db_archive -h /var/lib/app/env

# List ALL database files (for backup planning).
db_archive -h /var/lib/app/env -s

# Print absolute paths.
db_archive -h /var/lib/app/env -a
```

In code, `DB_ENV->log_archive` returns the same lists. **Automatic removal** can be enabled, but be cautious — removed logs are unavailable for catastrophic recovery:

```c
env->log_set_config(env, DB_LOG_AUTO_REMOVE, 1);   /* remove unneeded logs */
```

### Backup Strategies

A correct Berkeley DB backup must capture a **consistent** set of data and log files.

#### Offline (cold) backup
1. Cleanly shut down all processes using the environment.
2. Run a checkpoint, then copy all `*.db` data files **and** all `log.*` files.

#### Hot (online) backup
Use the **`db_hotbackup`** utility, which performs a checkpoint, copies data files, then copies the logs — producing a consistent snapshot **while the application keeps running**:

```bash
# Create a hot backup into /backup/app.
db_hotbackup -h /var/lib/app/env -b /backup/app -v

# Incremental update of a previous hot backup (copy only new logs).
db_hotbackup -h /var/lib/app/env -b /backup/app -u -v
```

#### Restore procedure
1. Copy the backed-up data files and log files into a fresh environment home.
2. Run **catastrophic recovery** to replay the logs and bring the data current:

```bash
db_recover -h /restore/env -c -v
```

### Verifying Integrity

After recovery or before trusting a backup, verify databases:

```bash
db_verify /var/lib/app/env/accounts.db
db_dump -p accounts.db > /tmp/dump.txt   # salvageable text export
db_dump -r accounts.db                   # aggressive salvage of a damaged DB
```

`db_dump -r` / `-R` perform **salvage** dumps, recovering as much data as possible from a corrupted database.

### Tuning Durability vs. Recovery Time

| Goal | Levers |
|------|--------|
| **Faster commits** (less durable) | `DB_TXN_NOSYNC`, `DB_TXN_WRITE_NOSYNC`. |
| **Shorter recovery** | More frequent checkpoints; larger log buffer. |
| **Smaller log footprint** | Frequent checkpoints + log archival/auto-remove. |
| **Maximum safety** | Default sync commit + archive every log before deletion. |

### Operational Checklist

- Run **recovery at startup** (single process) and handle **`DB_RUNRECOVERY`** by recovering.
- Run **checkpoints** regularly (thread or `db_checkpoint`).
- **Archive logs** (`db_archive`) before removing them; keep them if catastrophic recovery is possible.
- Take **hot backups** (`db_hotbackup`) on a schedule; test the **restore + catastrophic recovery** path.
- Periodically **verify** databases (`db_verify`).

### Key Takeaways

- Recovery uses **WAL + checkpoints** to **redo committed** and **undo uncommitted** transactions, restoring consistency after a crash.
- Use **normal recovery** (`db_recover`) after a crash and **catastrophic recovery** (`db_recover -c`) after restoring from backup.
- **Checkpoints** bound recovery time and free old logs but cost I/O — tune their frequency.
- Back up **data files and log files together**; **`db_hotbackup`** makes consistent online backups, and **`db_archive`** identifies removable logs.
- Treat **`DB_RUNRECOVERY`** as fatal-in-memory: close and recover; verify with **`db_verify`** and salvage with **`db_dump -r`** when needed.
