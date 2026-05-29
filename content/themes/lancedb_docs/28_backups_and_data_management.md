# LanceDB
## 28. Backups and Data Management

Because LanceDB stores everything as **immutable, versioned files** on a filesystem or object store, backup and data management are simpler than with a running database server — but they still require deliberate practices. This topic covers backups, retention, disaster recovery, data export/import, and lifecycle management.

### Backups Are File Copies

A LanceDB database is a directory (or object-store prefix) of Lance datasets. A backup is therefore a **consistent copy of those files**. Thanks to immutability and versioning, copying a dataset captures a coherent snapshot.

```bash
# Local backup
rsync -a --delete /var/lib/lancedb/ /backups/lancedb-$(date +%F)/

# S3 -> S3 backup (cross-bucket or cross-region)
aws s3 sync s3://prod-bucket/lancedb s3://backup-bucket/lancedb-$(date +%F)

# S3 -> local backup
aws s3 sync s3://prod-bucket/lancedb ./backups/lancedb
```

### Version-Aware Backups

Because each table keeps a version history, you can also rely on **time travel** as a logical "backup" within retention: any prior version is restorable without an external copy (Topic 17).

```python
import lancedb
db = lancedb.connect("s3://prod-bucket/lancedb")
table = db.open_table("docs")

# Roll back a bad write
table.checkout(previous_good_version)
table.restore()
```

> Caveat: time travel only protects you until **cleanup** removes old versions. For long-term protection, keep **external backups** and/or **tag** critical versions (tags are protected from cleanup).

### Retention Policy

Balance recoverability against storage cost:

- **Tag** versions tied to model training, releases, or compliance.
- **Clean up** untagged versions past your retention window.

```python
import datetime
table.cleanup_old_versions(older_than=datetime.timedelta(days=30))
```

On **LanceDB Cloud**, deleted data has a default retention (e.g., 30 days) and is then hard-cleaned automatically.

### Exporting Data

Export to portable formats for archival, migration, or analytics.

```python
# Export to Parquet via Arrow
import pyarrow.parquet as pq
pq.write_table(table.to_arrow(), "docs_export.parquet")

# Export to Pandas / CSV (small tables)
table.to_pandas().to_csv("docs_export.csv", index=False)
```

For very large tables, stream batches to avoid loading everything in memory.

### Importing / Restoring Data

```python
import pyarrow.parquet as pq
import lancedb

arrow_tbl = pq.read_table("docs_export.parquet")
db = lancedb.connect("./restored_db")
db.create_table("docs", data=arrow_tbl)   # recreate, then rebuild indexes
```

After import, **rebuild indexes** (vector, FTS, scalar) since they are derived structures.

### Disaster Recovery Plan

| Element | Practice |
|---------|----------|
| **RPO** (data loss tolerance) | Schedule backups/syncs at that interval |
| **RTO** (recovery time) | Pre-test restore from backup bucket |
| Cross-region copy | `aws s3 sync` to another region for regional outages |
| Versioning | Use restore for accidental writes within retention |
| Tags | Protect known-good versions from cleanup |
| Index rebuild | Document/automate post-restore index builds |

### Lifecycle and Cost Management

- Use **object-store lifecycle rules** (e.g., S3 lifecycle) to transition cold backups to cheaper storage tiers.
- **Compact** before backing up to reduce file count and backup size.
- Periodically **clean up** old versions so backups do not include stale data.

### Multi-Environment Promotion

Promote a validated dataset from staging to production by syncing files, then opening in the prod connection:

```bash
aws s3 sync s3://staging/lancedb/docs.lance s3://prod/lancedb/docs.lance
```

Combine with **tags** so you can identify exactly which version was promoted.

### Best Practices

- Treat backups as **file copies** of the dataset prefix; verify with periodic **restore drills**.
- Keep **external** backups for protection beyond the version-cleanup window.
- **Tag** critical versions; they survive cleanup.
- **Rebuild indexes** after any import/restore.
- Compact before backup and apply **lifecycle rules** to control cost.

### Key Takeaways

- LanceDB backups are **consistent file copies** (rsync / `aws s3 sync`) of the dataset prefix.
- **Time travel + restore** handles recovery within the retention window; **external backups** cover beyond it.
- **Export/import** via Parquet/Arrow for migration; **rebuild indexes** afterward.
- Define **RPO/RTO**, test restores, and use **tags** + **lifecycle rules**.

### References

- Versioning & cleanup: https://docs.lancedb.com/changelog/changelog
- Hugging Face Hub / Lance datasets: https://www.lancedb.com/blog/upload-lance-datasets-to-hf-hub
