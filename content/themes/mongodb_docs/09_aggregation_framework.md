# MongoDB
## Aggregation Framework

### The Pipeline Paradigm

The MongoDB Aggregation Framework is a powerful data processing pipeline designed to perform complex data transformations, analytics, and statistical computations directly on the database server [1]. Inspired by the Unix pipe concept, the aggregation framework processes documents sequentially through a series of multi-stage operations. Each stage receives a stream of BSON documents from the preceding stage, executes a specific transformation, and outputs the resulting documents to the subsequent stage.

```
[Input Collection] ──> [$match] ──> [$group] ──> [$sort] ──> [$project] ──> [Output]
```

This pipeline model is highly efficient as it executes entirely within the database engine's memory space, minimizing network I/O and serialization overhead by returning only the final, aggregated results to the client application.

### Essential Aggregation Stages

An aggregation pipeline is defined as an array of stage documents. While dozens of specialized stages exist, a core set forms the foundation of most analytical queries:

* **`$match`**: Filters the document stream to pass only documents matching the specified criteria to the next stage. It uses standard MQL query syntax and should be placed at the beginning of the pipeline to leverage indexes and reduce the volume of data processed.
* **`$project`**: Reshapes documents by adding, removing, or renaming fields. It can also compute new fields using aggregation expressions.
* **`$group`**: Groups input documents by a specified identifier expression (`_id`) and applies accumulator expressions (such as `$sum`, `$avg`, `$min`, `$max`, `$push`) to compute aggregated values for each group.
* **`$unwind`**: Deconstructs an array field from the input documents to output a separate document for each element of the array, enabling granular analysis of nested list data.
* **`$lookup`**: Performs a left outer join to a target collection in the same database, merging matched documents into an array field in the input document.
* **`$sort`**: Sorts the document stream by specified fields.
* **`$limit` / `$skip`**: Restricts or offsets the number of documents passing through the pipeline.

```javascript
// Aggregation Example: Calculate total sales and average items per order for active customers
db.orders.aggregate([
   { $match: { status: "completed" } },
   { $unwind: "$items" },
   { $group: {
      _id: "$customerId",
      totalRevenue: { $sum: { $multiply: [ "$items.price", "$items.quantity" ] } },
      averageItems: { $avg: "$items.quantity" }
   }},
   { $sort: { totalRevenue: -1 } }
]);
```

### Advanced Operators and Conditional Logic

Modern aggregation pipelines can execute complex conditional logic and variable bindings using advanced operators:

* **`$cond`**: Evaluates a boolean expression to return one of two specified values (equivalent to the ternary operator `if-then-else`).
* **`$switch`**: Evaluates a series of case expressions to return a value, ideal for multi-branch conditional logic.
* **`$let`**: Binds variables to the results of expressions for use within a defined scope, improving query readability and preventing redundant calculations.

### Performance Optimization and Memory Management

To ensure optimal execution speeds and prevent resource exhaustion, database engineers must design aggregation pipelines with the following constraints and optimizations in mind:

1. **Index Utilization**: Pipeline stages like `$match` and `$sort` can only utilize indexes if they are positioned at the very beginning of the pipeline before any document reshaping stages (like `$project` or `$unwind`) occur.
2. **The 100 MiB Memory Limit**: By default, an individual aggregation stage cannot consume more than 100 Megabytes (MiB) of RAM. If a stage (such as a large `$group` or `$sort` on an unindexed field) exceeds this limit, MongoDB returns an error. To mitigate this, applications can specify `{ allowDiskUse: true }`, which permits the storage engine to spill temporary data to encrypted files on disk.
3. **Pipeline Optimization Engine**: MongoDB's query planner automatically optimizes aggregation pipelines prior to execution. For example, it will attempt to coalesce `$match` stages, push `$match` before `$sort`, and optimize projection operations to minimize the fields loaded from disk.

### References

[1] [Aggregation Pipeline](https://www.mongodb.com/docs/manual/core/aggregation-pipeline/) - Official manual on MongoDB's aggregation framework.
