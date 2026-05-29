# Amazon Redshift
## 9. Security, Monitoring, and Redshift ML

### Security Layers

Redshift security spans network, identity, authorization, and data protection.

| Layer            | Controls                                               |
|------------------|--------------------------------------------------------|
| Network          | VPC, security groups, subnet groups, PrivateLink       |
| Authentication   | DB users/passwords, IAM auth, federated SSO (IdC/SAML) |
| Authorization    | RBAC roles, GRANT/REVOKE, column/row-level security    |
| Encryption       | KMS at rest, SSL/TLS in transit                        |
| Auditing         | Audit logging, CloudTrail, system views                |
| Governance       | Lake Formation, data sharing scopes                    |

### Network Isolation

- Launch clusters/workgroups in a **private VPC**; avoid
  `--publicly-accessible` in production.
- Restrict the **security group** to known client CIDRs on port **5439**.
- Use **AWS PrivateLink** for private connectivity and **enhanced VPC routing**
  to keep `COPY`/`UNLOAD` traffic inside your VPC.

### Authentication and Authorization

```sql
-- Role-based access control (RBAC)
CREATE ROLE analyst;
GRANT USAGE ON SCHEMA sales_mart TO ROLE analyst;
GRANT SELECT ON ALL TABLES IN SCHEMA sales_mart TO ROLE analyst;

CREATE USER bob PASSWORD DISABLE;     -- IAM/federated login, no local password
GRANT ROLE analyst TO bob;
```

Use **IAM authentication** or **IAM Identity Center / SAML federation** so
users authenticate with corporate identities and short-lived credentials
rather than static passwords.

### Column-Level and Row-Level Security

```sql
-- Column-level: restrict access to sensitive columns
GRANT SELECT (order_id, order_ts) ON fact_orders TO ROLE analyst;  -- not amount

-- Dynamic data masking (DDM): mask values by policy
CREATE MASKING POLICY mask_email
WITH (email VARCHAR(320))
USING ('***@' || SPLIT_PART(email, '@', 2));

ATTACH MASKING POLICY mask_email
ON dim_customer(email) TO ROLE analyst;

-- Row-level security (RLS): limit visible rows by policy
CREATE RLS POLICY region_policy
WITH (region VARCHAR(2))
USING (region = current_user_region());   -- example predicate

ALTER TABLE fact_orders ROW LEVEL SECURITY ON;
ATTACH RLS POLICY region_policy ON fact_orders TO ROLE analyst;
```

### Encryption

- **At rest**: enable **AWS KMS** encryption (managed keys or your own CMK);
  RMS, snapshots, and backups are encrypted.
- **In transit**: require **SSL/TLS** (`sslmode=require` / `verify-full`).

```bash
aws redshift create-cluster ... --encrypted \
  --kms-key-id arn:aws:kms:us-east-1:123456789012:key/abc-123
```

### Auditing and Logging

- **Audit logging** can write connection, user, and query activity to **S3** or
  **CloudWatch Logs**.
- **AWS CloudTrail** records management API calls (create/modify/delete).
- System views expose recent activity:

```sql
SELECT * FROM sys_connection_log ORDER BY record_time DESC LIMIT 20;
SELECT user_name, query_text, start_time
FROM sys_query_history ORDER BY start_time DESC LIMIT 50;
```

### Monitoring

- **Amazon CloudWatch** metrics: CPU, disk space, query duration, queue length,
  connections, concurrency-scaling activity. Set alarms on spikes.
- **Query editor v2** and the console show running/queued queries.
- Key system views/tables (`SYS_*`, `SVV_*`, `STL_*`, `SVL_*`):

```sql
-- Running queries
SELECT pid, user_name, query_text, status
FROM sys_query_history WHERE status = 'running';

-- Table sizes and skew
SELECT "table", size, tbl_rows, skew_rows FROM svv_table_info
ORDER BY size DESC LIMIT 20;

-- Disk usage / spill
SELECT * FROM svv_query_state;     -- where available
```

Set a **CloudWatch alarm** on unusual query execution times and concurrency-
scaling usage to balance performance against budget.

### Redshift ML

**Redshift ML** lets you create, train, and run machine-learning models with
plain **SQL**, using **Amazon SageMaker** under the hood. SageMaker
**Autopilot** can automatically pick the algorithm, preprocess features, and
tune hyperparameters, then deploy a **prediction function** you call in SQL.

#### CREATE MODEL (AUTO with Autopilot)

```sql
CREATE MODEL customer_churn_model
FROM (
    SELECT state, account_length, area_code,
           total_charge / account_length AS avg_daily_spend,
           cust_serv_calls,
           churn                               -- the label
    FROM customer_activity
    WHERE record_date < '2026-01-01'
)
TARGET churn
FUNCTION ml_predict_churn
IAM_ROLE 'arn:aws:iam::123456789012:role/Redshift-ML'
SETTINGS (
    S3_BUCKET 'my-redshift-ml-bucket',
    MAX_RUNTIME 5400
);
```

- **TARGET** — the label column to predict.
- **FUNCTION** — the SQL prediction function Redshift creates.
- **IAM_ROLE** — role Redshift/SageMaker assume to train and deploy.
- **S3_BUCKET** — temporary training data and model artifact location.

#### Specifying Problem Type and Algorithm

```sql
CREATE MODEL sales_forecast_model
FROM (SELECT features..., revenue FROM training_data)
TARGET revenue
FUNCTION ml_predict_revenue
IAM_ROLE 'arn:aws:iam::123456789012:role/Redshift-ML'
PROBLEM_TYPE REGRESSION                 -- or BINARY/MULTICLASS_CLASSIFICATION
OBJECTIVE 'mse'
MODEL_TYPE XGBOOST                      -- or MLP, LINEAR_LEARNER, KMEANS
SETTINGS (S3_BUCKET 'my-redshift-ml-bucket');
```

If you omit `MODEL_TYPE`, Autopilot searches supported algorithms for the best
model. Other model styles include **K-Means** clustering and **Bring Your Own
Model (BYOM)** to register an existing SageMaker endpoint.

#### Running Predictions (Inference In-Database)

```sql
-- Call the generated function like any SQL function
SELECT customer_id,
       ml_predict_churn(state, account_length, area_code,
                        avg_daily_spend, cust_serv_calls) AS churn_pred
FROM customer_activity
WHERE record_date >= '2026-01-01';
```

#### Inspecting and Managing Models

```sql
SHOW MODEL customer_churn_model;     -- status, model type, validation metric
SHOW MODEL ALL;
DROP MODEL customer_churn_model;
```

`SHOW MODEL` reports the chosen algorithm, the objective/validation metric
(e.g. accuracy, F1, MSE), and training status — useful for evaluating quality
before relying on predictions.

### Security Best Practices Summary

- Default to **private networking**, **SSL**, and **KMS encryption**.
- Use **IAM/federated auth** and **RBAC roles**; apply **column-level
  security, dynamic data masking, and RLS** for sensitive data.
- Turn on **audit logging + CloudTrail** and monitor with **CloudWatch
  alarms**.
- Scope **Redshift ML** with a dedicated least-privilege **IAM role** and a
  controlled **S3 bucket**.

### Key Takeaways

- Secure across layers: **VPC isolation, IAM/federated auth, RBAC, KMS, TLS**.
- Enforce fine-grained access with **column-level grants, dynamic data masking,
  and row-level security**.
- Monitor via **CloudWatch metrics/alarms**, **audit logging/CloudTrail**, and
  **`SYS_*`/`SVV_*`** system views.
- **Redshift ML** trains models with **SQL + SageMaker Autopilot**
  (`CREATE MODEL`) and serves **in-database predictions** via generated
  functions.
- Inspect models with **`SHOW MODEL`** and govern ML access with a dedicated
  IAM role and S3 bucket.
