# MongoDB
## Data Types

### The Rich BSON Type System

MongoDB extends the basic JSON type system by leveraging **BSON** (Binary JSON) to provide a comprehensive suite of native data types [1]. This rich type system is essential for enterprise database operations, where precise numerical representation, temporal accuracy, and binary storage are critical. Each BSON type has a unique integer code and a string alias used in query operations (such as the `$type` operator).

### Key BSON Data Types and Use Cases

#### ObjectId

The `ObjectId` is a 12-byte binary identifier designed to be highly unique, fast to generate, and roughly ordered by time [1]. Its internal structure is composed of:

1. **Timestamp (4 bytes)**: Represents the creation time of the ObjectId, measured in seconds since the Unix epoch. This provides a temporal resolution of one second.
2. **Random Value (5 bytes)**: Generated once per client-side process, unique to the machine and process to prevent collisions.
3. **Incrementing Counter (3 bytes)**: Initialized to a random value and incremented sequentially for each new ObjectId created by that process.

Because of this structure, sorting by `_id` when it contains an `ObjectId` is roughly equivalent to sorting by creation time, eliminating the need for a separate `createdAt` index in many scenarios.

#### Numerical Types (Int32, Int64, Double, Decimal128)

To optimize storage and computational efficiency, MongoDB supports distinct numerical types:

* **32-bit Integer (`int` / code 16)**: Standard 4-byte signed integer.
* **64-bit Integer (`long` / code 18)**: 8-byte signed integer, ideal for large counters, high-cardinality IDs, or epoch timestamps.
* **Double (`double` / code 1)**: 8-byte IEEE 754 floating-point number, used for continuous measurements or coordinates.
* **Decimal128 (`decimal` / code 19)**: 16-byte IEEE 754-2008 decimal floating-point number. Unlike binary floats, Decimal128 provides exact decimal round-off behavior, making it **mandatory for financial calculations and monetary values** to avoid rounding errors.

#### Date and Timestamp

* **Date (`date` / code 9)**: A 64-bit integer representing the number of milliseconds since the Unix epoch (Jan 1, 1970). It is timezone-agnostic and represents a specific point in time.
* **Timestamp (`timestamp` / code 17)**: A special 64-bit internal type used primarily for replication (the `oplog`'s `ts` field). The first 32 bits represent seconds since epoch, and the last 32 bits represent an incrementing ordinal for operations within that second. It is not intended for general application date storage.

### BSON Type Comparison Table

| Type Name | String Alias | Integer Code | Storage Size (Bytes) | Primary Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **Double** | `"double"` | 1 | 8 | Continuous variables, scientific data. |
| **String** | `"string"` | 2 | Variable (UTF-8) | Textual data, names, descriptions. |
| **Object** | `"object"` | 3 | Variable (BSON) | Nested sub-documents, structured data. |
| **Array** | `"array"` | 4 | Variable (BSON) | Lists, ordered collections of values. |
| **Binary Data** | `"binData"` | 5 | Variable | UUIDs, encrypted payloads, small files. |
| **ObjectId** | `"objectId"` | 7 | 12 | Default primary key (`_id`). |
| **Boolean** | `"bool"` | 8 | 1 | Flag indicators (true/false). |
| **Date** | `"date"` | 9 | 8 | Application timestamps, event logging. |
| **Null** | `"null"` | 10 | 0 | Representing missing or empty values. |
| **32-bit Integer** | `"int"` | 16 | 4 | Small counters, age, quantities. |
| **Timestamp** | `"timestamp"` | 17 | 8 | Internal replication tracking (`oplog`). |
| **64-bit Integer** | `"long"` | 18 | 8 | High-precision counters, system IDs. |
| **Decimal128** | `"decimal"` | 19 | 16 | Financial transactions, currency values. |

### Type Comparison and Ordering Rules

When performing sorting or comparison operations across documents that contain different data types within the same field, MongoDB applies a strict, deterministic **BSON Type Comparison Order**. This hierarchy ensures that queries like `{ field: { $gt: MinKey } }` behave predictably:

1. MinKey (lowest)
2. Null
3. Numbers (Int32, Int64, Double, Decimal128 are treated as equivalent for comparison)
4. Symbol / String
5. Object
6. Array
7. Binary data
8. ObjectId
9. Boolean
10. Date
11. Timestamp
12. Regular Expression
13. MaxKey (highest)

### References

[1] [BSON Types](https://www.mongodb.com/docs/manual/reference/bson-types/) - Official reference for BSON types and their specifications.
