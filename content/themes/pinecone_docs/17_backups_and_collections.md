# Pinecone
## 17. Backups and Collections

Pinecone lets you create static, durable snapshots of an index so you can restore data, recover from mistakes, or spin up a new index from a known-good state. On **serverless** these snapshots are called **backups**; on **pod-based** (legacy) they are called **collections**. Both capture the records of an index at a point in time.

### Backups (Serverless)

A **backup** is a point-in-time, non-queryable snapshot of a serverless index's data. You cannot query a backup directly — you **restore** it into a new index to use it. Backups are stored durably and are useful for:

- Disaster recovery / rollback after a bad write.
- Cloning an index for staging or experiments.
- Archiving an index you want to deprovision but may need later.

### Create a Backup

```python
from pinecone import Pinecone

pc = Pinecone()

backup = pc.create_backup(
    index_name="products",
    backup_name="products-2026-05-29",
    description="Pre-reindex snapshot",
)
print(backup.backup_id, backup.status)
```

### List and Describe Backups

```python
# All backups in the project
for b in pc.list_backups():
    print(b.backup_id, b.name, b.status, b.record_count)

# Backups for a specific index
for b in pc.list_backups(index_name="products"):
    print(b.name)

# Describe one
info = pc.describe_backup(backup_id="bkp_xxx")
print(info.status, info.size_bytes)
```

### Restore a Backup into a New Index

Restoring creates a **new** index from the snapshot. The new index inherits dimension and metric from the backup.

```python
pc.create_index_from_backup(
    backup_id="bkp_xxx",
    name="products-restored",
)
```

### Delete a Backup

```python
pc.delete_backup(backup_id="bkp_xxx")
```

### Collections (Pod-Based, Legacy)

For legacy pod-based indexes, a **collection** is the analogous static snapshot. You create a collection from an index, then create a new pod-based index from that collection — commonly used to resize pods, change pod type, or experiment without disturbing the source index.

```python
# Create a collection from a pod-based index
pc.create_collection(name="products-snapshot", source="products-pod")

# List collections
for c in pc.list_collections():
    print(c["name"], c["status"], c["dimension"])

# Create a new pod-based index from the collection
from pinecone import PodSpec
pc.create_index(
    name="products-resized",
    dimension=1536,
    metric="cosine",
    spec=PodSpec(environment="us-east-1-aws", pod_type="p2.x1", source_collection="products-snapshot"),
)

# Delete a collection
pc.delete_collection("products-snapshot")
```

### Backups vs Collections

| Aspect | Backups (serverless) | Collections (pod-based) |
|--------|----------------------|-------------------------|
| Architecture | Serverless | Legacy pod-based |
| Queryable directly | No | No |
| Restore target | New serverless index | New pod-based index |
| Common use | DR, cloning, archive | Resize pods, change pod type |

### Backup Strategy in Production

- **Schedule regular backups** before risky operations (re-embedding, schema changes, mass deletes).
- **Name with timestamps** (`index-YYYY-MM-DD`) for clarity and lifecycle management.
- **Test restores** periodically — a backup you have never restored is an untested backup.
- **Combine with deletion protection** (`configure_index(deletion_protection="enabled")`) to prevent accidental index loss.
- **Retain by policy.** Delete old backups you no longer need to control storage costs.

### Key Takeaways

- Backups are point-in-time serverless snapshots; restore into a new index to use them.
- Collections are the pod-based (legacy) equivalent, often used to resize pods.
- Neither is directly queryable — both require restore/create-from.
- Take backups before risky operations and test restores regularly.
- Pair backups with deletion protection for safety.

### References

- Understanding backups: https://docs.pinecone.io/guides/indexes/understanding-backups
- Restore from backup: https://docs.pinecone.io/guides/manage-data/restore-an-index
