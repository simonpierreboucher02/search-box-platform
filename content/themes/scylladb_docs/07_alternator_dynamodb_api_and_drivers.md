# ScyllaDB
## 7. DynamoDB-Compatible API (Alternator) & Drivers

ScyllaDB speaks two wire protocols: the **CQL** protocol (Cassandra-compatible) and the **DynamoDB HTTP API** via **Alternator**. This chapter covers Alternator as a DynamoDB drop-in replacement and how to connect applications with CQL and shard-aware drivers.

### What Is Alternator?

**Alternator** is ScyllaDB's open-source implementation of the **Amazon DynamoDB API**. It listens on an HTTP(S) endpoint and accepts the same JSON request format as DynamoDB, so existing applications using the **AWS SDK** can point at ScyllaDB by changing only the endpoint URL. This lets teams migrate off DynamoDB to control cost, avoid lock-in, and run on-prem or in any cloud — while keeping their code.

### Enabling Alternator

Alternator is configured in `scylla.yaml`:

```yaml
# /etc/scylla/scylla.yaml
alternator_port: 8000              # HTTP
# alternator_https_port: 8043      # HTTPS (set with TLS config)
alternator_write_isolation: always_use_lwt   # see consistency note below
# Run Alternator tables on tablets (2025.4)
tablets_mode_for_new_keyspaces: enabled
```

`alternator_write_isolation` controls how concurrent writes behave; `always_use_lwt` gives DynamoDB-like item-level atomicity, while other modes trade isolation for throughput.

### Pointing the AWS SDK at ScyllaDB

Only the endpoint changes — the API calls are identical to DynamoDB:

```python
import boto3

dynamodb = boto3.resource(
    'dynamodb',
    endpoint_url='http://scylla-node:8000',   # ScyllaDB Alternator
    region_name='None',                        # ignored by Alternator
    aws_access_key_id='alternator',            # maps to a ScyllaDB role
    aws_secret_access_key='secret_pass'
)

# Create a table — same DynamoDB schema syntax
table = dynamodb.create_table(
    TableName='Users',
    KeySchema=[
        {'AttributeName': 'user_id', 'KeyType': 'HASH'},    # partition key
        {'AttributeName': 'created', 'KeyType': 'RANGE'}     # sort key
    ],
    AttributeDefinitions=[
        {'AttributeName': 'user_id', 'AttributeType': 'S'},
        {'AttributeName': 'created', 'AttributeType': 'N'}
    ],
    BillingMode='PAY_PER_REQUEST'
)

table.put_item(Item={'user_id': 'u-42', 'created': 1748520000, 'name': 'Ada'})
resp = table.get_item(Key={'user_id': 'u-42', 'created': 1748520000})
print(resp['Item'])
```

### DynamoDB Concepts Mapped to ScyllaDB

| DynamoDB Concept       | ScyllaDB / Alternator Equivalent          |
|------------------------|-------------------------------------------|
| Table                  | A keyspace + table behind the scenes      |
| Partition key (HASH)   | Partition key                             |
| Sort key (RANGE)       | Clustering key                            |
| Item                   | Row                                       |
| GSI / LSI              | Global / local secondary index            |
| Streams                | CDC-backed stream (GetRecords)            |
| Provisioned/On-demand  | No throughput caps; bound by cluster size |

### Alternator Enhancements in 2025.4

ScyllaDB **2025.4** (Jan 2026) sharpened DynamoDB fidelity and performance:

- **Full tablets support** for Alternator tables via `tablets_mode_for_new_keyspaces`.
- **Closer GetRecords (Streams) behavior** — event metadata is fully populated, including `eventSource=aws:dynamodb`, `awsRegion` set to the receiving node's datacenter, an updated `eventVersion`, and the `sizeBytes` subfield.
- **Expression caching** — parsed request expressions are cached, yielding roughly **7–15% higher single-node throughput** on complex-expression workloads.
- **Per-table metrics** for Alternator, giving finer observability into API usage.

### Consistency in Alternator

DynamoDB offers eventually consistent and strongly consistent reads. Alternator maps these to ScyllaDB consistency levels: a **`ConsistentRead=true`** request reads at quorum, while the default reads at a lower level for speed. Item-level write atomicity is governed by the `alternator_write_isolation` setting above.

### CQL Drivers for Applications

Most non-DynamoDB applications use ScyllaDB through **CQL drivers**. ScyllaDB maintains forks that are **shard-aware** — they compute the owning shard client-side and connect per-shard, removing an internal hop.

| Language    | Recommended Driver                          |
|-------------|---------------------------------------------|
| Java        | ScyllaDB Java Driver (shard-aware)          |
| Python      | scylla-driver (shard-aware fork of cassandra-driver) |
| Go          | GoCQLX / shard-aware gocql                   |
| Rust        | scylla-rust-driver (natively shard-aware)    |
| Node.js     | ScyllaDB Node.js driver                      |
| C/C++       | ScyllaDB C/C++ driver                        |

### Shard-Aware Connection Example (Python)

```python
from cassandra.cluster import Cluster
from cassandra.policies import TokenAwarePolicy, DCAwareRoundRobinPolicy

cluster = Cluster(
    contact_points=['10.0.0.1', '10.0.0.2'],
    # Token + shard awareness routes queries straight to the owning core
    load_balancing_policy=TokenAwarePolicy(
        DCAwareRoundRobinPolicy(local_dc='us-east')
    )
)
session = cluster.connect('store')

# ALWAYS prepare statements — they are faster and fully shard-aware
stmt = session.prepare(
    "SELECT amount, status FROM orders WHERE user_id = ? AND order_ts > ?"
)
rows = session.execute(stmt, [user_id, since_ts])
```

### Driver Best Practices

- Use **prepared statements** everywhere (parse once, route precisely).
- Set the **local DC** in the load-balancing policy to avoid cross-DC hops.
- Use **`LOCAL_QUORUM`** as the default consistency for multi-DC.
- Enable **paging** for large result sets rather than fetching everything at once.
- Reuse a **single Cluster/Session** object per application (it pools connections).

### Rust Shard-Aware Example

```rust
use scylla::{Session, SessionBuilder};

let session: Session = SessionBuilder::new()
    .known_node("10.0.0.1:9042")
    .build()
    .await?;

let prepared = session
    .prepare("INSERT INTO store.orders (user_id, order_ts, amount) VALUES (?, ?, ?)")
    .await?;

session.execute(&prepared, (user_id, order_ts, amount)).await?;
```

### Key Takeaways

- **Alternator** is ScyllaDB's DynamoDB-compatible HTTP API — point the AWS SDK at the Alternator endpoint and existing DynamoDB code works unchanged.
- DynamoDB HASH/RANGE keys map to partition/clustering keys; GSIs/LSIs map to secondary indexes; Streams map to CDC.
- **2025.4** added full **tablets** support, closer **GetRecords** fidelity, **expression caching** (~7–15% throughput), and **per-table metrics** for Alternator.
- For CQL apps, use ScyllaDB's **shard-aware drivers** with **token-aware** load balancing, **prepared statements**, a set **local DC**, and **`LOCAL_QUORUM`**.
- Reuse one Session per app and page large queries.
