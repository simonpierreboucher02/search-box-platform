# MongoDB
## Time Series Collections

### Optimizing for High-Velocity Temporal Data

Time-series data—such as IoT sensor readings, financial stock ticks, application performance metrics, and clickstream logs—is characterized by high-velocity write operations, continuous data ingestion, and query patterns that analyze data over specific time intervals. 

Traditional database collections are not optimized for this access pattern, resulting in massive index sizes, high disk write amplification, and slow query performance. MongoDB addresses this through **Time Series Collections**, a specialized collection type natively engineered to store and query temporal data with maximum efficiency [1].

### Internal Architecture: Columnar Compression and Bucketing

When an application writes data to a Time Series collection, MongoDB does not store each reading as a separate BSON document on disk. Instead, it utilizes an internal **Bucketing Architecture**:

```
[Incoming Readings] ──> [Time Series Router] ──> [WiredTiger Columnar Buckets]
   (Sensor A, t1)                                   (Sensor A, t1 - t60)
   (Sensor A, t2)                                   - Time: [t1, t2, ...]
   (Sensor A, t3)                                   - Temp: [22.1, 22.4, ...]
```

1. **Automatic Bucketing**: MongoDB automatically groups incoming measurements from the same source (defined by the `metaField`) within a specific time window into a single, highly compressed internal document.
2. **Columnar Storage**: Within each bucket, data is stored in a columnar format. Instead of repeating field names for every measurement, field names are stored once, and values are stored as contiguous arrays.
3. **Delta-of-Delta Compression**: MongoDB applies advanced compression algorithms (such as Delta-of-Delta for timestamps and Gorilla compression for floating-point values) to the columnar arrays, reducing the on-disk storage footprint by up to 90% compared to standard collections.

### Creation and Configuration

A Time Series collection is created by specifying the `timeField` and the optional `metaField` (used to identify unique data sources, such as a sensor ID or device UUID):

```javascript
db.createCollection("weather_readings", {
   timeseries: {
      timeField: "timestamp",
      metaField: "sensorId",
      granularity: "minutes" // Can be "seconds", "minutes", or "hours"
   }
});
```

The `granularity` setting controls the time window of the internal buckets, allowing the storage engine to optimize bucketing based on the expected ingestion frequency.

### Querying and Aggregation

From an application perspective, a Time Series collection behaves exactly like a standard collection. Applications execute standard CRUD and aggregation operations, and MongoDB's query planner automatically translates them to target the underlying bucketed documents, ensuring high-performance execution.

```javascript
// Querying a Time Series collection feels identical to a standard collection
db.weather_readings.find({
   sensorId: "sensor_101",
   timestamp: { $gte: ISODate("2026-05-01T00:00:00Z") }
});
```

### Lifecycle Management: TTL (Time-To-Live)

Because time-series datasets can grow rapidly, managing the storage lifecycle is critical. Time Series collections support native **Time-To-Live (TTL)** indexes. By defining a TTL, MongoDB automatically deletes expired buckets in the background, ensuring that historical data is pruned continuously without manual administrative intervention or custom deletion scripts:

```javascript
// Automatically delete data older than 90 days (7776000 seconds)
db.weather_readings.createIndex(
   { timestamp: 1 },
   { expireAfterSeconds: 7776000 }
);
```

### References

[1] [Time Series Collections](https://www.mongodb.com/docs/manual/core/timeseries-collections/) - Official manual on time-series storage and optimization.
