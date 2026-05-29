# RavenDB
## 6. RQL (RavenDB Query Language) & Querying

**RQL** is RavenDB's SQL-like query language, introduced in RavenDB 4.0. Every query — whether you write it by hand in Studio or generate it from LINQ — is executed as RQL on the server. This chapter covers RQL syntax end to end: sources, filtering, projection, aggregation, full-text search, spatial, and **vector/AI search** (new in 7.0).

### Anatomy of an RQL Query

```sql
from <source>
[where <conditions>]
[order by <fields>]
[load <includes>]
[select <projection>]
[include <related>]
[limit <n>, <offset>]
```

Clauses are optional except the source. RQL is **case-insensitive for keywords** but field names match document property casing.

### Query Sources

| Source                       | Meaning                                                      |
|------------------------------|-------------------------------------------------------------|
| `from Products`              | Query the **Products** collection (dynamic → auto index).   |
| `from @all_docs`             | Query across **all** documents.                             |
| `from index "Products/ByCategory"` | Query a specific **static index**.                    |

```sql
-- Dynamic query over a collection (creates/uses an auto-index)
from Products
where Category == "Beverages"

-- Query an explicit index
from index "Products/ByCategory"
where Category == "Beverages"
```

### Filtering with WHERE

```sql
from Employees
where FirstName == "Laura"

from Products
where PricePerUnit between 10 and 50

from Companies
where Address.Country == "USA"          -- nested property path

from Products
where Category in ("Beverages", "Seafood")

from Orders
where Lines.Count > 3                    -- collection property

from Products
where startsWith(Name, "Ch")
   or endsWith(Name, "tea")
```

Operators: `==`, `!=`, `<`, `<=`, `>`, `>=`, `and`, `or`, `not`, `in`, `between`, `all in`, plus helper methods `startsWith`, `endsWith`, `exists`, `intersect`.

### Parameters

Always parameterize user input. In RQL, parameters are prefixed with `$`:

```sql
$name = "Beverages"
from Products
where Category == $name
```

From the client, LINQ parameterizes automatically; for raw queries:

```csharp
var results = session.Advanced
    .RawQuery<Product>("from Products where Category == $cat")
    .AddParameter("cat", "Beverages")
    .ToList();
```

### Ordering, Paging, Limiting

```sql
from Products
where PricePerUnit > 20
order by PricePerUnit desc, Name asc
limit 10, 20            -- skip 10, take 20  (limit <skip>, <take> form)
```

RQL also supports `order by score()` (relevance) and typed ordering hints like `order by PricePerUnit as double`.

### Projections with SELECT

Return only what you need, or reshape results:

```sql
from Products
where Category == "Beverages"
select Name, PricePerUnit

-- Rename / compute fields with a JS object projection
from Orders as o
select {
    OrderId: id(o),
    Total: o.Lines.reduce((sum, l) => sum + l.Quantity * l.PricePerUnit, 0)
}
```

The `id(doc)` function returns a document's ID; `select { ... }` runs a **JavaScript projection** on the server.

### LOAD and INCLUDE

`load` brings related documents into scope for projection; `include` ships them to the client cache to avoid extra round-trips.

```sql
from Orders as o
load o.Company as c
select {
    Order: id(o),
    Company: c.Name
}

from Orders
include Lines[].Product        -- preload related products into session
```

### Aggregation via group by

RQL supports `group by` for aggregation (compiled into a map-reduce style operation):

```sql
from Orders
group by Company
select Company, count() as Orders, sum(Freight) as TotalFreight
```

Aggregation functions include `count()`, `sum()`, `avg()`, `min()`, `max()`.

### Full-Text Search

```sql
from Products
where search(Name, "tea coffee")          -- OR semantics by default

from Articles
where search(Body, "ravendb AND index")   -- boolean operators

from Companies
where search(Name, "mar*")                 -- prefix/wildcard
order by score()                           -- rank by relevance
```

### Faceting

Compute distributions over a field in a single query (great for filters/dashboards):

```sql
from index "Products/ByCategory"
select facet(Category),
       facet(PricePerUnit < 20, PricePerUnit between 20 and 50, PricePerUnit > 50)
```

### Spatial Queries

```sql
from index "Events/BySpatial"
where spatial.within(
        spatial.point(Latitude, Longitude),
        spatial.circle(10, 47.6, -122.3, "kilometers"))
order by spatial.distance(...)
```

### Vector / AI Search (RavenDB 7.0+)

RavenDB 7.0 added native **vector search** using the **HNSW** algorithm, queryable directly in RQL with `vector.search()`. You can pass a raw vector, or have RavenDB generate embeddings from text via `embedding.text()` (an embedded `bge-micro-v2` model, or external models like OpenAI/Ollama).

```sql
-- Search using an explicit embedding vector
$query = [0.12, -0.04, 0.88]
from Products
where vector.search(Vector, $query)

-- Generate the embedding from a text field, then search by meaning
from Products
where vector.search(embedding.text(Name), "sweet snack")

-- Quantized embeddings to save space (e.g. int8)
from Products
where vector.search(embedding.text_i8(Name), "sweet snack")
```

Vector search supports **approximate** (HNSW) and **exact** neighbor search, and **auto-quantization** of vectors during indexing and querying to reduce storage.

### LINQ → RQL Mapping

| LINQ                                        | RQL                                          |
|---------------------------------------------|----------------------------------------------|
| `.Where(p => p.Category == "X")`            | `where Category == "X"`                       |
| `.OrderByDescending(p => p.Price)`          | `order by Price desc`                          |
| `.Select(p => new { p.Name })`              | `select Name`                                  |
| `.Search(p => p.Name, "tea")`               | `where search(Name, "tea")`                    |
| `.GroupBy(...).Select(g => ...)`            | `group by ... select ...`                      |

Inspect the generated RQL while debugging:

```csharp
var q = session.Query<Product>().Where(p => p.Category == "Beverages");
Console.WriteLine(q.ToString()); // prints the RQL
```

### Streaming Large Results

For result sets too large to materialize, use **streaming** (does not count against the 30-request limit and does not track entities):

```csharp
var query = session.Query<Product>().Where(p => p.PricePerUnit > 0);
using var stream = session.Advanced.Stream(query);
while (stream.MoveNext())
{
    Product p = stream.Current.Document;
}
```

### Key Takeaways

- **RQL** is RavenDB's SQL-like language; LINQ compiles to it and every query runs as RQL on the server.
- Query a **collection** (dynamic → auto index) or an **explicit static index**; always **parameterize** with `$`.
- Use `select` (including **JS projections**), `load`/`include`, `group by` aggregation, `search()`, `facet()`, and `spatial.*`.
- **Vector/AI search** (7.0+) uses `vector.search()` with raw vectors or `embedding.text()`-generated embeddings over **HNSW**.
- **Stream** large result sets and print `query.ToString()` to see the generated RQL.
