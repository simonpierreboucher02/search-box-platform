# Chroma
## 28. Chroma Cloud And Distributed

While single-node Chroma is excellent for development and modest production, large-scale, high-availability workloads benefit from **distributed Chroma** and the managed **Chroma Cloud**. This topic explains the distributed architecture, the Cloud offering, pricing, and when to adopt it.

### From Single Node to Distributed

Single-node Chroma stores data in SQLite + local HNSW files and holds indexes in one machine's RAM — bounded by that machine's resources. **Distributed Chroma** breaks this ceiling by **separating compute from storage**:

```
                 +------------------+
   queries ----> |  Compute layer   |  (stateless, autoscaling workers)
                 |  + distributed    |
                 |    cache (hot data)|
                 +---------+--------+
                           |
                           v
                 +------------------+
                 |  Object storage  |  (durable, cheap, S3-style)
                 +------------------+
```

Durable data lives in **object storage**; compute nodes are stateless and scale with load, pulling and caching what they need. This enables **billion-scale** collections and horizontal scaling.

### Chroma Cloud Overview

**Chroma Cloud** is the fully managed, **serverless** implementation of this architecture. You do not provision or operate servers:

- **Serverless**: compute auto-scales with query/write volume; no capacity planning.
- **Object-storage durability**: cost-effective persistence.
- **Multi-tenant**: native tenant/database isolation.
- **Usage-based billing**: pay for storage, writes, and reads consumed.
- **Compliance**: SOC 2 Type II.

### Connecting to Chroma Cloud

```python
import chromadb

client = chromadb.CloudClient(
    api_key="ck-...",          # from the Chroma Cloud dashboard
    tenant="your-tenant",
    database="your-database",
)

col = client.get_or_create_collection(
    "prod_kb", metadata={"hnsw:space": "cosine"}
)
col.add(ids=["1"], documents=["stored in Chroma Cloud"])
print(col.query(query_texts=["cloud"], n_results=1))
```

The collection API is identical to local mode, so application code ports directly.

### Pricing Model (2026)

Chroma Cloud uses transparent, usage-based pricing:

| Dimension | Basis |
|-----------|-------|
| Storage | Per GB-month on object storage (low cost) |
| Writes | Per unit of write/indexing volume |
| Reads/queries | Very low per-query cost (reads are cheap) |
| Free tier | Available to start at no cost |

Because reads are inexpensive and you pay only for consumption, Cloud is often attractive for read-heavy retrieval workloads compared with fixed-capacity competitors.

### Enterprise Bring-Your-Own-Cloud (BYOC)

For organizations needing data residency or in-VPC deployment, the **Enterprise BYOC** plan runs Chroma inside **your own cloud account/VPC** with a Chroma-managed control plane, adding:

- **Multi-region replication**
- **Point-in-time recovery (PITR)**
- **Dedicated clusters**
- **Zero-ops management**

This combines cloud convenience with on-prem-style control.

### Migrating to Cloud

Migration reuses the export/import pattern (topic 26), reusing stored embeddings to avoid re-embedding:

```python
src = chromadb.PersistentClient(path="./chroma_data").get_collection("kb")
dst = chromadb.CloudClient(api_key="ck-...", tenant="t", database="d") \
        .get_or_create_collection("kb", metadata={"hnsw:space": "cosine"})

offset, page = 0, 2000
while True:
    rows = src.get(limit=page, offset=offset,
                   include=["documents", "metadatas", "embeddings"])
    if not rows["ids"]:
        break
    dst.add(ids=rows["ids"], embeddings=rows["embeddings"],
            documents=rows["documents"], metadatas=rows["metadatas"])
    offset += page
```

### When to Choose Cloud / Distributed

| Situation | Recommendation |
|-----------|----------------|
| Prototype / small dataset | Local Persistent |
| Moderate prod, want control | Self-hosted server |
| Elastic scale, no ops, fast launch | **Chroma Cloud** |
| Very large (billions) / HA | Distributed / Cloud |
| Data residency / in-VPC | **Enterprise BYOC** |

### Operational Benefits of Managed Cloud

- No HNSW-in-RAM ceiling to manage.
- Autoscaling absorbs traffic spikes.
- Managed durability, backups, and (enterprise) PITR/replication.
- Native multi-tenancy and authentication handled by `CloudClient`.

### Key Takeaways

- **Distributed Chroma** separates **compute** from **object storage**, removing the single-node RAM ceiling and enabling billion-scale collections.
- **Chroma Cloud** is the serverless, multi-tenant, usage-billed managed offering with a free tier and SOC 2 Type II.
- Connect with **`CloudClient(api_key, tenant, database)`**; application code is unchanged from local mode.
- **Enterprise BYOC** runs Chroma in your VPC with replication and point-in-time recovery.
- Migrate by exporting and re-importing with stored embeddings.
