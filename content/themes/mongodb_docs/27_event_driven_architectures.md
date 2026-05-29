# MongoDB
## Event-Driven Architectures

### Decoupling Services via Event-Driven Patterns

In modern microservices architectures, decoupling services is critical to achieving scalability, fault tolerance, and independent deployability. Rather than communicating via synchronous, blocking HTTP REST APIs, services communicate asynchronously by emitting and consuming **Events**.

MongoDB is uniquely suited for event-driven architectures, acting as both a high-performance transactional data store and an event-streaming hub. By leveraging native features like **Change Streams** and **Atlas Stream Processing**, organizations can build highly responsive, real-time event pipelines.

### The Outbox Pattern and Transactional Integrity

In a microservices architecture, a service often needs to perform a local database write (e.g., creating an order) and simultaneously publish a corresponding event to an external message broker like Apache Kafka or RabbitMQ (e.g., `OrderCreated`).

Executing these two operations independently introduces a classic distributed systems problem: if the database write succeeds but the message broker publish fails (or vice versa), the system enters an inconsistent state.

The **Transactional Outbox Pattern** solves this by ensuring that database modifications and event logging occur within a single, atomic transaction:

```javascript
const session = client.startSession();

try {
   await session.withTransaction(async () => {
      const orders = db.collection("orders");
      const outbox = db.collection("outbox");
      
      const orderId = ObjectId();
      
      // 1. Write the business entity to the orders collection
      await orders.insertOne({
         _id: orderId,
         customerId: "cust_99",
         total: 250,
         status: "pending"
      }, { session });
      
      // 2. Write the event payload to the outbox collection
      await outbox.insertOne({
         aggregateType: "Order",
         aggregateId: orderId,
         eventType: "OrderCreated",
         payload: { customerId: "cust_99", total: 250 },
         processed: false,
         createdAt: new Date()
      }, { session });
   });
} finally {
   await session.endSession();
}
```

A downstream event publisher (or a Change Stream listener) tails the `outbox` collection, publishes the events to the message broker, and marks them as processed, guaranteeing **exactly-once event publishing**.

### Integrating with Message Brokers (Kafka, RabbitMQ)

For large-scale enterprise environments, MongoDB provides an official **MongoDB Kafka Connector** [1]. This connector supports two operational modes:

* **Source Connector**: Tails MongoDB Change Streams and automatically publishes database modifications as structured JSON/Avro events to Kafka topics, enabling real-time synchronization with downstream search engines or data lakes.
* **Sink Connector**: Consumes events from Kafka topics and automatically writes them to MongoDB collections, facilitating rapid data ingestion and synchronization.

### References

[1] [MongoDB Kafka Connector](https://www.mongodb.com/docs/kafka-connector/current/) - Official documentation on Kafka integration.
