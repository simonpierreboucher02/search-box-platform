# Pinecone
## 19. Security: API Keys, RBAC, and Private Networking

Production vector databases hold sensitive embeddings and metadata. Pinecone provides layered controls: **API keys** with scoped roles, **role-based access control (RBAC)**, **customer-managed encryption keys (CMEK)**, **audit logs**, and **private networking** via PrivateLink. This chapter summarizes how to secure a deployment.

### API Keys

API keys are **project-scoped** credentials for the data and control planes.

- Generate, rotate, and revoke keys in the console (or via the Admin API).
- Keys can carry **roles** that restrict their permissions (e.g. data-plane only, read-only).
- Never embed keys in client-side code or commit them to source control.

```python
import os
from pinecone import Pinecone
pc = Pinecone(api_key=os.environ["PINECONE_API_KEY"])
```

**API key roles** let you issue least-privilege keys. For example, a query-only microservice gets a key that cannot create indexes or delete data.

### Role-Based Access Control (RBAC)

RBAC governs what **members** can do within an organization and project.

| Scope | Example roles |
|-------|---------------|
| Organization | Owner, Billing admin, User |
| Project | Owner/Admin, Editor/Member, Read-only |

Assign the minimum role needed. Combine project-level RBAC with restricted API key roles so both humans and services follow least privilege.

### Authentication for Admin Operations

Programmatic management (projects, keys) uses **service-account style credentials** (client ID + secret that exchange for an access token) rather than a data API key, keeping administrative power separate from runtime data access.

```bash
curl -s "https://api.pinecone.io/admin/projects" \
  -H "Authorization: Bearer $ADMIN_ACCESS_TOKEN" \
  -H "X-Pinecone-API-Version: 2025-10"
```

### Encryption

- **In transit:** all traffic uses TLS.
- **At rest:** data is encrypted by default.
- **CMEK (Customer-Managed Encryption Keys):** on supported plans, bring your own KMS key so you control the encryption key lifecycle and can revoke access. This satisfies stricter compliance requirements.

### Private Networking (PrivateLink)

By default, Pinecone is reached over the public internet (authenticated and encrypted). For stricter network isolation, use **Private Endpoints**:

- **AWS PrivateLink** / **Azure Private Link** establish private connectivity between your VPC/VNet and your Pinecone serverless indexes.
- Traffic stays **off the public internet**, reducing exposure and meeting network-isolation requirements.
- You can restrict an index to accept traffic **only** through private endpoints.

This is configured per project/index on supported plans and is a common requirement for regulated workloads.

### Audit Logs

Audit logs record administrative and access events (key creation, index changes, member changes). Use them for:

- Security monitoring and anomaly detection.
- Compliance evidence (SOC 2, etc.).
- Forensics after an incident.

Export or stream logs to your SIEM where supported.

### Bring Your Own Cloud (BYOC)

For the strictest data-residency and isolation needs, **BYOC** deploys Pinecone's data plane inside *your own* cloud account, so vectors never leave your environment while Pinecone manages the service. This is an enterprise option for sensitive workloads.

### Compliance

Pinecone maintains common enterprise certifications (e.g. SOC 2 Type II, GDPR alignment, and HIPAA support on appropriate plans). Verify current certifications and sign a BAA where PHI is involved.

### Security Checklist

- Use least-privilege API keys with restricted **roles**; rotate regularly.
- Apply **RBAC** so members have only the access they need.
- Separate **environments into projects**; never reuse prod keys in dev.
- Enable **CMEK** and **audit logs** where compliance requires.
- Use **PrivateLink** to keep traffic off the public internet.
- Enable **deletion protection** on critical indexes.
- Store secrets in a manager (not env files in repos); scan for leaked keys.

### Key Takeaways

- API keys are project-scoped and can be role-restricted for least privilege.
- RBAC controls member permissions at org and project levels.
- Encryption is on by default; CMEK gives you key control.
- PrivateLink/Private Endpoints keep traffic off the public internet.
- Use audit logs, BYOC, and compliance features for regulated workloads.

### References

- Security overview: https://docs.pinecone.io/guides/production/security-overview
- CMEK and API key roles: https://www.pinecone.io/blog/strengthening-security-and-control/
