# Pinecone
## 22. Client SDKs: Python, Node, and Others

Pinecone provides official SDKs in several languages, plus a versioned REST API for anything not covered by a client. This chapter surveys the SDKs, installation, transport options, and idiomatic usage patterns.

### Official SDKs

| Language | Package |
|----------|---------|
| Python | `pinecone` (with optional `pinecone[grpc]`) |
| Node / TypeScript | `@pinecone-database/pinecone` |
| Java | `io.pinecone:pinecone-client` |
| Go | `github.com/pinecone-io/go-pinecone` |
| .NET / C# | `Pinecone.Client` |
| Rust | community/official crate |

All SDKs wrap the same REST/gRPC APIs, so concepts transfer across languages.

### Python SDK

```bash
pip install pinecone           # core (HTTP)
pip install "pinecone[grpc]"   # gRPC transport for higher throughput
pip install "pinecone[asyncio]" # async client
```

> Note: the package was renamed from `pinecone-client` to `pinecone` at v5. Uninstall the old package to avoid conflicts.

```python
from pinecone import Pinecone, ServerlessSpec

pc = Pinecone(api_key="YOUR_KEY")
if not pc.has_index("docs"):
    pc.create_index("docs", dimension=1024, metric="cosine",
                    spec=ServerlessSpec(cloud="aws", region="us-east-1"))
index = pc.Index("docs")
index.upsert(namespace="ns", vectors=[{"id": "a", "values": [0.1]*1024}])
index.query(namespace="ns", vector=[0.1]*1024, top_k=3)
```

gRPC (drop-in, faster for bulk):

```python
from pinecone.grpc import PineconeGRPC
pc = PineconeGRPC(api_key="YOUR_KEY")
index = pc.Index("docs")
```

Async:

```python
import asyncio
from pinecone import PineconeAsyncio

async def main():
    async with PineconeAsyncio(api_key="YOUR_KEY") as pc:
        idx = pc.IndexAsyncio(host="docs-xxxx.svc.pinecone.io")
        await idx.upsert(namespace="ns", vectors=[{"id": "a", "values": [0.1]*1024}])

asyncio.run(main())
```

### Node / TypeScript SDK

```bash
npm install @pinecone-database/pinecone
```

```typescript
import { Pinecone, ServerlessSpec } from '@pinecone-database/pinecone';

const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });

await pc.createIndex({
  name: 'docs',
  dimension: 1024,
  metric: 'cosine',
  spec: { serverless: { cloud: 'aws', region: 'us-east-1' } },
  waitUntilReady: true,
});

const ns = pc.index('docs').namespace('ns');
await ns.upsert([{ id: 'a', values: Array(1024).fill(0.1) }]);
const res = await ns.query({ topK: 3, vector: Array(1024).fill(0.1), includeMetadata: true });
```

### Java (sketch)

```java
import io.pinecone.clients.Pinecone;
import io.pinecone.clients.Index;

Pinecone pc = new Pinecone.Builder(System.getenv("PINECONE_API_KEY")).build();
Index index = pc.getIndexConnection("docs");
index.query(3, queryVector, null, null, null, "ns", null, false, true);
```

### Go (sketch)

```go
pc, _ := pinecone.NewClient(pinecone.NewClientParams{ApiKey: os.Getenv("PINECONE_API_KEY")})
idx, _ := pc.Index(pinecone.NewIndexConnParams{Host: host, Namespace: "ns"})
idx.UpsertVectors(ctx, vectors)
```

### Choosing a Transport (Python)

| Transport | Use when |
|-----------|----------|
| HTTP (default) | General use, simplest |
| gRPC | High-throughput bulk upserts/queries |
| Asyncio | High-concurrency apps (web servers, pipelines) |

### Cross-SDK Best Practices

- **Reuse the client and index handle**; do not reconstruct per request (connection reuse matters for latency).
- **Pin SDK versions** and watch the REST API version they target.
- **Batch writes** and parallelize for ingestion.
- **Handle errors and retries** (rate limits return 429; back off and retry).
- **Read keys from the environment**, never hard-code.
- Prefer the SDK over raw REST unless a feature is SDK-unsupported.

### When to Use Raw REST

- A new API feature not yet in your SDK version.
- Languages without an official SDK.
- Edge/serverless runtimes where you want zero dependencies. Send `X-Pinecone-API-Version`.

### Key Takeaways

- Official SDKs: Python, Node/TS, Java, Go, .NET (plus REST for everything).
- Python offers HTTP, gRPC, and asyncio transports; gRPC is best for bulk.
- Use the new `pinecone` package, not the deprecated `pinecone-client`.
- Reuse clients, batch writes, and handle 429 rate limits with backoff.
- Fall back to versioned REST for unsupported features or unsupported languages.

### References

- Python SDK: https://docs.pinecone.io/reference/python-sdk
- Node SDK: https://github.com/pinecone-io/pinecone-ts-client
