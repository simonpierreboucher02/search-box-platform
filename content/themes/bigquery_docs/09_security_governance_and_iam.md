# Google BigQuery
## 9. Security, Governance & IAM

### Layers of Access Control

BigQuery security is layered — access can be controlled at multiple granularities, and the layers combine (a user must pass **all** applicable checks):

```
Organization / Folder / Project   ← IAM roles
        └── Dataset                ← dataset-level access + IAM
            └── Table / View       ← table-level IAM
                ├── Column         ← column-level security (policy tags)
                └── Row            ← row-level security (access policies)
```

### IAM Roles

Access is granted via **Identity and Access Management (IAM)** roles to users, groups, or service accounts. The key predefined BigQuery roles:

| Role | Grants |
|------|--------|
| `roles/bigquery.dataViewer` | Read data and metadata of tables/views |
| `roles/bigquery.dataEditor` | Read + write data, create/update tables |
| `roles/bigquery.dataOwner` | Full control of datasets/tables, manage ACLs |
| `roles/bigquery.jobUser` | Run jobs (queries, loads, exports) |
| `roles/bigquery.user` | Run jobs + create datasets (common analyst role) |
| `roles/bigquery.admin` | Full administrative control |
| `roles/bigquery.metadataViewer` | View metadata without reading data |

> **Critical distinction:** *seeing data* (`dataViewer`) is separate from *running queries* (`jobUser`). Analysts usually need **both**, or simply `roles/bigquery.user` plus `dataViewer` on the relevant datasets.

```bash
# Grant query + dataset-read at project level
gcloud projects add-iam-policy-binding my-analytics-prod \
  --member="group:analysts@example.com" \
  --role="roles/bigquery.jobUser"

gcloud projects add-iam-policy-binding my-analytics-prod \
  --member="group:analysts@example.com" \
  --role="roles/bigquery.dataViewer"
```

**Best practice:** grant to **groups, not individuals**, follow **least privilege**, and grant at the **narrowest scope** (dataset over project where possible).

### Dataset-Level Access

You can manage access per dataset, independent of project IAM:

```sql
-- Grant a role on a single dataset
GRANT `roles/bigquery.dataViewer`
ON SCHEMA `my-analytics-prod.sales`
TO 'group:sales-team@example.com';

-- Revoke it
REVOKE `roles/bigquery.dataViewer`
ON SCHEMA `my-analytics-prod.sales`
FROM 'group:sales-team@example.com';
```

### Authorized Views

An **authorized view** lets users query results derived from a source dataset **without granting them access to the underlying tables**. The view (not the user) is authorized to read the source data.

```sql
-- 1. Create the view in a separate dataset
CREATE VIEW `my-analytics-prod.reporting.public_orders` AS
SELECT order_id, region, amount   -- omit sensitive columns like customer PII
FROM `my-analytics-prod.sales.orders`;

-- 2. Authorize the view to read the source dataset
GRANT `roles/bigquery.dataViewer`
ON SCHEMA `my-analytics-prod.sales`
TO 'serviceAccount:...';  -- conceptually; in practice you add the view as an authorized view
```

In the Console/CLI you mark the view as an **authorized view** on the source dataset. Users then get `dataViewer` only on `reporting`, never on `sales`. **Authorized datasets** and **authorized routines** extend the same idea to whole datasets and stored procedures/UDFs.

### Column-Level Security (Policy Tags)

**Column-level access control** restricts who can read specific columns using **policy tags** managed in a **taxonomy** (Dataplex/Data Catalog). Access to data protected this way requires **both** dataset permission **and** the policy tag's IAM permission.

```sql
-- Attach a policy tag to a sensitive column
ALTER TABLE `my-analytics-prod.sales.customers`
ALTER COLUMN ssn
SET OPTIONS (
  policy_tags = ['projects/my-analytics-prod/locations/us/taxonomies/123/policyTags/456']
);
```

- A **Data Catalog / Dataplex Policy Tag Admin** manages the taxonomy and grants the **Fine-Grained Reader** role on tags.
- Users lacking the tag permission see an error (or masked data) for that column but can still query the rest of the table.

### Dynamic Data Masking

Combined with policy tags, **dynamic data masking** returns masked values (e.g., hashed, nulled, default) instead of denying access entirely — useful for analysts who need the row but not the raw sensitive value.

```sql
ALTER TABLE `my-analytics-prod.sales.customers`
ALTER COLUMN email
SET OPTIONS (
  policy_tags = ['.../policyTags/email_tag']  -- with a SHA256/last-four masking rule on the tag
);
```

### Row-Level Security (RLS)

**Row-level security** filters which **rows** a user can see, via **row access policies**. A `BigQuery Admin` or `Data Owner` defines a policy with a filter expression (like a `WHERE` clause) and a **grantee list**.

```sql
-- EU analysts can only see EU rows
CREATE ROW ACCESS POLICY eu_filter
ON `my-analytics-prod.sales.orders`
GRANT TO ('group:eu-analysts@example.com')
FILTER USING (region = 'EU');

-- Region-aware policy using the requesting user's identity
CREATE ROW ACCESS POLICY own_region
ON `my-analytics-prod.sales.orders`
GRANT TO ('group:reps@example.com')
FILTER USING (sales_rep = SESSION_USER());
```

When a policy exists, BigQuery automatically grants the **`bigquery.filteredDataViewer`** role to grantees, and policy creation/deletion is **audit-logged** to Cloud Logging.

```sql
-- List and drop policies
DROP ALL ROW ACCESS POLICIES ON `my-analytics-prod.sales.orders`;
```

### Encryption

- **At rest:** all BigQuery data is **encrypted by default** with Google-managed keys.
- **CMEK (Customer-Managed Encryption Keys):** use your own keys in **Cloud KMS** for control over key rotation and revocation — an added layer beyond default encryption (Enterprise/Enterprise Plus).
- **In transit:** encrypted automatically.

```bash
# Create a CMEK-protected dataset
bq mk --dataset \
  --default_kms_key=projects/p/locations/us/keyRings/r/cryptoKeys/k \
  my-analytics-prod:secure_data
```

### Governance: Audit Logs, Catalog & Lineage

- **Cloud Audit Logs** record admin activity and data access — query the `cloudaudit_googleapis_com_data_access` logs to see who ran what.
- **Dataplex / Data Catalog** provides metadata management, search, business glossaries, and **policy tag taxonomies**.
- **Data lineage** tracks how data flows table-to-table, aiding impact analysis and compliance (GDPR, HIPAA, CCPA).
- **VPC Service Controls** create a security perimeter to prevent data exfiltration.

```sql
-- Who queried a sensitive table recently?
SELECT
  protopayload_auditlog.authenticationInfo.principalEmail AS user,
  protopayload_auditlog.methodName,
  timestamp
FROM `my-analytics-prod.logs.cloudaudit_googleapis_com_data_access`
WHERE protopayload_auditlog.resourceName LIKE '%sales.customers%'
ORDER BY timestamp DESC
LIMIT 50;
```

### Key Takeaways

- BigQuery security is **layered**: project/dataset/table **IAM**, plus **column-level** and **row-level** controls that all combine.
- Separate `dataViewer` (read) from `jobUser` (run queries); grant to **groups** with **least privilege** at the **narrowest scope**.
- **Authorized views/datasets/routines** expose derived results without exposing source tables.
- **Policy tags** drive **column-level security** and **dynamic data masking**; **row access policies** drive **row-level security**.
- Data is **encrypted by default**; use **CMEK** (Cloud KMS) for customer-controlled keys.
- Govern with **Audit Logs, Dataplex/Data Catalog, data lineage, and VPC Service Controls** for compliance.
