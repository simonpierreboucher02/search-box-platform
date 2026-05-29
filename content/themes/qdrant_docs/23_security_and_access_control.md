# Qdrant
## Security and Access Control

Securing a Qdrant deployment is paramount for protecting sensitive vector data, controlling access, encrypting communications, and maintaining an auditable trail for compliance. This chapter provides an exhaustive overview of Qdrant's security mechanisms, detailing how to implement robust security measures for both self-hosted and Qdrant Cloud deployments. It covers API key authentication, network binding, TLS encryption, comprehensive audit logging, and advanced granular access control through JSON Web Tokens (JWTs).

In the context of modern AI applications, where Qdrant often serves as the core vector database for **embeddings**, **Approximate Nearest Neighbor (ANN)** search, and **Hierarchical Navigable Small World (HNSW)** indexing, robust security is non-negotiable. These applications, ranging from **Retrieval Augmented Generation (RAG)** systems to sophisticated **AI Agents** and **Memory systems**, rely on Qdrant to store and retrieve high-dimensional vectors representing complex data. Unauthorized access or data breaches can compromise the integrity of these AI systems, leading to incorrect responses, data leakage, or system manipulation. Therefore, understanding and implementing Qdrant's security features is critical for building secure and reliable **LLM architectures** and ensuring the trustworthiness of **semantic retrieval** and **hybrid retrieval** operations.

### Secure Your Instance

Qdrant deployments, particularly self-hosted open-source instances, are not secure by default. They are typically configured to accept connections from all network interfaces without authentication, making them vulnerable to unauthorized access if exposed to the internet. Qdrant Cloud deployments, conversely, are inherently secure and production-ready, with security features enabled by default. For self-hosted instances, explicit configuration is essential before moving to production. The following steps are strongly recommended to secure a Qdrant instance:

1.  **Authentication**: Implement API key authentication to prevent unauthorized access to your Qdrant instance.
2.  **Audit Logging**: Enable audit logging to record all API operations, crucial for compliance, forensic analysis, and monitoring.
3.  **Network Bind**: Restrict network access by binding Qdrant to a specific network interface or IP address. For local development, binding to `127.0.0.1` prevents external access. In production, binding to a private network interface or IP is recommended.
4.  **TLS Encryption**: Encrypt all traffic to and from Qdrant using Transport Layer Security (TLS) to protect data in transit.

### Authentication

Authentication is the primary line of defense for a Qdrant instance, controlling who can interact with the database. By default, self-hosted Qdrant instances accept requests from any source. Enabling API key authentication is the foundational step to secure your deployment. Qdrant supports several types of API keys, each offering different levels of access:

*   **Admin API Key**: Provides full administrative access to all operations and collections within the Qdrant instance. This key should be treated with the highest level of security.
*   **Read-Only API Key**: Grants read-only access to all operations and collections. This is ideal for applications or users that only need to query data without modifying it.
*   **Granular Access API Keys**: These keys offer fine-grained control, allowing administrators to define specific read or write permissions for individual collections. This capability is fundamental for implementing **Role-Based Access Control (RBAC)**.

#### Authenticate with an API Key

To authenticate with any API key (admin, read-only, or granular), the key must be provided in the `api-key` request header. Alternatively, for JWT-based authentication, the `Authorization: Bearer` header can be used.

**Example using `api-key` header (cURL):**

```bash
curl -X GET https://xyz-example.eu-central.aws.cloud.qdrant.io:6333 \
   --header 'api-key: your_api_key_here'
```

**Example using `api-key` (Python):**

```python
from qdrant_client import QdrantClient

client = QdrantClient(
    url="https://xyz-example.eu-central.aws.cloud.qdrant.io:6333",
    api_key="your_api_key_here",
)
```

**Example using `Authorization: Bearer` header (cURL):**

```bash
curl -X GET https://xyz-example.eu-central.aws.cloud.qdrant.io:6333 \
   --header 'Authorization: Bearer your_token_here'
```

**Example using `Authorization: Bearer` (Python):**

```python
from qdrant_client import QdrantClient

client = QdrantClient(
    url="https://xyz-example.eu-central.aws.cloud.qdrant.io:6333",
    auth_token_provider=lambda: "your_token_here",
)
```

#### Admin API Key

Introduced in Qdrant v1.2.0, the Admin API Key is configured via the `api_key` setting in the Qdrant configuration file or through the `QDRANT__SERVICE__API_KEY` environment variable. It grants comprehensive access to all Qdrant functionalities. It is crucial to use TLS encryption when transmitting this key to prevent interception.

**Configuration Example (YAML):**

```yaml
service:
  api_key: your_secret_api_key_here
```

**Environment Variable Example (Docker):**

```bash
docker run -p 6333:6333 \
     -e QDRANT__SERVICE__API_KEY=your_secret_api_key_here \
     qdrant/qdrant
```

Internal communication channels, such as the gRPC port 6335 used in distributed mode, are not protected by API keys or bearer tokens. These ports must be secured at the network level, ensuring they are not publicly accessible and are restricted to inter-node communication.

##### Rotate an Admin API Key

Qdrant v1.17.0 introduced a mechanism for rotating Admin API keys without downtime in distributed deployments. This involves using an `alt_api_key` setting to temporarily enable a second API key that functions identically to the primary `api_key`.

**Rotation Steps:**

1.  Configure each peer with the new key as `alt_api_key`. Perform a rolling restart, restarting one peer at a time to avoid service interruption. During this phase, both the old and new API keys are valid.
2.  Update all clients to use the new API key.
3.  Execute another rolling restart of the peers, promoting the new key to `api_key` and removing `alt_api_key`.

It is important to note that JWT tokens are bound to the key used for their signing and will become invalid after an API key rotation, requiring their re-creation.

#### Read-Only API Key

Available since Qdrant v1.7.0, the Read-Only API Key provides restricted access, allowing only read operations on the instance. This is particularly useful for consumer applications or analytical tools that should not have the ability to modify data. It can be configured via `read_only_api_key` in the configuration file or `QDRANT__SERVICE__READ_ONLY_API_KEY` environment variable.

**Configuration Example (YAML):**

```yaml
service:
  read_only_api_key: your_secret_read_only_api_key_here
```

Admin and read-only API keys can be active concurrently, providing flexibility in access management.

#### Granular Access API Keys and RBAC with JWT

Starting from Qdrant v1.9.0, granular access API keys enable sophisticated **Role-Based Access Control (RBAC)** by leveraging **JSON Web Tokens (JWT)**. This allows for precise control over permissions, granting read or write access to specific collections. This is particularly relevant for multi-tenant AI applications or systems with diverse user roles, where different **AI Agents** or **Memory systems** might require varying levels of access to distinct vector collections.

On Qdrant Cloud, JWT-based granular access is enabled by default. For self-hosted instances, it requires enabling the `jwt_rbac` feature in the configuration alongside an `api_key`.

**Configuration Example (YAML):**

```yaml
service:
  api_key: your_secret_api_key_here
  jwt_rbac: true
```

The `api_key` used in this configuration is critical for encoding and decoding JWTs; its security is paramount. Any change to this `api_key` will invalidate all existing JWTs.

##### Generating JSON Web Tokens

JWTs can be generated using the Admin API key and various libraries (e.g., PyJWT for Python, jsonwebtoken for JavaScript/Rust) or the Qdrant Web UI. Qdrant uses the HS256 algorithm for decoding tokens.

**JWT Header Example:**

```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

**JWT Payload Configuration:**

The JWT payload defines the token's functionality through various claims:

*   **`exp` (Expiration Time)**: A Unix timestamp specifying when the token becomes invalid. Qdrant includes a 30-second leeway for clock skew.

    ```json
    {
      "exp": 1640995200 // Example: January 1, 2022 00:00:00 UTC
    }
    ```

*   **`value_exists` (Conditional Validation)**: This claim allows token validation against existing data within a collection. If a point matching the specified key-value pairs exists, the token is valid. This is highly effective for token revocation without changing the `api_key`.

    ```json
    {
      "value_exists": {
        "collection": "users",
        "matches": [
          { "key": "user_id", "value": "andrey" },
          { "key": "role", "value": "manager" }
        ]
      }
    }
    ```

    In this scenario, changing the `role` of user 
"andrey" to something other than "manager" would invalidate the token.

*   **`access` (Access Level)**: Defines the permissions granted by the token. If omitted, `manage` access is assumed. It can grant global read-only (`r`) or manage (`m`) access, or specific read-write (`rw`) or read-only (`r`) access to individual collections.

    **Global Read-Only Access:**

    ```json
    {
      "access": "r"
    }
    ```

    **Collection-Specific Read-Write Access:**

    ```json
    {
      "access": [
        {
          "collection": "my_collection",
          "access": "rw"
        }
      ]
    }
    ```

##### Signing the Token

To ensure validity, the generated JWT must be signed with the `api_key` configured in Qdrant. This allows Qdrant to verify the token's authenticity. Token generation is an offline, client-side process that does not require direct communication with the Qdrant instance.

**Example using `jwt-cli`:**

```bash
jwt encode --payload '{
  "access": "r",
  "exp": 1766055305
}' --secret 'your-api-key'
```

#### Table of Access

The following table summarizes the actions permitted or denied based on different access levels. This also applies to API keys, where an `api_key` maps to `manage` access and a `read_only_api_key` maps to `read-only` access.

| Action                        | `manage` | `read-only` | `collection read-write` | `collection read-only` |
| :---------------------------- | :------: | :---------: | :---------------------: | :--------------------: |
| list collections              |    ✅    |     ✅      |           🟡            |           🟡           |
| get collection info           |    ✅    |     ✅      |           ✅            |           ✅           |
| create collection             |    ✅    |     ❌      |           ❌            |           ❌           |
| delete collection             |    ✅    |     ❌      |           ❌            |           ❌           |
| update collection params      |    ✅    |     ❌      |           ❌            |           ❌           |
| get collection cluster info   |    ✅    |     ✅      |           ✅            |           ✅           |
| collection exists             |    ✅    |     ✅      |           ✅            |           ✅           |
| update collection cluster setup |    ✅    |     ❌      |           ❌            |           ❌           |
| update aliases                |    ✅    |     ❌      |           ❌            |           ❌           |
| list collection aliases       |    ✅    |     ✅      |           🟡            |           🟡           |
| list aliases                  |    ✅    |     ✅      |           🟡            |           🟡           |
| create shard key              |    ✅    |     ❌      |           ❌            |           ❌           |
| delete shard key              |    ✅    |     ❌      |           ❌            |           ❌           |
| create payload index          |    ✅    |     ❌      |           ✅            |           ❌           |
| delete payload index          |    ✅    |     ❌      |           ✅            |           ❌           |
| list collection snapshots     |    ✅    |     ✅      |           ✅            |           ✅           |
| create collection snapshot    |    ✅    |     ❌      |           ✅            |           ❌           |
| delete collection snapshot    |    ✅    |     ❌      |           ✅            |           ❌           |
| download collection snapshot  |    ✅    |     ✅      |           ✅            |           ✅           |
| upload collection snapshot    |    ✅    |     ❌      |           ❌            |           ❌           |
| recover collection snapshot   |    ✅    |     ❌      |           ❌            |           ❌           |
| list shard snapshots          |    ✅    |     ✅      |           ✅            |           ✅           |
| create shard snapshot         |    ✅    |     ❌      |           ✅            |           ❌           |
| delete shard snapshot         |    ✅    |     ❌      |           ✅            |           ❌           |
| download shard snapshot       |    ✅    |     ✅      |           ✅            |           ✅           |
| upload shard snapshot         |    ✅    |     ❌      |           ❌            |           ❌           |
| recover shard snapshot        |    ✅    |     ❌      |           ❌            |           ❌           |
| list full snapshots           |    ✅    |     ✅      |           ❌            |           ❌           |
| create full snapshot          |    ✅    |     ❌      |           ❌            |           ❌           |
| delete full snapshot          |    ✅    |     ❌      |           ❌            |           ❌           |
| download full snapshot        |    ✅    |     ✅      |           ❌            |           ❌           |
| get cluster info              |    ✅    |     ✅      |           ❌            |           ❌           |
| recover raft state            |    ✅    |     ❌      |           ❌            |           ❌           |
| delete peer                   |    ✅    |     ❌      |           ❌            |           ❌           |
| get point                     |    ✅    |     ✅      |           ✅            |           ✅           |
| get points                    |    ✅    |     ✅      |           ✅            |           ✅           |
| upsert points                 |    ✅    |     ❌      |           ✅            |           ❌           |
| update points batch           |    ✅    |     ❌      |           ✅            |           ❌           |
| delete points                 |    ✅    |     ❌      |           ✅            |           ❌           |
| update vectors                |    ✅    |     ❌      |           ✅            |           ❌           |
| delete vectors                |    ✅    |     ❌      |           ✅            |           ❌           |
| set payload                   |    ✅    |     ❌      |           ✅            |           ❌           |
| overwrite payload             |    ✅    |     ❌      |           ✅            |           ❌           |
| delete payload                |    ✅    |     ❌      |           ✅            |           ❌           |
| clear payload                 |    ✅    |     ❌      |           ✅            |           ❌           |
| scroll points                 |    ✅    |     ✅      |           ✅            |           ✅           |
| query points                  |    ✅    |     ✅      |           ✅            |           ✅           |
| search points                 |    ✅    |     ✅      |           ✅            |           ✅           |
| search groups                 |    ✅    |     ✅      |           ✅            |           ✅           |
| recommend points              |    ✅    |     ✅      |           ✅            |           ✅           |
| recommend groups              |    ✅    |     ✅      |           ✅            |           ✅           |
| discover points               |    ✅    |     ✅      |           ✅            |           ✅           |
| count points                  |    ✅    |     ✅      |           ✅            |           ✅           |
| version                       |    ✅    |     ✅      |           ✅            |           ✅           |
| readyz, healthz, livez        |    ✅    |     ✅      |           ✅            |           ✅           |
| telemetry                     |    ✅    |     ✅      |           ❌            |           ❌           |
| metrics                       |    ✅    |     ✅      |           ❌            |           ❌           |

### Audit Logging

Introduced in Qdrant v1.17.0, audit logging provides a critical security feature by recording all API operations that involve authentication or authorization. These logs are written in JSON format, offering a detailed trail for compliance, security analysis, and forensic investigations. This is particularly important for regulatory compliance in various industries and for understanding how **AI Agents** interact with the vector database.

Audit logging is not enabled by default and requires explicit configuration. The following parameters can be set:

**Configuration Example (YAML):**

```yaml
audit:
  enabled: true
  dir: ./storage/audit
  rotation: daily
  max_log_files: 7
  trust_forwarded_headers: false # Set to true only if behind a trusted reverse proxy
```

*   **`enabled`**: Boolean, enables or disables audit logging.
*   **`dir`**: Specifies the directory where audit log files will be stored.
*   **`rotation`**: Defines the log rotation frequency (`daily` or `hourly`).
*   **`max_log_files`**: The maximum number of log files to retain. Older files are deleted upon exceeding this limit.
*   **`trust_forwarded_headers`**: If `true`, Qdrant will use the `X-Forwarded-For` header to determine the client IP. This should only be enabled when Qdrant is behind a trusted reverse proxy or load balancer, as enabling it otherwise can allow IP spoofing.

Audit logs can be verbose and consume significant disk space, so proper planning for storage is essential.

#### Tracing IDs

Qdrant v1.18.0 introduced support for tracing IDs, allowing individual requests to be tagged with a unique identifier. When audit logging is enabled, this tracing ID is included in the log entry, facilitating the correlation of client-side operations with their corresponding audit records. Qdrant extracts the tracing ID from `x-request-id`, `x-tracing-id`, or `traceparent` headers, in that order.

**Example with `x-request-id` (cURL):**

```bash
curl -X GET http://localhost:6333/collections \
    --header 'api-key: your_api_key_here' \
    --header 'x-request-id: my-trace-id'
```

#### Query Audit Logs

Audit logs can be queried via the `/audit/logs` API endpoint (requiring `manage`-level access). This API allows retrieval of log entries, with options for limiting results, filtering by time ranges, and filtering by specific field values.

**Example Query (cURL):**

```bash
curl -X POST 'https://YOUR-CLUSTER-URL:6333/audit/logs' \
  -H 'api-key: QDRANT_API_KEY' \
  -H 'Content-Type: application/json' \
  -d '{}'
```

By default, the API returns the 100 most recent entries. The `limit` parameter can adjust this (up to 10,000). In distributed clusters, results are aggregated from all nodes. The `timeout` query parameter controls the wait time for remote peers.

Each audit log entry contains fields such as `timestamp`, `method`, `auth_type`, `result` (`ok` or `denied`), `subject` (for JWTs), `remote` (client IP), `collection`, `tracing_id`, and `error` (if access was denied).

**Narrowing Results with Time Ranges and Filters:**

*   **Time Ranges**: Use `time_from` (inclusive) and `time_to` (exclusive) parameters to specify a time window.
*   **Filters**: The `filters` parameter accepts a dictionary of field-value pairs for exact-match filtering. Multiple pairs are combined with a logical AND. Filter field names are case-sensitive.

**Example Filtered Query (cURL):**

```bash
curl -X POST 'https://YOUR-CLUSTER-URL:6333/audit/logs' \
  -H 'api-key: QDRANT_API_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "limit": 50,
    "time_from": "2026-03-26T00:00:00Z",
    "time_to": "2026-03-27T00:00:00Z",
    "filters": {
      "result": "denied",
      "collection": "my_collection"
    }
  }'
```

### Network Bind

By default, self-hosted Qdrant deployments bind to all available network interfaces, potentially exposing the instance to the public internet. To mitigate this risk, it is crucial to bind Qdrant to a specific interface or IP address. This is a fundamental step in securing the deployment, especially for instances hosting sensitive **embeddings** or critical **AI infrastructure**.

*   **Local Development**: Bind to `127.0.0.1` to restrict access to the local machine only.
*   **Production Deployments**: Bind to a private network interface or IP address to ensure Qdrant is only accessible within a trusted network segment.

**Example with Docker:**

```bash
docker run -p 127.0.0.1:6333:6333 qdrant/qdrant
```

For other deployment types, the `service.host` configuration parameter or the `QDRANT__SERVICE__HOST` environment variable can be used.

**Configuration Example (YAML):**

```yaml
service:
  host: 127.0.0.1
```

Qdrant Cloud deployments are inherently secure, publicly accessible via managed endpoints, and offer client IP restrictions for additional security.

### TLS Encryption

TLS (Transport Layer Security) encryption is essential for protecting data in transit between clients and the Qdrant instance. By default, Qdrant connections are unencrypted, making them vulnerable to eavesdropping and Man-in-the-Middle (MitM) attacks. Enabling TLS ensures that all communication, including sensitive vector data and API keys, is encrypted.

TLS support was introduced in Qdrant v1.2.0. To enable it, you need a valid certificate and private key (typically in `.pem` format). For development, self-signed certificates can be generated using tools like `mkcert`.

**Configuration Example (YAML):**

```yaml
service:
  enable_tls: true

tls:
  cert: ./tls/cert.pem
  key: ./tls/key.pem
```

*   **`service.enable_tls`**: Set to `true` to enable HTTPS for REST and gRPC APIs.
*   **`tls.cert`**: Path to the server certificate chain file.
*   **`tls.key`**: Path to the server private key file.

For distributed Qdrant clusters, TLS can also be enabled for inter-peer communication:

**Inter-cluster TLS Configuration (YAML):**

```yaml
cluster:
  p2p:
    enable_tls: true
```

With TLS enabled, clients must use HTTPS for connections:

**Example HTTPS Connection (cURL):**

```bash
curl -X GET https://localhost:6333
```

Qdrant supports certificate rotation with a default refresh time of one hour (configurable via `tls.cert_ttl`), allowing updated certificates to be picked up without restarting the instance. Client certificate validation can also be enabled on the server against a local Certificate Authority (CA) by setting `service.verify_https_client_certificate` to `true` and specifying `tls.ca_cert`.

### Hardening

Beyond authentication, network binding, and TLS, further hardening measures can significantly reduce the attack surface of a Qdrant deployment. These practices are crucial for maintaining the security posture of systems handling sensitive **embeddings** and supporting **LLM architectures**.

1.  **Run as a Non-Root User**: Running Qdrant containers with reduced privileges mitigates the risk of container breakout vulnerabilities. Qdrant does not require root privileges. Options include using the `qdrant/qdrant:<version>-unprivileged` Docker image, specifying `--user=1000:2000` with `docker run`, or setting `runAsUser: 1000` in Kubernetes (default for Qdrant Helm chart).
2.  **Read-Only Root Filesystem**: Configuring Qdrant with a read-only root filesystem prevents unauthorized modification of system files. As long as mounted volumes are used for `/qdrant/storage` and `/qdrant/snapshots`, Qdrant can operate normally while restricting write access elsewhere. This can be achieved with `--read-only` in `docker run` or `readOnlyRootFilesystem: true` in Kubernetes.
3.  **Block External Network Access**: Restricting Qdrant's outbound network access can prevent Server-Side Request Forgery (SSRF) attacks. Single-node Qdrant instances typically do not require outbound network access. Multi-node clusters only need to communicate with other Qdrant nodes on TCP ports 6333, 6334, and 6335. This can be implemented using Docker internal networks or Kubernetes `NetworkPolicy`.

These hardening techniques, along with others like dropping Linux capabilities, contribute to a more secure and resilient Qdrant deployment.

### Conclusion

Implementing robust security and access control in Qdrant is a multi-faceted process that involves careful configuration of authentication, network settings, encryption, and operational hardening. For self-hosted deployments, these measures are critical to ensure data integrity, confidentiality, and availability, especially when dealing with sensitive **embeddings** and supporting advanced **AI Agents** and **LLM architectures**. Qdrant Cloud simplifies many of these concerns by providing a secure-by-default environment. By following the guidelines outlined in this chapter, users can establish a strong security posture for their Qdrant instances, safeguarding their vector data and AI applications.

### References

[1] Qdrant Documentation: Security. [https://qdrant.tech/documentation/security/](https://qdrant.tech/documentation/security/)
[2] Qdrant Documentation: Authentication (Cloud). [https://qdrant.tech/documentation/cloud/authentication/](https://qdrant.tech/documentation/cloud/authentication/)
[3] Qdrant Documentation: Client IP Restrictions (Cloud). [https://qdrant.tech/documentation/cloud/configure-cluster/](https://qdrant.tech/documentation/cloud/configure-cluster/)
[4] Qdrant Articles: Implementing Role-Based Access Control (RBAC). [https://qdrant.tech/articles/data-privacy/](https://qdrant.tech/articles/data-privacy/)
[5] JSON Web Tokens (JWT). [https://jwt.io/](https://jwt.io/)
[6] Role-based access control (RBAC). [https://en.wikipedia.org/wiki/Role-based_access_control](https://en.wikipedia.org/wiki/Role-based_access_control)
