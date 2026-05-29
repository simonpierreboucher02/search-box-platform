# Weaviate
## 26. Client Libraries

Weaviate provides official, idiomatic client libraries for **Python, JavaScript/TypeScript, Go, Java, and C#**. Modern clients use **gRPC** for fast queries and batching while falling back to REST/GraphQL for some operations. This topic shows connection patterns and equivalent operations across languages.

### Connection Methods (Python v4)

```python
import weaviate
from weaviate.classes.init import Auth

# Local Docker
client = weaviate.connect_to_local()

# Weaviate Cloud
client = weaviate.connect_to_weaviate_cloud(
    cluster_url="https://my-cluster.weaviate.network",
    auth_credentials=Auth.api_key("YOUR-KEY"),
    headers={"X-OpenAI-Api-Key": "sk-..."},
)

# Custom (Kubernetes, self-hosted with TLS)
client = weaviate.connect_to_custom(
    http_host="weaviate.example.com", http_port=443, http_secure=True,
    grpc_host="grpc.example.com", grpc_port=443, grpc_secure=True,
    auth_credentials=Auth.api_key("YOUR-KEY"),
)

# Always close, or use a context manager
with weaviate.connect_to_local() as client:
    print(client.is_ready())
```

### Python (v4.2x)

The current Python client (4.2x line; latest ~4.21+) is strongly typed with helper classes under `weaviate.classes`.

```python
from weaviate.classes.config import Configure, Property, DataType
from weaviate.classes.query import MetadataQuery, Filter

col = client.collections.use("Article")
col.data.insert({"title": "Hello"})
res = col.query.near_text(
    "greetings", limit=3,
    return_metadata=MetadataQuery(distance=True),
    filters=Filter.by_property("title").like("*Hello*"),
)
```

### JavaScript / TypeScript (v3)

```typescript
import weaviate from 'weaviate-client';

const client = await weaviate.connectToWeaviateCloud(
  'https://my-cluster.weaviate.network',
  {
    authCredentials: new weaviate.ApiKey('YOUR-KEY'),
    headers: { 'X-OpenAI-Api-Key': 'sk-...' },
  },
);

const articles = client.collections.use('Article');
await articles.data.insert({ title: 'Hello' });

const res = await articles.query.nearText('greetings', { limit: 3 });
res.objects.forEach((o) => console.log(o.properties.title));

await client.close();
```

### Go

```go
package main

import (
    "context"
    "github.com/weaviate/weaviate-go-client/v5/weaviate"
)

func main() {
    cfg := weaviate.Config{Host: "localhost:8080", Scheme: "http"}
    client, _ := weaviate.NewClient(cfg)

    ready, _ := client.Misc().ReadyChecker().Do(context.Background())
    _ = ready
}
```

### Java

```java
import io.weaviate.client.Config;
import io.weaviate.client.WeaviateClient;

Config config = new Config("http", "localhost:8080");
WeaviateClient client = new WeaviateClient(config);

var ready = client.misc().readyChecker().run();
System.out.println(ready.getResult());
```

### C# (GA since January 2026)

```csharp
using Weaviate.Client;

var client = new WeaviateClient(new ClientConfig {
    Scheme = "http", Host = "localhost:8080"
});

var ready = await client.Misc.ReadyChecker.DoAsync();
Console.WriteLine(ready);
```

### Feature Parity Overview

| Capability | Python | JS/TS | Go | Java | C# |
|------------|:------:|:-----:|:--:|:----:|:--:|
| gRPC queries/batch | yes | yes | yes | yes | yes |
| Collections API | yes | yes | yes | yes | yes |
| Generative / RAG | yes | yes | yes | yes | yes |
| Reranking | yes | yes | yes | yes | yes |
| Multi-tenancy | yes | yes | yes | yes | yes |
| RBAC management | yes | yes | yes | yes | yes |

The Python and JS/TS clients tend to receive new features first; Go, Java, and C# follow closely.

### Async Python Client

Python also offers an async client for high-concurrency apps:

```python
import weaviate

async with weaviate.use_async_with_local() as aclient:
    col = aclient.collections.use("Article")
    res = await col.query.near_text("greetings", limit=3)
```

### Best Practices

- **Always close** the client (or use a context manager) to release gRPC connections.
- Pin the client to a version compatible with your server release.
- Pass model-provider API keys via **connection headers**, not in the schema.
- Reuse a single client instance across requests; do not reconnect per query.
- Prefer gRPC-capable clients (v4 Python, v3 JS) for performance.

### Key Takeaways

- Official clients exist for Python, JS/TS, Go, Java, and C# (C# GA in 2026).
- Modern clients use gRPC for fast queries and batching.
- Use `connect_to_local` / `connect_to_weaviate_cloud` / `connect_to_custom`.
- Reuse and properly close client instances; pass provider keys via headers.

### References

- Python client: https://docs.weaviate.io/weaviate/client-libraries/python
- All clients: https://docs.weaviate.io/weaviate/client-libraries
