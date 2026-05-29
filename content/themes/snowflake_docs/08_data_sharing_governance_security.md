# Snowflake
## 8. Data Sharing, Governance & Security (RBAC, Masking)

Snowflake centralizes data, so governance and security are first-class. This chapter covers **secure data sharing** (including the Marketplace), **role-based access control**, **dynamic data masking**, **row-access policies**, **tag-based governance**, and the **monitoring/encryption** that underpin compliance.

### Secure Data Sharing

Snowflake's **Secure Data Sharing** lets a provider grant a consumer live, read-only access to data **without copying it**—the consumer queries the provider's micro-partitions directly, and there is no storage cost to the consumer. Sharing is metadata-driven and near-instant.

```sql
-- Provider: create a share and grant objects to it
USE ROLE ACCOUNTADMIN;
CREATE SHARE sales_share;
GRANT USAGE ON DATABASE analytics            TO SHARE sales_share;
GRANT USAGE ON SCHEMA analytics.marts        TO SHARE sales_share;
GRANT SELECT ON VIEW analytics.marts.sv_kpis TO SHARE sales_share;  -- secure views recommended

-- Grant the share to a consumer account
ALTER SHARE sales_share ADD ACCOUNTS = consumer_org.consumer_account;
```

```sql
-- Consumer: mount the share as a read-only database
CREATE DATABASE shared_sales FROM SHARE provider_org.provider_account.sales_share;
SELECT * FROM shared_sales.marts.sv_kpis;
```

Related capabilities:

- **Listings & the Snowflake Marketplace** — Publish data products publicly or privately; consumers get instant, live access.
- **Reader accounts** — Share with parties that don't have Snowflake (provider pays for their compute).
- **Data Clean Rooms** — Privacy-preserving collaboration where parties analyze combined data without exposing raw rows.
- **Cross-region/cross-cloud sharing** via replication.

Always share through **secure views/UDFs** so consumers can't see the underlying base tables or query definitions.

### Role-Based Access Control (RBAC)

All access in Snowflake flows through **roles**: privileges are granted to roles, roles are granted to users (and to other roles, forming a hierarchy). A user activates one role at a time but inherits privileges down the hierarchy.

**Recommended two-tier model:**

- **Access roles** own object privileges (e.g., `analytics_marts_read`, `analytics_marts_write`).
- **Functional roles** map to job functions (e.g., `analyst`, `data_engineer`) and are granted the appropriate access roles.

```sql
USE ROLE SECURITYADMIN;

-- Access role: read on a schema (incl. future tables)
CREATE ROLE analytics_marts_read;
GRANT USAGE ON DATABASE analytics             TO ROLE analytics_marts_read;
GRANT USAGE ON SCHEMA analytics.marts         TO ROLE analytics_marts_read;
GRANT SELECT ON ALL TABLES IN SCHEMA analytics.marts    TO ROLE analytics_marts_read;
GRANT SELECT ON FUTURE TABLES IN SCHEMA analytics.marts TO ROLE analytics_marts_read;

-- Functional role inherits the access role
CREATE ROLE analyst;
GRANT ROLE analytics_marts_read TO ROLE analyst;
GRANT ROLE analyst TO ROLE SYSADMIN;     -- keep SYSADMIN at top of custom tree
GRANT ROLE analyst TO USER jdoe;
```

Use **managed access schemas** (`WITH MANAGED ACCESS`) so only the schema owner (not object owners) can grant privileges—centralizing control. Apply **least privilege** throughout and audit with `SHOW GRANTS`.

### Dynamic Data Masking (column-level security)

A **masking policy** transforms column values at query time based on the querying role, protecting PII without duplicating data. (Enterprise+.)

```sql
CREATE MASKING POLICY email_mask AS (val STRING) RETURNS STRING ->
  CASE
    WHEN CURRENT_ROLE() IN ('PII_READER', 'ACCOUNTADMIN') THEN val
    ELSE REGEXP_REPLACE(val, '.+@', '****@')   -- mask the local part
  END;

ALTER TABLE customers MODIFY COLUMN email
  SET MASKING POLICY email_mask;
```

Privileged roles see the real value; everyone else sees the masked output. Policies are reusable across columns and tables.

### Row-Access Policies (row-level security)

Row-access policies restrict **which rows** a role can see, enabling multi-tenant and regional isolation.

```sql
CREATE ROW ACCESS POLICY region_policy AS (region STRING) RETURNS BOOLEAN ->
  EXISTS (
    SELECT 1 FROM entitlements e
    WHERE e.role_name = CURRENT_ROLE()
      AND e.region    = region
  );

ALTER TABLE orders ADD ROW ACCESS POLICY region_policy ON (region);
```

### Tag-based governance (classify once, enforce everywhere)

**Object tags** label columns/objects (e.g., `pii = 'email'`); **tag-based policies** automatically apply masking/row policies wherever a tag appears—scaling governance to thousands of assets.

```sql
CREATE TAG pii;
ALTER TABLE customers MODIFY COLUMN email SET TAG pii = 'email';

-- Attach a masking policy to the tag: any column tagged pii is masked automatically
ALTER TAG pii SET MASKING POLICY email_mask;
```

Snowflake also offers **automatic data classification** to discover and tag sensitive columns, and **Data Metric Functions (DMFs)** to monitor data quality at scale.

### Auditing and monitoring

```sql
-- Who queried what (account-wide, last 7 days)
SELECT user_name, role_name, query_type, start_time, query_text
FROM SNOWFLAKE.ACCOUNT_USAGE.QUERY_HISTORY
WHERE start_time >= DATEADD(day, -7, CURRENT_TIMESTAMP());

-- Login attempts (detect anomalies / brute force)
SELECT user_name, client_ip, is_success, error_message, event_timestamp
FROM SNOWFLAKE.ACCOUNT_USAGE.LOGIN_HISTORY
WHERE event_timestamp >= DATEADD(day, -7, CURRENT_TIMESTAMP());

-- Object access lineage
SELECT * FROM SNOWFLAKE.ACCOUNT_USAGE.ACCESS_HISTORY
WHERE query_start_time >= DATEADD(day, -1, CURRENT_TIMESTAMP());
```

### Encryption and network security

- **Encryption** — All data is encrypted **at rest and in transit** by default, with automatic key rotation (hierarchical key model). **Business Critical** adds **Tri-Secret Secure** (customer-managed keys).
- **Authentication** — Enforce **MFA**, **SSO/SAML**, and **key-pair/OAuth** for services; password-only programmatic auth is being deprecated.
- **Network policies** — Restrict access by IP allowlists; use **private connectivity** (AWS PrivateLink / Azure Private Link / Google Private Service Connect).
- **Compliance** — Business Critical supports HIPAA, PCI DSS, FedRAMP, and similar regimes.

```sql
CREATE NETWORK POLICY corp_only
  ALLOWED_IP_LIST = ('203.0.113.0/24');
ALTER ACCOUNT SET NETWORK_POLICY = corp_only;
```

### Key Takeaways

- **Secure Data Sharing** gives consumers live, read-only, zero-copy access; extend via the **Marketplace**, **reader accounts**, and **clean rooms**—always through **secure views**.
- Model access with **two-tier RBAC** (access roles + functional roles), least privilege, and **managed access schemas**.
- Protect data with **dynamic data masking** (columns), **row-access policies** (rows), and **tag-based policies** that scale governance via classify-once-enforce-everywhere.
- Audit using **`ACCOUNT_USAGE`** views (query, login, access history) and **Data Metric Functions** for quality.
- Encryption is **always on** (Tri-Secret Secure on Business Critical); enforce **MFA/SSO/key-pair**, **network policies**, and **private connectivity** for compliance.
