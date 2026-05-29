# Milvus
## 28. Security, RBAC, and TLS

Production Milvus must be secured with **authentication**, **Role-Based Access Control (RBAC)**, and **TLS encryption**. Together these enforce who can connect, what they can do, and protect data in transit.

### Authentication

Enable user authentication so clients must present credentials. Milvus ships with a default `root` user (default password `Milvus`) — change it immediately.

```yaml
# milvus.yaml
common:
  security:
    authorizationEnabled: true
```

```python
from pymilvus import MilvusClient
client = MilvusClient(uri="http://localhost:19530", token="root:Milvus")

# Change the root password right away
client.update_password(user_name="root",
                       old_password="Milvus",
                       new_password="Str0ng-Passw0rd!")
```

### Managing Users

```python
client.create_user(user_name="alice", password="alice-Secret-1")
client.list_users()
client.update_password("alice", "alice-Secret-1", "new-Secret-2")
client.drop_user(user_name="alice")
```

### RBAC: Roles and Privileges

RBAC grants fine-grained permissions by binding **privileges** to **roles**, then **roles to users**.

```python
# 1. Create a role
client.create_role(role_name="readonly")

# 2. Grant privileges (object type, privilege, object name)
client.grant_privilege(
    role_name="readonly",
    object_type="Collection",
    privilege="Search",
    object_name="articles",
)
client.grant_privilege(role_name="readonly", object_type="Collection",
                       privilege="Query", object_name="articles")

# 3. Bind the role to a user
client.grant_role(user_name="alice", role_name="readonly")

# Inspect
client.describe_role(role_name="readonly")
client.list_roles()
```

### Common Privileges

| Privilege | Allows |
|-----------|--------|
| `Search`, `Query` | Read/search a collection |
| `Insert`, `Delete`, `Upsert` | Write data |
| `CreateCollection`, `DropCollection` | DDL |
| `CreateIndex`, `DropIndex` | Manage indexes |
| `Load`, `Release` | Memory management |
| `*` (all) on `Global` | Admin |

Milvus also provides built-in roles (e.g., `admin`, `public`) and supports **privilege groups** to bundle related privileges in newer versions.

### Built-In Roles

| Role | Scope |
|------|-------|
| `admin` | Full administrative access |
| `public` | Default role assigned to all users (least privilege) |

### TLS Encryption

Encrypt client-server traffic with TLS. Configure certificates server-side:

```yaml
# milvus.yaml — one-way TLS
tls:
  serverPemPath: /milvus/configs/cert/server.pem
  serverKeyPath: /milvus/configs/cert/server.key
  caPemPath: /milvus/configs/cert/ca.pem
common:
  security:
    tlsMode: 1        # 0 = off, 1 = one-way, 2 = two-way (mTLS)
```

Connect with TLS from PyMilvus:

```python
client = MilvusClient(
    uri="https://milvus.example.com:19530",
    token="alice:new-Secret-2",
    secure=True,
    server_pem_path="cert/server.pem",
    server_name="localhost",
)
```

For **mutual TLS (mTLS)** set `tlsMode: 2` and provide client certs.

### Defense in Depth

| Control | Practice |
|---------|----------|
| Network | Run Milvus on a private network/VPC; restrict the proxy port |
| AuthN | Enable `authorizationEnabled`; rotate the root password |
| AuthZ | Least-privilege roles per application/tenant |
| Encryption | TLS in transit; encrypt object storage at rest |
| Secrets | Store tokens/keys in a secret manager, not code |
| Audit | Monitor access logs and metrics |

### Key Takeaways

- Enable authentication (`authorizationEnabled`) and change the default root password immediately.
- RBAC binds privileges → roles → users for least-privilege, fine-grained access control.
- Enable TLS (`tlsMode` 1/2) to encrypt traffic; use mTLS for mutual authentication.
- Combine network isolation, least privilege, encryption at rest, and secret management for defense in depth.
