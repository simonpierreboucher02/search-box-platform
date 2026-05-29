# Amazon Redshift
## 3. Getting Started and Setup

### Prerequisites

Before creating a warehouse you need:

- An **AWS account** with permissions for Redshift, IAM, VPC, and S3.
- A **VPC** with subnets (a **subnet group** for provisioned clusters).
- An **IAM role** that Redshift can assume to read from S3, Glue, etc.
- A client: the **Redshift query editor v2** (browser), `psql`, or any
  JDBC/ODBC tool (DBeaver, Tableau, DataGrip).

### Creating an IAM Role for Redshift

Redshift assumes an IAM role to access other AWS services (S3 for `COPY`,
Glue for Spectrum, SageMaker for ML).

```bash
# Trust policy: allow redshift.amazonaws.com to assume the role
cat > trust.json <<'EOF'
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "redshift.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}
EOF

aws iam create-role \
  --role-name RedshiftS3Role \
  --assume-role-policy-document file://trust.json

aws iam attach-role-policy \
  --role-name RedshiftS3Role \
  --policy-arn arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess
```

### Option A: Create a Redshift Serverless Workgroup

Serverless is the fastest way to start. You create a **namespace** (data +
identity) and a **workgroup** (compute config).

```bash
# 1. Create the namespace
aws redshift-serverless create-namespace \
  --namespace-name analytics-ns \
  --admin-username admin \
  --admin-user-password 'ChangeMe!2026' \
  --iam-roles arn:aws:iam::123456789012:role/RedshiftS3Role \
  --db-name dev

# 2. Create the workgroup (base capacity in RPUs)
aws redshift-serverless create-workgroup \
  --workgroup-name analytics-wg \
  --namespace-name analytics-ns \
  --base-capacity 32 \
  --publicly-accessible
```

You can later raise responsiveness with a higher **base-capacity** or cap cost
with `--max-capacity` (MaxRPU). Capacity auto-pauses when idle.

### Option B: Create a Provisioned RA3 Cluster

```bash
aws redshift create-cluster \
  --cluster-identifier analytics-prod \
  --node-type ra3.4xlarge \
  --number-of-nodes 2 \
  --master-username admin \
  --master-user-password 'ChangeMe!2026' \
  --db-name dev \
  --iam-roles arn:aws:iam::123456789012:role/RedshiftS3Role \
  --cluster-subnet-group-name my-subnet-group \
  --vpc-security-group-ids sg-0abc123 \
  --publicly-accessible
```

Use a **single-node** `ra3.xlplus` cluster for cheap experimentation; use
**two or more** nodes for production so MPP parallelism kicks in.

### Connecting to Your Warehouse

**psql** (provisioned cluster endpoint):

```bash
psql "host=analytics-prod.abc123.us-east-1.redshift.amazonaws.com \
      port=5439 dbname=dev user=admin sslmode=require"
```

**Serverless endpoint** uses the workgroup host, e.g.
`analytics-wg.123456789012.us-east-1.redshift-serverless.amazonaws.com:5439`.

**JDBC URL**:

```text
jdbc:redshift://analytics-prod.abc123.us-east-1.redshift.amazonaws.com:5439/dev
```

### The Redshift Data API (no persistent connection)

The **Data API** lets you run SQL over HTTPS using IAM auth — ideal for
Lambda, Step Functions, and serverless apps. No JDBC driver or open port
needed.

```bash
# Provisioned cluster
aws redshift-data execute-statement \
  --cluster-identifier analytics-prod \
  --database dev \
  --db-user admin \
  --sql "SELECT COUNT(*) FROM public.events;"

# Serverless workgroup
aws redshift-data execute-statement \
  --workgroup-name analytics-wg \
  --database dev \
  --sql "SELECT current_date;"
```

Retrieve results asynchronously:

```bash
aws redshift-data get-statement-result --id <statement-id>
```

### Creating Your First Schema and Table

```sql
CREATE SCHEMA IF NOT EXISTS sales_mart;

CREATE TABLE sales_mart.orders (
    order_id     BIGINT          NOT NULL,
    customer_id  BIGINT          NOT NULL,
    order_ts     TIMESTAMP       NOT NULL,
    status       VARCHAR(20),
    total_amount DECIMAL(12,2)
)
DISTSTYLE AUTO          -- let Redshift pick distribution
SORTKEY AUTO;           -- let Redshift pick sort order
```

### Loading a Quick Sample with COPY

```sql
COPY sales_mart.orders
FROM 's3://my-bucket/orders/'
IAM_ROLE 'arn:aws:iam::123456789012:role/RedshiftS3Role'
FORMAT AS CSV
IGNOREHEADER 1
REGION 'us-east-1';
```

### Managing Users and Permissions

```sql
-- Create a role-based access model (RBAC)
CREATE ROLE analyst_role;
GRANT USAGE ON SCHEMA sales_mart TO ROLE analyst_role;
GRANT SELECT ON ALL TABLES IN SCHEMA sales_mart TO ROLE analyst_role;

CREATE USER alice PASSWORD 'StrongPass!9';
GRANT ROLE analyst_role TO alice;
```

### Useful Setup-Time Catalog Queries

```sql
-- Show databases, schemas, tables
SELECT datname FROM pg_database;
SELECT * FROM svv_all_schemas;
SELECT "table", size, tbl_rows FROM svv_table_info ORDER BY size DESC;

-- Confirm attached IAM roles
SELECT * FROM svv_iam_role_states;  -- where available
```

### Pausing, Resuming, and Resizing

```bash
# Pause a provisioned cluster to stop compute billing (storage still billed)
aws redshift pause-cluster --cluster-identifier analytics-prod
aws redshift resume-cluster --cluster-identifier analytics-prod

# Elastic resize: change node count quickly
aws redshift resize-cluster \
  --cluster-identifier analytics-prod \
  --node-type ra3.4xlarge \
  --number-of-nodes 4 \
  --classic false
```

Serverless requires **no pausing** — it idles automatically and resumes on the
next query.

### Networking and Access Tips

- Keep clusters **private** (`--no-publicly-accessible`) and reach them via VPC
  peering, PrivateLink, or a bastion in production.
- Restrict the **security group** to known client CIDRs on port **5439**.
- Always require **SSL** (`sslmode=require`) for client connections.
- Use **enhanced VPC routing** to force `COPY`/`UNLOAD` traffic through your
  VPC.

### Key Takeaways

- Start with **Serverless** (namespace + workgroup) for the fastest, lowest-
  ops path; use **provisioned RA3** for steady, large workloads.
- Create an **IAM role** that Redshift assumes for S3/Glue/SageMaker access and
  attach it at creation time.
- Connect via **query editor v2, JDBC/ODBC, psql, or the Data API**; the Data
  API needs no open ports or drivers.
- Begin tables with **`DISTSTYLE AUTO` / `SORTKEY AUTO`** and load data with
  **`COPY`**, not `INSERT`.
- Use **RBAC roles**, private networking, SSL, and **pause/resume or
  auto-idle** to control access and cost.
