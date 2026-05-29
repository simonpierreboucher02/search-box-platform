# DynamoDB
## 8. Capacity Modes, Auto Scaling, and DAX Caching

How you pay for throughput — and how you cache it — is one of the biggest levers on both performance and cost in DynamoDB. This topic covers the two capacity modes, auto scaling for provisioned mode, reserved capacity, and the DAX in-memory accelerator.

### Capacity Units Defined

Throughput is measured in **capacity units**:

- **1 RCU (Read Capacity Unit)** = one **strongly consistent** read per second of an item up to **4 KB**, or **two eventually consistent** reads per second. Transactional reads cost 2 RCU.
- **1 WCU (Write Capacity Unit)** = one write per second of an item up to **1 KB**. Transactional writes cost 2 WCU.

Larger items consume proportionally more: a 10 KB strongly consistent read costs `ceil(10/4) = 3` RCU; a 3 KB write costs `ceil(3/1) = 3` WCU.

### On-Demand Capacity Mode

In **on-demand** mode (`PAY_PER_REQUEST`), you do not provision anything. You pay per **read request unit** and **write request unit** actually consumed, and DynamoDB instantly accommodates traffic up to double a table's previous peak.

```bash
aws dynamodb update-table --table-name AppData \
  --billing-mode PAY_PER_REQUEST
```

**Best for:** new or unpredictable workloads, spiky traffic, dev/test, and applications where you would rather not forecast capacity. In November 2024 AWS substantially cut on-demand throughput prices, narrowing the historic cost gap with provisioned mode. You can also set a **maximum throughput** ceiling on an on-demand table to cap runaway cost.

### Provisioned Capacity Mode

In **provisioned** mode you specify RCUs and WCUs per second. If consumption exceeds the provisioned level (beyond burst credits), requests are **throttled** (`ProvisionedThroughputExceededException`).

```bash
aws dynamodb update-table --table-name AppData \
  --billing-mode PROVISIONED \
  --provisioned-throughput ReadCapacityUnits=100,WriteCapacityUnits=50
```

**Best for:** steady, predictable traffic where you can forecast load. It is cheaper than on-demand at high, stable utilization. You can switch capacity modes, but only **once every 24 hours**.

### Auto Scaling (Provisioned Mode)

Manual provisioning rarely matches real traffic, so **Application Auto Scaling** adjusts provisioned capacity automatically toward a **target utilization** (commonly 70%) between a min and max you set.

```bash
# Register the table's write capacity as a scalable target
aws application-autoscaling register-scalable-target \
  --service-namespace dynamodb \
  --resource-id "table/AppData" \
  --scalable-dimension "dynamodb:table:WriteCapacityUnits" \
  --min-capacity 50 --max-capacity 1000

# Apply a target-tracking policy at 70% utilization
aws application-autoscaling put-scaling-policy \
  --service-namespace dynamodb \
  --resource-id "table/AppData" \
  --scalable-dimension "dynamodb:table:WriteCapacityUnits" \
  --policy-name AppDataWriteScaling \
  --policy-type TargetTrackingScaling \
  --target-tracking-scaling-policy-configuration '{
    "TargetValue": 70.0,
    "PredefinedMetricSpecification": {
      "PredefinedMetricType": "DynamoDBWriteCapacityUtilization"
    }
  }'
```

Behavior to plan for: **scale-up** typically reacts within ~1-2 minutes, but **scale-down** is conservative — limited to roughly 4 reductions per hour with a delay — so auto scaling lags sudden spikes. Set the **min** high enough to absorb bursts and the **max** to cap cost. In practice a 70% target yields effective utilization around 60-70%.

### Reserved Capacity and Savings Plans

For long-running provisioned workloads, **Reserved Capacity** offers steep discounts (up to ~50-77%) in exchange for a 1- or 3-year commitment to a baseline of RCUs/WCUs. As of December 2025, **AWS Database Savings Plans** let you commit to a $/hour spend for a 1-year term and receive discounts across eligible database services including DynamoDB — up to ~18% off on-demand throughput and ~12% off provisioned capacity, with more flexibility than classic reserved capacity.

### Choosing a Mode

| Situation | Recommended mode |
|-----------|------------------|
| New app, unknown traffic | On-demand |
| Spiky / unpredictable | On-demand |
| Steady, forecastable load | Provisioned + auto scaling |
| Cost-sensitive at high stable volume | Provisioned + reserved / savings plan |
| Dev / test | On-demand |

### DAX — DynamoDB Accelerator

**DAX** is a fully managed, in-memory **write-through cache** for DynamoDB that cuts read latency from single-digit *milliseconds* to **microseconds** for cached items — up to a 10x improvement — without application logic changes beyond swapping in the DAX client.

DAX maintains two caches:

- **Item cache** — results of `GetItem` / `BatchGetItem`.
- **Query cache** — results of `Query` / `Scan`.

```python
# Using the Amazon DAX client (amazon-dax-client) — same API surface as boto3
from amazondax import AmazonDaxClient

dax = AmazonDaxClient.resource(endpoint_url="dax-cluster.abc123.dax-clusters.us-east-1.amazonaws.com:8111")
table = dax.Table("AppData")
item = table.get_item(Key={"PK": "USER#1", "SK": "PROFILE"})  # served from cache if hot
```

**When DAX helps:** read-heavy or bursty read workloads, repeated reads of the same items (hot keys), and applications needing microsecond latency. **When it does not:** write-heavy workloads, strongly-consistent-read requirements (DAX serves eventually consistent reads from cache), or apps with low read repetition. DAX is a cluster of nodes billed per node-hour, so size it to your read profile.

### Throttling Diagnosis

Watch CloudWatch metrics `ThrottledRequests`, `ConsumedReadCapacityUnits`, and `ConsumedWriteCapacityUnits`. Persistent throttling at low overall utilization signals a **hot partition** (a key-design issue), not insufficient table capacity — revisit topics 2 and 7.

### Key Takeaways

- Throughput is measured in **RCUs** (4 KB strong / 8 KB eventual reads) and **WCUs** (1 KB writes); transactions and large items cost more.
- **On-demand** mode needs no planning and suits spiky/unknown traffic; **provisioned** mode is cheaper for steady load but throttles on overflow.
- **Auto scaling** tracks a target utilization (commonly 70%) but reacts slowly to spikes — set sensible min/max.
- **Reserved capacity** and the newer **Database Savings Plans** cut cost for committed, long-running workloads.
- **DAX** delivers microsecond cached reads for read-heavy workloads but does not help write-heavy or strongly-consistent use cases.
