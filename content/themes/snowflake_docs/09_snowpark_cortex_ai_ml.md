# Snowflake
## 9. Snowpark & Cortex AI (ML/LLM Functions, Vector Search)

Snowflake has evolved from a warehouse into an **AI Data Cloud**. Two pillars enable this: **Snowpark** (run Python/Java/Scala and DataFrame code *inside* Snowflake, next to the data) and **Cortex AI** (managed LLM, ML, and search functions callable from SQL or Python). This chapter covers both, plus **vector search** and **Snowflake ML**.

### Snowpark: bring code to the data

**Snowpark** is a set of libraries and runtimes that let you execute Python (or Java/Scala) **server-side** in Snowflake's secure sandbox—no data movement, full warehouse compute. Its centerpiece is a lazily-evaluated **DataFrame API** similar to Spark/pandas.

```python
from snowflake.snowpark import Session
from snowflake.snowpark.functions import col, sum as sum_, when

session = Session.builder.configs(connection_parameters).create()

df = session.table("ANALYTICS.MARTS.ORDERS")

result = (
    df.filter(col("order_ts") >= "2026-01-01")
      .with_column("tier", when(col("amount") > 1000, "high").otherwise("normal"))
      .group_by("customer_id", "tier")
      .agg(sum_("amount").alias("total"))
      .sort(col("total").desc())
)
result.show()                 # operations push down to SQL; nothing runs until an action
result.write.save_as_table("ANALYTICS.MARTS.CUSTOMER_TIERS", mode="overwrite")
```

Snowpark transformations are **pushed down to SQL** and executed in your warehouse, so they scale like native queries.

#### UDFs, UDTFs, and stored procedures

You can register Python functions that run on the server. The Snowpark library uploads your code to an internal stage and executes it where the data lives.

```python
from snowflake.snowpark.functions import udf
from snowflake.snowpark.types import IntegerType, StringType

# Scalar UDF
@udf(name="to_upper", is_permanent=True, stage_location="@udf_stage",
     replace=True, packages=[])
def to_upper(s: str) -> str:
    return s.upper() if s else None

# Stored procedure: orchestrates DataFrame logic server-side
def build_marts(session: Session) -> str:
    df = session.table("RAW.ORDERS").filter(col("amount") > 0)
    df.write.save_as_table("MARTS.CLEAN_ORDERS", mode="overwrite")
    return "done"

session.sproc.register(
    func=build_marts, name="build_marts", replace=True,
    is_permanent=True, stage_location="@proc_stage",
    packages=["snowflake-snowpark-python"],
)
session.call("build_marts")
```

```sql
-- Anaconda packages are available; e.g. a vectorized Python UDF using numpy
CREATE OR REPLACE FUNCTION zscore(x FLOAT, mean FLOAT, sd FLOAT)
RETURNS FLOAT
LANGUAGE PYTHON
RUNTIME_VERSION = '3.11'
PACKAGES = ('numpy')
HANDLER = 'run'
AS $$
def run(x, mean, sd):
    return (x - mean) / sd if sd else None
$$;
```

Snowpark integrates with **dbt**, supports **Snowpark Container Services** for running arbitrary containerized workloads/GPUs, and (2026 clients) adds features like the `DECFLOAT` type and configurable default artifact repositories.

### Cortex AI: managed AI in SQL

**Cortex AI** provides serverless access to leading LLMs (from OpenAI, Anthropic, Meta/Llama, Mistral, DeepSeek, and Snowflake's own Arctic) and task-specific functions—callable directly from SQL or Snowpark. As of late 2025/2026, the modern functions use the **`AI_`** prefix (the earlier `SNOWFLAKE.CORTEX.*` functions remain available).

```sql
-- General-purpose generation
SELECT AI_COMPLETE('claude-3-5-sonnet',
    'Summarize this review in one sentence: ' || review_text) AS summary
FROM product_reviews
LIMIT 10;

-- Task-specific AI functions
SELECT
    AI_SENTIMENT(review_text)                                   AS sentiment,
    AI_CLASSIFY(review_text, ['bug','praise','feature_request']) AS category,
    AI_SUMMARIZE_AGG(review_text)                               AS overall   -- aggregate across rows
FROM product_reviews;

-- Extract structured fields from text/documents
SELECT AI_EXTRACT(
    contract_text,
    ['effective_date', 'counterparty', 'total_value']
) AS fields
FROM contracts;

-- Translate
SELECT AI_TRANSLATE(description, 'en', 'fr') AS description_fr FROM products;
```

`AI_AGG` / `AI_SUMMARIZE_AGG` aggregate insights across many rows and are **not bound by a single LLM context window**, making them well suited to large corpora.

### Vector embeddings and similarity search

Snowflake has a native **`VECTOR`** type and embedding/similarity functions, enabling semantic search and RAG entirely in-database.

```sql
-- Store embeddings
CREATE TABLE docs (
    id INT, content STRING,
    embedding VECTOR(FLOAT, 768)
);

-- Generate embeddings with Cortex (e.g., an Arctic / supported embedding model)
UPDATE docs
SET embedding = AI_EMBED('snowflake-arctic-embed-m', content);

-- Semantic search: nearest neighbors by cosine similarity
SELECT id, content,
       VECTOR_COSINE_SIMILARITY(
           embedding,
           AI_EMBED('snowflake-arctic-embed-m', 'how do I reset my password?')
       ) AS score
FROM docs
ORDER BY score DESC
LIMIT 5;

-- AI_SIMILARITY compares two inputs without managing vectors explicitly
SELECT AI_SIMILARITY('cat', 'kitten') AS sim;
```

### Cortex Search (managed hybrid search for RAG)

**Cortex Search** is a fully managed service that builds a **hybrid (vector + keyword) search index** over your text, handling embeddings, indexing, refresh, and tuning for you. It powers low-latency fuzzy search and RAG without infrastructure work. (As of 2026 you may also supply your own precomputed embeddings.)

```sql
CREATE CORTEX SEARCH SERVICE docs_search
  ON content
  ATTRIBUTES category
  WAREHOUSE = search_wh
  TARGET_LAG = '1 hour'
AS (
  SELECT content, category, id FROM docs
);
```

```python
# Query the search service from Python (RAG retrieval step)
from snowflake.core import Root
root = Root(session)
svc = (root.databases["ANALYTICS"].schemas["PUBLIC"]
            .cortex_search_services["DOCS_SEARCH"])
resp = svc.search(query="reset password", columns=["content"], limit=5)
print(resp.results)
```

### Snowflake ML

**Snowflake ML** delivers the classic ML lifecycle in-platform:

- **Snowpark ML modeling APIs** — scikit-learn-style training/inference on Snowpark DataFrames at scale.
- **Model Registry** — version, store, and serve models for SQL/Python inference.
- **Feature Store** — define, compute, and reuse features consistently for training and serving.
- **Cortex ML functions** — SQL-callable time-series **`FORECAST`**, **`ANOMALY_DETECTION`**, and **`CLASSIFICATION`** that require no model code.

```sql
-- Built-in time-series forecasting, no ML code required
CREATE SNOWFLAKE.ML.FORECAST sales_forecast (
  INPUT_DATA  => SYSTEM$REFERENCE('TABLE', 'daily_sales'),
  TIMESTAMP_COLNAME => 'order_date',
  TARGET_COLNAME    => 'revenue'
);
CALL sales_forecast!FORECAST(FORECASTING_PERIODS => 14);
```

```python
# Train and register a model with Snowpark ML + Model Registry
from snowflake.ml.modeling.linear_model import LinearRegression
from snowflake.ml.registry import Registry

model = LinearRegression(input_cols=["x1","x2"], label_cols=["y"],
                         output_cols=["pred"])
model.fit(train_df)

reg = Registry(session=session, database_name="ML", schema_name="MODELS")
mv = reg.log_model(model, model_name="price_model", version_name="v1")
mv.run(test_df, function_name="predict")
```

### Key Takeaways

- **Snowpark** runs Python/Java/Scala and a lazy **DataFrame API** server-side; transforms push down to SQL, and you can register **UDFs/UDTFs/stored procedures** (with Anaconda packages, dbt, and Container Services).
- **Cortex AI** exposes serverless LLMs and task functions in SQL: **`AI_COMPLETE`**, `AI_SENTIMENT`, `AI_CLASSIFY`, `AI_EXTRACT`, `AI_TRANSLATE`, and context-window-free **`AI_AGG`/`AI_SUMMARIZE_AGG`**.
- Native **`VECTOR`** type plus **`AI_EMBED`** and **`VECTOR_COSINE_SIMILARITY`** enable in-database semantic search and RAG; **`AI_SIMILARITY`** compares inputs directly.
- **Cortex Search** is a managed hybrid (vector+keyword) search service for low-latency RAG.
- **Snowflake ML** covers the full lifecycle: Snowpark ML modeling, **Model Registry**, **Feature Store**, and SQL **`FORECAST`/`ANOMALY_DETECTION`/`CLASSIFICATION`**.
