# TimescaleDB
## 21. Client Libraries and Integrations

### Any PostgreSQL Client Works

The defining advantage: TimescaleDB speaks the **PostgreSQL wire protocol**, so every PostgreSQL driver, ORM, BI tool, and framework connects with zero special support. You point your existing Postgres tooling at the database and it just works.

### Python (psycopg)

```python
import psycopg

with psycopg.connect("host=localhost dbname=tsdb user=postgres") as conn:
    with conn.cursor() as cur:
        # Fast batch insert
        rows = [(t, dev, val) for t, dev, val in batch]
        cur.executemany(
            "INSERT INTO metrics (time, device_id, value) VALUES (%s, %s, %s)",
            rows,
        )
        # COPY for bulk loads
        with cur.copy("COPY metrics (time, device_id, value) FROM STDIN") as cp:
            for row in big_iter:
                cp.write_row(row)
    conn.commit()
```

For data science, **pandas** reads query results directly:

```python
import pandas as pd
df = pd.read_sql("SELECT time_bucket('1h', time) b, avg(value) FROM metrics GROUP BY b", conn)
```

### Node.js (pg)

```javascript
import pg from 'pg';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

await pool.query(
  'INSERT INTO metrics (time, device_id, value) VALUES ($1, $2, $3)',
  [new Date(), 'sensor-01', 21.4]
);
```

### Go (pgx)

```go
import "github.com/jackc/pgx/v5/pgxpool"

pool, _ := pgxpool.New(ctx, os.Getenv("DATABASE_URL"))
// CopyFrom is the fast bulk path
pool.CopyFrom(ctx,
    pgx.Identifier{"metrics"},
    []string{"time", "device_id", "value"},
    pgx.CopyFromRows(rows))
```

### Java (JDBC)

```java
String url = "jdbc:postgresql://localhost:5432/tsdb";
try (Connection c = DriverManager.getConnection(url, "postgres", "pw");
     PreparedStatement ps = c.prepareStatement(
        "INSERT INTO metrics(time,device_id,value) VALUES (?,?,?)")) {
    ps.setTimestamp(1, ts); ps.setInt(2, dev); ps.setDouble(3, val);
    ps.addBatch();           // batch for throughput
    ps.executeBatch();
}
```

### ORMs

Standard PostgreSQL ORMs work; the hypertable is created via a migration that runs `create_hypertable` after the table exists.

- **Django** (Python): use a migration `RunSQL("SELECT create_hypertable('metrics', by_range('time'));")`. The `django-timescaledb` package adds model helpers.
- **SQLAlchemy / Alembic**: define the model, then issue `create_hypertable` in a migration.
- **Hibernate, Prisma, GORM, ActiveRecord**: define the table normally, add hypertable creation as a raw SQL migration step.

### Ingestion Integrations

| Tool | Role |
|------|------|
| **Telegraf** | Metrics collector with a PostgreSQL output plugin |
| **Kafka Connect (JDBC sink)** | Stream Kafka topics into hypertables |
| **Prometheus** | Remote-write into TimescaleDB via an adapter |
| **MQTT bridges** | IoT message ingestion |
| **Debezium** | CDC from other databases |

### Visualization and BI

- **Grafana**: native PostgreSQL/TimescaleDB data source; supports `time_bucket` macros and variables, the most common dashboarding choice.
- **Tableau / Power BI / Metabase / Superset**: connect via the PostgreSQL driver.

### Connection Pooling

Use **PgBouncer** (transaction mode) in front of high-connection apps. Managed pooling is provided on Tiger Cloud.

### Key Takeaways

- Every PostgreSQL driver/ORM/BI tool works unchanged via the Postgres wire protocol.
- For throughput use batched inserts or the driver's COPY API (psycopg `copy`, pgx `CopyFrom`, JDBC batches).
- Create hypertables in a migration step after the base table exists.
- Telegraf, Kafka Connect, Prometheus remote-write, and Debezium cover common ingest pipelines.
- Grafana is the de-facto visualization layer with native TimescaleDB support.
