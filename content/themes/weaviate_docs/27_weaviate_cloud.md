# Weaviate
## 27. Weaviate Cloud

**Weaviate Cloud (WCD)** is the fully managed, hosted version of Weaviate. It removes the operational burden of running clusters — provisioning, scaling, upgrades, backups, monitoring, and security — so teams can focus on building AI applications. It is the same Weaviate engine, operated by Weaviate B.V.

### Why Use Weaviate Cloud?

- **No ops**: automatic provisioning, upgrades, and patching.
- **Built-in reliability**: managed backups, replication, and monitoring.
- **Elastic scale**: grow capacity without managing Kubernetes.
- **Security**: managed TLS, API keys, OIDC, and RBAC.
- **Integrated extras**: Weaviate Embeddings, Agents, and an MCP server.

### Service Tiers

| Tier | Description |
|------|-------------|
| **Serverless / Sandbox** | Pay-as-you-go or free sandbox for prototyping and small workloads. |
| **Standard / Professional** | Production clusters with SLAs and dedicated resources. |
| **Enterprise** | Dedicated/private deployments, advanced security (OIDC groups, granular RBAC), compliance. |
| **Bring Your Own Cloud (BYOC)** | Weaviate-managed control plane running in your own cloud account. |

### Creating a Cluster

1. Sign up at the Weaviate Cloud console.
2. Create a cluster (choose region, tier, and modules).
3. Copy the **cluster URL** and **API key**.
4. Connect from any client.

### Connecting

```python
import weaviate
from weaviate.classes.init import Auth

client = weaviate.connect_to_weaviate_cloud(
    cluster_url="https://my-cluster.weaviate.network",
    auth_credentials=Auth.api_key("YOUR-WCD-API-KEY"),
    headers={"X-OpenAI-Api-Key": "sk-..."},   # for vectorizer/generative modules
)
print(client.is_ready())
client.close()
```

```typescript
import weaviate from 'weaviate-client';

const client = await weaviate.connectToWeaviateCloud(
  'https://my-cluster.weaviate.network',
  { authCredentials: new weaviate.ApiKey('YOUR-WCD-API-KEY') },
);
await client.close();
```

### Weaviate Embeddings

Weaviate Cloud offers **Weaviate Embeddings**, a first-party embedding service (e.g., Snowflake Arctic models via `text2vec-weaviate`) so you can vectorize data without managing a separate provider account.

```python
from weaviate.classes.config import Configure

client.collections.create(
    "Doc",
    vector_config=Configure.Vectors.text2vec_weaviate(
        model="Snowflake/snowflake-arctic-embed-l-v2.0",
    ),
)
```

### Weaviate Agents and MCP

In 2026, WCD includes **Weaviate Agents** (pre-built agentic workflows such as query, transformation, and personalization agents) and a secure built-in **Model Context Protocol (MCP) server**, letting AI assistants (Claude, IDEs) read and write Weaviate natively. **Agent Skills** equip coding agents with Weaviate-aware commands.

### Managed Operations

WCD handles, on your behalf:

- **Backups** with incremental + zstd compression (faster, smaller).
- **Monitoring** with built-in observability metrics.
- **Security upgrades**, including OIDC certificate rotation without downtime.
- **Version upgrades** of the Weaviate engine.
- **Replication and high availability** on production tiers.

### Self-Hosted vs. Cloud

| Aspect | Self-hosted | Weaviate Cloud |
|--------|-------------|----------------|
| Ops effort | High | Minimal |
| Control | Full | Managed |
| Data residency | Your infra | Region choice / BYOC |
| Scaling | Manual (K8s) | Managed |
| Cost model | Infra + people | Subscription/usage |
| Compliance | Your responsibility | Managed (enterprise) |

### Best Practices

- Use a **sandbox** for prototyping, then promote to a production tier.
- Restrict API keys with **RBAC**; use **OIDC groups** for teams (enterprise).
- Choose a region close to your application for low latency.
- Use **Weaviate Embeddings** to simplify the stack, or bring your own provider keys via headers.
- Monitor usage and set alerts via the console.

### Key Takeaways

- Weaviate Cloud is the managed version of the same engine, removing ops overhead.
- Tiers range from free sandbox to enterprise and BYOC.
- Connect with `connect_to_weaviate_cloud` using your cluster URL and API key.
- WCD adds Weaviate Embeddings, Agents, and a built-in MCP server.

### References

- Weaviate Cloud: https://weaviate.io/developers/wcs
- Connect to WCD: https://docs.weaviate.io/cloud
