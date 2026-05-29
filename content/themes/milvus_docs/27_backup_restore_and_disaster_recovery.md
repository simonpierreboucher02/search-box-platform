# Milvus
## 27. Backup, Restore, and Disaster Recovery

Protecting data against accidental deletion, corruption, or regional failure requires a deliberate **backup and restore** strategy. Milvus provides the official **milvus-backup** tool plus operational practices for disaster recovery.

### The milvus-backup Tool

**milvus-backup** (from zilliztech) backs up and restores Milvus collections. It reads data directly from the source object storage and writes a consistent snapshot, usable via CLI or an API server.

Key capabilities:

- **Collection-level** backup and restore.
- **Cross-storage** backup (e.g., S3 bucket A → S3 bucket B, or S3 → local).
- **RBAC** backup and restore (users, roles, privileges).
- **Segment-merging restore** for faster restores by grouping segments.

### Configuration (backup.yaml)

Point the tool at your Milvus instance and object storage:

```yaml
milvus:
  address: localhost
  port: 19530
  user: root
  password: Milvus

minio:
  storageType: minio        # minio | s3 | gcp | azure
  address: localhost
  port: 9000
  accessKeyID: minioadmin
  secretAccessKey: minioadmin
  bucketName: a-milvus-bucket
  rootPath: files
  backupBucketName: a-backup-bucket
  backupRootPath: backup
```

For AWS S3, set `storageType: s3`, `address: s3.amazonaws.com`, `port: 443`, and your access keys.

### Creating a Backup (CLI)

```bash
# Back up specific collections
./milvus-backup create -n my_backup_2026_05 \
  --collections "articles,products"

# Back up all collections
./milvus-backup create -n full_backup_2026_05

# List existing backups
./milvus-backup list

# Inspect a backup
./milvus-backup get -n my_backup_2026_05
```

### Restoring a Backup

```bash
# Restore into new collections with a suffix (non-destructive)
./milvus-backup restore -n my_backup_2026_05 -s _recovered

# Restore preserving original names (ensure they don't exist)
./milvus-backup restore -n my_backup_2026_05

# Faster restore by merging segments
./milvus-backup restore -n my_backup_2026_05 --merge_segments
```

After restoring, **re-create indexes and load** the collection if needed, then verify counts.

### Running as an API Server

```bash
./milvus-backup server          # exposes REST API on :8080 for orchestration
```

### Disaster Recovery Strategies

| Layer | Strategy |
|-------|----------|
| **Object storage** | Enable bucket versioning + cross-region replication |
| **etcd metadata** | Take regular etcd snapshots (`etcdctl snapshot save`) |
| **Application backups** | Schedule `milvus-backup` to a separate bucket/region |
| **Cross-region** | Use cross-storage backup to a DR region |

```bash
# etcd snapshot for metadata recovery
ETCDCTL_API=3 etcdctl --endpoints=etcd:2379 snapshot save /backup/etcd.db
```

### Recovery Objectives

- **RPO (Recovery Point Objective)**: how much data loss is acceptable → drives backup frequency.
- **RTO (Recovery Time Objective)**: how fast you must recover → drives restore tooling and automation (use `--merge_segments`, pre-provisioned DR cluster).

### Best Practices

- Store backups in a **different bucket and region** from production.
- **Automate** backups on a schedule (cron / the API server) and **test restores** regularly — an untested backup is not a backup.
- Back up **RBAC** alongside data so permissions survive recovery.
- Coordinate Milvus app backups with **etcd** snapshots for full-cluster consistency.

### Key Takeaways

- Use the official milvus-backup tool for collection-level, cross-storage, RBAC-aware backups.
- Configure backup.yaml with Milvus + object storage details; create/list/restore via CLI or API server.
- For full DR, combine app backups with object-storage replication and etcd snapshots in a separate region.
- Define RPO/RTO, automate backups, and regularly test restores.
