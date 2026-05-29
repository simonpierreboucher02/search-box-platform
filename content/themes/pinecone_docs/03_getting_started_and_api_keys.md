# Pinecone
## 3. Getting Started and API Keys

This chapter walks through installing a client, obtaining an **API key**, initializing a connection, and running an end-to-end "hello world" against a serverless index.

### Sign Up and Create a Project

1. Create a free account at app.pinecone.io.
2. A default **organization** and **project** are created for you.
3. API keys are scoped to a **project**. Generate one from the console under *API Keys*.

### Install the Client

The official package was renamed from `pinecone-client` to `pinecone` starting with v5. Always install the new package.

```bash
# Python
pip install pinecone           # core
pip install "pinecone[grpc]"   # optional gRPC transport for higher throughput
```

```bash
# Node / TypeScript
npm install @pinecone-database/pinecone
```

### Get and Store Your API Key

Treat the API key like a password. Never commit it to source control. Use environment variables or a secret manager.

```bash
export PINECONE_API_KEY="pcsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
```

### Initialize the Client

```python
import os
from pinecone import Pinecone, ServerlessSpec

pc = Pinecone(api_key=os.environ["PINECONE_API_KEY"])
```

```javascript
import { Pinecone } from '@pinecone-database/pinecone';

const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
```

If you omit `api_key` in Python, the SDK reads `PINECONE_API_KEY` from the environment automatically.

### Hello World: End to End

```python
import os, time
from pinecone import Pinecone, ServerlessSpec

pc = Pinecone(api_key=os.environ["PINECONE_API_KEY"])

# 1. Create a serverless index (dimension must match your embeddings)
index_name = "hello-pinecone"
if not pc.has_index(index_name):
    pc.create_index(
        name=index_name,
        dimension=8,
        metric="cosine",
        spec=ServerlessSpec(cloud="aws", region="us-east-1"),
    )

# 2. Wait until the index is ready
while not pc.describe_index(index_name).status["ready"]:
    time.sleep(1)

# 3. Connect to the index
index = pc.Index(index_name)

# 4. Upsert a few vectors into a namespace
index.upsert(
    namespace="example",
    vectors=[
        {"id": "A", "values": [0.1] * 8, "metadata": {"genre": "drama"}},
        {"id": "B", "values": [0.2] * 8, "metadata": {"genre": "action"}},
        {"id": "C", "values": [0.3] * 8, "metadata": {"genre": "drama"}},
    ],
)

# 5. Query
res = index.query(
    namespace="example",
    vector=[0.15] * 8,
    top_k=2,
    include_metadata=True,
)
print(res)
```

### REST Equivalent

Every SDK operation maps to a REST call. The control plane (create/list indexes) and data plane (upsert/query) use slightly different hosts. The index host is returned by `describe_index`.

```bash
# Create an index (control plane)
curl -s "https://api.pinecone.io/indexes" \
  -H "Api-Key: $PINECONE_API_KEY" \
  -H "Content-Type: application/json" \
  -H "X-Pinecone-API-Version: 2025-10" \
  -d '{
        "name": "hello-pinecone",
        "dimension": 8,
        "metric": "cosine",
        "spec": {"serverless": {"cloud": "aws", "region": "us-east-1"}}
      }'

# Query (data plane, against the index host)
curl -s "https://hello-pinecone-xxxx.svc.aped-1234.pinecone.io/query" \
  -H "Api-Key: $PINECONE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"namespace":"example","vector":[0.15,0.15,0.15,0.15,0.15,0.15,0.15,0.15],"topK":2,"includeMetadata":true}'
```

### API Versioning

Pinecone's REST API is versioned by date (e.g. `2025-10`). The SDKs pin a compatible version. Send the `X-Pinecone-API-Version` header for direct REST calls to guarantee stability across releases.

### Clean Up

```python
pc.delete_index("hello-pinecone")
```

### Key Takeaways

- Install the `pinecone` package (not the old `pinecone-client`).
- API keys are project-scoped; store them in environment variables or a secret manager.
- The `Pinecone` client handles control-plane ops; `pc.Index(name)` returns a data-plane handle.
- Wait for `status.ready` before upserting into a new index.
- REST is versioned via the `X-Pinecone-API-Version` header.

### References

- Pinecone Python SDK: https://docs.pinecone.io/reference/python-sdk
- Quickstart: https://docs.pinecone.io/guides/get-started/quickstart
