# MongoDB
## Backup and Recovery

### Disaster Recovery Planning and RPO/RTO

A robust database architecture must incorporate a comprehensive backup and recovery strategy to protect against data corruption, hardware failures, human error, and ransomware attacks. Two key metrics define the success of a disaster recovery plan:

* **Recovery Point Objective (RPO)**: The maximum acceptable volume of data loss measured in time (e.g., "we can tolerate losing at most 1 hour of data writes").
* **Recovery Time Objective (RTO)**: The maximum acceptable duration of database downtime before full restoration is achieved.

### Traditional Command-Line Utilities

For self-managed MongoDB deployments, traditional command-line utilities are used to perform logical and physical backups:

#### `mongodump` and `mongorestore`

Perform logical backups by querying the database and exporting data into binary BSON files.

* **Pros**: Portable, allows backing up specific collections or filtering documents during export, and results in compact files.
* **Cons**: Introduces high CPU and disk I/O overhead on active databases, and restoring large datasets is slow as it requires rebuilding all indexes.

```bash
# Backup the "sales" database with compression and oplog tracking for point-in-time consistency
mongodump --db sales --archive=/backups/sales.archive --gzip --oplog
```

#### `mongoexport` and `mongoimport`

Export and import data in human-readable formats like JSON or CSV. They are intended for data migration or integration with external systems, **not for production backups**, as they do not preserve BSON data type fidelity (e.g., separating Int32 from Double).

### File System Snapshots (LVM)

For large self-managed datasets, logical backups using `mongodump` become too slow to meet tight RTO constraints. Instead, database administrators utilize **File System Snapshots** (such as Linux LVM or AWS EBS Snapshots) to perform physical backups.

To guarantee snapshot consistency:

1. If the storage engine is WiredTiger and journaling is enabled, snapshots can be taken directly without locking the database, as WiredTiger can recover to a consistent state using the journal upon restore.
2. If journaling is disabled, the database must be locked prior to the snapshot to flush all pending writes to disk:

```javascript
// Lock the database writes
db.fsyncLock();

// [Execute file system or cloud snapshot command here]

// Unlock the database writes
db.fsyncUnlock();
```

### Continuous Cloud Backups (Atlas Backups)

In MongoDB Atlas, backups are fully automated and cloud-native, combining the performance of physical snapshots with the flexibility of point-in-time recovery [1].

* **Continuous Oplog Tailing**: Atlas takes regular physical snapshots of the database cluster and continuously streams the oplog to secure backup storage.
* **Point-in-Time Recovery (PITR)**: This architecture allows administrators to restore the database to any exact second within the retention window (typically 1 to 7 days), minimizing RPO to near-zero.
* **Cross-Region Restores**: Backups can be restored to a completely different cloud region or cloud provider, ensuring rapid disaster recovery during major cloud infrastructure outages.

### References

[1] [Backup and Restore MongoDB](https://www.mongodb.com/docs/manual/core/backups/) - Guide to self-managed and cloud-native backup strategies.
