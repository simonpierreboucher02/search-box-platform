# MongoDB
## CRUD Operations

### Create Operations

Write operations in MongoDB target a single collection and are designed to be highly performant, leveraging WiredTiger's document-level concurrency.

#### Insert Methods

* **`insertOne()`**: Inserts a single BSON document into the collection. If the document does not specify an `_id` field, the driver automatically generates an `ObjectId`.
* **`insertMany()`**: Inserts an array of documents. It supports an optional `ordered` parameter (defaulting to `true`). When `ordered: true`, MongoDB inserts documents sequentially; if an error occurs, the operation halts, leaving subsequent documents uninserted. When `ordered: false`, MongoDB attempts to insert all documents in parallel, continuing even if individual inserts fail.

```javascript
db.users.insertOne({
   name: "Jane Doe",
   email: "jane@example.com",
   status: "active"
});

db.users.insertMany([
   { name: "Alice", email: "alice@example.com" },
   { name: "Bob", email: "bob@example.com" }
], { ordered: false });
```

### Read Operations

Read operations retrieve documents from a collection, allowing clients to filter, project, and sort results.

#### Query Predicates and Projection

Queries use query operators to define filtering criteria. **Projection** is used to limit the fields returned by the query, reducing network bandwidth and CPU serialization overhead.

```javascript
// Find active users, returning only name and email, excluding _id
db.users.find(
   { status: "active" },
   { name: 1, email: 1, _id: 0 }
);
```

### Update Operations

Update operations modify existing documents within a collection. MongoDB provides targeted operators to modify specific fields without rewriting the entire document, preventing write amplification.

#### Update Operators

* **`$set`**: Replaces the value of a field with a specified value.
* **`$unset`**: Deletes a specified field from a document.
* **`$inc`**: Increments a numeric field by a specified value (supports positive and negative values).
* **`$push`**: Appends a specified value to an array.

```javascript
// Increment login count and set last login date
db.users.updateOne(
   { email: "jane@example.com" },
   {
      $inc: { loginCount: 1 },
      $set: { lastLogin: new Date() }
   }
);
```

### Delete Operations

Delete operations remove documents from a collection. Like updates, they support write concerns to control durability.

* **`deleteOne()`**: Removes the first document that matches the filter.
* **`deleteMany()`**: Removes all documents matching the filter.

```javascript
db.users.deleteMany({ status: "inactive" });
```

### Bulk Write Operations

For high-throughput ingestion pipelines, executing individual CRUD operations sequentially introduces significant network round-trip overhead. MongoDB provides the `bulkWrite()` API, allowing applications to batch diverse write operations (inserts, updates, and deletes) into a single network payload, drastically reducing latency and maximizing storage engine write throughput.

```javascript
db.users.bulkWrite([
   { insertOne: { document: { name: "Charlie", email: "charlie@example.com" } } },
   { updateOne: { filter: { email: "alice@example.com" }, update: { $set: { status: "active" } } } },
   { deleteOne: { filter: { status: "banned" } } }
], { ordered: true });
```

### References

[1] [MongoDB CRUD Operations](https://www.mongodb.com/docs/manual/crud/) - Comprehensive guide to read and write operations.
