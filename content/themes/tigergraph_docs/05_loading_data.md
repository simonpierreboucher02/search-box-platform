# TigerGraph
## 5. Loading Data

Once a schema exists, data is ingested through **loading jobs**: declarative GSQL programs that map source records (CSV, JSON, Parquet, database tables, streams) onto vertices and edges. TigerGraph's loader is parallel and high-throughput, built on an internal Kafka pipeline.

### The Loading Workflow

1. **Define a data source** (file path, S3, cloud warehouse, or stream).
2. **Create a loading job** that maps columns/fields to vertex and edge attributes.
3. **Run the loading job** to ingest data.
4. **Verify** counts and spot-check the graph.

### Defining Data Files

For file-based loads, declare named file objects (locally or via `gsql`):

```sql
USE GRAPH Social
DROP JOB load_social        # optional cleanup before re-creating

# Reference data files by a logical name inside the job
```

### Creating a Loading Job

A loading job uses `LOAD` statements with **token references** (`$0`, `$1`, ... by column position, or `$"colname"` by header name) and a `TO VERTEX` / `TO EDGE` clause.

```sql
CREATE LOADING JOB load_social FOR GRAPH Social {
  DEFINE FILENAME person_file = "/data/persons.csv";
  DEFINE FILENAME friend_file = "/data/friendships.csv";

  LOAD person_file
    TO VERTEX Person VALUES ($0, $1, $2, $3)        # id, name, age, gender
    USING HEADER="true", SEPARATOR=",";

  LOAD friend_file
    TO EDGE Friendship VALUES ($0, $1, $2)          # from_id, to_id, since
    USING HEADER="true", SEPARATOR=",";
}
```

`USING` options control parsing:

| Option | Purpose |
|--------|---------|
| `HEADER="true"` | First row is a header (skip it; enables `$"name"`). |
| `SEPARATOR=","` | Field delimiter (e.g., `","`, `"\t"`). |
| `QUOTE="double"` | Treat double quotes as field quoting. |
| `EOL="\n"` | End-of-line marker. |

### Running the Loading Job

```sql
RUN LOADING JOB load_social

# Run with file overrides at execution time
RUN LOADING JOB load_social USING
  person_file="/data/persons_2026.csv",
  friend_file="/data/friendships_2026.csv"
```

Monitor progress; the loader reports lines read, accepted, and rejected. Inspect status and abort if needed:

```sql
SHOW LOADING STATUS ALL
ABORT LOADING JOB <job_id>
```

### Loading One File into Many Targets

A single source row often populates several vertices and an edge between them. Multiple `TO` clauses in one `LOAD` handle this efficiently:

```sql
CREATE LOADING JOB load_txn FOR GRAPH FinancialNetwork {
  DEFINE FILENAME f = "/data/transactions.csv";

  LOAD f
    TO VERTEX Account VALUES ($"src_acct", _, _),
    TO VERTEX Account VALUES ($"dst_acct", _, _),
    TO EDGE   Transfer VALUES ($"src_acct", $"dst_acct", $"amount", $"ts")
    USING HEADER="true", SEPARATOR=",";
}
```

The underscore `_` means "skip / use default" for an attribute slot.

### Transformations and Functions

Loading jobs support inline token functions and expressions:

```sql
LOAD f
  TO VERTEX Person VALUES (
    $0,
    gsql_trim($1),                 # trim whitespace
    gsql_to_int($2),               # cast string -> int
    gsql_upper($3)                 # uppercase
  )
  USING HEADER="true", SEPARATOR=",";
```

Common token functions include `gsql_trim`, `gsql_upper`, `gsql_lower`, `gsql_substring`, `gsql_concat`, `gsql_to_int`, `gsql_to_float`, and `gsql_current_time_epoch`.

Conditional loading with `WHERE` filters rows:

```sql
LOAD f TO VERTEX Account VALUES ($0, $1)
  WHERE gsql_to_float($1) > 0
  USING HEADER="true", SEPARATOR=",";
```

### Loading JSON

Set the loader to JSON mode and address fields by path:

```sql
CREATE LOADING JOB load_json FOR GRAPH Social {
  DEFINE FILENAME f = "/data/people.json";
  LOAD f TO VERTEX Person VALUES ($"id", $"profile.name", $"profile.age")
    USING JSON_FILE="true";
}
```

### Loading from Cloud and Warehouse Sources

TigerGraph (especially **Savanna**) ingests directly from object stores and data platforms. Define a data source object, then reference it:

```sql
CREATE DATA_SOURCE S3 s3_src = "{
  \"file.reader.settings.fs.s3a.access.key\": \"<KEY>\",
  \"file.reader.settings.fs.s3a.secret.key\": \"<SECRET>\"
}" FOR GRAPH Social

CREATE LOADING JOB load_s3 FOR GRAPH Social {
  DEFINE FILENAME f = "$s3_src:s3://my-bucket/persons.csv";
  LOAD f TO VERTEX Person VALUES ($0, $1, $2, $3)
    USING HEADER="true", SEPARATOR=",";
}
```

Supported high-speed connectors include **Amazon S3, Snowflake, Apache Spark, Delta Lake, Apache Iceberg, PostgreSQL, and Kafka** streams. Kafka-based **continuous loading** keeps the graph in sync with a stream.

### Real-Time and Upsert Semantics

- Loading is **upsert by default**: loading a vertex with an existing primary ID updates it rather than duplicating.
- Use direct `INSERT` for single records or application writes:

```sql
INSERT INTO Person (PRIMARY_ID, name, age) VALUES ("p100", "Grace", 40)
INSERT INTO Friendship VALUES ("p100", "p2", now())
```

- Applications commonly write through the **REST `/graph` upsert endpoint** or `pyTigerGraph.upsertVertices()` / `upsertEdges()`.

### Verifying a Load

```sql
USE GRAPH Social
SELECT count(*) FROM Person       # quick interactive counts
SELECT count(*) FROM Friendship
SELECT * FROM Person LIMIT 5      # spot-check rows
```

### Key Takeaways

- Ingestion is driven by **CREATE LOADING JOB** + **RUN LOADING JOB**, mapping source tokens (`$0`, `$"col"`) onto vertices and edges with `TO VERTEX` / `TO EDGE`.
- `USING` controls parsing (`HEADER`, `SEPARATOR`, `QUOTE`, `JSON_FILE`); a single `LOAD` can populate **multiple vertices and edges** per row.
- Inline **token functions** (`gsql_trim`, `gsql_to_int`, ...) and `WHERE` clauses transform and filter during load.
- TigerGraph ingests from **files, S3, Snowflake, Spark, Delta Lake, Iceberg, Postgres, and Kafka**, with **continuous streaming** loads available.
- Loads are **upsert** semantics; use `INSERT` or `pyTigerGraph` upserts for real-time, record-level writes, and always **verify counts** afterward.
