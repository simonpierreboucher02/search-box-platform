# Pinecone
## 4. Organizations and Projects

Pinecone organizes resources in a hierarchy: **Organization -> Project -> Index -> Namespace**. Getting this structure right early makes access control, billing, and multi-environment workflows clean and secure.

### Organizations

An **organization** is the top-level account. It owns:

- **Billing and plan** (Starter, Standard, Enterprise).
- **Members** and their organization-level roles.
- **Projects** (one or many).
- Organization-wide settings such as SSO/SAML (on higher tiers) and audit logs.

Organization roles typically include **owner** (full control, billing) and **user** (access to assigned projects).

### Projects

A **project** is a logical workspace inside an organization. Each project has:

- Its own set of **indexes**.
- Its own **API keys**.
- Its own **members** and project roles.
- Optional **quotas/limits** (e.g. max indexes, pod limits for legacy).

Projects are the natural boundary for **environments** and **teams**. A common pattern:

```
Organization: acme-ai
├── Project: search-dev      (developers, loose limits)
├── Project: search-staging  (CI/CD, mirrors prod config)
└── Project: search-prod     (locked down, RBAC, private networking)
```

Because API keys are project-scoped, isolating environments into separate projects ensures a leaked dev key cannot touch production data.

### Project Roles (RBAC)

Pinecone supports **role-based access control** at the project level. Typical project roles:

| Role | Capabilities |
|------|--------------|
| **Owner / Admin** | Manage members, API keys, indexes, settings. |
| **Editor / Member** | Create and modify indexes and data. |
| **Read-only** | Query and read; no writes or config changes. |

API keys themselves can also carry **key roles** that restrict the operations they can perform (e.g. data-plane only).

### Working with Projects via API

The Admin API lets you manage projects and keys programmatically (using service-account credentials / client ID + secret rather than a data API key).

```python
from pinecone import Pinecone

# Admin operations use admin credentials, not a project API key
pc = Pinecone(api_key=os.environ["PINECONE_API_KEY"])

# List indexes in the current project
for idx in pc.list_indexes():
    print(idx["name"], idx["dimension"], idx["metric"])
```

```bash
# List projects (Admin API, requires admin auth)
curl -s "https://api.pinecone.io/admin/projects" \
  -H "Authorization: Bearer $ADMIN_ACCESS_TOKEN" \
  -H "X-Pinecone-API-Version: 2025-10"
```

### Choosing a Project Structure

**Recommendations:**

- Use **separate projects per environment** (dev/staging/prod) for isolation.
- Keep **production keys** in a secret manager; rotate them periodically.
- Grant the **least privilege** necessary: read-only keys for query-only services.
- For multitenant SaaS, do **not** create a project per customer; instead use **namespaces within one index** for tenant isolation (covered in the multitenancy chapter).

### Billing and Usage

Billing rolls up to the organization. Usage (storage, read units, write units, inference tokens) is attributable to indexes/projects, which helps with cost allocation and chargeback. Monitor usage in the console or via the metrics endpoints.

### Key Takeaways

- Hierarchy: Organization -> Project -> Index -> Namespace.
- API keys and members are scoped to projects; use projects to isolate environments and teams.
- RBAC applies at the project level; API keys can also have restricted roles.
- For SaaS tenants, prefer namespaces within an index over a project-per-tenant.
- Billing aggregates at the organization; usage is attributable per index/project.

### References

- Pinecone projects: https://docs.pinecone.io/guides/projects/understanding-projects
- Security overview: https://docs.pinecone.io/guides/production/security-overview
