# TimescaleDB
## 20. Timescale Cloud and the Managed Service

### Tiger Cloud Overview

**Tiger Cloud** (formerly Timescale Cloud, from Tiger Data) is the fully managed cloud service that runs TimescaleDB-on-PostgreSQL for you. It removes operational burden, provisioning, tuning, backups, HA, upgrades, while adding cloud-only features such as **tiered (bottomless) storage** and managed read replicas. It runs on AWS (and other clouds/marketplaces) and is also available via AWS Marketplace with pay-as-you-go pricing.

### Why Use the Managed Service

| Self-hosted | Tiger Cloud |
|-------------|-------------|
| You tune, patch, back up, fail over | Managed automatically |
| Block storage only | Tiered storage to object store |
| DIY HA (Patroni) | Built-in HA + automatic failover |
| Manual PITR setup | Automated continuous backups + PITR |
| You scale hardware | Online resize / autoscaling options |

### Creating a Service

In the Tiger Cloud console you create a **service** (a managed database), choose region, CPU/RAM, and storage. You then connect with a standard PostgreSQL connection string:

```bash
psql "postgres://tsdbadmin:<password>@<host>.tsdb.cloud.timescale.com:5432/tsdb?sslmode=require"
```

The TimescaleDB extension is preinstalled and enabled. You use the same `create_hypertable`, CAGG, compression, and policy APIs as self-hosted.

### Tiered (Bottomless) Storage

Tiered storage gives a two-tier architecture: a **high-performance tier** (block storage, fast IOPS) for hot data and a **low-cost object tier** (AWS S3 / Azure Blob, stored as Apache Parquet) for cold historical data. A tiering policy moves old chunks asynchronously, and you still query everything through the same hypertable.

```sql
-- Enable tiering and add a policy (Tiger Cloud)
SELECT add_tiering_policy('metrics', move_after => INTERVAL '90 days');

-- See tiered chunks
SELECT * FROM timescaledb_information.chunks WHERE is_tiered;
```

Tiered data is **shared across replicas** and does not multiply storage cost per replica, enabling effectively unlimited, inexpensive history.

### High Availability and Replicas

Tiger Cloud offers managed **multi-replica HA** with automatic failover and managed **read replicas** for workload isolation. Read replicas can read shared tiered storage, so analytical replicas do not inflate storage spend.

### Backups and PITR

Continuous automated backups and **point-in-time recovery** are built in, no pgBackRest configuration required. You select a recovery point and the platform restores it.

### Storage and Performance Tiers

Depending on plan, services scale to large storage (tens of TB on the high-performance tier) and high IOPS, with options like I/O Boost. Compute and storage can typically be resized online as workload grows.

### Connection Pooling and Security

Managed connection pooling (PgBouncer-style), VPC peering, IP allowlists, SSO/SAML, and encryption in transit/at rest are provided. Always connect with `sslmode=require` or stronger.

### When Self-Hosted Still Makes Sense

- Strict data-residency/air-gapped requirements.
- Existing strong PostgreSQL ops expertise and cost control at scale.
- Need for custom extensions/configuration not allowed on the platform.

Otherwise, the managed service usually wins on total cost of ownership and reliability.

### Key Takeaways

- Tiger Cloud is the managed TimescaleDB service with the same SQL/APIs as self-hosted.
- Tiered (bottomless) storage offloads cold chunks to S3/Azure as Parquet, queried transparently.
- Managed HA, read replicas, automated backups, and PITR remove most operational work.
- Tiered storage is shared by replicas, keeping long-term history cheap.
- Self-hosting remains valid for residency, custom config, or deep in-house ops expertise.
