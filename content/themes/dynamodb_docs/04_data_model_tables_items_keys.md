# DynamoDB
## 4. Data Model: Tables, Items, Attributes, and Primary Keys

DynamoDB's data model is deceptively simple — tables hold items, items hold attributes — but the primary key design embedded in that model determines everything about how your application performs. This topic covers each element in depth.

### Tables

A **table** is a collection of items. Unlike a relational table, it has **no fixed column schema**: the only attributes that must exist on every item are the primary key attributes. Each table belongs to a single AWS account and Region, and its name must be unique within that scope (3-255 characters).

### Items

An **item** is a single record — a set of attributes uniquely identified by its primary key. Key facts:

- Maximum item size is **400 KB**, counting both attribute names and values.
- There is no limit on the number of attributes per item, as long as the total stays under 400 KB.
- Two items in the same table can have completely different sets of attributes.

### Attributes and Data Types

An **attribute** is a name/value pair. DynamoDB is strongly typed at the attribute level:

| Type code | Meaning | Example |
|-----------|---------|---------|
| `S` | String (UTF-8) | `"London"` |
| `N` | Number (38 digits precision) | `"36"`, `"-0.5"` |
| `B` | Binary (base64 on the wire) | `"dGV4dA=="` |
| `BOOL` | Boolean | `true` |
| `NULL` | Null | `true` |
| `M` | Map (nested key/value) | `{"city": {"S": "NYC"}}` |
| `L` | List (ordered, mixed types) | `[{"N":"1"},{"S":"a"}]` |
| `SS` / `NS` / `BS` | Sets (unique, unordered) | `["a","b"]` |

Sets cannot be empty and cannot contain duplicates. Maps and lists can nest up to 32 levels deep and may hold empty strings and empty values (a 2020 enhancement).

### Primary Keys

Every table requires a **primary key** chosen at creation time. There are two forms.

**1. Simple primary key (partition key only)**

```bash
aws dynamodb create-table --table-name Sessions \
  --attribute-definitions AttributeName=SessionId,AttributeType=S \
  --key-schema AttributeName=SessionId,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST
```

The partition key value must be **unique** across the entire table. You retrieve items only by exact partition key (`GetItem`).

**2. Composite primary key (partition key + sort key)**

```bash
aws dynamodb create-table --table-name Orders \
  --attribute-definitions \
      AttributeName=CustomerId,AttributeType=S \
      AttributeName=OrderDate,AttributeType=S \
  --key-schema \
      AttributeName=CustomerId,KeyType=HASH \
      AttributeName=OrderDate,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST
```

With a composite key, the **combination** of partition key + sort key must be unique. Many items can share a partition key (the same `CustomerId`), each distinguished by its sort key (`OrderDate`). This unlocks the `Query` operation to fetch ranges within one partition.

### Partition Key vs. Sort Key Roles

- **Partition key (HASH)** decides *where* the item is stored (which partition).
- **Sort key (RANGE)** decides *how items are ordered within* that partition and enables range queries (`begins_with`, `between`, `>`, `<`).

```python
from boto3.dynamodb.conditions import Key

# All orders for a customer in January 2026, newest first
table.query(
    KeyConditionExpression=Key("CustomerId").eq("CUST#42")
        & Key("OrderDate").begins_with("2026-01"),
    ScanIndexForward=False,
)
```

### Composite Sort Keys for Hierarchy

A powerful pattern is encoding hierarchy into the sort key with delimiters, enabling prefix queries at any level:

```
SK = "COUNTRY#US#STATE#CA#CITY#SF"
SK = "COUNTRY#US#STATE#CA#CITY#LA"
SK = "COUNTRY#US#STATE#NY#CITY#NYC"
```

A `begins_with("COUNTRY#US#STATE#CA")` query returns all California cities, while `begins_with("COUNTRY#US")` returns the whole country — one design, multiple granularities.

### Schemaless Flexibility and Validation

Because attributes are not declared, DynamoDB will happily store inconsistent shapes. Your **application** is responsible for validation. A common discipline is to include a `Type` (or `EntityType`) attribute on every item:

```json
{ "PK": "USER#123", "SK": "PROFILE", "Type": "User", "Email": "ada@x.com" }
{ "PK": "USER#123", "SK": "ORDER#9001", "Type": "Order", "Total": 49.99 }
```

### Reserved Words and Expression Attribute Names

DynamoDB has a long list of **reserved words** (`Name`, `Status`, `Size`, `Date`, `Count`, etc.). When an attribute uses one, you must alias it with an expression attribute name:

```python
table.get_item(
    Key={"PK": "USER#123", "SK": "PROFILE"},
    ProjectionExpression="#n, Email",
    ExpressionAttributeNames={"#n": "Name"},
)
```

### Time to Live (TTL)

DynamoDB can automatically delete expired items at no extra cost using a designated **TTL attribute** containing a Unix epoch timestamp (seconds). This is ideal for sessions, caches, and ephemeral events.

```bash
aws dynamodb update-time-to-live --table-name Sessions \
  --time-to-live-specification "Enabled=true, AttributeName=ExpiresAt"
```

Items are deleted within a few days of expiry on a best-effort background process; they still appear in reads until physically removed, so filter on the TTL value if exactness matters.

### Key Takeaways

- Tables hold **items** (max 400 KB) made of typed **attributes**; only key attributes are mandatory — everything else is schemaless.
- A **simple key** is partition-key-only and must be unique; a **composite key** (partition + sort) must be unique as a pair and enables range queries.
- The **partition key** controls placement; the **sort key** controls ordering and prefix/range access.
- Encode hierarchy into **composite sort keys** to serve multiple query granularities from one design.
- Use a **`Type` attribute** for self-documenting items, alias **reserved words**, and enable **TTL** for automatic, free expiry of transient data.
