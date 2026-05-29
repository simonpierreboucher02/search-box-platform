# Google BigQuery
## 1. Introduction & Fundamentals

### What Is BigQuery?

**Google BigQuery** is a fully managed, **serverless**, cloud-native **enterprise data warehouse** that enables fast SQL analytics over very large datasets (from gigabytes to petabytes). It is part of the Google Cloud Platform (GCP) analytics suite. The defining characteristic of BigQuery is that there is **no infrastructure to manage**: you do not provision servers, size clusters, install software, or tune storage. You load data and run SQL, and Google handles the rest.

BigQuery is designed for **OLAP** (Online Analytical Processing) workloads — large aggregations, scans, and joins across enormous tables — rather than **OLTP** (high-frequency single-row reads/writes), which belongs in databases like Cloud SQL, Spanner, or Bigtable.

### Why "Serverless" Matters

In a traditional data warehouse (e.g., a self-managed cluster), you must:

- Provision a fixed number of nodes ahead of time
- Pay for those nodes whether or not queries run
- Manually scale up before peak loads and scale down after

With BigQuery, **compute is allocated on demand**. When you submit a query, Google dynamically assigns thousands of CPU cores (called **slots**) to process it, then releases them when the query finishes. You can run a query that scans a petabyte one minute and pay nothing while idle the next.

### Core Capabilities

BigQuery is far more than "SQL over big files." Its feature surface in 2026 includes:

| Capability | Description |
|------------|-------------|
| **GoogleSQL** | ANSI-compliant SQL dialect with arrays, structs, JSON, geography, and ML functions |
| **BigQuery ML (BQML)** | Train and run machine learning models with `CREATE MODEL` SQL — no data movement |
| **Vector search** | Native embeddings + `VECTOR_SEARCH` and `CREATE VECTOR INDEX` for semantic search & RAG |
| **BI Engine** | In-memory acceleration layer for sub-second dashboard queries |
| **Gen AI functions** | `AI.GENERATE`, `AI.GENERATE_TABLE`, `AI.EMBED` backed by Gemini models |
| **Streaming ingest** | Storage Write API for sub-second data availability |
| **Federated queries** | Query Cloud Storage, Cloud SQL, Spanner, and other sources without loading |
| **Time travel & snapshots** | Query historical table states up to 7 days back |

### The Resource Hierarchy

BigQuery resources are organized in a clear hierarchy:

```
Organization
└── Project              (billing & quota boundary, e.g. "my-analytics-prod")
    └── Dataset          (a container of tables; has a region/location)
        ├── Table        (structured rows & columns)
        ├── View         (saved query)
        ├── Materialized View
        ├── Routine      (UDF, stored procedure)
        └── Model        (BQML model)
```

- A **project** is the top-level container for billing, quotas, and IAM.
- A **dataset** groups tables and sets a **geographic location** (e.g., `US`, `EU`, `us-central1`). Location is fixed at creation and cannot be changed.
- A **table** holds your data. Tables can be **native** (managed by BigQuery), **external** (data lives in Cloud Storage/other), or **partitioned/clustered**.

### A First Query

You can run a query against BigQuery's public datasets without loading any data. This counts the most common words across Shakespeare's works:

```sql
SELECT
  word,
  SUM(word_count) AS total_count
FROM `bigquery-public-data.samples.shakespeare`
WHERE LENGTH(word) > 4
GROUP BY word
ORDER BY total_count DESC
LIMIT 10;
```

Note the **fully-qualified table reference** in backticks: `` `project.dataset.table` ``. The public dataset project is `bigquery-public-data`.

### How You Pay (At a Glance)

BigQuery separates **storage** and **compute** billing — this is foundational:

- **Storage** is billed per GB-month. *Active* storage (modified in the last 90 days) costs roughly **$0.02/GB/month**; *long-term* storage (untouched for 90+ days) automatically drops to about **$0.01/GB/month** with no action required.
- **Compute (query) cost** follows one of two models:
  - **On-demand**: billed per **TiB of data scanned** (~$6.25/TiB in US regions; first 1 TiB/month free).
  - **Capacity (Editions)**: billed per **slot-hour** of compute provisioned (Standard, Enterprise, Enterprise Plus tiers).

Because on-demand pricing is based on **bytes scanned**, writing efficient queries (selecting only needed columns, filtering on partitions) directly reduces cost. This cost-per-scan model shapes nearly every BigQuery best practice.

### Ways to Interact with BigQuery

- **Cloud Console** — web UI with a SQL editor, schema browser, and query results
- **`bq` CLI** — command-line tool bundled with the Google Cloud SDK
- **Client libraries** — Python, Java, Go, Node.js, etc.
- **REST API** — the underlying interface all tools use
- **JDBC/ODBC drivers** — for BI tools like Looker, Tableau, Power BI

A quick CLI example:

```bash
bq query --use_legacy_sql=false \
  'SELECT name, SUM(number) AS total
   FROM `bigquery-public-data.usa_names.usa_1910_2013`
   WHERE state = "TX"
   GROUP BY name ORDER BY total DESC LIMIT 5'
```

### When to Use BigQuery (and When Not To)

**Use BigQuery for:**
- Analytical queries over large datasets
- Data warehousing and BI reporting
- Log and event analytics
- ML on structured data without exporting it
- Ad-hoc exploration of huge tables

**Do not use BigQuery for:**
- High-frequency single-row lookups (use Bigtable/Spanner)
- Transactional applications needing low-latency point writes
- Very small datasets where a database would be simpler/cheaper

### Key Takeaways

- BigQuery is a **serverless, fully managed** data warehouse for **analytical (OLAP)** workloads.
- It **separates storage from compute**, billing each independently.
- Resources nest as **Project → Dataset → Table**, and datasets are pinned to a **geographic location**.
- On-demand compute pricing is based on **bytes scanned**, making query efficiency a cost lever.
- BigQuery integrates **ML, vector search, gen AI, and streaming** directly into SQL — not just plain analytics.
- It is the wrong tool for OLTP / single-row transactional workloads.
