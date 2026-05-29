# JanusGraph
## 5. Indexing Backends and Mixed/Composite Indexes

Indexes are how JanusGraph avoids full graph scans. There are **two index families**: **composite indexes** (served by the storage backend) and **mixed indexes** (served by an external indexing backend — **Elasticsearch**, **Apache Solr**, or **Apache Lucene**). This chapter explains both, when to use each, and how to build and manage them.

### Two Families of Graph Indexes

| Feature                  | **Composite Index**            | **Mixed Index**                          |
|--------------------------|--------------------------------|------------------------------------------|
| Stored in                | **Storage backend**            | **Indexing backend** (ES/Solr/Lucene)    |
| Predicates               | Equality only (`=`)            | Equality, range, geo, full-text, prefix  |
| Multiple keys            | Yes, but only as a **conjunction of equalities** | Yes, mixed predicates across keys |
| Uniqueness constraints   | **Yes** (`unique()`)           | No                                       |
| Requires index backend   | No                             | **Yes**                                  |
| Best for                 | Exact lookups, uniqueness      | Search, ranges, geo, ad-hoc filtering    |

> Rule of thumb: use a **composite** index for known equality lookups (and uniqueness); use a **mixed** index for full-text, numeric ranges, and geo.

### The Indexing Backends

- **Elasticsearch** — distributed, the most common choice; supports full-text, geo, numeric range, prefix, regex.
- **Apache Solr** — distributed (**SolrCloud** or standalone HTTP); similar predicate support.
- **Apache Lucene** — an **embedded** Java library, **local to a single JanusGraph instance only**. Great for development; **not** for multi-node deployments.

Verified versions for the 1.x line include **Elasticsearch 6/7/8 (7.17.8 bundled)**, **Solr 8.11**, and **Lucene 8.11**.

### Configuring the Index Backend

Index backends are **named**. The name (here `search`) is what you pass when building a mixed index.

```properties
# Elasticsearch
index.search.backend=elasticsearch
index.search.hostname=es1,es2,es3
index.search.elasticsearch.client-only=true
index.search.index-name=janusgraph        # ES index prefix

# --- OR Solr (SolrCloud) ---
index.search.backend=solr
index.search.solr.mode=cloud
index.search.solr.zookeeper-url=zk1:2181,zk2:2181/solr

# --- OR Lucene (embedded, single node) ---
index.search.backend=lucene
index.search.directory=/var/lib/janusgraph/lucene
```

JanusGraph can run **multiple named index backends** at once (e.g., `index.search.*` and `index.secondary.*`).

### Building a Composite Index

Composite indexes are defined through the **management system**:

```groovy
mgmt = graph.openManagement()
name = mgmt.makePropertyKey('name').dataType(String.class).make()
// Unique, single-key composite index
mgmt.buildIndex('byNameUnique', Vertex.class)
    .addKey(name)
    .unique()
    .buildCompositeIndex()
mgmt.commit()

// Wait for the index to become available, then enable it for existing data
ManagementSystem.awaitGraphIndexStatus(graph, 'byNameUnique').call()
mgmt = graph.openManagement()
mgmt.updateIndex(mgmt.getGraphIndex('byNameUnique'), SchemaAction.REINDEX).get()
mgmt.commit()
```

A multi-key composite index supports only **equality on all keys together**:

```groovy
mgmt.buildIndex('byNameAndAge', Vertex.class)
    .addKey(mgmt.getPropertyKey('name'))
    .addKey(mgmt.getPropertyKey('age'))
    .buildCompositeIndex()
// Serves: has('name', x).has('age', y)
```

### Building a Mixed Index

A mixed index targets a named index backend and supports rich predicates. Use **per-key mapping** to control text behavior:

```groovy
import org.janusgraph.core.schema.Mapping

mgmt = graph.openManagement()
name = mgmt.getPropertyKey('name')
age  = mgmt.makePropertyKey('age').dataType(Integer.class).make()
desc = mgmt.makePropertyKey('description').dataType(String.class).make()

mgmt.buildIndex('vertexSearch', Vertex.class)
    .addKey(name, Mapping.STRING.asParameter())          // exact-match string
    .addKey(desc, Mapping.TEXT.asParameter())            // tokenized full-text
    .addKey(age)                                         // numeric range
    .buildMixedIndex('search')                            // <-- the backend name
mgmt.commit()

ManagementSystem.awaitGraphIndexStatus(graph, 'vertexSearch').call()
```

### Text Search Predicates

Mixed indexes unlock TinkerPop/JanusGraph text predicates:

```groovy
import static org.janusgraph.core.attribute.Text.*

g.V().has('description', textContains('database')).toList()          // word match
g.V().has('description', textContainsPrefix('data')).toList()        // prefix
g.V().has('description', textContainsRegex('data.*base')).toList()   // regex
g.V().has('name', textPrefix('al')).toList()                          // STRING-mapped prefix
```

**`Mapping.TEXT`** tokenizes into words (use `textContains*`); **`Mapping.TEXT_STRING`** indexes both; **`Mapping.STRING`** is exact/whole-value (use `textPrefix`, `textRegex`, equality).

### Geo and Range Queries

```groovy
import static org.apache.tinkerpop.gremlin.process.traversal.P.*
import org.janusgraph.core.attribute.Geoshape

// Numeric range (mixed index)
g.V().has('age', gt(21)).has('age', lt(40)).toList()

// Geo: places within 50 km of a point
g.V().has('location', Geoshape.geoWithin(Geoshape.circle(37.97, 23.72, 50))).toList()
```

### Index Lifecycle and Reindexing

Indexes move through statuses: **INSTALLED → REGISTERED → ENABLED** (and **DISABLED**). Newly built indexes only cover **new** data until you **REINDEX**:

```groovy
mgmt = graph.openManagement()
idx = mgmt.getGraphIndex('vertexSearch')
mgmt.updateIndex(idx, SchemaAction.REINDEX).get()   // backfill existing data
mgmt.commit()

// Disable / remove later
mgmt.updateIndex(idx, SchemaAction.DISABLE_INDEX).get()
mgmt.updateIndex(idx, SchemaAction.REMOVE_INDEX).get()
```

Always wrap status waits with `ManagementSystem.awaitGraphIndexStatus(graph, 'vertexSearch').status(SchemaStatus.REGISTERED).call()` before reindexing.

### Direct Index Query

For full-text features beyond the Gremlin predicates, JanusGraph supports a **direct index query** that passes a raw query string to the backend:

```groovy
graph.indexQuery('vertexSearch', 'v.description:(graph database)')
     .vertexStream()
     .map{ it.getElement() }
     .collect()
```

### Key Takeaways

- **Composite indexes** live in **storage** (equality + uniqueness, no index backend needed); **mixed indexes** live in **Elasticsearch/Solr/Lucene** (full-text, range, geo).
- Index backends are **named** (`index.search.*`); pass that name to **`buildMixedIndex('search')`**.
- **Lucene is embedded/single-node**; use **Elasticsearch or Solr** for distributed setups.
- Control text behavior with **`Mapping.STRING`** (exact) vs **`Mapping.TEXT`** (tokenized), and query with `textContains*`, `textPrefix`, ranges, and `Geoshape`.
- New indexes need a **`SchemaAction.REINDEX`** to cover existing data; always `awaitGraphIndexStatus` before reindexing.
- Use **`graph.indexQuery(...)`** for raw backend queries when Gremlin predicates aren't enough.
