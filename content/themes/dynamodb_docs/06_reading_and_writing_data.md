# DynamoDB
## 6. Reading and Writing Data: Query, Scan, Transactions, and PartiQL

This topic covers the full set of operations you use to move data in and out of DynamoDB: item-level writes, the read operations `GetItem` / `Query` / `Scan`, batch and transactional operations, conditional writes, atomic updates, and the SQL-compatible PartiQL interface.

### Single-Item Writes

**PutItem** creates or fully replaces an item. **UpdateItem** modifies specific attributes. **DeleteItem** removes one item.

```python
# Create / replace
table.put_item(Item={"PK": "USER#1", "SK": "PROFILE", "Name": "Ada", "Logins": 0})

# Update specific attributes (atomic increment)
table.update_item(
    Key={"PK": "USER#1", "SK": "PROFILE"},
    UpdateExpression="SET LastSeen = :t ADD Logins :one",
    ExpressionAttributeValues={":t": "2026-05-29T10:00:00Z", ":one": 1},
)

# Delete
table.delete_item(Key={"PK": "USER#1", "SK": "PROFILE"})
```

`ADD` performs an **atomic counter** increment with no read-modify-write race. Other update actions are `SET`, `REMOVE`, and `DELETE` (for set members).

### Conditional Writes

Attach a **ConditionExpression** to make a write succeed only if a predicate holds — essential for optimistic concurrency and idempotency. A failed condition raises `ConditionalCheckFailedException` and consumes write capacity but changes nothing.

```python
# Insert only if it doesn't already exist
table.put_item(
    Item={"PK": "USER#1", "SK": "PROFILE", "Email": "ada@x.com"},
    ConditionExpression="attribute_not_exists(PK)",
)

# Optimistic locking via a version attribute
table.update_item(
    Key={"PK": "USER#1", "SK": "PROFILE"},
    UpdateExpression="SET Balance = :b, Version = :nv",
    ConditionExpression="Version = :cv",
    ExpressionAttributeValues={":b": 100, ":nv": 6, ":cv": 5},
)
```

### GetItem — Direct Key Lookup

The cheapest, fastest read. Requires the full primary key. Use `ConsistentRead=True` for strongly consistent results.

```python
resp = table.get_item(
    Key={"PK": "USER#1", "SK": "PROFILE"},
    ConsistentRead=True,
    ProjectionExpression="Email, Logins",
)
```

### Query — Efficient Range Reads

`Query` returns items sharing a **partition key**, optionally narrowed by a **sort key condition**. It reads only the matching item collection, so it scales well. The `KeyConditionExpression` must specify the partition key with `=` and may add a sort key condition (`=`, `<`, `<=`, `>`, `>=`, `between`, `begins_with`).

```python
from boto3.dynamodb.conditions import Key, Attr

resp = table.query(
    KeyConditionExpression=Key("PK").eq("USER#1")
        & Key("SK").begins_with("ORDER#"),
    FilterExpression=Attr("Total").gt(50),   # applied AFTER the read
    ScanIndexForward=False,                    # descending sort order
    Limit=25,
)
```

A **FilterExpression** runs *after* items are read from the partition, so it reduces the payload but **not** the consumed capacity. Filter only to trim results, never as a substitute for good key design.

**Pagination** uses `LastEvaluatedKey`:

```python
kwargs = {"KeyConditionExpression": Key("PK").eq("USER#1")}
while True:
    page = table.query(**kwargs)
    process(page["Items"])
    if "LastEvaluatedKey" not in page:
        break
    kwargs["ExclusiveStartKey"] = page["LastEvaluatedKey"]
```

### Scan — Read the Whole Table (Avoid)

`Scan` reads **every item** in a table or index, then applies any filter. It is expensive and slow on large tables. Reserve it for small tables, one-off exports, or background jobs. Use **parallel scan** (`Segment` / `TotalSegments`) to speed up bulk processing.

```python
table.scan(FilterExpression=Attr("Status").eq("ACTIVE"), Limit=1000)
```

If you find yourself scanning in a hot path, you have a data-modeling problem — add a GSI instead.

### Batch Operations

**BatchGetItem** fetches up to 100 items across tables; **BatchWriteItem** puts/deletes up to 25 items per call. Batches are **not** atomic — individual items can fail and are returned as `UnprocessedItems` to retry.

```python
with table.batch_writer() as batch:          # boto3 auto-handles batching + retries
    for i in range(1000):
        batch.put_item(Item={"PK": f"ITEM#{i}", "SK": "META", "n": i})
```

### Transactions — All-or-Nothing

DynamoDB supports ACID transactions across up to **100 items** in one or more tables (same account/Region).

- **TransactWriteItems** groups Put / Update / Delete / ConditionCheck actions; all succeed or all roll back.
- **TransactGetItems** reads up to 100 items as a consistent snapshot.

```python
client = boto3.client("dynamodb")
client.transact_write_items(TransactItems=[
    {"Update": {
        "TableName": "AppData",
        "Key": {"PK": {"S": "ACCT#A"}, "SK": {"S": "BAL"}},
        "UpdateExpression": "SET Bal = Bal - :amt",
        "ConditionExpression": "Bal >= :amt",
        "ExpressionAttributeValues": {":amt": {"N": "50"}},
    }},
    {"Update": {
        "TableName": "AppData",
        "Key": {"PK": {"S": "ACCT#B"}, "SK": {"S": "BAL"}},
        "UpdateExpression": "SET Bal = Bal + :amt",
        "ExpressionAttributeValues": {":amt": {"N": "50"}},
    }},
])
```

Transactions cost **2x** the normal capacity (a prepare + commit phase). A conflicting concurrent transaction raises `TransactionConflictException`.

### PartiQL — SQL for DynamoDB

PartiQL is a SQL-compatible language layered over the same engine. A `SELECT` becomes a `Query` when the `WHERE` clause targets indexed key attributes, and a `Scan` otherwise — so the same performance rules apply.

```sql
-- Query (uses the key)
SELECT Email, Logins FROM AppData WHERE PK = 'USER#1' AND SK = 'PROFILE';

-- Insert
INSERT INTO AppData VALUE {'PK': 'USER#2', 'SK': 'PROFILE', 'Name': 'Lin'};

-- Update
UPDATE AppData SET Logins = Logins + 1 WHERE PK = 'USER#2' AND SK = 'PROFILE';

-- Delete
DELETE FROM AppData WHERE PK = 'USER#2' AND SK = 'PROFILE';
```

```bash
aws dynamodb execute-statement \
  --statement "SELECT * FROM AppData WHERE PK = 'USER#1'"
```

PartiQL transactions (`executeTransaction` / `batchExecuteStatement`) allow up to **100 statements**, but each transaction must be **all reads or all writes** — they cannot be mixed (the `EXISTS` function is the one exception for condition checks).

### Choosing the Right Operation

| Need | Use |
|------|-----|
| One item by full key | `GetItem` |
| Items in one partition / range | `Query` |
| Everything (small table / export) | `Scan` (last resort) |
| Many independent reads/writes | `BatchGetItem` / `BatchWriteItem` |
| Multi-item all-or-nothing | `TransactWriteItems` |
| SQL-style ad hoc | PartiQL `executeStatement` |

### Key Takeaways

- Use `GetItem` for keyed lookups, `Query` for partition/range reads, and avoid `Scan` in hot paths.
- **FilterExpressions** trim results but still consume capacity for everything read — model with keys/indexes instead.
- **ConditionExpressions** enable idempotent inserts and optimistic locking; **`ADD`** gives race-free atomic counters.
- **Batches** are non-atomic with retryable unprocessed items; **transactions** are ACID across up to 100 items at 2x cost.
- **PartiQL** offers familiar SQL syntax but compiles to the same Query/Scan operations — the same performance rules apply.
