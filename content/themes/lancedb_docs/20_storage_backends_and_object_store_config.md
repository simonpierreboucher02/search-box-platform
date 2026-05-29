# LanceDB
## 20. Storage Backends and Object Store Configuration

LanceDB persists data as Lance files, and those files can live on **local disk**, **Amazon S3** (and S3-compatible stores), **Google Cloud Storage**, or **Azure Blob Storage**. Because storage is decoupled from compute, your choice of backend affects cost, durability, latency, and concurrency. This topic covers configuring each backend and the key tuning knobs.

### The storage_options Mechanism

All backend configuration flows through **`storage_options`** (a dict) on `connect`, or through environment variables. The same query code works regardless of backend.

```python
import lancedb

db = lancedb.connect(
    "s3://my-bucket/lancedb",
    storage_options={
        "region": "us-east-1",
        "aws_access_key_id": "AKIA...",
        "aws_secret_access_key": "...",
    },
)
```

### Amazon S3 and S3-Compatible Stores

Credentials resolve from `storage_options` or the standard AWS chain (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN`, IAM roles).

```python
db = lancedb.connect(
    "s3://my-bucket/prefix",
    storage_options={
        "region": "us-west-2",
        # For MinIO / Cloudflare R2 / other S3-compatible:
        "endpoint": "https://r2.example.com",
        "allow_http": "false",
    },
)
```

**Concurrent writes on S3**: historically S3 lacked atomic conditional puts. LanceDB coordinates concurrent commits using a manifest-store / locking mechanism (e.g., a DynamoDB table) to ensure safe multi-writer commits. Configure this if multiple processes write the same dataset.

### Google Cloud Storage

```python
db = lancedb.connect(
    "gs://my-bucket/lancedb",
    storage_options={
        "service_account": "/secrets/gcs-key.json",
    },
)
```

- Environment alternative: `GOOGLE_SERVICE_ACCOUNT` (path to JSON key).
- GCS defaults to HTTP/1; set `HTTP1_ONLY=false` if you require HTTP/2.

### Azure Blob Storage

```python
db = lancedb.connect(
    "az://my-container/lancedb",
    storage_options={
        "account_name": "mystorageacct",
        "account_key": "...",
    },
)
```

Environment alternative: `AZURE_STORAGE_ACCOUNT_NAME`, `AZURE_STORAGE_ACCOUNT_KEY`.

### Local Filesystem

Local disk is the fastest backend (no network) and ideal for development, single-node services, and embedded apps.

```python
db = lancedb.connect("/var/lib/lancedb")
```

Network filesystems (NFS, EFS) work but can have weaker consistency/atomicity guarantees than object stores; prefer real object storage for shared multi-writer setups.

### Common storage_options Keys

| Key | Backend | Purpose |
|-----|---------|---------|
| `region` | S3 | AWS region |
| `endpoint` | S3-compatible | Custom endpoint URL |
| `allow_http` | S3-compatible | Permit plain HTTP (dev only) |
| `aws_access_key_id` / `aws_secret_access_key` | S3 | Credentials |
| `service_account` | GCS | Path to service-account JSON |
| `account_name` / `account_key` | Azure | Storage account creds |
| `timeout` | all | Request timeout |

### Performance Tuning for Object Stores

Object storage has high latency per request but huge throughput when parallelized:

- **Compact** to fewer, larger fragments so each query issues fewer GET requests (Topic 22).
- LanceDB parallelizes reads across fragments and columns — provision adequate network bandwidth.
- Consider **co-locating compute** in the same region/zone as the bucket to cut latency.
- Use a **caching layer** or local cache where supported to avoid repeated reads of hot data.
- Keep indexes built so queries read index files rather than scanning all data.

### Choosing a Backend

| Backend | Latency | Cost | Concurrency | Best for |
|---------|---------|------|-------------|----------|
| Local disk | Lowest | N/A | Single node | Dev, embedded apps |
| S3 / R2 / MinIO | Higher | Low | Multi-writer (with lock) | Scalable production |
| GCS | Higher | Low | Multi-reader | GCP-native stacks |
| Azure Blob | Higher | Low | Multi-reader | Azure-native stacks |

### Security

- Prefer **IAM roles / workload identity** over static keys.
- Restrict bucket access to least privilege (read vs. write paths).
- Enable encryption at rest on the bucket and TLS in transit (`allow_http=false`).

### Key Takeaways

- Configure backends with **`storage_options`** or environment variables; the query API is unchanged.
- **S3** (and S3-compatible), **GCS**, **Azure**, and **local disk** are all supported.
- For **multi-writer S3**, configure commit coordination (e.g., DynamoDB locking).
- **Compact** and co-locate compute to tame object-store latency.
- Prefer role-based credentials and encryption for security.

### References

- Storage configuration: https://docs.lancedb.com/storage/configuration
- Object store config (Lance): https://lancedb.github.io/lance/object_store.html
