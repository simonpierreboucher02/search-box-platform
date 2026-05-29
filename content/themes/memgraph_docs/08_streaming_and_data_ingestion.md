# Memgraph
## 8. Streaming and Data Ingestion

Memgraph can both **bulk-load** existing data and **continuously consume** real-time streams. Native stream consumers exist for **Apache Kafka**, **Redpanda**, and **Apache Pulsar**: you create a named stream, bind it to a **transformation module**, and Memgraph turns each incoming message into graph writes. This chapter covers streaming and the main batch-import paths (CSV, Cypher, query batching).

### Streaming Architecture

```
 Kafka / Redpanda / Pulsar topic
              |
        +-----------+
        |  Stream   |  CREATE KAFKA/PULSAR STREAM ...
        +-----------+
              |
   +----------------------+
   | Transformation module |  Python/C: message -> Cypher query + params
   +----------------------+
              |
        Memgraph graph (writes)
```

A **transformation module** is a set of user-defined procedures (in **Python** or **C**) that convert raw stream messages into Cypher queries with parameters. The transformation API is **identical for Kafka and Pulsar**, so the same module can serve either source.

### Writing a Transformation Module

```python
# /usr/lib/memgraph/query_modules/my_transform.py
import mgp
import json

@mgp.transformation
def graph_events(messages: mgp.Messages) -> mgp.Record(query=str, parameters=mgp.Map):
    result = []
    for i in range(messages.total_messages()):
        message = messages.message_at(i)
        payload = json.loads(message.payload().decode("utf-8"))
        result.append(
            mgp.Record(
                query=(
                    "MERGE (u:User {id: $user}) "
                    "MERGE (p:Product {sku: $sku}) "
                    "MERGE (u)-[:PURCHASED {ts: $ts}]->(p)"
                ),
                parameters={
                    "user": payload["user_id"],
                    "sku": payload["sku"],
                    "ts": payload["timestamp"],
                },
            )
        )
    return result
```

Load (or reload) it so the stream can reference it:

```cypher
CALL mg.load_all();
```

### Creating and Managing a Kafka Stream

```cypher
CREATE KAFKA STREAM purchases_stream
TOPICS purchases
TRANSFORM my_transform.graph_events
BOOTSTRAP_SERVERS 'kafka:9092';

START STREAM purchases_stream;
SHOW STREAMS;
CHECK STREAM purchases_stream;   -- dry-run: see resulting queries without committing
STOP STREAM purchases_stream;
DROP STREAM purchases_stream;
```

Optional clauses tune consumption (batch size, batch interval, consumer group, and credentials):

```cypher
CREATE KAFKA STREAM purchases_stream
TOPICS purchases
TRANSFORM my_transform.graph_events
CONSUMER_GROUP memgraph_consumers
BATCH_INTERVAL 100
BATCH_SIZE 1000
BOOTSTRAP_SERVERS 'kafka:9092'
CREDENTIALS {'sasl.username': 'user', 'sasl.password': 'pass'};
```

### Creating a Pulsar Stream

Pulsar works the same way, with a service URL instead of bootstrap servers:

```cypher
CREATE PULSAR STREAM purchases_stream
TOPICS purchases
TRANSFORM my_transform.graph_events
SERVICE_URL 'pulsar://pulsar:6650';

START STREAM purchases_stream;
```

Because the transformation API is shared, the same `my_transform.graph_events` module drives both Kafka and Pulsar streams.

### Managing Streams in Memgraph Lab

Memgraph Lab provides a **Streams** UI to create, start, stop, and inspect streams visually, and to test transformation output before committing — handy when iterating on a module.

### Bulk Import: CSV

For initial loading, `LOAD CSV` reads a file row by row. Always create indexes/constraints first, and consider **`IN_MEMORY_ANALYTICAL`** mode for the fastest import.

```cypher
-- Bootstrap
CREATE CONSTRAINT ON (u:User) ASSERT u.id IS UNIQUE;
CREATE INDEX ON :User(id);
STORAGE MODE IN_MEMORY_ANALYTICAL;

-- Nodes
LOAD CSV FROM "/import/users.csv" WITH HEADER AS row
CREATE (:User {id: toInteger(row.id), name: row.name});

-- Relationships (uses the index on :User(id))
LOAD CSV FROM "/import/follows.csv" WITH HEADER AS row
MATCH (a:User {id: toInteger(row.src)}), (b:User {id: toInteger(row.dst)})
CREATE (a)-[:FOLLOWS]->(b);

-- Back to durable serving mode
CREATE SNAPSHOT;
STORAGE MODE IN_MEMORY_TRANSACTIONAL;
```

Mount the CSV directory into the container so the path is reachable:

```bash
docker run -p 7687:7687 -v "$PWD/import:/import" memgraph/memgraph-mage
```

### Bulk Import: Batched Writes via Driver

For programmatic loads, batch with `UNWIND` to amortize round-trips:

```python
from neo4j import GraphDatabase

driver = GraphDatabase.driver("bolt://localhost:7687", auth=("", ""))
rows = [{"id": i, "name": f"user{i}"} for i in range(10000)]

with driver.session() as s:
    for i in range(0, len(rows), 1000):
        batch = rows[i:i+1000]
        s.run(
            "UNWIND $rows AS r MERGE (:User {id: r.id}) ",
            rows=batch,
        )
driver.close()
```

### Other Ingestion Paths

- **CYPHERL / Cypher script** — replay a file of Cypher statements with mgconsole.
- **migrate module** — MAGE includes utilities to read from external systems (e.g. relational sources) and stream rows into Cypher.
- **GQLAlchemy importers** — Python helpers for CSV/dataframe loading.

### Ingestion Best Practices

- Create **constraints and indexes before** loading so `MERGE`/`MATCH` use them.
- Use **`IN_MEMORY_ANALYTICAL`** for the bulk phase, then snapshot and switch back to transactional.
- **Batch** writes (1k–10k per transaction) instead of one statement per row.
- For streams, keep the **transformation module simple and idempotent** (use `MERGE`), and tune `BATCH_SIZE` / `BATCH_INTERVAL` to balance latency and throughput.
- Use **`CHECK STREAM`** to validate a transformation before starting it in production.

### Key Takeaways

- Memgraph natively consumes **Kafka, Redpanda, and Pulsar** via `CREATE KAFKA/PULSAR STREAM`.
- A **transformation module** (Python/C) maps each message to a Cypher query + parameters; the API is **shared across Kafka and Pulsar**.
- Manage streams with `START`/`STOP`/`CHECK`/`DROP STREAM` and tune `BATCH_SIZE`/`BATCH_INTERVAL`; Lab offers a visual Streams UI.
- Bulk-load with **`LOAD CSV`** (mount the directory) or **`UNWIND`-batched** driver writes.
- Import faster in **`IN_MEMORY_ANALYTICAL`** mode, then `CREATE SNAPSHOT` and return to transactional.
- Create **indexes/constraints first**, batch writes, and keep transformations **idempotent**.
