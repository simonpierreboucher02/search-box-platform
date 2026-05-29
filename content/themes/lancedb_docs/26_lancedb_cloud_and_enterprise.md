# LanceDB
## 26. LanceDB Cloud and Enterprise

For teams that want LanceDB without managing infrastructure, there are two managed offerings: **LanceDB Cloud** (a fully managed, serverless service) and **LanceDB Enterprise** (a dedicated, AI-native lakehouse for large-scale and compliance-sensitive deployments). Both keep the **same SDK** as open-source LanceDB, so you migrate by changing the connection — not your code.

### LanceDB Cloud

LanceDB Cloud is a **fully managed, serverless vector database**. It removes operational overhead: scaling, security, compaction, indexing, and cleanup are all handled for you.

Key characteristics:

- **Serverless** — scales automatically and **scales to zero when idle**.
- **Usage-based pricing** — pay for writes, queries, and storage with no monthly minimum.
- **Automatic maintenance** — compaction, indexing, and data cleanup run in the background.
- **Same SDK** — a `db://` URI plus API key and region; queries are identical to local.

```python
import lancedb

db = lancedb.connect(
    uri="db://my-database",
    api_key="sk_your_api_key",   # or set LANCEDB_API_KEY
    region="us-east-1",
)

table = db.open_table("documents")
results = table.search("semantic query").limit(10).to_pandas()
```

Because indexing and compaction are automatic, you do **not** call `create_index`/`compact_files` for maintenance the way you would self-managed (though you still control index *types* and search parameters).

### Migrating from Local to Cloud

The migration story is intentionally simple:

```python
# Local
db = lancedb.connect("./my_lancedb")

# Cloud — same operations afterward
db = lancedb.connect(uri="db://my-database", api_key="...", region="us-east-1")
```

Your `create_table`, `add`, `search`, `where`, and hybrid/FTS code stays the same.

### Data Retention on Cloud

Deleted rows are **soft-deleted** and retained for a default window (e.g., **30 days**) during which they remain queryable through old versions and restorable. After retention, background compaction/cleanup hard-removes them.

### LanceDB Enterprise

**LanceDB Enterprise** is an **AI-native lakehouse** designed to unify and manage all your multimodal data in one platform for search, analytics, preprocessing, and training — at very large scale and with strict governance.

Highlights:

- **Unified queries** — vector, full-text, and SQL in one system, built in (not bolted on).
- **Automatic compaction, indexing, and cleanup** at scale.
- **Seamless local→cloud transition** using the same SDK.
- **Enterprise security & compliance** — SOC 2 Type II, HIPAA, and GDPR adherence.
- **Deployment flexibility** — dedicated/managed in your cloud or VPC; available via cloud marketplaces (e.g., AWS Marketplace) with annual commitment for volume discounts.

### Choosing Between OSS, Cloud, and Enterprise

| Need | Choice |
|------|--------|
| Embedded in app, full control, no service | **OSS** (local or your own object store) |
| Managed, serverless, pay-as-you-go, hands-off | **LanceDB Cloud** |
| Massive scale, dedicated, compliance (SOC 2/HIPAA/GDPR) | **LanceDB Enterprise** |

### Pricing Model Summary

| Plan | Pricing |
|------|---------|
| OSS | Free / open source |
| Cloud | Usage-based (writes, queries, storage); no monthly minimum; public beta |
| Enterprise | Annual commitment; volume discounts; contact sales for custom pricing |

### Operational Differences vs. Self-Managed

| Task | OSS (self-managed) | Cloud / Enterprise |
|------|--------------------|--------------------|
| Compaction | You schedule `compact_files()` | Automatic |
| Index refresh | You run `optimize()` | Automatic |
| Version cleanup | You run `cleanup_old_versions()` | Automatic (retention window) |
| Scaling | You provision compute | Serverless / managed |
| Security/compliance | Your responsibility | Built-in attestations |

### Key Takeaways

- **LanceDB Cloud** is serverless, usage-priced, **scales to zero**, and automates maintenance — same SDK as OSS.
- Migrate by switching to a **`db://` URI + API key + region**; query code is unchanged.
- **LanceDB Enterprise** is a dedicated AI-native lakehouse with **SOC 2, HIPAA, GDPR** compliance for large scale.
- On managed plans, **compaction/indexing/cleanup are automatic**; deleted data has a retention window.

### References

- LanceDB Cloud: https://docs.lancedb.com/cloud
- LanceDB Enterprise: https://www.lancedb.com/lp/lancedb-enterprise
