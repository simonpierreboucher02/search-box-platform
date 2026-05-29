# RavenDB
## 4. Documents & the Client API (Sessions, Unit of Work)

This chapter is a deep dive into working with documents through the client API: the **session lifecycle**, the **Unit of Work** and **change tracking**, loading and querying, batching, concurrency control, related document types (**attachments, counters, time series, revisions**), and conventions.

### The Document Store (Recap)

Create exactly one **`DocumentStore`** per application and reuse it. It is thread-safe and expensive to initialize (it negotiates cluster topology, caches conventions, sets up connection pools).

```csharp
public static class DbStore
{
    private static readonly Lazy<IDocumentStore> _store = new(() =>
    {
        var store = new DocumentStore
        {
            Urls = new[] { "https://a.example.ravendb.community" },
            Database = "Northwind",
            Certificate = new X509Certificate2("client.pfx")
        };
        store.Conventions.UseOptimisticConcurrency = false;
        return store.Initialize();
    });

    public static IDocumentStore Instance => _store.Value;
}
```

### The Session and the Unit of Work

A **session** represents a single business transaction. It implements the **Unit of Work** pattern:

1. You **load** or **store** entities — the session **tracks** them in an internal identity map.
2. You mutate the tracked objects in plain C#.
3. You call **`SaveChanges()`** — the session computes the **diff**, sends one batched, transactional request, and the server commits it atomically.

```csharp
using (var session = store.OpenSession())
{
    var product = session.Load<Product>("products/1-A"); // tracked
    product.PricePerUnit *= 1.10m;                        // mutate in memory

    session.Store(new Product { Name = "New Item" });     // new entity tracked

    session.SaveChanges();   // ONE transactional batch: update + insert
}
```

Key session properties:

- **Single-threaded.** Never share a session across threads.
- **Short-lived.** Open per request/operation, dispose promptly.
- **Identity map.** Loading the same ID twice returns the **same object instance** (no duplicate fetch).
- **Round-trip budget.** By default a session caps server requests at **30** (`MaxNumberOfRequestsPerSession`) to catch N+1 problems early.

### Storing, Loading, Deleting

```csharp
// Create with explicit ID
session.Store(new Company { Name = "Acme" }, "companies/acme");

// Load one
var company = session.Load<Company>("companies/acme");

// Load many in one round-trip
Dictionary<string, Company> many =
    session.Load<Company>(new[] { "companies/1-A", "companies/2-A" });

// Delete by entity or by ID
session.Delete(company);
session.Delete("companies/2-A");

session.SaveChanges();
```

### Avoiding N+1 with Includes

**`Include`** instructs the server to ship related documents alongside the primary result so subsequent `Load` calls hit the session cache, not the server:

```csharp
var order = session.Include<Order>(o => o.Lines.Select(l => l.ProductId))
                   .Load("orders/1-A");

foreach (var line in order.Lines)
{
    var product = session.Load<Product>(line.ProductId); // no server call
}
```

### Async API

Every operation has an async counterpart via `OpenAsyncSession()` — preferred for server apps:

```csharp
using (var session = store.OpenAsyncSession())
{
    var c = await session.LoadAsync<Company>("companies/1-A");
    c.Phone = "555-0000";
    await session.SaveChangesAsync();
}
```

### Querying with LINQ → RQL

The client translates **LINQ** into **RQL** executed on the server:

```csharp
var beverages = session.Query<Product>()
    .Where(p => p.Category == "Beverages" && p.PricePerUnit < 50)
    .OrderByDescending(p => p.PricePerUnit)
    .Take(10)
    .ToList();
```

The first query against a shape RavenDB hasn't seen triggers an **automatic index** (chapter 5). Projections reduce payload:

```csharp
var names = session.Query<Product>()
    .Where(p => p.Category == "Beverages")
    .Select(p => new { p.Name, p.PricePerUnit })
    .ToList();
```

### Optimistic Concurrency

RavenDB uses **change vectors** for concurrency control. Enable optimistic concurrency to reject writes based on stale versions:

```csharp
using (var session = store.OpenSession())
{
    session.Advanced.UseOptimisticConcurrency = true;
    var product = session.Load<Product>("products/1-A");
    product.PricePerUnit = 99m;
    session.SaveChanges(); // throws ConcurrencyException if changed meanwhile
}
```

### Patching (Server-Side Updates)

For updates without loading the whole document, use **patch** operations (run as a script on the server, atomically):

```csharp
session.Advanced.Patch<Product, decimal>("products/1-A",
    p => p.PricePerUnit, 25m);

// Increment numerically
session.Advanced.Increment<Product, int>("products/1-A", p => p.UnitsInStock, 5);
session.SaveChanges();
```

You can also send a **JavaScript patch** via `PatchOperation` for complex logic across collections.

### Beyond Plain Documents

RavenDB attaches several first-class data types to a document:

| Feature        | Description                                                                  | Example API |
|----------------|------------------------------------------------------------------------------|-------------|
| **Attachments**| Binary blobs (images, PDFs) stored against a document.                        | `session.Advanced.Attachments.Store(...)` |
| **Counters**   | Distributed numeric counters that merge across nodes without conflicts.        | `session.CountersFor(doc).Increment("likes", 1)` |
| **Time Series**| Append-only timestamped numeric data attached to a document.                   | `session.TimeSeriesFor(doc,"HeartRate").Append(...)` |
| **Revisions**  | Automatic version history of documents per configured policy.                  | `session.Advanced.Revisions.GetFor<T>(id)` |

```csharp
// Attachment
using var fs = File.OpenRead("invoice.pdf");
session.Advanced.Attachments.Store("orders/1-A", "invoice", fs, "application/pdf");

// Counter
session.CountersFor("products/1-A").Increment("Views", 1);

// Time series
session.TimeSeriesFor("devices/1-A", "Temperature")
       .Append(DateTime.UtcNow, 21.5, tag: "sensor-1");

session.SaveChanges();
```

### Conventions

`store.Conventions` customizes client behavior globally: ID generation, JSON serialization, collection naming, max requests, and more.

```csharp
store.Conventions.FindCollectionName = type =>
    type == typeof(Person) ? "People" : DocumentConventions.DefaultGetCollectionName(type);

store.Conventions.MaxNumberOfRequestsPerSession = 50;
store.Conventions.IdentityPartsSeparator = '/';
```

### Key Takeaways

- Use **one `DocumentStore`** per app; open a **short-lived, single-threaded session** per operation.
- The session is a **Unit of Work** with an **identity map** and **change tracking**; **`SaveChanges()`** sends one **atomic batch**.
- Use **`Include`** to avoid N+1, **projections** to shrink payloads, and the **async API** for server apps.
- Control writes with **optimistic concurrency** (change vectors) and update efficiently with **patches**.
- Documents carry first-class **attachments, counters, time series, and revisions**; tune behavior via **conventions**.
