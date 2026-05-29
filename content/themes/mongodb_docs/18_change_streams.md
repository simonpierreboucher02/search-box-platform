# MongoDB
## Change Streams

### Real-Time Event Streaming with Change Streams

Modern application architectures are increasingly decoupled and event-driven, requiring systems to react to database modifications in real-time. MongoDB **Change Streams** provide a powerful, native mechanism for applications to subscribe to real-time data changes without the complexity and risk of manually tailing the replication oplog [1].

Change Streams allow applications to open a persistent, tailable cursor against a collection, a database, or an entire deployment. Whenever a write operation (insert, update, replace, or delete) occurs, MongoDB emits a structured change event document containing details of the modification, enabling downstream services to trigger business workflows immediately.

### Change Stream Event Anatomy

A change stream event is a rich BSON document that details the nature of the database modification. Key fields in a change event include:

* **`_id`**: The **Resume Token**. A unique binary identifier that encodes the exact position of this event in the replication stream. If the client disconnects, it can resume the stream without missing events by passing this token.
* **`operationType`**: Indicates the type of write operation (e.g., `"insert"`, `"update"`, `"replace"`, `"delete"`, `"drop"`).
* **`ns`**: Specifies the namespace (database and collection) where the change occurred.
* **`documentKey`**: The unique identifier (`_id`) of the modified document.
* **`fullDocument`**: For inserts and replacements, this contains the full document. For updates, applications can configure `{ fullDocument: "updateLookup" }` to instruct MongoDB to perform a real-time lookup and return the current state of the document.
* **`updateDescription`**: For update operations, this sub-document lists the exact fields that were modified (`updatedFields`) and those that were removed (`removedFields`), preventing write amplification.

### Filtering and Transforming Events

Because Change Streams leverage the **Aggregation Framework**, applications can apply pipeline stages to filter and transform change events prior to receiving them, minimizing network traffic and client-side processing:

```javascript
// Open a change stream that only emits events for updates to "status" in the "orders" collection
const changeStream = db.orders.watch([
   { $match: {
      operationType: "update",
      "updateDescription.updatedFields.status": { $exists: true }
   }}
]);

changeStream.on("change", (event) => {
   console.log("Order status changed for document: ", event.documentKey._id);
});
```

### Resumability and Fault Tolerance

A critical feature of Change Streams is their built-in **Resumability**. If an application process crashes or encounters a network disconnect, it can re-establish the stream without data loss:

1. The application periodically persists the `_id` (Resume Token) of the last successfully processed change event.
2. Upon recovery, the application restarts the change stream, passing the token via the `resumeAfter` or `startAfter` options.
3. MongoDB utilizes the resume token to locate the exact position in the oplog and resumes streaming events from that precise point, guaranteeing **at-least-once delivery semantics**.

### References

[1] [Change Streams](https://www.mongodb.com/docs/manual/changestreams/) - Official MongoDB manual on real-time event streaming.
