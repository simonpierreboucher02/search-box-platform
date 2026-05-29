# RavenDB
## 5. Indexing: Auto Indexes, Static Map/Map-Reduce, Corax vs Lucene

Indexing is the heart of RavenDB's query performance. This chapter explains **automatic indexes**, **static map** and **map-reduce** indexes, the **indexing lifecycle** (and staleness), full-text search, and the two interchangeable search engines: **Lucene** and the newer **Corax**.

### How Indexing Works

RavenDB **never scans documents at query time**. Every query is answered from an **index**. Indexes are built by a **background process** that reads documents, runs the index's **map function**, and writes the results to the index's own Voron environment. Because indexing is asynchronous, an index can be **stale** (not yet caught up to the latest writes) — documents stay ACID, indexes are eventually consistent (see chapter 2).

### Automatic (Auto) Indexes

When you issue a query for which no suitable index exists, RavenDB **creates one automatically**. These **auto indexes** are named after the fields they cover, e.g. `Auto/Products/ByCategoryAndPricePerUnit`.

```csharp
// This query, run the first time, creates an auto-index on Category + PricePerUnit
var results = session.Query<Product>()
    .Where(p => p.Category == "Beverages" && p.PricePerUnit < 50)
    .ToList();
```

RavenDB also **merges and promotes** auto indexes: if a new query needs a superset of fields, it extends an existing auto index rather than proliferating many narrow ones. Auto indexes are ideal for evolving applications — you query naturally and the database adapts.

### Static (Defined) Indexes

For complex logic, reuse, full-text search tuning, or aggregations, define a **static index** in code by inheriting `AbstractIndexCreationTask<T>`:

```csharp
public class Products_ByCategory : AbstractIndexCreationTask<Product>
{
    public Products_ByCategory()
    {
        Map = products => from p in products
                          select new
                          {
                              p.Category,
                              p.Name,
                              p.PricePerUnit
                          };
        // Optional: index Name for full-text search
        Index(x => x.Name, FieldIndexing.Search);
    }
}

// Deploy all index classes in an assembly at startup
IndexCreation.CreateIndexes(typeof(Products_ByCategory).Assembly, store);
```

Query a static index explicitly:

```csharp
var beverages = session.Query<Product, Products_ByCategory>()
    .Where(p => p.Category == "Beverages")
    .ToList();
```

The same in raw RQL:

```sql
from index "Products/ByCategory"
where Category == "Beverages"
```

### Map-Reduce Indexes (Aggregation)

A **map-reduce index** performs aggregation **during indexing**, so aggregate queries are essentially free at query time regardless of data size. The **map** stage projects documents into rows; the **reduce** stage groups and aggregates them.

```csharp
public class Products_CountByCategory :
    AbstractIndexCreationTask<Product, Products_CountByCategory.Result>
{
    public class Result
    {
        public string Category { get; set; }
        public int Count { get; set; }
        public decimal TotalValue { get; set; }
    }

    public Products_CountByCategory()
    {
        Map = products => from p in products
                          select new Result
                          {
                              Category = p.Category,
                              Count = 1,
                              TotalValue = p.PricePerUnit
                          };

        Reduce = results => from r in results
                            group r by r.Category into g
                            select new Result
                            {
                                Category = g.Key,
                                Count = g.Sum(x => x.Count),
                                TotalValue = g.Sum(x => x.TotalValue)
                            };
    }
}
```

Querying the precomputed aggregate:

```sql
from index "Products/CountByCategory"
where Category == "Beverages"
```

**Multi-map** indexes (`AddMap` multiple times) and **multi-map-reduce** indexes aggregate across several collections at once.

### Corax vs Lucene

RavenDB ships **two search engines**; an index can use either:

| Aspect            | **Lucene**                          | **Corax** (default in 7.x for many cases)        |
|-------------------|-------------------------------------|--------------------------------------------------|
| Origin            | Mature, ported from Apache Lucene.  | RavenDB's native engine, introduced in **6.0**.  |
| Indexing speed    | Baseline.                           | Often **5x+ faster** in real-world indexing.     |
| Cold start        | Slow.                               | **Orders of magnitude faster**.                  |
| Memory use        | Higher.                             | **Lower allocations**.                            |
| Query speed       | Good.                               | Faster, especially on cold runs.                 |
| Future direction  | Supported through 7.x and 8.x.      | Where **new features** land (incl. vector search).|

Select the engine for **auto indexes** server-wide or per database via configuration, and per **static index** explicitly:

```json
// settings.json or database settings
"Indexing.Auto.SearchEngineType": "Corax",
"Indexing.Static.SearchEngineType": "Corax"
```

```csharp
public class MyIndex : AbstractIndexCreationTask<Product>
{
    public MyIndex()
    {
        Map = /* ... */ products => products.Select(p => new { p.Name });
        SearchEngineType = Raven.Client.Documents.Indexes.SearchEngineType.Corax;
    }
}
```

Because both engines produce the same query semantics, you can switch by **resetting/rebuilding** the index — your application code does not change.

### Full-Text Search

Mark a field for full-text search and use `Search()` in queries:

```csharp
public class Products_Search : AbstractIndexCreationTask<Product>
{
    public Products_Search()
    {
        Map = products => products.Select(p => new { p.Name });
        Index(x => x.Name, FieldIndexing.Search);
        Analyzers.Add(x => x.Name, "StandardAnalyzer");
    }
}
```

```sql
from index "Products/Search"
where search(Name, "tea OR coffee")
```

### The Indexing Lifecycle and Staleness

- New/changed documents are queued; the indexer maps them in the background.
- A query may return **stale** results; force freshness when correctness requires it:

```csharp
var fresh = session.Query<Product, Products_ByCategory>()
    .Customize(c => c.WaitForNonStaleResults(TimeSpan.FromSeconds(10)))
    .Where(p => p.Category == "Beverages")
    .ToList();
```

- Indexes can be **paused, disabled, reset (rebuilt), or deleted** in Studio or via maintenance operations.
- Studio's **Indexing Performance** view visualizes throughput and bottlenecks.

### Indexing Errors and the Error State

If a map function throws on enough documents, RavenDB marks the index as **errored** and stops indexing it to protect the cluster. Inspect errors in Studio's index page or via `GetIndexErrorsOperation`, fix the index definition, and reset.

### Additional Sources and Fanout

Indexes can **load referenced documents** (`LoadDocument`) and **fan out** multiple index entries per document (returning a collection from the map), enabling denormalized, query-optimized projections.

```csharp
Map = orders => from o in orders
                let company = LoadDocument<Company>(o.CompanyId)
                from line in o.Lines
                select new { company.Name, line.ProductName, line.Quantity };
```

### Key Takeaways

- **Every query reads an index**; RavenDB **auto-creates and merges** indexes from your query patterns.
- Use **static indexes** for complex/reusable logic and **map-reduce indexes** for precomputed aggregations.
- **Corax** is RavenDB's native engine (faster indexing, faster cold start, lower memory) and is where **new features** land; **Lucene** remains supported through 7.x/8.x.
- Indexes are **eventually consistent**; use **`WaitForNonStaleResults`** when you must read your own writes via query.
- Support **full-text search** with `Search()` + analyzers, and use `LoadDocument`/fanout for denormalized projections.
