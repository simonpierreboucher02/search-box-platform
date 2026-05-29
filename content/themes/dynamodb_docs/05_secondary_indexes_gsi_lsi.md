# DynamoDB
## 5. Secondary Indexes: GSI and LSI

The primary key gives you exactly one way to look up an item efficiently. Real applications need additional access patterns — "find users by email," "list orders by status," "sort products by price." **Secondary indexes** provide those alternate lookup paths without scanning the whole table. DynamoDB offers two kinds: **Global Secondary Indexes (GSI)** and **Local Secondary Indexes (LSI)**.

### What an Index Is

A secondary index is an automatically maintained, alternate view of your table data with its own key schema. When you write to the base table, DynamoDB asynchronously (for GSIs) or synchronously (for LSIs) propagates the change to the index. You then `Query` the index just like a table.

### Global Secondary Index (GSI)

A **GSI** has a **completely independent** partition key and sort key, which may be any attributes — not related to the base table's keys at all.

```bash
aws dynamodb update-table --table-name AppData \
  --attribute-definitions \
      AttributeName=Email,AttributeType=S \
      AttributeName=CreatedAt,AttributeType=S \
  --global-secondary-index-updates '[{
    "Create": {
      "IndexName": "EmailIndex",
      "KeySchema": [
        {"AttributeName": "Email", "KeyType": "HASH"},
        {"AttributeName": "CreatedAt", "KeyType": "RANGE"}
      ],
      "Projection": {"ProjectionType": "ALL"}
    }
  }]'
```

Querying it:

```python
from boto3.dynamodb.conditions import Key

resp = table.query(
    IndexName="EmailIndex",
    KeyConditionExpression=Key("Email").eq("ada@example.com"),
)
```

**GSI characteristics:**

- Can be **created or deleted at any time**, even after the table exists.
- Has its **own throughput** (provisioned mode) separate from the base table; in on-demand mode it scales independently.
- **Only eventual consistency** — strongly consistent reads are not supported.
- Up to **20 GSIs per table** (default; can be raised).
- No size limit per partition key value.
- Items appear in the index only if they contain **both** index key attributes (**sparse index** behavior — extremely useful, see below).

### Local Secondary Index (LSI)

An **LSI** shares the **same partition key** as the base table but uses a **different sort key**. It gives you alternate sort orders within the same item collection.

```bash
aws dynamodb create-table --table-name Orders \
  --attribute-definitions \
      AttributeName=CustomerId,AttributeType=S \
      AttributeName=OrderDate,AttributeType=S \
      AttributeName=Amount,AttributeType=N \
  --key-schema \
      AttributeName=CustomerId,KeyType=HASH \
      AttributeName=OrderDate,KeyType=RANGE \
  --local-secondary-indexes '[{
    "IndexName": "AmountIndex",
    "KeySchema": [
      {"AttributeName": "CustomerId", "KeyType": "HASH"},
      {"AttributeName": "Amount", "KeyType": "RANGE"}
    ],
    "Projection": {"ProjectionType": "KEYS_ONLY"}
  }]' \
  --billing-mode PAY_PER_REQUEST
```

**LSI characteristics:**

- **Must be defined at table creation** and **cannot be added or removed later**.
- **Shares throughput** with the base table.
- Supports **strongly consistent reads** (unlike GSIs).
- Up to **5 LSIs per table**.
- The total size of all items + index entries for one partition key value cannot exceed **10 GB**.

### GSI vs. LSI at a Glance

| Feature | GSI | LSI |
|---------|-----|-----|
| Partition key | Any attribute | Same as base table |
| Sort key | Any attribute | Different from base table |
| Created when | Anytime | Table creation only |
| Removable | Yes | No |
| Throughput | Independent | Shared with table |
| Consistency | Eventual only | Eventual or strong |
| Per-key size limit | None | 10 GB |
| Max per table | 20 | 5 |

**Rule of thumb:** prefer **GSIs** for almost everything — they are flexible and addable later. Reach for an **LSI** only when you need **strong consistency** on an alternate sort key and you can commit to it at creation time.

### Projections — What Data the Index Stores

The **projection** controls which attributes are copied into the index. Choosing the smallest viable projection saves storage and write cost.

| ProjectionType | What's stored |
|----------------|---------------|
| `KEYS_ONLY` | Index keys + base table keys only |
| `INCLUDE` | Keys + a specified list of extra attributes |
| `ALL` | Every attribute (largest, most convenient) |

If a query needs an attribute that is not projected, DynamoDB must fetch it from the base table for a GSI — except DynamoDB **does not** automatically do this for GSIs (a non-projected attribute simply won't be returned). Plan projections to cover your query's needs.

### The Sparse Index Pattern

An item appears in an index **only if it has all of the index's key attributes**. By selectively writing an index key attribute only to certain items, you create a **sparse index** that contains just the rows you care about — a powerful, low-cost filtering technique.

Example: track only *open* support tickets.

```python
# Open ticket: include the GSI key -> appears in OpenTicketsIndex
table.put_item(Item={
    "PK": "TICKET#501", "SK": "META",
    "Status": "OPEN", "OpenFlag": "1", "Assignee": "agent-7",
})

# Closing a ticket: remove the GSI key -> drops out of the index
table.update_item(
    Key={"PK": "TICKET#501", "SK": "META"},
    UpdateExpression="SET #s = :closed REMOVE OpenFlag",
    ExpressionAttributeNames={"#s": "Status"},
    ExpressionAttributeValues={":closed": "CLOSED"},
)
```

A `Query` on `OpenTicketsIndex` now returns *only* open tickets, no filtering needed — and the index stays tiny.

### Write Amplification and Cost

Every write to the base table that touches an indexed attribute triggers a write to the index, consuming additional write capacity. Each GSI roughly multiplies write cost for affected items. Therefore:

- Only create indexes that serve a **documented query**.
- Use **KEYS_ONLY** or **INCLUDE** projections to limit size.
- Use **sparse indexes** to minimize the number of indexed items.

### Key Takeaways

- Secondary indexes provide **alternate access patterns** without table scans.
- **GSI** = independent keys, addable anytime, own throughput, eventual consistency, up to 20 per table.
- **LSI** = same partition key + different sort key, creation-time only, strong consistency available, up to 5 per table.
- Choose the smallest **projection** (`KEYS_ONLY` / `INCLUDE` / `ALL`) that covers your query to control cost.
- **Sparse indexes** filter cheaply by only indexing items that carry the index key — ideal for status flags and rare conditions.
- Every index adds **write cost**; create one only when a real query demands it.
