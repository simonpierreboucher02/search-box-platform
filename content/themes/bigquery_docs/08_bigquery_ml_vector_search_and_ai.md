# Google BigQuery
## 8. BigQuery ML, Vector Search & AI

### Bringing ML and AI to the Data

A defining strength of BigQuery in 2026 is that **machine learning, vector search, and generative AI run directly inside SQL** — there is **no data movement**. You train models, generate embeddings, run semantic search, and call Gemini all from the same warehouse where your data lives. This eliminates costly export/import cycles and keeps everything governed by BigQuery's IAM and security.

This chapter covers three pillars:
1. **BigQuery ML (BQML)** — train and predict with SQL.
2. **Vector search** — embeddings + indexes for semantic retrieval and RAG.
3. **Generative AI functions** — Gemini-powered text/structured generation.

### BigQuery ML (BQML)

BQML lets you create and use ML models using `CREATE MODEL` DDL. Supported model types include linear/logistic regression, k-means clustering, boosted trees (XGBoost), DNNs, ARIMA_PLUS time-series forecasting, matrix factorization (recommendations), and **remote models** that call Vertex AI / Gemini.

#### Train a model

```sql
-- Logistic regression to predict churn
CREATE OR REPLACE MODEL `my-analytics-prod.ml.churn_model`
OPTIONS (
  model_type = 'LOGISTIC_REG',
  input_label_cols = ['churned'],
  auto_class_weights = TRUE
) AS
SELECT
  tenure_months,
  monthly_charges,
  total_charges,
  contract_type,
  churned
FROM `my-analytics-prod.ml.customer_features`;
```

#### Evaluate it

```sql
SELECT *
FROM ML.EVALUATE(MODEL `my-analytics-prod.ml.churn_model`,
  (SELECT * FROM `my-analytics-prod.ml.holdout_set`));
-- Returns precision, recall, accuracy, f1_score, log_loss, roc_auc
```

#### Predict with it

```sql
SELECT
  customer_id,
  predicted_churned,
  predicted_churned_probs
FROM ML.PREDICT(MODEL `my-analytics-prod.ml.churn_model`,
  (SELECT * FROM `my-analytics-prod.ml.active_customers`));
```

#### Time-series forecasting

```sql
CREATE OR REPLACE MODEL `my-analytics-prod.ml.sales_forecast`
OPTIONS (
  model_type = 'ARIMA_PLUS',
  time_series_timestamp_col = 'day',
  time_series_data_col = 'revenue'
) AS
SELECT day, revenue FROM `my-analytics-prod.sales.daily_revenue`;

-- Forecast the next 30 days with confidence intervals
SELECT * FROM ML.FORECAST(MODEL `my-analytics-prod.ml.sales_forecast`,
  STRUCT(30 AS horizon, 0.9 AS confidence_level));
```

Other useful functions: `ML.FEATURE_IMPORTANCE`, `ML.EXPLAIN_PREDICT` (explainable AI), `ML.GENERATE_TEXT`, and `ML.GENERATE_EMBEDDING`.

### Vector Search: Embeddings + Semantic Retrieval

Vector search (now **GA**) enables **semantic** search — finding rows by **meaning** rather than exact keywords. The workflow is: generate **embeddings** (numeric vectors), optionally build a **vector index**, then query with `VECTOR_SEARCH`.

#### 1. Create a remote embedding model

```sql
CREATE OR REPLACE MODEL `my-analytics-prod.ml.embed_model`
REMOTE WITH CONNECTION `us.my_vertex_conn`
OPTIONS (ENDPOINT = 'text-embedding-005');
```

#### 2. Generate embeddings

```sql
CREATE OR REPLACE TABLE `my-analytics-prod.ml.doc_embeddings` AS
SELECT
  doc_id,
  content,
  ml_generate_embedding_result AS embedding
FROM ML.GENERATE_EMBEDDING(
  MODEL `my-analytics-prod.ml.embed_model`,
  (SELECT doc_id, content AS content FROM `my-analytics-prod.docs.articles`)
);
```

#### 3. Create a vector index (for scale)

```sql
CREATE OR REPLACE VECTOR INDEX my_index
ON `my-analytics-prod.ml.doc_embeddings`(embedding)
OPTIONS (
  index_type = 'IVF',
  distance_type = 'COSINE',
  ivf_options = '{"num_lists": 500}'
);
```

BigQuery supports **IVF** and **TreeAH** index types and distance metrics like `COSINE`, `EUCLIDEAN`, and `DOT_PRODUCT`. The index accelerates approximate nearest-neighbor search on large vector tables.

#### 4. Run a semantic search

```sql
SELECT
  base.doc_id,
  base.content,
  distance
FROM VECTOR_SEARCH(
  TABLE `my-analytics-prod.ml.doc_embeddings`, 'embedding',
  (SELECT ml_generate_embedding_result AS embedding
   FROM ML.GENERATE_EMBEDDING(
     MODEL `my-analytics-prod.ml.embed_model`,
     (SELECT 'how do I reduce my BigQuery costs?' AS content))),
  top_k => 5,
  distance_type => 'COSINE'
);
```

This returns the 5 most semantically similar documents to the query — the retrieval half of a **RAG (Retrieval-Augmented Generation)** pipeline.

### Generative AI Functions (Gemini)

BigQuery exposes **Gemini-backed gen AI functions** directly in SQL. `AI.GENERATE` and `AI.GENERATE_TABLE` are GA, alongside `AI.EMBED` and `AI.SIMILARITY`, and BQML supports recent Gemini models for these functions.

#### Create a remote Gemini model

```sql
CREATE OR REPLACE MODEL `my-analytics-prod.ml.gemini`
REMOTE WITH CONNECTION `us.my_vertex_conn`
OPTIONS (ENDPOINT = 'gemini-2.0-flash-001');
```

#### Generate text per row

```sql
SELECT
  review_id,
  AI.GENERATE(
    ('Classify the sentiment of this review as positive, negative, or neutral: ', review_text),
    connection_id => 'us.my_vertex_conn',
    endpoint => 'gemini-2.0-flash-001'
  ).result AS sentiment
FROM `my-analytics-prod.feedback.reviews`
LIMIT 100;
```

#### Generate structured output

```sql
-- AI.GENERATE_TABLE returns typed columns parsed from the model output
SELECT *
FROM AI.GENERATE_TABLE(
  MODEL `my-analytics-prod.ml.gemini`,
  (SELECT CONCAT('Extract product and issue from: ', body) AS prompt
   FROM `my-analytics-prod.support.tickets`),
  STRUCT('product STRING, issue STRING' AS output_schema)
);
```

### A Complete In-Warehouse RAG Pattern

1. **Embed** your knowledge base with `ML.GENERATE_EMBEDDING` → store vectors.
2. **Index** with `CREATE VECTOR INDEX` for fast retrieval.
3. **Retrieve** relevant chunks with `VECTOR_SEARCH` for a user question.
4. **Augment** a prompt with the retrieved context.
5. **Generate** an answer with `AI.GENERATE` / `ML.GENERATE_TEXT`.

All five steps run as SQL inside BigQuery — no separate vector database, embedding service, or LLM gateway required.

### Multimodal & Object Tables

BigQuery can also generate **multimodal embeddings** (text + image) and query unstructured files in Cloud Storage via **object tables**, enabling search and AI over images, PDFs, and documents alongside structured data.

### Key Takeaways

- **BQML** trains and serves models with `CREATE MODEL` + `ML.PREDICT`/`ML.EVALUATE`/`ML.FORECAST` — no data leaves BigQuery.
- **Vector search** (GA) uses `ML.GENERATE_EMBEDDING`, `CREATE VECTOR INDEX` (IVF/TreeAH), and `VECTOR_SEARCH` for semantic retrieval.
- **Gen AI functions** (`AI.GENERATE`, `AI.GENERATE_TABLE`, `AI.EMBED`) call **Gemini** models via remote connections, right inside SQL.
- You can build a **full RAG pipeline** — embed, index, retrieve, augment, generate — entirely in BigQuery.
- All ML/AI runs under BigQuery's existing **IAM and governance**, with no data movement.
