# Aerospike
## 7. Secondary Indexes and Querying

By default, Aerospike retrieves records by **primary key** (digest). To query by **bin values** efficiently, you create **secondary indexes (SIs)**. This chapter covers SI types, creation, querying via AQL and clients, CDT and geospatial indexes, vector search, and aggregations.

### 7.1 Why Secondary Indexes

A secondary index lets the server find matching records without scanning every record. SI queries return only candidate records that match the index filter, so they run **far faster** than a full scan when selectivity is good. Indexes are stored in memory and rebuilt/maintained automatically as records change.

### 7.2 Index Types and Supported Predicates

| Index data type | Supported filters |
| --- | --- |
| **Integer (numeric)** | Equality (`=`) and range (`BETWEEN ... AND ...`, inclusive) |
| **String** | Equality (`=`) |
| **Blob** | Equality (`=`) |
| **GeoJSON** | Points-in-region and region-contains-point |

Indexes can also be built on elements **inside Lists and Maps** (CDT indexes) using index collection types.

### 7.3 Creating Secondary Indexes

With AQL:

```sql
-- Numeric index on bin 'age' in namespace 'test', set 'users'
CREATE INDEX idx_age ON test.users (age) NUMERIC;

-- String index on bin 'city'
CREATE INDEX idx_city ON test.users (city) STRING;

-- Geospatial index on a GeoJSON bin
CREATE INDEX idx_loc ON test.users (location) GEO2DSPHERE;

-- Inspect / drop indexes
SHOW INDEXES;
DROP INDEX test.users idx_age;
```

With `asadm` / `asinfo`:

```bash
asinfo -v "sindex-create:ns=test;set=users;indexname=idx_age;bin=age;type=numeric"
asinfo -v "sindex"                 # list all secondary indexes
asinfo -v "sindex-delete:ns=test;set=users;indexname=idx_age"
```

> Building an index on a populated set triggers a background build; monitor progress via `asinfo -v "sindex"` (look for the `load_pct`/sync state).

### 7.4 Querying with Secondary Indexes (AQL)

```sql
-- Equality on a string index
SELECT name, city FROM test.users WHERE city = 'Montreal';

-- Range on a numeric index (inclusive of both bounds)
SELECT name, age FROM test.users WHERE age BETWEEN 18 AND 65;

-- Tools 8.3.0+: two predicates and a row limit
SELECT name FROM test.users WHERE age BETWEEN 18 AND 65 AND city = 'Montreal' LIMIT 100;
```

### 7.5 Querying from Clients (with Filters and Expressions)

Native clients combine an **index filter** (uses the SI to select candidates) with an optional **expression** (further server-side filtering).

```python
import aerospike
from aerospike import predicates as p
import aerospike_helpers.expressions as exp

query = client.query("test", "users")
query.select("name", "city", "age")

# Index filter: numeric range on 'age' (uses idx_age)
query.where(p.between("age", 18, 65))

# Additional server-side filter via expression: city == "Montreal"
query.results({"expressions": exp.Eq(exp.StrBin("city"), "Montreal").compile()})

# Equality filter example
query2 = client.query("test", "users")
query2.where(p.equals("city", "Montreal"))
for (key, meta, bins) in query2.results():
    print(bins)
```

### 7.6 CDT (List / Map) Indexes

You can index values inside collections, enabling queries like "find records whose tags list contains X."

```sql
-- Index over the VALUES of a list bin 'tags'
CREATE INDEX idx_tags ON test.users (tags) STRING LIST;

-- Index over the VALUES of a map bin 'scores'
CREATE INDEX idx_scores ON test.users (scores) NUMERIC MAPVALUES;
```

```python
from aerospike import predicates as p
from aerospike import LIST  # index collection type

query = client.query("test", "users")
query.where(p.contains("tags", LIST, "premium"))   # tag membership query
rows = query.results()
```

### 7.7 Geospatial Queries

With a `GEO2DSPHERE` index, query points within a region or near a point using GeoJSON.

```python
import json
from aerospike import predicates as p

region = json.dumps({
    "type": "Polygon",
    "coordinates": [[[-73.7,45.4],[-73.4,45.4],[-73.4,45.6],[-73.7,45.6],[-73.7,45.4]]],
})
query = client.query("test", "users")
query.where(p.geo_within_geojson_region("location", region))
results = query.results()
```

### 7.8 Vector Search (AVS)

For similarity search over embeddings, **Aerospike Vector Search (AVS)** runs as a service alongside the database, storing vectors in Aerospike and maintaining an **HNSW**-based index for approximate nearest-neighbor (ANN) search. It is configured separately (`/etc/aerospike-vector-search/aerospike-vector-search.yml`) and accessed via dedicated clients (Python, etc.) and the **asvec** CLI.

```python
# Aerospike Vector Search (AVS) Python client (4.0+ merged client)
from aerospike_vector_search import Client, types, HnswParams

avs = Client(seeds=types.HostPort(host="127.0.0.1", port=5000))

avs.index_create(
    namespace="test",
    name="img_idx",
    vector_field="embedding",
    dimensions=768,
    vector_distance_metric=types.VectorDistanceMetric.COSINE,
    index_params=HnswParams(m=16, ef_construction=100),
)

neighbors = avs.vector_search(
    namespace="test", index_name="img_idx",
    query=[0.12, 0.04, ...],   # 768-dim query vector
    limit=10,
)
```

### 7.9 Aggregations (User-Defined Functions)

For server-side aggregation (counts, sums, grouping), Aerospike supports **stream UDFs** written in **Lua**, applied over a query's result stream and executed on each node.

```sql
-- Register a Lua aggregation module, then:
AGGREGATE mymodule.count_by_city() ON test.users WHERE age BETWEEN 18 AND 65;
```

### Key Takeaways

- Secondary indexes enable value-based queries; they support **equality** (string/blob/integer), **range** (integer), and **geospatial** predicates.
- Create indexes with AQL (`CREATE INDEX ... NUMERIC|STRING|GEO2DSPHERE`) or `asinfo`/`asadm`; they live in memory and build in the background.
- Clients combine an **index filter** (`query.where(...)`) with **expressions** for additional server-side filtering.
- **CDT indexes** index values inside lists/maps; **GeoJSON** indexes power region and point queries.
- **Vector Search (AVS)** adds HNSW-based ANN search for embeddings; **stream UDFs (Lua)** provide server-side aggregation.
