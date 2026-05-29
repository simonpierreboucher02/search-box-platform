# LanceDB
## 17. Versioning and Time Travel

Every write to a LanceDB table creates a new, immutable **version**. This **multi-version concurrency control (MVCC)** model gives you free time travel: you can query any historical state, compare versions, tag important ones, and restore to a known-good point. This is invaluable for reproducible ML, auditing, debugging, and safe rollbacks.

### How Versioning Works

Lance datasets are append-structured. Each operation (add, update, delete, merge, index build) writes new data/manifest files and commits a new **manifest** that references the resulting set of fragments. Old versions remain on disk until explicitly cleaned up, so prior states are fully recoverable.

- Reads always see a **consistent snapshot** (a specific version).
- Writers commit atomically; readers are never blocked by writers.
- Versions are numbered sequentially and timestamped.

### Listing Versions

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

for v in table.list_versions():
    print(v["version"], v["timestamp"])

print("current version:", table.version)
```

### Time Travel: Checking Out a Version

You can load the table as it existed at a specific version or timestamp.

```python
# Read the table at version 3
table.checkout(3)
old_rows = table.to_pandas()

# Return to the latest version
table.checkout_latest()
```

Time travel lets you query, compare, and export historical states without affecting current data.

### Restoring a Previous Version

Time travel via `checkout` is read-only. To **make** an old version the new current state (e.g., after a bad write), `restore` it. This creates a new version whose contents match the old one.

```python
table.checkout(3)     # inspect version 3
table.restore()       # promote version 3 to be the latest version
```

After restore, the table continues forward from that recovered state, and the full history is preserved.

### Tagging Versions

Many versions are transient and will eventually be cleaned up. To protect and label important ones, use **tags**. A tagged version cannot be deleted until the tag is removed, and you can load a dataset by tag name.

```python
# Tag the current version
table.tags.create("production-2026-05", table.version)

# List tags
print(table.tags.list())

# Load a tagged version
table.checkout("production-2026-05")
```

Tags are ideal for marking the exact dataset state used to train a model or release a feature.

### Diffing Between Versions

Compare counts or content across versions to understand what changed:

```python
table.checkout(5)
n5 = table.count_rows()
table.checkout(6)
n6 = table.count_rows()
print("rows added between v5 and v6:", n6 - n5)
table.checkout_latest()
```

### Cleanup and Retention

Keeping every version forever consumes storage. Old, untagged versions can be removed with cleanup operations (Topic 22 and 28).

```python
import datetime
# Remove versions older than 7 days (tagged versions are protected)
table.cleanup_old_versions(older_than=datetime.timedelta(days=7))
```

On **LanceDB Cloud**, deleted/old data is retained for a default window (e.g., 30 days) during which it remains restorable, then is hard-cleaned in the background.

### Use Cases

| Scenario | How versioning helps |
|----------|----------------------|
| Reproducible training | Tag the exact dataset version used |
| Bad ingest / corruption | `restore` to the last good version |
| Auditing | Inspect what data existed at any time |
| A/B data experiments | Branch logic off historical versions |
| Debugging regressions | Compare results across versions |

### Best Practices

- **Tag** versions tied to model training, releases, or compliance snapshots.
- Schedule **cleanup** of old, untagged versions to control storage.
- Combine versioning with **compaction**: compact to reduce files, then clean up superseded versions.
- Treat `restore` as your safety net for accidental writes.

### Key Takeaways

- Every write creates an **immutable, numbered version** (MVCC); readers see consistent snapshots.
- **Time travel** via `checkout(version_or_timestamp)`; **`restore()`** promotes an old version to current.
- **Tags** protect and name important versions and survive cleanup.
- Use **`cleanup_old_versions`** to reclaim storage; tagged versions are protected.

### References

- Versioning/changelog: https://docs.lancedb.com/changelog/changelog
- Table management (DeepWiki): https://deepwiki.com/lancedb/lancedb/4.1-table-management
