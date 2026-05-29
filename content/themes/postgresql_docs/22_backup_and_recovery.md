# PostgreSQL
## Backup and Recovery

Ensuring data durability requires a comprehensive backup and recovery strategy [1]. PostgreSQL supports two primary backup methodologies: **Logical Backups** (for schema and selective data migrations) and **Physical Backups** (for disaster recovery and Point-in-Time Recovery) [1].

### Logical Backups (`pg_dump` and `pg_dumpall`)

Logical backups extract database schemas and table data into SQL script files or custom archive formats [1].

```bash
# Backup a single database to a custom compressed directory format
pg_dump -Fd -j 4 -f /backups/enterprise_db_custom enterprise_db

# Restore the backup using pg_restore
pg_restore -d enterprise_db -j 4 /backups/enterprise_db_custom
```
* **`-Fd`:** Custom directory format, which is highly recommended for large databases because it supports multi-threaded parallel dumping (`-j`) and selective table restoration [1].
* **`-j 4`:** Uses 4 parallel worker threads to accelerate the backup or restore process.
* **Limitations:** Logical backups are slow to generate and restore for large multi-terabyte databases [1]. They do not support Point-in-Time Recovery [1].

### Physical Backups (`pg_basebackup`)

Physical backups create a byte-for-byte binary copy of the database cluster's data files [1] [2].

```bash
# Take a hot physical base backup of the cluster
pg_basebackup -h 10.0.0.5 -D /var/lib/postgresql/18/main_backup -Fp -Xs -P -R
```
* **`-Fp`:** Plain format, copying files directly to the target directory [2].
* **`-Xs`:** Streams WAL files concurrently during the backup process, ensuring the backup is self-consistent and ready to start [2].
* **`-R`:** Automatically generates the required replication configurations (e.g., `standby.signal` and connection settings) to configure the backup as a streaming standby.

### Write-Ahead Log (WAL) Archiving

For production databases, physical backups must be combined with **Continuous WAL Archiving** [1]. This involves copying completed 16MB WAL segment files to a secure, remote storage location (e.g., S3) [1].

In `postgresql.conf`:
```ini
archive_mode = on
archive_command = 'test ! -f /mnt/backup_share/%f && cp %p /mnt/backup_share/%f'
```
* **`%p`:** Path to the physical WAL file on the local disk [1].
* **`%f`:** Name of the WAL segment file [1].

### Point-in-Time Recovery (PITR)

**Point-in-Time Recovery (PITR)** allows administrators to restore a database cluster to its exact state at any specific microsecond in the past (e.g., restoring to 1 second before a catastrophic `DROP TABLE` command was executed) [1].

```
       Base Backup Taken
             |
             v
+-----------------------+      Replay WAL Archive Logs      Target Time (PITR)
|   Restore Base Backup | ================================> | (Stop Replay)
+-----------------------+                                   |
                                                            v
                                                   Database Consistent
```

#### How to Execute PITR:
1. **Restore:** Stop the PostgreSQL server and restore the physical base backup to the data directory [1].
2. **Signal:** Create an empty file named **`recovery.signal`** in the data directory [1]. This signals to PostgreSQL that it must start in recovery mode rather than normal production mode.
3. **Configure:** Edit `postgresql.conf` to specify the recovery target and archive restore command [1]:
   ```ini
   restore_command = 'cp /mnt/backup_share/%f %p'
   recovery_target_time = '2026-05-29 14:30:00 EST'
   recovery_target_action = 'promote' # Promote to primary once target is reached
   ```
4. **Start:** Start the PostgreSQL server. The engine will read the base backup, fetch the required WAL files from the archive using `restore_command`, and replay the physical changes sequentially until it reaches the exact microsecond specified in `recovery_target_time` [1].

---

### References

* [1] [How to Set Up PostgreSQL Backup and Restore Strategies - OneUptime](https://oneuptime.com/blog/post/2026-02-20-postgresql-backup-restore/view)
* [2] [Backup and Recovery using PITR - PostgreSQL wiki](https://wiki.postgresql.org/images/c/ce/PGCONF-PITR_Mark_Jones_2015-10-28.pdf)
