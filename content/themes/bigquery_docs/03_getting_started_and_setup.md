# Google BigQuery
## 3. Getting Started & Setup: Console, bq CLI, Projects & Datasets

### Prerequisites

To use BigQuery you need:

1. A **Google Cloud account** with billing enabled (BigQuery has a free tier but requires a billing account to be attached).
2. A **GCP project** — the container for all your resources, quotas, and billing.
3. The **BigQuery API enabled** on that project (enabled by default in most projects).

### Creating a Project and Enabling the API

Using the **Google Cloud CLI** (`gcloud`):

```bash
# Create a new project
gcloud projects create my-analytics-prod --name="My Analytics"

# Set it as the active project
gcloud config set project my-analytics-prod

# Link a billing account
gcloud billing projects link my-analytics-prod \
  --billing-account=0X0X0X-0X0X0X-0X0X0X

# Enable the BigQuery API
gcloud services enable bigquery.googleapis.com
```

### The Three Main Interfaces

#### 1. Cloud Console (Web UI)

Navigate to **console.cloud.google.com/bigquery**. The Console gives you:

- A **SQL editor** with autocomplete and validation
- An **Explorer** panel to browse projects, datasets, and tables
- **Query results** with charts, JSON view, and export options
- A live **bytes-to-be-processed** estimate before you run a query (top-right corner)

The bytes estimate is your best friend for cost control — always check it before running an expensive query.

#### 2. The `bq` Command-Line Tool

`bq` ships with the Google Cloud SDK. Authenticate first:

```bash
gcloud auth login          # interactive user auth
# or for automation:
gcloud auth activate-service-account --key-file=key.json
```

Common `bq` commands:

```bash
bq ls                                  # list datasets in current project
bq ls my_dataset                       # list tables in a dataset
bq show my_dataset.my_table            # show table schema & metadata
bq head -n 10 my_dataset.my_table      # preview first 10 rows
bq query --use_legacy_sql=false 'SELECT 1'   # run a query
```

Always pass `--use_legacy_sql=false` to use **GoogleSQL** (the modern, standard dialect) rather than the deprecated Legacy SQL.

#### 3. Client Libraries (Python example)

```python
from google.cloud import bigquery

client = bigquery.Client(project="my-analytics-prod")

query = """
    SELECT name, SUM(number) AS total
    FROM `bigquery-public-data.usa_names.usa_1910_2013`
    WHERE state = 'CA'
    GROUP BY name
    ORDER BY total DESC
    LIMIT 5
"""

for row in client.query(query).result():
    print(f"{row.name}: {row.total}")
```

### Creating a Dataset

A **dataset** is a container of tables, scoped to a single **location** (region or multi-region). The location is **permanent** once set.

**Console:** In the Explorer, click the three-dot menu on your project → "Create dataset".

**CLI:**

```bash
# Create a dataset in the US multi-region
bq --location=US mk --dataset \
  --description "Sales analytics tables" \
  my-analytics-prod:sales

# Create with a default table expiration of 30 days (3600*24*30 seconds)
bq --location=EU mk --dataset \
  --default_table_expiration 2592000 \
  my-analytics-prod:staging
```

**SQL (DDL):**

```sql
CREATE SCHEMA IF NOT EXISTS `my-analytics-prod.sales`
OPTIONS (
  location = 'US',
  description = 'Sales analytics tables',
  default_table_expiration_days = 90
);
```

> Note: in GoogleSQL DDL, `CREATE SCHEMA` is the statement for creating a dataset.

### Choosing a Location

- **Regions** (e.g., `us-central1`, `europe-west1`, `asia-northeast1`) pin data to one geographic area.
- **Multi-regions** (`US`, `EU`) spread data across regions within a continent for higher availability.

Rules of thumb:
- Pick a location close to your data sources and users to reduce latency.
- Consider **data residency / compliance** (e.g., GDPR may require `EU`).
- You **cannot join or query across locations** in a single query — keep related datasets together.

### Creating Your First Table and Loading Data

Create an empty table with an inline schema:

```bash
bq mk --table \
  my-analytics-prod:sales.orders \
  order_id:INTEGER,customer:STRING,amount:NUMERIC,order_date:DATE
```

Load a CSV from your laptop:

```bash
bq load --source_format=CSV --skip_leading_rows=1 \
  my-analytics-prod:sales.orders \
  ./orders.csv \
  order_id:INTEGER,customer:STRING,amount:NUMERIC,order_date:DATE
```

Or with SQL DDL:

```sql
CREATE TABLE `my-analytics-prod.sales.orders` (
  order_id   INT64,
  customer   STRING,
  amount     NUMERIC,
  order_date DATE
);
```

### Basic IAM Setup

Grant a teammate read access to query a dataset:

```bash
# Grant a user the BigQuery Data Viewer role at project level
gcloud projects add-iam-policy-binding my-analytics-prod \
  --member="user:analyst@example.com" \
  --role="roles/bigquery.dataViewer"

# They also need jobUser to RUN queries (which create jobs)
gcloud projects add-iam-policy-binding my-analytics-prod \
  --member="user:analyst@example.com" \
  --role="roles/bigquery.jobUser"
```

A common point of confusion: **viewing data** (`dataViewer`) and **running queries** (`jobUser`) are *separate* permissions. An analyst typically needs both.

### Cost Guardrails From Day One

Set a maximum bytes billed so a runaway query cannot surprise you:

```bash
bq query --use_legacy_sql=false \
  --maximum_bytes_billed=1000000000 \
  'SELECT * FROM `my-analytics-prod.sales.orders`'
```

If the query would scan more than ~1 GB, it fails instead of running. You can also set a project-wide default in the Console under query settings.

### Key Takeaways

- Start with a **project** (billing + quota), enable the **BigQuery API**, then create **datasets** and **tables**.
- A dataset's **location is permanent** — choose region/multi-region carefully for latency and compliance.
- The three primary tools are the **Console**, the **`bq` CLI**, and **client libraries**; always use **GoogleSQL** (`--use_legacy_sql=false`).
- **`dataViewer` + `jobUser`** is the typical minimum to let someone query data.
- Set **`--maximum_bytes_billed`** early to prevent costly accidents, and check the **bytes estimate** before running queries.
