# QuestDB
## 17. Backup Restore And Snapshots

Reliable backups protect against data loss, corruption, and operator error. QuestDB supports **consistent snapshots** via SQL, filesystem-level backups, and—in Enterprise—object-store WAL retention as a recovery foundation.

### Snapshot Concept

A naive `cp` of a live data directory risks copying files mid-write. QuestDB provides a **snapshot mechanism** that freezes a consistent point-in-time view so the data directory can be safely copied (e.g., via a filesystem/volume snapshot) without stopping ingestion for long.

### Taking A Snapshot (SQL)

```sql
-- Begin a consistent checkpoint
CHECKPOINT CREATE;

-- ... now take a filesystem/disk/EBS snapshot of the data root ...

-- Release the checkpoint so normal compaction resumes
CHECKPOINT RELEASE;
```

`CHECKPOINT CREATE` flushes and freezes metadata so that an underlying volume/filesystem snapshot captures a consistent state. After the external snapshot completes, `CHECKPOINT RELEASE` lets QuestDB resume background housekeeping. (Older versions used `SNAPSHOT PREPARE` / `SNAPSHOT COMPLETE`; the checkpoint form is the current API.)

### Typical Cloud Snapshot Workflow (AWS Example)

```bash
# 1. Freeze
curl -G "http://localhost:9000/exec" --data-urlencode "query=CHECKPOINT CREATE"

# 2. Snapshot the EBS volume holding /var/lib/questdb
aws ec2 create-snapshot --volume-id vol-0abc123 \
  --description "questdb $(date -u +%FT%TZ)"

# 3. Release
curl -G "http://localhost:9000/exec" --data-urlencode "query=CHECKPOINT RELEASE"
```

Because the freeze window is short, ingestion impact is minimal.

### Restoring From A Snapshot

1. Provision a new instance (same major version recommended).
2. Restore the volume/data directory from the snapshot to the new node's data root.
3. Start QuestDB. On startup it detects the snapshot and **replays/recovers** to a consistent state automatically.
4. Verify with `SHOW TABLES;` and row counts.

QuestDB recognizes a restored snapshot via metadata under `snapshot/` and completes recovery on boot.

### Filesystem And Volume-Level Backups

- Use cloud volume snapshots (EBS, Azure Managed Disks, GCP PD) bracketed by `CHECKPOINT CREATE/RELEASE`.
- For on-prem, use LVM/ZFS snapshots or `rsync` of the frozen directory.
- Always back up the **entire data root**, including `conf/` (configuration) and `db/` (data).

### Partition-Level Backup (Selective)

For archival of specific time ranges, detach and copy partitions:

```sql
ALTER TABLE trades DETACH PARTITION WHERE ts < '2026-01-01';
-- copy the detached partition directories to backup storage
```

These can be re-attached later or restored to another table.

### Enterprise: Object-Store WAL As Backup Layer

In Enterprise, WAL segments shipped to the object store (S3/Azure/GCS/NFS) form a continuous recovery log. Combined with periodic snapshots, this enables **point-in-time recovery**: restore a snapshot, then replay WAL from the object store up to the desired transaction. This is the basis of the **cold HA** disaster-recovery flow.

### Backup Strategy Recommendations

| Practice | Why |
|----------|-----|
| Bracket backups with `CHECKPOINT CREATE/RELEASE` | Consistency without long downtime |
| Schedule regular volume snapshots | Bounded recovery point objective (RPO) |
| Retain object-store WAL (Enterprise) | Point-in-time recovery between snapshots |
| Test restores periodically | Validate the backup actually works |
| Back up `conf/` too | Reproduce configuration on restore |
| Keep backups off the primary host/region | Survive host/region failure |

### Verifying Backups

After a test restore, validate integrity:

```sql
SELECT count() FROM trades;
SELECT min(ts), max(ts) FROM trades;
SELECT * FROM table_partitions('trades');
```

### Key Takeaways

- Use **`CHECKPOINT CREATE` / `CHECKPOINT RELEASE`** to freeze a consistent state, then take a **volume/filesystem snapshot** of the data root.
- Restore by replacing the data directory and starting QuestDB, which **auto-recovers** from the snapshot.
- Back up the whole data root including `conf/`; consider **partition detach** for selective archival.
- Enterprise **object-store WAL** plus snapshots enables **point-in-time recovery**.
- Always **test restores** and keep backups off-host/off-region.
