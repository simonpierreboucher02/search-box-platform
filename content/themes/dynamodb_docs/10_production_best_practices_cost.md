# DynamoDB
## 10. Production Best Practices and Cost Optimization

Running DynamoDB well in production means combining sound data modeling with disciplined operations, observability, resilience, and cost control. This topic consolidates the practices that distinguish a robust, economical deployment from a fragile, expensive one.

### Data Modeling Discipline

The biggest performance and cost wins come from the model, not from tuning knobs.

- **Design for access patterns first.** Lock the read shape before launch; post-launch schema migrations are painful.
- **Avoid `Scan` in hot paths.** A `Scan` reads the whole table and burns capacity on data you discard. Replace it with a `Query` against a purpose-built GSI.
- **Use filters only to trim, never to find.** `FilterExpression` runs after the read and still charges for everything scanned.
- **Keep items small.** Smaller items consume less RCU/WCU and pack more per partition. Offload large blobs to **S3** and store only the reference.
- **Prevent hot partitions** with high-cardinality, uniformly accessed partition keys; **write-shard** unavoidable hot keys (topic 2).

### Capacity and Throughput

- Start new or unpredictable workloads in **on-demand** mode; migrate steady, forecastable workloads to **provisioned + auto scaling** once you understand the curve.
- Set auto scaling **min** high enough to absorb spikes (scale-up lags 1-2 minutes) and **max** to cap cost.
- Buy **reserved capacity** or an **AWS Database Savings Plan** for committed, long-running provisioned usage.
- Add **DAX** for read-heavy, repeated-read workloads to cut latency and offload RCUs.

### Resilience and Reliability

- Enable **PITR** on every production table (configurable 1-35 day window) and schedule **on-demand / AWS Backup** snapshots for long-term retention.
- Use **Global Tables** for multi-Region DR and low-latency global reads where required.
- Implement **retries with exponential backoff and jitter** for throttling (`ProvisionedThroughputExceededException`) and transient errors — the AWS SDKs do this by default; keep it enabled.
- Make writes **idempotent** with `ConditionExpression` (e.g., `attribute_not_exists(PK)`) and idempotency tokens so retries are safe.
- Use **optimistic locking** (a version attribute + conditional update) to handle concurrent writers without server-side locks.

```python
# Safe retry-friendly conditional create
try:
    table.put_item(
        Item={"PK": "ORDER#900", "SK": "META", "Status": "NEW"},
        ConditionExpression="attribute_not_exists(PK)",
    )
except ClientError as e:
    if e.response["Error"]["Code"] != "ConditionalCheckFailedException":
        raise   # already created -> treat as success on retry
```

### Observability and Monitoring

Instrument from day one. Key CloudWatch metrics:

| Metric | Watch for |
|--------|-----------|
| `ConsumedReadCapacityUnits` / `ConsumedWriteCapacityUnits` | Utilization vs. provisioned |
| `ThrottledRequests`, `ReadThrottleEvents`, `WriteThrottleEvents` | Capacity or hot-partition issues |
| `SuccessfulRequestLatency` | Latency regressions |
| `SystemErrors`, `UserErrors` | Application or service faults |
| `ReturnedItemCount` vs. `ScannedCount` | Inefficient scans/filters |

- Enable **Contributor Insights** to surface the most-accessed and most-throttled keys — the fastest way to find hot partitions.
- Set **CloudWatch alarms** on throttling and on approaching account/table limits.
- Use **CloudTrail** for an audit trail of control-plane and data-plane operations.

### Security Hardening

- Apply **least-privilege IAM** policies scoped to specific actions, tables, and (via `LeadingKeys`) items.
- Prefer **customer-managed KMS keys** for sensitive data to control rotation and gain key-usage auditing.
- Route traffic through **VPC endpoints (PrivateLink)** to keep it off the public internet.
- Never embed long-lived credentials; use **IAM roles** for EC2/ECS/Lambda.

### Cost Optimization

DynamoDB cost has three primary drivers — throughput, storage, and feature usage. Tactics:

1. **Pick the right capacity mode.** Run the math: on-demand suits spiky/low-utilization tables; provisioned + auto scaling wins for steady high utilization. The November 2024 on-demand price cuts shifted many borderline tables toward on-demand.
2. **Right-size provisioned capacity.** Target ~70% utilization; over-provisioning is pure waste.
3. **Use the Standard-IA table class** for tables with large, infrequently accessed data — it trades higher request cost for ~60% lower storage cost.
4. **Expire stale data with TTL** (free deletes) instead of paying to store or scan-and-delete it.
5. **Minimize GSIs and projections.** Every GSI multiplies write cost; project only needed attributes (`KEYS_ONLY` / `INCLUDE`) and use **sparse indexes**.
6. **Keep items small** and offload blobs to S3 to cut both storage and throughput cost.
7. **Cache hot reads with DAX** or an application cache to avoid repeatedly paying RCUs.
8. **Commit with Savings Plans / Reserved Capacity** for predictable baseline load.
9. **Use BatchWriteItem / batch_writer** for bulk loads to reduce request overhead.

```bash
# Switch a cold-data table to the cheaper storage class
aws dynamodb update-table --table-name AuditLogs \
  --table-class STANDARD_INFREQUENT_ACCESS
```

### Operational Practices

- Manage tables with **Infrastructure as Code** (Terraform / CloudFormation / CDK) for reproducibility and review.
- Test against **DynamoDB Local** in CI to catch modeling regressions cheaply.
- Tag tables (`env`, `team`, `cost-center`) for **cost allocation** and governance.
- Document the **access pattern catalog** alongside the table definition so future changes stay disciplined.
- Plan **bulk import/export** via the native **S3 import/export** features rather than hand-rolled scans for large data movements.

### Common Anti-Patterns to Avoid

- Treating DynamoDB like a relational DB (joins, ad-hoc queries, normalized many-table schemas with scans).
- Using low-cardinality partition keys (`Status`, `Country`) → hot partitions.
- Scanning in request-serving code paths.
- Over-indexing "just in case" → runaway write cost.
- Ignoring throttling metrics until users feel it.
- Storing large binaries in items instead of S3.

### Key Takeaways

- The model is the lever: design for access patterns, avoid scans, keep items small, and prevent hot partitions.
- Build in **resilience** with PITR/backups, Global Tables where needed, backoff retries, idempotent conditional writes, and optimistic locking.
- **Observe everything** — capacity, throttling, latency, and hot keys via CloudWatch and Contributor Insights — and alarm early.
- **Optimize cost** by choosing the right capacity mode, right-sizing, using Standard-IA + TTL, minimizing GSIs/projections, caching with DAX, and committing with Savings Plans.
- Operate with **IaC, least-privilege IAM, tagging, and a documented access-pattern catalog**, and steer clear of relational anti-patterns.
