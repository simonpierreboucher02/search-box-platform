# Snowflake
## 3. Getting Started & Setup

This chapter walks through creating an account, understanding the object hierarchy, configuring users/roles/warehouses, and connecting with the main tools so you have a clean, production-shaped foundation.

### Creating an account

Sign up at signup.snowflake.com. You choose:

- **Cloud provider** — AWS, Azure, or GCP.
- **Region** — Geographic location (affects latency, residency, and which cloud features are available).
- **Edition** — Standard, Enterprise, Business Critical, or VPS.

A 30-day free trial includes credits. New accounts get an **ORGADMIN**, **ACCOUNTADMIN**, and a set of system roles described below.

### The object hierarchy

Snowflake objects are organized in a strict containment hierarchy. Names are resolved as `DATABASE.SCHEMA.OBJECT`.

```
Organization
└── Account
    ├── Users, Roles, Warehouses, Resource Monitors  (account-level)
    └── Database
        └── Schema
            ├── Tables / Views / Materialized Views
            ├── Stages / File Formats / Pipes
            ├── Stored Procedures / UDFs
            ├── Streams / Tasks
            └── Sequences / Tags / Policies
```

```sql
-- Fully qualified reference
SELECT * FROM analytics.sales.orders;

-- Set a default context so you can use short names
USE DATABASE analytics;
USE SCHEMA sales;
SELECT * FROM orders;
```

### System-defined roles

Snowflake ships with a built-in role hierarchy. Understanding it is essential before building your own.

| Role | Purpose |
|------|---------|
| **ORGANIZATION** roles (ORGADMIN) | Manage the organization, create accounts. |
| **ACCOUNTADMIN** | Top of the tree; full account control, billing. Use sparingly. |
| **SECURITYADMIN** | Manages users, roles, and grants globally. |
| **USERADMIN** | Creates and manages users and roles. |
| **SYSADMIN** | Creates and owns databases, schemas, warehouses. Build custom roles under it. |
| **PUBLIC** | Default role every user has; pseudo-role for shared objects. |

**Best practice:** Do day-to-day object creation as **SYSADMIN** (or a custom role granted to it), and reserve **ACCOUNTADMIN** for billing and account configuration only.

### Creating warehouses, databases, and roles

```sql
USE ROLE SYSADMIN;

-- A small, cost-controlled warehouse
CREATE WAREHOUSE dev_wh
  WAREHOUSE_SIZE = 'XSMALL'
  AUTO_SUSPEND   = 60
  AUTO_RESUME    = TRUE
  INITIALLY_SUSPENDED = TRUE
  COMMENT = 'Developer workloads';

-- Database and schema
CREATE DATABASE analytics;
CREATE SCHEMA analytics.staging;
CREATE SCHEMA analytics.marts;
```

```sql
-- Create a custom functional role and grant privileges
USE ROLE SECURITYADMIN;

CREATE ROLE analyst_role;

GRANT USAGE ON WAREHOUSE dev_wh        TO ROLE analyst_role;
GRANT USAGE ON DATABASE analytics      TO ROLE analyst_role;
GRANT USAGE ON SCHEMA analytics.marts  TO ROLE analyst_role;
GRANT SELECT ON ALL TABLES IN SCHEMA analytics.marts TO ROLE analyst_role;
-- Future objects inherit grants automatically:
GRANT SELECT ON FUTURE TABLES IN SCHEMA analytics.marts TO ROLE analyst_role;

-- Build the hierarchy and assign a user
GRANT ROLE analyst_role TO ROLE SYSADMIN;
GRANT ROLE analyst_role TO USER jdoe;
```

### Creating users securely

```sql
USE ROLE USERADMIN;

CREATE USER jdoe
  LOGIN_NAME = 'jdoe'
  DEFAULT_ROLE = analyst_role
  DEFAULT_WAREHOUSE = dev_wh
  MUST_CHANGE_PASSWORD = TRUE;

-- Key-pair authentication (preferred over passwords for automation)
ALTER USER svc_etl SET RSA_PUBLIC_KEY = 'MIIBIjANBgkq...';
```

As of 2025–2026, Snowflake enforces stricter authentication defaults: **MFA is strongly encouraged for human users**, and **password-only authentication for programmatic access is being deprecated** in favor of **key-pair** or **OAuth**.

### Tooling and clients

**Snowsight (web UI):** The default interface. Provides SQL worksheets, visual query profiles, dashboards, data preview, role switching, and admin/monitoring pages.

**SnowSQL (CLI):**

```bash
# ~/.snowsql/config
[connections.dev]
accountname = myorg-myaccount
username    = jdoe
authenticator = externalbrowser
warehousename = dev_wh
dbname      = analytics
schemaname  = staging

# Connect using the named connection
snowsql -c dev
```

**Python connector / Snowpark:**

```python
from snowflake.snowpark import Session

connection_parameters = {
    "account":   "myorg-myaccount",
    "user":      "jdoe",
    "authenticator": "externalbrowser",
    "role":      "ANALYST_ROLE",
    "warehouse": "DEV_WH",
    "database":  "ANALYTICS",
    "schema":    "MARTS",
}
session = Session.builder.configs(connection_parameters).create()
print(session.sql("SELECT CURRENT_VERSION()").collect())
```

### Recommended environment layout

A common, scalable pattern separates environments and concerns:

- **Databases by environment**: `RAW`, `DEV`, `PROD` (or a database per domain with env schemas).
- **Warehouses by workload**: `LOADING_WH`, `TRANSFORM_WH`, `BI_WH`, each right-sized.
- **Functional roles** (`ANALYST`, `ENGINEER`, `LOADER`) granted to **access roles** that hold object privileges—the classic two-tier RBAC model.

### Resource monitors (set this up early)

Protect yourself from runaway spend on day one.

```sql
USE ROLE ACCOUNTADMIN;

CREATE RESOURCE MONITOR monthly_budget
  WITH CREDIT_QUOTA = 1000
       FREQUENCY = MONTHLY
       START_TIMESTAMP = IMMEDIATELY
       TRIGGERS
         ON 75  PERCENT DO NOTIFY
         ON 90  PERCENT DO SUSPEND
         ON 100 PERCENT DO SUSPEND_IMMEDIATE;

ALTER WAREHOUSE dev_wh SET RESOURCE_MONITOR = monthly_budget;
```

### Verifying your setup

```sql
SELECT CURRENT_ACCOUNT(), CURRENT_REGION(),
       CURRENT_ROLE(), CURRENT_WAREHOUSE(),
       CURRENT_DATABASE(), CURRENT_SCHEMA();

SHOW WAREHOUSES;
SHOW DATABASES;
SHOW ROLES;
```

### Key Takeaways

- Choose **cloud, region, and edition** at signup; the **object hierarchy** is Account → Database → Schema → Objects.
- Learn the **system roles**: use **SYSADMIN** for objects, **SECURITYADMIN/USERADMIN** for access, and **ACCOUNTADMIN** sparingly.
- Create **right-sized warehouses with auto-suspend**, **custom functional roles** using least-privilege grants (including `FUTURE` grants), and users with **MFA or key-pair auth**.
- Connect via **Snowsight**, **SnowSQL**, the **Python connector/Snowpark**, or drivers.
- Set up **resource monitors** immediately to cap spend, and verify context with `CURRENT_*` functions.
