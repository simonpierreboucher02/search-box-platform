# JanusGraph
## 3. Installation and Setup

This chapter covers obtaining JanusGraph, running it the fastest way (the all-in-one distribution), connecting with the Gremlin Console, configuring JanusGraph Server for remote clients, and the Docker path. The goal is a working graph you can query within minutes, then a path toward a real backend.

### Prerequisites

- **Java 8 or 11** (the supported runtimes for the 1.x line). Verify with `java -version`.
- Roughly **4 GB+ RAM** for the bundled quickstart; far more for real backends.
- For remote drivers: network access to the server's WebSocket port (default **8182**).

### Download the Distribution

The official binary distribution bundles JanusGraph, the Gremlin Console, JanusGraph Server, and a pre-packaged **Cassandra** + **Elasticsearch** for an out-of-the-box experience.

```bash
# Download (replace with the current 1.x release artifact)
curl -L -o janusgraph-full.zip \
  https://github.com/JanusGraph/janusgraph/releases/download/v1.1.0/janusgraph-full-1.1.0.zip
unzip janusgraph-full.zip
cd janusgraph-full-1.1.0
```

Two distribution flavors exist:

| Distribution      | Contents                                              | Use for                     |
|-------------------|------------------------------------------------------|-----------------------------|
| `janusgraph-full` | JanusGraph + bundled Cassandra + Elasticsearch       | Quickstart / evaluation     |
| `janusgraph`      | Core only, no bundled backends                        | Production (you bring backends) |

### Fastest Start: Bundled Backends

The full distribution can start its bundled Cassandra and Elasticsearch and the server in one command:

```bash
# Starts bundled Cassandra, Elasticsearch, and JanusGraph Server
./bin/janusgraph-server.sh start
# (older/full distros expose ./bin/janusgraph.sh start which also boots backends)
```

This launches **JanusGraph Server** listening on `0.0.0.0:8182`.

### The Gremlin Console (Interactive)

The Gremlin Console is a REPL for ad-hoc traversals.

```bash
./bin/gremlin.sh
```

```groovy
gremlin> graph = JanusGraphFactory.open('conf/janusgraph-berkeleyje-lucene.properties')
==>standardjanusgraph[berkeleyje:...]
gremlin> g = graph.traversal()
==>graphtraversalsource[...]
gremlin> g.addV('person').property('name','alice').iterate()
gremlin> graph.tx().commit()
gremlin> g.V().count()
==>1
```

A handy starter is the bundled **GraphOfTheGods** dataset:

```groovy
gremlin> graph = JanusGraphFactory.open('conf/janusgraph-berkeleyje-lucene.properties')
gremlin> GraphOfTheGodsFactory.load(graph)
gremlin> g = graph.traversal()
gremlin> g.V().has('name','hercules').out('father').values('name')
==>jupiter
```

### Configuring a Real Backend

For anything beyond evaluation, point JanusGraph at an external storage backend (and usually an index backend). Create a properties file, e.g. `conf/janusgraph-cql-es.properties`:

```properties
gremlin.graph=org.janusgraph.core.JanusGraphFactory

# Storage: Cassandra/ScyllaDB via CQL
storage.backend=cql
storage.hostname=cassandra1,cassandra2,cassandra3
storage.port=9042
storage.cql.keyspace=janusgraph
storage.cql.local-datacenter=dc1

# Index: Elasticsearch named "search"
index.search.backend=elasticsearch
index.search.hostname=es1,es2
index.search.elasticsearch.client-only=true

# Batch loading off by default; enable only for bulk ingest
storage.batch-loading=false
```

```groovy
gremlin> graph = JanusGraphFactory.open('conf/janusgraph-cql-es.properties')
```

### Setting Up JanusGraph Server for Remote Clients

Edit the server YAML (`conf/gremlin-server/gremlin-server.yaml`) so the bound graph uses your properties file:

```yaml
host: 0.0.0.0
port: 8182
graphs:
  graph: conf/janusgraph-cql-es.properties
scriptEngines:
  gremlin-groovy:
    plugins:
      org.janusgraph.graphdb.tinkerpop.plugin.JanusGraphGremlinPlugin: {}
      org.apache.tinkerpop.gremlin.server.jsr223.GremlinServerGremlinPlugin: {}
serializers:
  - className: org.apache.tinkerpop.gremlin.util.ser.GraphBinaryMessageSerializerV1
    config: { ioRegistries: [org.janusgraph.graphdb.tinkerpop.JanusGraphIoRegistry] }
```

Start it:

```bash
./bin/janusgraph-server.sh start conf/gremlin-server/gremlin-server.yaml
```

### Connecting Remotely

From the Gremlin Console, use a remote connection (`conf/remote-graph.properties` points at the server):

```groovy
gremlin> :remote connect tinkerpop.server conf/remote.yaml
gremlin> :> g.V().count()
```

From **Python** (gremlinpython):

```python
from gremlin_python.process.anonymous_traversal import traversal
from gremlin_python.driver.driver_remote_connection import DriverRemoteConnection

conn = DriverRemoteConnection('ws://localhost:8182/gremlin', 'g')
g = traversal().with_remote(conn)
print(g.V().count().next())
conn.close()
```

### Docker

An official image exists for quick container-based runs:

```bash
docker run --name janusgraph -p 8182:8182 janusgraph/janusgraph:latest
# Override backend via env vars:
docker run -p 8182:8182 \
  -e janusgraph.storage.backend=cql \
  -e janusgraph.storage.hostname=cassandra \
  janusgraph/janusgraph:latest
```

For full stacks, a **docker-compose** with JanusGraph + Cassandra + Elasticsearch is the common dev setup.

### Verifying the Install

```groovy
gremlin> graph = JanusGraphFactory.open('conf/janusgraph-cql-es.properties')
gremlin> mgmt = graph.openManagement()
gremlin> mgmt.printSchema()   // should print (possibly empty) schema
gremlin> mgmt.rollback()
gremlin> g = graph.traversal()
gremlin> g.inject(1).next()   // ==> 1, confirms traversal engine works
```

### Key Takeaways

- Install **Java 8/11**, then download the **`janusgraph-full`** distribution for an instant Cassandra+Elasticsearch quickstart, or **`janusgraph`** (core only) for production.
- Use **`gremlin.sh`** for an interactive REPL and **`GraphOfTheGodsFactory.load(graph)`** for sample data.
- Real deployments select backends in a **`.properties`** file (e.g., `storage.backend=cql`, `index.search.backend=elasticsearch`).
- **JanusGraph Server** is configured via **`gremlin-server.yaml`** and listens on **port 8182**; connect with `:remote` or a language driver such as gremlinpython.
- **Docker / docker-compose** is the simplest way to spin up JanusGraph plus its backends for development.
