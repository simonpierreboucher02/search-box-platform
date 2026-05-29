# MongoDB
## Application Development Patterns

### Architectural Design Patterns in Document Databases

Developing robust applications with MongoDB requires adopting design patterns specifically tailored for document-oriented architectures. Unlike relational systems that rely on normalization and runtime joins, MongoDB applications achieve high performance and scalability by aligning database storage with application-specific access patterns.

### Key Application Patterns

#### The Polymorphic Pattern

Used when documents in a collection share common core fields but have highly distinct sub-structures (e.g., different payment methods like Credit Card, PayPal, and Crypto). A single `type` field dictates the document's schema, allowing the application to parse the polymorphic fields dynamically.

#### The Schema Versioning Pattern

In agile development, application requirements evolve continuously, leading to frequent schema changes. Instead of executing heavy, offline database migrations that alter every document in a collection, the **Schema Versioning Pattern** introduces a `schemaVersion` field to each document.

```javascript
// Document with Schema Version 1
{
   _id: ObjectId("..."),
   name: "John Doe",
   phone: "123-456-7890",
   schemaVersion: 1
}

// Document with Schema Version 2 (Nested Structure)
{
   _id: ObjectId("..."),
   name: "Jane Smith",
   contact: {
      phone: "987-654-3210",
      email: "jane@example.com"
   },
   schemaVersion: 2
}
```

When the application reads a document:
1. It inspects the `schemaVersion` field.
2. If the document uses an older version, the application's data access layer dynamically maps the fields to the current object model.
3. When the document is subsequently updated, it is written back using the latest schema format, achieving **gradual, zero-downtime schema migration**.

### Connection Pool Sizing and Management

MongoDB drivers utilize an internal **Connection Pool** to manage TCP connections to the database cluster. Re-establishing a TCP connection for every database request introduces significant network latency and CPU overhead.

To optimize connection pool performance:

* **`maxPoolSize`**: The maximum number of concurrent connections allowed in the pool (defaulting to 100). In high-throughput applications, this must be sized to match the application's concurrent thread pool.
* **`minPoolSize`**: The minimum number of idle connections maintained in the pool, ensuring rapid response times during sudden traffic spikes.
* **Avoid Connection Leaks**: Ensure that database client instances are created as **Singletons** and reused across the entire application lifecycle, rather than instantiating a new client for every HTTP request.

### Handling Transient Failures and Retryability

In distributed environments, transient network glitches, replica set elections, and node failovers are inevitable. MongoDB provides built-in mechanisms to handle these failures gracefully:

* **Retryable Writes**: Modern drivers enable retryable writes by default (`retryWrites=true`). If a write operation fails due to a network error or a primary election in progress, the driver automatically re-establishes connectivity and retries the write once against the newly elected Primary, preventing application-level errors.
* **Retryable Reads**: Similarly, drivers support retryable reads (`retryReads=true`), automatically retrying read operations if a secondary node becomes temporarily unreachable.

### References

[1] [MongoDB Application Patterns](https://www.mongodb.com/blog/post/building-with-patterns-a-summary) - Summary of design patterns for document databases.
