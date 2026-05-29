# RavenDB
## 7. Data Subscriptions, ETL & Integrations

RavenDB is rarely an island. This chapter covers the three pillars of getting data **out of** and **between** RavenDB systems: **Data Subscriptions** (reliable server-push processing), **ETL** (continuously exporting to other systems), and **Changes API** (real-time notifications). These are configured as **Ongoing Tasks** in Studio or via the client API.

### Data Subscriptions

A **subscription** is a reliable, server-managed stream of documents matching a query. Unlike a one-off query, a subscription **pushes** batches of documents to a worker, tracks acknowledged progress on the server, and resumes exactly where it left off after a restart or failover. This makes it the backbone for **background processing, event handling, and integrations**.

**Define a subscription** (RQL-based filter, optionally with projection and includes):

```csharp
var name = store.Subscriptions.Create(new SubscriptionCreationOptions<Order>
{
    Name = "ProcessNewOrders",
    Query = @"from Orders as o
              where o.ShippedAt == null
              select { Id: id(o), Total: o.Lines.length }"
});
```

**Consume the subscription** with a worker. The worker requests batches; you process them; on success the server advances the acknowledged position.

```csharp
var worker = store.Subscriptions.GetSubscriptionWorker<Order>("ProcessNewOrders");

await worker.Run(async batch =>
{
    foreach (var item in batch.Items)
    {
        Order order = item.Result;
        await FulfillAsync(order);
    }
    // returning normally acknowledges the batch atomically on the server
});
```

Subscription characteristics:

| Property            | Behavior                                                                 |
|---------------------|--------------------------------------------------------------------------|
| **Exactly-once-ish**| Server tracks acknowledged change vector; reprocessing only on failure.  |
| **At-least-once**   | A crash mid-batch re-delivers the unacknowledged batch.                  |
| **Highly available**| Subscription state flows through **Raft**; survives node failover.       |
| **Filtered/projected** | The defining RQL can filter and reshape documents server-side.        |
| **Concurrent**      | Multiple workers can share a subscription for parallel processing.       |

Subscriptions are ideal for **outbox-style event publishing**, sending welcome emails, building read models, and feeding external pipelines reliably.

### The Changes API (Real-Time Notifications)

For lightweight, fire-and-forget **live notifications** (not reliable replay), the **Changes API** uses a WebSocket to push events as they happen:

```csharp
var subscription = store.Changes()
    .ForDocumentsInCollection<Product>()
    .Subscribe(change =>
    {
        Console.WriteLine($"{change.Type} on {change.Id}");
    });
```

You can observe document changes, index changes, operations, and counter/time-series changes. Use the **Changes API** for UI live-updates and **Data Subscriptions** for guaranteed processing.

### ETL: Continuous Export to Other Systems

**ETL** (Extract, Transform, Load) tasks continuously push RavenDB data to external targets, transforming each document with a JavaScript script. RavenDB supports a broad set of ETL destinations:

| ETL Type          | Destination                                                  |
|-------------------|-------------------------------------------------------------|
| **RavenDB ETL**   | Another RavenDB database (selective replication).            |
| **SQL ETL**       | Relational databases (SQL Server, PostgreSQL, MySQL, Oracle).|
| **OLAP ETL**      | Parquet files in cloud/local storage for analytics.         |
| **Elasticsearch ETL** | Elasticsearch indexes.                                  |
| **Kafka (Queue) ETL** | Apache Kafka topics.                                    |
| **RabbitMQ (Queue) ETL** | RabbitMQ exchanges.                                  |
| **Azure Queue / Amazon SQS ETL** | Cloud message queues.                       |
| **Snowflake ETL** | Snowflake data warehouse.                                   |

**Connection strings** are defined first, then referenced by ETL tasks. Each ETL has a **transformation script** that maps a source document to one or more output rows/messages.

#### Example: SQL ETL

```javascript
// Transformation script for SQL ETL on the Orders collection
var orderData = {
    Id: id(this),
    OrderDate: this.OrderedAt,
    Company: this.Company
};
loadToOrders(orderData);

// Fan out order lines into a child table
this.Lines.forEach(function (line) {
    loadToOrderLines({
        OrderId: id(this),
        Product: line.Product,
        Qty: line.Quantity,
        Price: line.PricePerUnit
    });
});
```

Add the connection string and task from the client:

```csharp
store.Maintenance.Send(new PutConnectionStringOperation<SqlConnectionString>(
    new SqlConnectionString
    {
        Name = "WarehouseSql",
        FactoryName = "Npgsql",
        ConnectionString = "Host=db;Database=warehouse;Username=etl;Password=***"
    }));

store.Maintenance.Send(new AddEtlOperation<SqlConnectionString>(new SqlEtlConfiguration
{
    Name = "OrdersToSql",
    ConnectionStringName = "WarehouseSql",
    SqlTables = { new SqlEtlTable { TableName = "Orders", DocumentIdColumn = "Id" },
                  new SqlEtlTable { TableName = "OrderLines", DocumentIdColumn = "OrderId" } },
    Transforms = { new Transformation
        { Name = "OrdersScript", Collections = { "Orders" }, Script = "/* script above */" } }
}));
```

#### Example: Kafka Queue ETL

```javascript
// Push an event message to a Kafka topic
var msg = { OrderId: id(this), Total: this.Lines.reduce((s, l) => s + l.PricePerUnit * l.Quantity, 0) };
loadTo("orders-events", msg, { Id: id(this), Type: "OrderPlaced" });
```

The Kafka/RabbitMQ ETL supports **CloudEvents**-style headers, enabling event-driven architectures where RavenDB acts as the source of truth and emits messages on change.

### Choosing the Right Tool

| Need                                           | Use                       |
|------------------------------------------------|---------------------------|
| Reliable background processing with replay     | **Data Subscription**     |
| Live UI updates (best-effort)                  | **Changes API**           |
| Continuously feed a relational DB / warehouse  | **SQL / OLAP / Snowflake ETL** |
| Publish events to a broker                      | **Kafka / RabbitMQ ETL**  |
| Selective copy to another RavenDB              | **RavenDB ETL**           |
| Full bidirectional sync                         | **Replication** (chapter 8) |

Note that **ETL is one-way** (RavenDB → target). For two-way synchronization between RavenDB clusters, use **External Replication** instead.

### Import / Export and Smuggler

For one-time data movement, RavenDB's **Smuggler** tool (and Studio's Import/Export) dumps and restores databases as `.ravendbdump` files, and can import from CSV, MongoDB, CosmosDB, and SQL sources.

```bash
# Export a database to a dump file
Raven.Server.exe --command smuggler-export \
  --url http://localhost:8080 --database Northwind --output dump.ravendbdump
```

### Key Takeaways

- **Data Subscriptions** are reliable, **Raft-backed**, resumable, server-push streams — the go-to for background processing and integrations.
- The **Changes API** delivers best-effort **real-time** notifications over WebSockets for live UIs.
- **ETL** continuously exports (with JS transforms) to **SQL, OLAP/Parquet, Elasticsearch, Kafka, RabbitMQ, SQS, Snowflake**, and other RavenDB databases; ETL is **one-way**.
- Define **connection strings** first, then attach ETL/subscription **Ongoing Tasks**.
- Use **Smuggler** for one-time import/export and migrations.
