# Pinecone
## 5. Creating Serverless Indexes

An **index** is the highest-level container for your vectors. This chapter covers creating **serverless** indexes with the Python and Node SDKs and the REST API, plus how to verify readiness and connect.

### What an Index Defines

When you create an index you fix several immutable properties:

- **Name** — unique within the project.
- **Dimension** — the length of each vector (must match your embedding model).
- **Metric** — similarity measure: `cosine`, `dotproduct`, or `euclidean`.
- **Cloud and region** — where the index lives (AWS, GCP, Azure).
- **Vector type** — `dense` (default) or `sparse`.

Dimension and metric **cannot** be changed after creation. To change them, create a new index and re-upsert.

### Create a Dense Serverless Index (Python)

```python
import os, time
from pinecone import Pinecone, ServerlessSpec

pc = Pinecone(api_key=os.environ["PINECONE_API_KEY"])

pc.create_index(
    name="products",
    dimension=1536,
    metric="cosine",
    spec=ServerlessSpec(cloud="aws", region="us-east-1"),
    vector_type="dense",
)

# Wait for readiness
while not pc.describe_index("products").status["ready"]:
    time.sleep(1)
```

Using enums for type safety:

```python
from pinecone import (
    Pinecone, ServerlessSpec, CloudProvider, AwsRegion, Metric, VectorType
)

pc.create_index(
    name="products",
    dimension=1536,
    metric=Metric.COSINE,
    spec=ServerlessSpec(cloud=CloudProvider.AWS, region=AwsRegion.US_EAST_1),
    vector_type=VectorType.DENSE,
)
```

### Create an Index (Node / TypeScript)

```javascript
import { Pinecone } from '@pinecone-database/pinecone';

const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

await pc.createIndex({
  name: 'products',
  dimension: 1536,
  metric: 'cosine',
  spec: { serverless: { cloud: 'aws', region: 'us-east-1' } },
  waitUntilReady: true,
});
```

### Create via REST

```bash
curl -s "https://api.pinecone.io/indexes" \
  -H "Api-Key: $PINECONE_API_KEY" \
  -H "Content-Type: application/json" \
  -H "X-Pinecone-API-Version: 2025-10" \
  -d '{
        "name": "products",
        "dimension": 1536,
        "metric": "cosine",
        "vector_type": "dense",
        "spec": {"serverless": {"cloud": "aws", "region": "us-east-1"}}
      }'
```

### Idempotent Creation

Avoid errors when the index may already exist:

```python
if not pc.has_index("products"):
    pc.create_index(
        name="products",
        dimension=1536,
        metric="cosine",
        spec=ServerlessSpec(cloud="aws", region="us-east-1"),
    )
```

### Inspecting and Listing Indexes

```python
# Describe a single index (returns host, dimension, metric, status, spec)
desc = pc.describe_index("products")
print(desc.host, desc.dimension, desc.metric, desc.status)

# List all indexes in the project
for idx in pc.list_indexes():
    print(idx["name"])
```

`describe_index` returns the **host** — the data-plane URL used by `pc.Index()` and direct REST calls.

### Connecting to an Index

```python
# By name (SDK resolves the host)
index = pc.Index("products")

# By host (slightly faster; skips a lookup)
index = pc.Index(host="products-xxxx.svc.aped-1234.pinecone.io")
```

### Naming Conventions and Limits

- Names: lowercase alphanumeric and hyphens, must be unique per project.
- A project has a limit on the number of indexes (plan-dependent); request increases via Support.
- Choose a dimension that matches your embedding model exactly (e.g. 1536 for OpenAI `text-embedding-3-small`, 1024 for `multilingual-e5-large`).

### Deleting an Index

```python
pc.delete_index("products")
```

Deletion is permanent; back up first if needed (see the backups chapter).

### Key Takeaways

- An index fixes name, dimension, metric, cloud/region, and vector type at creation.
- Dimension and metric are immutable; recreate to change them.
- Use `ServerlessSpec(cloud, region)` for serverless indexes.
- Wait for `status.ready` before upserting; use `has_index` for idempotency.
- `describe_index` returns the host you connect against.

### References

- Create a serverless index: https://docs.pinecone.io/guides/indexes/create-an-index
- Python serverless indexes guide: https://github.com/pinecone-io/pinecone-python-client
