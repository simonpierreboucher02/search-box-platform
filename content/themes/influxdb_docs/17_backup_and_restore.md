# InfluxDB
## 17. Backup and Restore

### Why Backup Strategy Differs in InfluxDB 3

In legacy versions, backup meant copying the database's internal TSM files and metadata. In **InfluxDB 3**, the durable data lives as **immutable Parquet files in object storage**, plus a **catalog** of metadata. This reshapes backup strategy around two artifacts:

1. The **object store** contents (Parquet data files + WAL).
2. The **catalog** (metadata describing tables, schemas, partitions, and file locations).

A consistent backup must capture **both** together so the catalog references files that exist.

### Object-Store-Centric Backup (InfluxDB 3)

Because Parquet files are **immutable** once written, the object store is highly amenable to incremental, snapshot-style backups:

- **Object storage versioning / lifecycle:** Enable S3 (or GCS/Azure) **versioning** and replication to retain and protect Parquet files automatically.
- **Cross-region replication:** Use the object store's native cross-region replication for disaster recovery.
- **Snapshots:** Periodically snapshot the bucket/container holding InfluxDB data.

```bash
# Example: sync the InfluxDB object-store bucket to a backup bucket (S3)
aws s3 sync s3://influx-prod s3://influx-prod-backup --storage-class STANDARD_IA
```

Always back up the **catalog** consistently with the data. For self-managed Clustered deployments the catalog is typically backed by a relational store (e.g., Postgres) — back that up with standard database backup tooling alongside the object store.

### File-Based Backup for Local Object Store

If running Core with `--object-store file --data-dir /var/lib/influxdb3`, back up that directory. For consistency, prefer snapshotting at the filesystem/volume level (LVM/ZFS snapshot or cloud volume snapshot) so the WAL, Parquet, and catalog are captured at a single point in time.

```bash
# Filesystem-level snapshot is preferred over a live cp.
# If copying live, accept that the most recent WAL may be in flux.
rsync -a --delete /var/lib/influxdb3/ /backup/influxdb3-$(date +%F)/
```

### Restore (InfluxDB 3)

Restoring is essentially **placing the backed-up object-store contents and catalog back**, then pointing a server at them:

```bash
# 1. Restore object-store data
aws s3 sync s3://influx-prod-backup s3://influx-prod-restored

# 2. Restore the catalog (if external, e.g., Postgres dump)
# 3. Start the server pointing at the restored store
influxdb3 serve --node-id restore01 \
  --object-store s3 --bucket influx-prod-restored ...
```

Because Parquet files are immutable and the catalog records their locations, a consistent pair restores cleanly.

### Backup and Restore in InfluxDB 2.x

InfluxDB 2.x ships dedicated CLI commands:

```bash
# Full backup of all buckets + metadata
influx backup /path/to/backup-dir --token $INFLUX_TOKEN

# Backup a single bucket
influx backup /path/to/backup-dir --bucket metrics --token $INFLUX_TOKEN

# Restore
influx restore /path/to/backup-dir --token $INFLUX_TOKEN

# Restore into a new bucket name
influx restore /path/to/backup-dir \
  --bucket metrics --new-bucket metrics_restored --token $INFLUX_TOKEN
```

### Backup and Restore in InfluxDB 1.x

```bash
# Portable backup format (recommended in 1.5+)
influxd backup -portable -database telegraf /path/to/backup

# Restore
influxd restore -portable /path/to/backup

# Restore into a new database
influxd restore -portable -db telegraf -newdb telegraf_restored /path/to/backup
```

### Logical Export as a Portability Backup

Independent of internal formats, you can export data as **line protocol** (or CSV/Parquet via SQL), which doubles as a portable, version-independent backup and a migration vehicle:

```bash
# v3: query and export to parquet/csv via the API
curl "http://localhost:8181/api/v3/query_sql" \
  -H "Authorization: Bearer $INFLUXDB3_AUTH_TOKEN" \
  --data-urlencode "db=sensors" \
  --data-urlencode "q=SELECT * FROM home WHERE time >= '2026-01-01'" \
  --data-urlencode "format=parquet" > home.parquet
```

```bash
# v1/v2: classic line-protocol export
influx_inspect export -database telegraf -out backup.lp -lponly
```

### Backup Strategy Recommendations

| Practice | Recommendation |
|----------|----------------|
| Frequency | Continuous (object-store replication) + periodic catalog dumps |
| Consistency | Capture object store + catalog together |
| Off-site | Cross-region replication for DR |
| Testing | Regularly perform **test restores** |
| Retention | Keep multiple backup generations |
| Encryption | Encrypt backups at rest and in transit |

### Key Takeaways

- InfluxDB 3 backup centers on the **object store (immutable Parquet + WAL)** plus a **consistent catalog** copy.
- Use **object-store versioning/replication and volume snapshots**; restore by re-pointing a server at restored data + catalog.
- v2 (`influx backup/restore`) and v1 (`influxd backup/restore -portable`) provide built-in commands.
- **Line-protocol/Parquet exports** offer portable, version-independent backups — and always **test your restores**.
