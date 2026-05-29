# Chroma
## 26. Backups And Data Migration

Durable data needs a **backup and recovery** strategy, and growing systems eventually require **migration** — between versions, between hosts, or between deployment modes. This topic covers both.

### Backing Up a Single-Node Store

A `PersistentClient` / `chroma run` store is a directory tree. Backup = copy the whole directory, including the SQLite file **and** every per-collection index directory.

```bash
# Quiesce writers first (stop the server or pause ingestion)
tar -czf chroma_backup_$(date +%F_%H%M).tar.gz ./chroma_data
```

Restore by extracting and pointing Chroma at the directory:

```bash
tar -xzf chroma_backup_2026-05-29_1200.tar.gz
chroma run --path ./chroma_data --port 8000
```

> Important: copy a **consistent snapshot**. Copying while writes are in flight can capture an inconsistent state between SQLite and index files. Stop or pause writers, or snapshot the underlying volume atomically.

### Volume Snapshots (Docker / Cloud VM)

For a Dockerized server, back up the mounted volume:

```bash
docker compose stop chroma
tar -czf chroma_vol_$(date +%F).tar.gz ./chroma_data
docker compose start chroma
```

On cloud VMs, use the provider's **disk snapshot** feature on the data volume for atomic, point-in-time backups without long downtime.

### Pre-Backup Maintenance

Run a vacuum to shrink and stabilize the database before backup (especially after upgrades):

```bash
chroma utils vacuum --path ./chroma_data
```

This reduces backup size and enables continuous WAL pruning.

### Logical Backup (Export/Import)

Beyond file copies, you can export data logically via the client — portable across versions and deployment modes because it reuses stored embeddings (no re-embedding).

```python
def export_collection(src):
    out = {"ids": [], "documents": [], "metadatas": [], "embeddings": []}
    offset, page = 0, 2000
    while True:
        rows = src.get(limit=page, offset=offset,
                       include=["documents", "metadatas", "embeddings"])
        if not rows["ids"]:
            break
        for k in out:
            out[k].extend(rows.get(k) or [])
        offset += page
    return out

def import_collection(dst, data, batch=5000):
    n = len(data["ids"])
    for i in range(0, n, batch):
        dst.add(
            ids=data["ids"][i:i+batch],
            embeddings=data["embeddings"][i:i+batch],
            documents=data["documents"][i:i+batch],
            metadatas=data["metadatas"][i:i+batch],
        )
```

Persist `data` to JSON/Parquet for an offline archive if desired.

### Migrating Between Deployment Modes

Because the API is symmetric, migration is mostly export-from-source, import-into-destination:

```python
import chromadb

src_client = chromadb.PersistentClient(path="./chroma_data")
dst_client = chromadb.CloudClient(api_key="ck-...", tenant="t", database="d")

src = src_client.get_collection("kb")
dst = dst_client.get_or_create_collection(
    "kb", metadata={"hnsw:space": "cosine"}
)

data = export_collection(src)
import_collection(dst, data)     # embeddings reused, no re-embedding cost
```

This pattern moves data: Persistent → Server, Server → Cloud, Cloud → on-prem, etc.

### Version Upgrades

- Read the release notes; Chroma has documented **migration** guidance across major versions (e.g., the 0.4 storage change, the 1.0 Rust core).
- Take a backup **before** upgrading.
- After upgrading older stores, run `chroma utils vacuum` once.
- Validate post-upgrade with `collection.count()` and a few sample queries.

### Disaster Recovery Checklist

| Item | Practice |
|------|----------|
| Frequency | Automate periodic backups (cron / scheduled snapshots) |
| Consistency | Quiesce writers or use atomic volume snapshots |
| Off-site | Store backups in separate storage (e.g., object storage bucket) |
| Retention | Keep multiple generations; prune old ones |
| Test restores | Periodically restore to a scratch instance and verify counts/queries |
| Encryption | Encrypt backups at rest, especially with sensitive data |

### Chroma Cloud Recovery

Managed Chroma Cloud handles durability on object storage; enterprise plans add features like **point-in-time recovery** and **multi-region replication**, reducing the operational burden of DIY backups.

### Key Takeaways

- Back up a single node by copying the **entire data directory** (SQLite + index dirs) from a **consistent snapshot**.
- Use **volume/disk snapshots** for Dockerized and cloud-VM deployments; vacuum before backing up.
- **Logical export/import** via `get`/`add` (reusing `embeddings`) migrates across versions and deployment modes.
- Always back up before upgrades, then validate counts and queries; **test your restores**.
- Chroma Cloud (esp. enterprise) offers managed durability, PITR, and replication.
