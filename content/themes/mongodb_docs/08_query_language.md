# MongoDB
## Query Language

### MongoDB Query Language (MQL) Fundamentals

The MongoDB Query Language (MQL) is a rich, declarative query language designed to query and manipulate BSON documents. Unlike SQL, which relies on structured text strings, MQL queries are themselves structured BSON documents, making them highly programmable and eliminating SQL injection vulnerabilities when used with official drivers.

### Advanced Query Operators

MQL provides a diverse set of operators to construct complex filtering criteria:

#### Comparison Operators

* **`$eq` / `$ne`**: Matches values that are equal / not equal to a specified value.
* **`$gt` / `$gte`**: Matches values greater than / greater than or equal to a specified value.
* **`$lt` / `$lte`**: Matches values less than / less than or equal to a specified value.
* **`$in` / `$nin`**: Matches any / none of the values specified in an array.

#### Logical Operators

* **`$and`**: Joins query clauses with a logical AND (default behavior for comma-separated fields).
* **`$or`**: Joins query clauses with a logical OR.
* **`$not`**: Inverts the effect of a query expression.
* **`$nor`**: Joins query clauses with a logical NOR.

#### Element Operators

* **`$exists`**: Matches documents that have the specified field (even if the value is null).
* **`$type`**: Selects documents where the field value is of a specified BSON type.

```javascript
// Query: Find users who are active AND (age is between 18 and 30 OR have premium status)
db.users.find({
   status: "active",
   $or: [
      { age: { $gte: 18, $lte: 30 } },
      { premium: true }
   ]
});
```

### Querying Arrays and Nested Documents

MQL is uniquely optimized for querying hierarchical data structures like nested sub-documents and arrays.

#### Querying Nested Documents

Dot notation is used to query fields within embedded documents:

```javascript
// Matches documents where the nested address object has city "Paris"
db.users.find({ "address.city": "Paris" });
```

#### Querying Arrays

* **Exact Match**: `{ tags: ["red", "blue"] }` matches only if the array contains exactly those two elements in that exact order.
* **Element Match (`$all`)**: `{ tags: { $all: ["red", "blue"] } }` matches if the array contains both elements, regardless of order or other elements.
* **Array Size (`$size`)**: `{ tags: { $size: 3 } }` matches if the array contains exactly three elements.
* **Nested Array Element Validation (`$elemMatch`)**: Essential when querying arrays of documents. It ensures that a single document within the array satisfies all specified criteria, rather than different elements satisfying different parts of the query.

```javascript
// Find users with at least one active subscription of type "annual"
db.users.find({
   subscriptions: {
      $elemMatch: { type: "annual", status: "active" }
   }
});
```

### Evaluation and Regular Expressions

MQL supports advanced evaluation operators, including native regular expressions and server-side JavaScript execution:

* **`$regex`**: Provides regular expression capabilities for pattern matching strings. It leverages the PCRE (Perl Compatible Regular Expressions) library and can utilize indexes if the regex is a prefix expression (e.g., `/^prefix/`).
* **`$expr`**: Allows the use of aggregation expressions within the query language, enabling comparison of fields from the same document (e.g., comparing `spent` with `budget`).

### References

[1] [Query and Projection Operators](https://www.mongodb.com/docs/manual/reference/operator/query/) - Official MQL operator reference.
