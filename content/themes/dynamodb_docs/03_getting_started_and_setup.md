# DynamoDB
## 3. Getting Started and Setup

This topic walks through every practical way to start working with DynamoDB: the AWS Management Console, the AWS CLI, the SDKs (Python boto3 and JavaScript v3), running DynamoDB Local for offline development, and basic Infrastructure as Code.

### Prerequisites

You need an AWS account, an IAM identity with DynamoDB permissions, and credentials configured locally. Configure the AWS CLI once:

```bash
aws configure
# AWS Access Key ID:     <your key>
# AWS Secret Access Key: <your secret>
# Default region name:   us-east-1
# Default output format: json
```

For least-privilege access, attach an IAM policy scoped to the actions and tables you need rather than `AmazonDynamoDBFullAccess`:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": [
      "dynamodb:GetItem", "dynamodb:PutItem",
      "dynamodb:Query", "dynamodb:UpdateItem", "dynamodb:DeleteItem"
    ],
    "Resource": "arn:aws:dynamodb:us-east-1:123456789012:table/AppData"
  }]
}
```

### Creating a Table with the Console

In the DynamoDB console choose **Create table**, supply a table name and a **partition key** (and optional sort key), pick a **capacity mode** (on-demand is the simplest default), and create. The console also exposes index creation, PITR, encryption, and Streams toggles.

### Creating a Table with the AWS CLI

```bash
aws dynamodb create-table \
  --table-name AppData \
  --attribute-definitions \
      AttributeName=PK,AttributeType=S \
      AttributeName=SK,AttributeType=S \
  --key-schema \
      AttributeName=PK,KeyType=HASH \
      AttributeName=SK,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --tags Key=env,Value=dev

# Wait until the table is ACTIVE
aws dynamodb wait table-exists --table-name AppData

# Inspect it
aws dynamodb describe-table --table-name AppData
```

`--billing-mode PAY_PER_REQUEST` selects on-demand mode. For provisioned mode, replace it with `--billing-mode PROVISIONED --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5`.

Only attributes used in a key schema (table or index) must appear in `--attribute-definitions`. All other attributes are schemaless and added at write time.

### Writing and Reading from the CLI

```bash
# Put an item
aws dynamodb put-item --table-name AppData --item '{
  "PK": {"S": "USER#123"}, "SK": {"S": "PROFILE"},
  "Email": {"S": "ada@example.com"}, "Age": {"N": "36"}
}'

# Get it back
aws dynamodb get-item --table-name AppData \
  --key '{"PK": {"S": "USER#123"}, "SK": {"S": "PROFILE"}}'
```

### Python with boto3

boto3 exposes two interfaces: the low-level **client** (raw type descriptors) and the high-level **resource/Table** (native Python types). Prefer the resource interface for application code.

```python
import boto3
from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource("dynamodb", region_name="us-east-1")
table = dynamodb.Table("AppData")

# Write
table.put_item(Item={
    "PK": "USER#123", "SK": "PROFILE",
    "Email": "ada@example.com", "Age": 36,
})

# Read one item
item = table.get_item(Key={"PK": "USER#123", "SK": "PROFILE"})["Item"]

# Query an item collection
resp = table.query(KeyConditionExpression=Key("PK").eq("USER#123"))
for it in resp["Items"]:
    print(it)
```

### JavaScript / TypeScript with AWS SDK v3

The v3 `DynamoDBDocumentClient` marshals plain JS objects automatically:

```javascript
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand,
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({ region: "us-east-1" });
const ddb = DynamoDBDocumentClient.from(client);

await ddb.send(new PutCommand({
  TableName: "AppData",
  Item: { PK: "USER#123", SK: "PROFILE", Email: "ada@example.com", Age: 36 },
}));

const { Item } = await ddb.send(new GetCommand({
  TableName: "AppData",
  Key: { PK: "USER#123", SK: "PROFILE" },
}));

const { Items } = await ddb.send(new QueryCommand({
  TableName: "AppData",
  KeyConditionExpression: "PK = :pk",
  ExpressionAttributeValues: { ":pk": "USER#123" },
}));
```

### DynamoDB Local for Offline Development

**DynamoDB Local** is a downloadable version of the engine that runs on your machine — perfect for development and CI without incurring AWS charges. The easiest route is Docker:

```bash
docker run -d -p 8000:8000 amazon/dynamodb-local

# Point any CLI/SDK call at the local endpoint
aws dynamodb create-table --table-name AppData \
  --attribute-definitions AttributeName=PK,AttributeType=S \
  --key-schema AttributeName=PK,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --endpoint-url http://localhost:8000

aws dynamodb list-tables --endpoint-url http://localhost:8000
```

In code, set `endpoint_url="http://localhost:8000"` (boto3) or `endpoint: "http://localhost:8000"` (SDK v3) to target the local instance. DynamoDB Local ignores capacity settings and IAM, so it is for functional testing only — never for performance or security validation.

### NoSQL Workbench

**NoSQL Workbench** is a free desktop GUI from AWS for designing data models, visualizing access patterns, building queries, and committing models to either DynamoDB Local or a live AWS account. It is the recommended tool for planning single-table designs before writing code.

### Infrastructure as Code

Define tables declaratively so environments stay reproducible. Terraform example:

```hcl
resource "aws_dynamodb_table" "app_data" {
  name         = "AppData"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "PK"
  range_key    = "SK"

  attribute { name = "PK" type = "S" }
  attribute { name = "SK" type = "S" }

  point_in_time_recovery { enabled = true }
  server_side_encryption { enabled = true }
}
```

### Key Takeaways

- Configure credentials with `aws configure`, then create tables via the **console, CLI, SDK, or IaC**.
- Only **key attributes** need declaration; everything else is schemaless and added at write time.
- Use **`PAY_PER_REQUEST`** (on-demand) as a friction-free default while learning.
- The **boto3 resource** and **SDK v3 DocumentClient** interfaces handle type marshalling for you — prefer them over low-level clients.
- Develop offline and free with **DynamoDB Local** (Docker) and design models visually in **NoSQL Workbench**.
