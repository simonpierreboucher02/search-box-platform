# LanceDB
## 4. Installation and Connecting

This topic covers installing LanceDB across languages and connecting to every supported backend: local disk, Amazon S3, Google Cloud Storage, Azure Blob Storage, and LanceDB Cloud. Because LanceDB is embedded, "installing" means adding a library — there is no server to set up.

### Installing the Python SDK

```bash
# Core library
pip install lancedb

# Optional extras for embeddings and integrations
pip install "lancedb[embeddings]"
pip install pandas pyarrow      # for DataFrame interchange
pip install sentence-transformers openai   # common embedding providers
```

LanceDB supports modern Python (3.9+). For high-throughput services, prefer the **async** client.

### Installing the JavaScript / TypeScript SDK

```bash
npm install @lancedb/lancedb
# or
pnpm add @lancedb/lancedb
```

```typescript
import * as lancedb from "@lancedb/lancedb";
const db = await lancedb.connect("./data/lancedb");
```

### Installing the Rust Crate

```toml
# Cargo.toml
[dependencies]
lancedb = "0.x"
arrow = "*"
```

### Connecting to a Local Database

The simplest connection points at a directory. It is created automatically if it does not exist.

```python
import lancedb

db = lancedb.connect("./my_lancedb")        # relative path
db = lancedb.connect("/var/data/lancedb")   # absolute path
print(db.table_names())                      # list existing tables
```

### Connecting to Amazon S3

Pass an `s3://` URI. Credentials come from the standard AWS chain (environment, profile, IAM role) or explicit `storage_options`.

```python
import lancedb

db = lancedb.connect("s3://my-bucket/lancedb")

# Explicit credentials / region via storage_options
db = lancedb.connect(
    "s3://my-bucket/lancedb",
    storage_options={
        "aws_access_key_id": "AKIA...",
        "aws_secret_access_key": "...",
        "region": "us-east-1",
    },
)
```

Relevant environment variables: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN`, `AWS_REGION`.

For **S3-compatible** stores (MinIO, R2, etc.), set an endpoint:

```python
db = lancedb.connect(
    "s3://my-bucket/lancedb",
    storage_options={
        "endpoint": "https://minio.internal:9000",
        "allow_http": "true",
    },
)
```

### Connecting to Google Cloud Storage

```python
db = lancedb.connect(
    "gs://my-bucket/lancedb",
    storage_options={"service_account": "/path/to/key.json"},
)
```

Environment variable: `GOOGLE_SERVICE_ACCOUNT` (path to the JSON key). Note GCS defaults to HTTP/1; set `HTTP1_ONLY=false` if you need HTTP/2.

### Connecting to Azure Blob Storage

```python
db = lancedb.connect(
    "az://my-container/lancedb",
    storage_options={
        "account_name": "mystorageaccount",
        "account_key": "...",
    },
)
```

Environment variables: `AZURE_STORAGE_ACCOUNT_NAME`, `AZURE_STORAGE_ACCOUNT_KEY`.

### Connecting to LanceDB Cloud

LanceDB Cloud uses a `db://` URI plus an API key and region. The query API is otherwise identical.

```python
import lancedb

db = lancedb.connect(
    uri="db://my-database",
    api_key="sk_your_api_key",
    region="us-east-1",
)
table = db.open_table("documents")
```

You can also set `LANCEDB_API_KEY` in the environment instead of passing it inline.

### The Async Client

```python
import lancedb

async def main():
    db = await lancedb.connect_async("s3://my-bucket/lancedb")
    names = await db.table_names()
    return names
```

### Connection Options Summary

| Option | Purpose |
|--------|---------|
| `uri` | Path/URI to the database (local, `s3://`, `gs://`, `az://`, `db://`). |
| `storage_options` | Backend-specific credentials and endpoint settings. |
| `api_key`, `region` | Required for LanceDB Cloud. |
| `read_consistency_interval` | How often a connection checks for new versions written by others. |

### Verifying the Install

```python
import lancedb
print(lancedb.__version__)
db = lancedb.connect("./_smoke_test")
db.create_table("t", data=[{"id": 1, "vector": [0.1, 0.2]}])
print(db.table_names())   # ['t']
```

### Key Takeaways

- Install with `pip install lancedb` (Python), `npm install @lancedb/lancedb` (JS), or the `lancedb` crate (Rust).
- The **same API** connects to local disk, S3, GCS, Azure, and LanceDB Cloud — only the URI and `storage_options` change.
- Credentials use standard cloud chains or explicit `storage_options`.
- Use `connect_async` for high-throughput services.

### References

- Storage configuration: https://docs.lancedb.com/storage/configuration
- LanceDB Cloud: https://docs.lancedb.com/cloud
