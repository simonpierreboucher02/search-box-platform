# MongoDB
## Collections and Schema Design

### Dynamic Schemas and Schema-on-Read

MongoDB operates on a dynamic schema paradigm, often referred to as **Schema-on-Read** [1]. Unlike relational databases that enforce a rigid, predefined schema at the storage layer (Schema-on-Write), MongoDB allows documents within the same collection to have different structures, fields, and data types. This flexibility enables rapid application prototyping and seamless iterative development, as schema changes do not require database downtime or complex migration scripts.

However, a dynamic schema does not imply a schema-less application. In production environments, maintaining data consistency and structural integrity is paramount. To bridge this gap, MongoDB provides **JSON Schema Validation**. This feature allows database administrators to define declarative validation rules at the collection level, ensuring that write operations are rejected if they do not conform to a specified structural blueprint:

```javascript
db.createCollection("users", {
   validator: {
      $jsonSchema: {
         bsonType: "object",
         required: [ "email", "status" ],
         properties: {
            email: {
               bsonType: "string",
               pattern: "^.+@.+$",
               description: "Must be a valid email address string"
            },
            status: {
               enum: [ "active", "inactive", "pending" ],
               description: "Can only be one of the allowed status values"
            }
         }
      }
   }
});
```

### Modeling Relationships: Embedding versus Referencing

The core design decision in MongoDB schema modeling is choosing between **embedding** (denormalization) and **referencing** (normalization). 

#### Embedding (Denormalization)

Embedding stores related data within a single document as nested sub-documents or arrays. This approach is highly performant for read operations, as all related data is co-located on disk and can be retrieved via a single I/O operation.

* **Best For**: 1-to-1 or bounded 1-to-Many relationships where the child data is rarely accessed independently of the parent, and where the nested data will not grow unbounded.
* **Trade-off**: Updates to nested elements require targeting specific array elements, and documents risk exceeding the 16 MiB size limit if arrays grow indefinitely.

#### Referencing (Normalization)

Referencing stores data in separate collections and links them using unique identifiers (typically the `_id` field of the target document).

* **Best For**: Many-to-Many relationships, or unbounded 1-to-Many relationships (such as a sensor logging millions of data points).
* **Trade-off**: Retrieving complete entities requires performing multi-collection lookups using the `$lookup` aggregation stage or executing multiple queries from the application layer, increasing network latency and CPU utilization.

### Relationship Modeling Decision Matrix

| Relationship Type | Cardinality | Recommended Approach | Structural Pattern |
| :--- | :--- | :--- | :--- |
| **One-to-One** | Strict 1:1 | Embedding | Single document with nested object. |
| **One-to-Many (Bounded)** | 1:N (N < 100) | Embedding | Array of nested sub-documents. |
| **One-to-Many (Unbounded)** | 1:N (N > 1000) | Referencing | Parent ID stored in child documents (Parent Referencing). |
| **Many-to-Many** | M:N | Referencing | Arrays of IDs stored on both sides (Bi-directional Referencing). |

### Advanced Schema Design Patterns

To optimize performance for specific access patterns, MongoDB database architects employ several proven schema design patterns:

1. **The Attribute Pattern**: Ideal for documents with a variable set of characteristics (e.g., product catalogs). Instead of having dozens of sparse fields, attributes are stored as an array of key-value pairs (`[{ k: "color", v: "red" }, { k: "size", v: "XL" }]`), allowing a single compound index to cover all search criteria.
2. **The Bucket Pattern**: Optimized for time-series or IoT workloads. Instead of saving each sensor reading as a separate document, readings are "bucketed" into a single document representing a specific time window (e.g., one hour), reducing index size and disk write amplification.
3. **The Polymorphic Pattern**: Used when documents in a collection share common core fields but have highly distinct sub-structures (e.g., different payment methods like Credit Card, PayPal, and Crypto). A single `type` field dictates the document's schema, allowing the application to parse the polymorphic fields dynamically.
4. **The Outlier Pattern**: Prevents documents with exceptionally high cardinality (e.g., a celebrity user with millions of followers) from degrading system performance. The primary document stores a bounded array of followers, and an overflow flag redirects additional relations to a separate overflow collection.

### References

[1] [Data Modeling Introduction](https://www.mongodb.com/docs/manual/core/data-modeling-introduction/) - MongoDB guide to document schema design.
