# DynamoDB
## 9. Streams, Global Tables, Backups, and Security

Beyond core CRUD, DynamoDB provides a rich set of platform features for event-driven architectures, multi-Region resilience, data protection, and security. This topic covers DynamoDB Streams, Global Tables, the backup options (PITR and on-demand), and the security model.

### DynamoDB Streams

**DynamoDB Streams** is an ordered, time-ordered change-data-capture feed. Every create, update, or delete on a table can emit a **stream record** preserved for **24 hours**. This is the backbone of event-driven designs: triggering Lambdas, replicating data, maintaining aggregates, and powering search indexing.

You choose what each record contains via the **stream view type**:

| StreamViewType | Contains |
|----------------|----------|
| `KEYS_ONLY` | Only the key attributes of the changed item |
| `NEW_IMAGE` | The entire item after the change |
| `OLD_IMAGE` | The entire item before the change |
| `NEW_AND_OLD_IMAGES` | Both before and after |

```bash
aws dynamodb update-table --table-name AppData \
  --stream-specification StreamEnabled=true,StreamViewType=NEW_AND_OLD_IMAGES
```

The most common consumer is **AWS Lambda**, invoked automatically as records arrive:

```bash
aws lambda create-event-source-mapping \
  --function-name ProcessChanges \
  --event-source-arn arn:aws:dynamodb:us-east-1:123456789012:table/AppData/stream/2026-05-29T00:00:00.000 \
  --starting-position LATEST \
  --batch-size 100
```

```python
def handler(event, context):
    for record in event["Records"]:
        if record["eventName"] == "INSERT":
            new = record["dynamodb"]["NewImage"]
            print("New item:", new["PK"]["S"])
        elif record["eventName"] == "MODIFY":
            ...
```

For higher fan-out and longer retention you can instead send changes to **Amazon Kinesis Data Streams** via the native DynamoDB-to-Kinesis integration.

### Global Tables — Multi-Region Replication

**Global Tables** turn a table into a multi-Region, **active-active** database: applications read and write in any participating Region, and DynamoDB asynchronously replicates changes everywhere with typically sub-second lag. Use them for low-latency global access and Region-level disaster recovery.

```bash
aws dynamodb update-table --table-name AppData \
  --replica-updates '[{"Create": {"RegionName": "eu-west-1"}}]'
```

Important properties:

- The current version (**2019.11.21**) requires DynamoDB **Streams enabled** with `NEW_AND_OLD_IMAGES`.
- Conflicts between concurrent cross-Region writes are resolved **last-writer-wins** using timestamps — design to avoid writing the same item in two Regions simultaneously where exactness matters.
- Each replica is billed for its own storage and **replicated write capacity (rWCU)**; the November 2024 price cuts reduced Global Tables replication cost.
- Eventually consistent reads reflect the local replica; there is no strong consistency *across* Regions.

### Point-in-Time Recovery (PITR)

**PITR** provides continuous backups with **per-second granularity**, letting you restore a table to any second within the retention window. Historically fixed at 35 days, PITR became **configurable in January 2025** — you can set retention to any value between **1 and 35 days** per table.

```bash
aws dynamodb update-continuous-backups --table-name AppData \
  --point-in-time-recovery-specification \
      PointInTimeRecoveryEnabled=true,RecoveryPeriodInDays=35

# Restore to a specific moment (creates a NEW table)
aws dynamodb restore-table-to-point-in-time \
  --source-table-name AppData \
  --target-table-name AppData-restored \
  --restore-date-time 2026-05-28T12:00:00Z
```

PITR protects against accidental writes/deletes. Restores always create a **new table**, never overwriting the source.

### On-Demand Backups

For long-term retention, compliance, and archival, **on-demand backups** capture a full snapshot with no impact on table performance and no retention limit.

```bash
aws dynamodb create-backup --table-name AppData --backup-name AppData-2026-05-29
aws dynamodb restore-table-from-backup \
  --target-table-name AppData-copy \
  --backup-arn arn:aws:dynamodb:us-east-1:123456789012:table/AppData/backup/01234567890123-abcdef
```

You can also centralize and schedule backups across services with **AWS Backup**, which integrates with DynamoDB for policy-driven retention and cross-Region/cross-account copies.

### Security: Encryption

DynamoDB **encrypts all data at rest by default** using AES-256. You choose the key:

- **AWS owned key** — default, no extra charge.
- **AWS managed key** (`aws/dynamodb`) — visible in your account's KMS.
- **Customer managed key (CMK)** — full control, key rotation, and CloudTrail auditing of key usage.

```bash
aws dynamodb update-table --table-name AppData \
  --sse-specification Enabled=true,SSEType=KMS,KMSMasterKeyId=alias/my-ddb-key
```

Data **in transit** is protected by TLS on all API endpoints.

### Security: Access Control with IAM

There are no database users; **IAM policies** govern all access. Grant least privilege per action and resource, and use **fine-grained access control** with condition keys to restrict access to specific items and attributes.

```json
{
  "Effect": "Allow",
  "Action": ["dynamodb:GetItem", "dynamodb:Query"],
  "Resource": "arn:aws:dynamodb:us-east-1:123456789012:table/AppData",
  "Condition": {
    "ForAllValues:StringEquals": {
      "dynamodb:LeadingKeys": ["USER#${aws:userid}"]
    }
  }
}
```

The `dynamodb:LeadingKeys` condition restricts a principal to items whose partition key matches their identity — the foundation of per-user data isolation in multi-tenant apps.

### Network and Auditing

- **VPC endpoints (AWS PrivateLink)** keep DynamoDB traffic on the AWS private network, never traversing the public internet.
- **AWS CloudTrail** logs every control-plane and (optionally) data-plane API call for audit and continuous monitoring.
- **CloudWatch** and **Contributor Insights** surface metrics and the most-accessed keys for security and performance analysis.

### Key Takeaways

- **Streams** emit ordered change records (24 h retention) that drive event-driven workflows, most often via **Lambda triggers**; choose the view type to control payload.
- **Global Tables** give active-active, multi-Region replication with last-writer-wins conflict resolution; they require Streams with new+old images.
- **PITR** offers continuous, per-second restore for a configurable 1-35 day window; **on-demand backups** (and AWS Backup) cover long-term archival — restores always create new tables.
- Data is **encrypted at rest by default** (choose AWS-owned, AWS-managed, or customer-managed KMS keys) and in transit via TLS.
- Access is controlled entirely through **IAM**; use **`LeadingKeys`** fine-grained policies, **VPC endpoints**, and **CloudTrail** for least-privilege, private, audited access.
