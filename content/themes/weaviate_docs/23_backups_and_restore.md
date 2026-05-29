# Weaviate
## 23. Backups and Restore

**Backups** protect against data loss and enable migration between environments. Weaviate's backup system can snapshot **all collections or a selected subset**, store them in cloud object storage, and **restore without downtime** to the same or a different cluster — all while the database keeps serving traffic.

### Backup Modules

Backups are handled by pluggable modules enabled via `ENABLE_MODULES`:

| Module | Destination |
|--------|-------------|
| `backup-s3` | AWS S3 (or S3-compatible: MinIO, etc.) |
| `backup-gcs` | Google Cloud Storage |
| `backup-azure` | Azure Blob Storage |
| `backup-filesystem` | Local/mounted filesystem |

```yaml
# docker-compose excerpt for S3 backups
environment:
  ENABLE_MODULES: 'backup-s3'
  BACKUP_S3_BUCKET: 'weaviate-backups'
  BACKUP_S3_ENDPOINT: 's3.amazonaws.com'
  AWS_ACCESS_KEY_ID: '${AWS_ACCESS_KEY_ID}'
  AWS_SECRET_ACCESS_KEY: '${AWS_SECRET_ACCESS_KEY}'
```

### Creating a Backup

```python
import weaviate
from weaviate.classes.backup import BackupStorage

client = weaviate.connect_to_local()

result = client.backup.create(
    backup_id="backup-2026-05-29",
    backend=BackupStorage.S3,
    include_collections=["Article", "Author"],   # omit to back up all
    wait_for_completion=True,
)
print(result.status)   # SUCCESS / FAILED
client.close()
```

### Restoring a Backup

Restore into a cluster that does **not** already contain the included collections (or use overwrite options where supported).

```python
result = client.backup.restore(
    backup_id="backup-2026-05-29",
    backend=BackupStorage.S3,
    include_collections=["Article"],
    wait_for_completion=True,
)
print(result.status)
```

### Checking Status Asynchronously

```python
status = client.backup.get_create_status(
    backup_id="backup-2026-05-29",
    backend=BackupStorage.S3,
)
print(status.status)   # STARTED / TRANSFERRING / SUCCESS / FAILED
```

### REST API

```bash
# Create
curl -X POST http://localhost:8080/v1/backups/s3 \
  -H "Content-Type: application/json" \
  -d '{"id": "backup-2026-05-29", "include": ["Article"]}'

# Restore
curl -X POST http://localhost:8080/v1/backups/s3/backup-2026-05-29/restore \
  -H "Content-Type: application/json" \
  -d '{"include": ["Article"]}'

# Status
curl http://localhost:8080/v1/backups/s3/backup-2026-05-29
```

### Backup Characteristics (2026)

- **Non-blocking**: backups run while the cluster serves reads and writes.
- **Includes multi-tenancy**: inactive tenants are captured; backups avoid halting compactions.
- **Incremental backups** reduce time and storage by only transferring changed data.
- **zstd compression** produces faster, smaller backups.
- **Selective**: choose which collections to include or exclude.

### Cross-Cluster Migration

Because backups are self-describing in object storage, you can:

1. Create a backup from cluster A.
2. Point cluster B at the same bucket and `restore`.

This is the standard path for **environment promotion** (staging → production) and **version upgrades** that require a clean cluster.

### Backup Best Practices

- **Schedule regular backups** (e.g., a cron job calling the API) and verify them.
- **Test restores** periodically — an untested backup is not a backup.
- Use **incremental backups** to lower cost and runtime on large datasets.
- Store backups in a **separate account/region** for disaster recovery.
- Combine backups with **replication**: replication handles node failure; backups handle accidental deletion, corruption, and migration.
- Secure the backup bucket with least-privilege IAM and encryption at rest.

### Key Takeaways

- Backups use pluggable modules (S3, GCS, Azure, filesystem).
- `client.backup.create` / `restore` snapshot all or selected collections.
- Backups are non-blocking, include inactive tenants, and support incremental + zstd.
- Use backups for disaster recovery and cross-cluster migration; always test restores.

### References

- Backups: https://docs.weaviate.io/deploy/configuration/backups
- Backup API: https://docs.weaviate.io/weaviate/api/rest
