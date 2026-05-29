# DynamoDB
## 1. Introduction and Fundamentals

Amazon DynamoDB is a **fully managed, serverless, NoSQL key-value and document database** designed to run high-performance applications at any scale. It delivers single-digit-millisecond response times, automatic scaling, built-in fault tolerance, and a pay-for-what-you-use cost model. Because AWS operates the underlying servers, storage, replication, patching, and cluster management for you, there are no instances to provision, no version upgrades to schedule, and no disks to monitor.

### What "NoSQL" Means Here

DynamoDB is **not** a relational database. It does not use SQL DDL/DML as its native interface (though it offers PartiQL, a SQL-compatible layer), it does not enforce a fixed schema across rows, and it does not support server-side joins. Instead it is optimized for a small set of predictable, high-volume access patterns that return data in constant time regardless of how large the table grows.

| Concept | Relational (RDBMS) | DynamoDB |
|---------|--------------------|----------|
| Storage unit | Row | **Item** |
| Column | Column (fixed schema) | **Attribute** (per-item, schemaless) |
| Container | Table | **Table** |
| Primary key | Single/compound, any column | **Partition key** (+ optional **sort key**) |
| Query language | SQL | Native API + PartiQL |
| Joins | Server-side | None — model for access patterns |
| Scaling | Vertical / sharding | Horizontal, automatic |

### Core Building Blocks

- **Tables** — top-level containers for data. Each table has a name unique within an AWS account + Region.
- **Items** — individual records, analogous to rows. An item can be up to **400 KB** (including attribute names and values).
- **Attributes** — name/value pairs inside an item. Different items in the same table can have completely different attributes, except for the primary key attributes which are mandatory.
- **Primary key** — uniquely identifies each item. Either a single **partition key** or a composite **partition key + sort key**.

### Supported Data Types

DynamoDB attributes are strongly typed. The main scalar, document, and set types are:

| Category | Types |
|----------|-------|
| Scalar | String (`S`), Number (`N`), Binary (`B`), Boolean (`BOOL`), Null (`NULL`) |
| Document | List (`L`), Map (`M`) |
| Set | String Set (`SS`), Number Set (`NS`), Binary Set (`BS`) |

A raw item in DynamoDB's wire format looks like this:

```json
{
  "PK":        { "S": "USER#123" },
  "SK":        { "S": "PROFILE" },
  "Email":     { "S": "ada@example.com" },
  "Age":       { "N": "36" },
  "Active":    { "BOOL": true },
  "Roles":     { "SS": ["admin", "editor"] },
  "Address":   { "M": { "City": { "S": "London" } } }
}
```

The number value is sent as a **string** (`"36"`) on the wire to preserve arbitrary precision, but it is treated as a number by the engine.

### Why Teams Choose DynamoDB

- **Predictable performance at scale** — latency stays flat from kilobytes to petabytes because reads/writes target a single partition by hash.
- **Serverless operations** — no capacity planning required in on-demand mode; the service absorbs traffic spikes automatically.
- **High availability and durability** — data is synchronously replicated across **three Availability Zones** within a Region.
- **Deep AWS integration** — Lambda triggers via Streams, Kinesis, S3 export/import, IAM, CloudWatch, Zero-ETL to OpenSearch and Redshift.
- **Global reach** — Global Tables provide multi-Region, active-active replication.

### When DynamoDB Is a Good Fit

DynamoDB excels for:

- High-traffic web and mobile backends, gaming leaderboards, IoT telemetry.
- Shopping carts, session stores, user profiles, and event sourcing.
- Workloads with **well-understood access patterns** and large item volumes.

It is a poor fit when you need ad-hoc analytical queries, complex multi-table joins, or unpredictable reporting — those belong in a relational database, a data warehouse (Redshift), or a search engine (OpenSearch).

### A First Look at the API

Reading a single item with the AWS CLI:

```bash
aws dynamodb get-item \
  --table-name AppData \
  --key '{"PK": {"S": "USER#123"}, "SK": {"S": "PROFILE"}}'
```

The same operation using the **boto3** Python higher-level resource (which hides the type descriptors):

```python
import boto3

table = boto3.resource("dynamodb").Table("AppData")
resp = table.get_item(Key={"PK": "USER#123", "SK": "PROFILE"})
item = resp.get("Item")
print(item)
```

### Consistency Model

Every write to DynamoDB is durably persisted to multiple AZs before it is acknowledged. Reads come in two flavors:

- **Eventually consistent reads** (default) — may not reflect a very recent write but cost half as much.
- **Strongly consistent reads** — always return the most recent committed data, at the cost of slightly higher latency and double the read capacity. Not available on Global Secondary Indexes.

### Pricing Mental Model

You pay for three things: **throughput** (read/write capacity, either provisioned or per-request), **storage** (per GB-month), and **optional features** (Streams, Global Tables, DAX, backups, data transfer). The two capacity modes — **on-demand** and **provisioned** — are covered in depth in topic 8.

### Key Takeaways

- DynamoDB is a fully managed, serverless NoSQL database offering single-digit-millisecond latency at any scale.
- Data lives as **items** (max 400 KB) made of schemaless **attributes** inside **tables**; only the primary key attributes are required.
- It is built for **predictable access patterns**, not ad-hoc queries or joins — model your data around how you will read it.
- Data is replicated across three AZs for durability; reads can be eventually or strongly consistent.
- You pay for throughput, storage, and optional features, with no servers to manage.
