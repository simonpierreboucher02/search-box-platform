# Chroma
## 6. Client Server Mode And Cloud

This topic covers the two **networked** ways to run Chroma: the self-hosted **client/server** mode using `HttpClient`, and the fully managed **Chroma Cloud** using `CloudClient`. Both expose the identical collection API you use locally.

### Client/Server Mode

In client/server mode, a **Chroma server** process holds the data and serves an HTTP/JSON API. Your application connects as a thin client. This enables:

- **Concurrent access** from many application instances.
- **Separation of concerns** — scale the database independently of your app.
- **Centralized data** shared across services.

#### Starting a Server

The quickest way is the CLI:

```bash
chroma run --path ./chroma_data --host 0.0.0.0 --port 8000
```

This launches a server that persists to `./chroma_data` and listens on port 8000. (Docker-based deployment is covered in topic 18.)

#### Connecting With HttpClient

```python
import chromadb

client = chromadb.HttpClient(host="localhost", port=8000)

# Confirm connectivity:
print(client.heartbeat())     # nanosecond timestamp from the server

col = client.get_or_create_collection("remote_docs")
col.add(ids=["1"], documents=["served over HTTP"])
print(col.query(query_texts=["http"], n_results=1))
```

#### Connecting With SSL and Headers

```python
import chromadb

client = chromadb.HttpClient(
    host="chroma.example.com",
    port=443,
    ssl=True,
    headers={"Authorization": "Bearer my-secret-token"},
)
```

Authentication headers are how you secure a server (see topic 19).

#### Thin Client Package

For app servers that only call a remote Chroma, install the lighter dependency:

```bash
pip install chromadb-client
```

It provides `HttpClient` / `CloudClient` without bundling the local index engine.

#### Async Client

Chroma also offers an async HTTP client for use in `asyncio` applications:

```python
import asyncio
import chromadb

async def main():
    client = await chromadb.AsyncHttpClient(host="localhost", port=8000)
    col = await client.get_or_create_collection("async_docs")
    await col.add(ids=["1"], documents=["async insert"])
    res = await col.query(query_texts=["async"], n_results=1)
    print(res)

asyncio.run(main())
```

### Chroma Cloud

**Chroma Cloud** is the managed, **serverless** offering. You do not provision or operate servers — compute auto-scales with your query and write volume, and durable storage is backed by object storage. Billing is **usage-based**.

#### Connecting With CloudClient

```python
import chromadb

client = chromadb.CloudClient(
    api_key="ck-...",            # from the Chroma Cloud dashboard
    tenant="your-tenant",
    database="your-database",
)

col = client.get_or_create_collection("prod")
col.add(ids=["1"], documents=["stored in Chroma Cloud"])
```

`CloudClient` automatically handles endpoint resolution, authentication, and multi-tenancy.

#### Cloud Pricing Model (2026)

Chroma Cloud uses transparent, usage-based pricing:

| Dimension | Approximate billing basis |
|-----------|---------------------------|
| Storage | per GB-month on object storage |
| Writes | per unit of write volume |
| Reads/queries | very low per-query cost |
| Free tier | available for getting started |

The serverless model means you pay for what you consume rather than for fixed provisioned capacity. An **Enterprise / Bring-Your-Own-Cloud** plan can deploy Chroma inside your own VPC with a Chroma-managed control plane, multi-region replication, and point-in-time recovery.

### Choosing Between Self-Hosted and Cloud

| Need | Recommendation |
|------|----------------|
| Full control / on-prem / data residency | Self-host `HttpClient` |
| No ops, elastic scale, fast start | Chroma Cloud `CloudClient` |
| Enterprise in your own VPC | Chroma BYOC plan |

### API Symmetry

Crucially, once you have a `client` object — whether `HttpClient` or `CloudClient` — the rest of your code (`create_collection`, `add`, `query`, `get`, `update`, `delete`) is **identical**. You can prototype against a local server and switch to Cloud by swapping the constructor.

### Key Takeaways

- **Client/server mode** runs a Chroma server (`chroma run`) accessed via `HttpClient` (or `AsyncHttpClient`).
- Use SSL and `Authorization` headers to secure remote servers.
- **Chroma Cloud** (`CloudClient`) is serverless, multi-tenant, and billed by usage with a free tier.
- An Enterprise BYOC option deploys Chroma in your own cloud account.
- The collection API is identical across server and cloud — swap only the client constructor.
