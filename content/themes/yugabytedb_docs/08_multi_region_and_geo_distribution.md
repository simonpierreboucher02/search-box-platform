# YugabyteDB
## 8. Multi-Region & Geo-Distribution

One of YugabyteDB's strongest capabilities is running a single logical database across **multiple availability zones, regions, or clouds** — for fault tolerance, low latency, and data-residency compliance. This chapter surveys the main multi-region **topologies** and the features that implement them: **tablespaces**, **row-level geo-partitioning**, **read replicas**, **follower reads**, and **xCluster**.

### The Core Trade-off

In a synchronously replicated (Raft) cluster, a write must reach a quorum of replicas. If replicas span distant regions, write latency includes the inter-region round trip. Multi-region design is therefore about **placing data where it is used** and choosing the right consistency/latency trade-off per workload.

### Topology Options

| Topology | Consistency | Write latency | Survives region loss? |
|----------|-------------|---------------|------------------------|
| **Single-region multi-zone** | Strong | Low | Zone failure only |
| **Geo-partitioned (region-local rows)** | Strong (per partition) | Low (local) | Yes (per partition) |
| **Stretched / global cluster (RF across regions)** | Strong | Higher (cross-region quorum) | Yes |
| **Read replicas** | Strong write + stale local reads | Low local reads | Read availability |
| **xCluster (active-passive / active-active)** | Async | Low (no cross-region quorum) | Yes (DR) |

### Tablespaces: The Placement Primitive

YSQL **tablespaces** define *where* a table's (or partition's, or index's) tablets are placed and how they replicate. This reuses the PostgreSQL tablespace concept but extends it with cloud/region/zone placement.

```sql
-- A tablespace pinned to the EU region across 3 zones (RF=3)
CREATE TABLESPACE eu_tablespace WITH (
  replica_placement = '{
    "num_replicas": 3,
    "placement_blocks": [
      {"cloud":"aws","region":"eu-west-1","zone":"eu-west-1a","min_num_replicas":1},
      {"cloud":"aws","region":"eu-west-1","zone":"eu-west-1b","min_num_replicas":1},
      {"cloud":"aws","region":"eu-west-1","zone":"eu-west-1c","min_num_replicas":1}
    ]
  }'
);

CREATE TABLE eu_customers (id BIGINT PRIMARY KEY, name TEXT)
  TABLESPACE eu_tablespace;
```

### Row-Level Geo-Partitioning

Geo-partitioning combines two PostgreSQL features — **declarative partitioning** and **tablespaces** — to pin individual rows to geographic locations based on a column value. This keeps each user's data physically near them (low latency) and satisfies residency laws (GDPR, etc.).

```sql
-- 1. Tablespaces per region
CREATE TABLESPACE us_ts WITH (replica_placement = '{ "num_replicas":3,
  "placement_blocks":[{"cloud":"aws","region":"us-east-1","zone":"us-east-1a","min_num_replicas":1},
                      {"cloud":"aws","region":"us-east-1","zone":"us-east-1b","min_num_replicas":1},
                      {"cloud":"aws","region":"us-east-1","zone":"us-east-1c","min_num_replicas":1}]}');
CREATE TABLESPACE eu_ts WITH (replica_placement = '{ "num_replicas":3,
  "placement_blocks":[{"cloud":"aws","region":"eu-west-1","zone":"eu-west-1a","min_num_replicas":1},
                      {"cloud":"aws","region":"eu-west-1","zone":"eu-west-1b","min_num_replicas":1},
                      {"cloud":"aws","region":"eu-west-1","zone":"eu-west-1c","min_num_replicas":1}]}');

-- 2. Partition the table by a geo column
CREATE TABLE users (
    id          BIGINT,
    geo         TEXT NOT NULL,     -- 'US' or 'EU'
    email       TEXT,
    PRIMARY KEY (id, geo)
) PARTITION BY LIST (geo);

-- 3. Each partition lives in its region's tablespace
CREATE TABLE users_us PARTITION OF users FOR VALUES IN ('US') TABLESPACE us_ts;
CREATE TABLE users_eu PARTITION OF users FOR VALUES IN ('EU') TABLESPACE eu_ts;
```

Now `INSERT ... geo='EU'` automatically lands in `eu-west-1`, and EU app servers read/write EU rows locally with full strong consistency. A region failure only affects that region's partition.

### Locality-Optimized & Global Tables

- **Geo-local tables:** as above, each row pinned to its region.
- **Global tables:** reference data that must be readable everywhere — replicate it to all regions and enable follower reads so each region reads locally.

### Read Replicas

**Read replica** clusters are read-only follower nodes that **asynchronously** copy tablets from the primary cluster. They do **not** participate in the write quorum (so they don't add write latency) and serve **low-latency local reads** in distant regions.

```bash
# Configure a read replica placement (e.g., extra read-only copies in ap-south-1)
yb-admin --master_addresses <masters> \
  add_read_replica_placement_info \
  aws.ap-south-1.ap-south-1a:1 1
```

Tables placed in a tablespace configured with `read_replica_placement` automatically get read-only copies on the replica nodes.

### Follower Reads

To read from a nearby follower (instead of the possibly-remote leader), enable bounded-staleness **follower reads** in a read-only transaction:

```sql
SET default_transaction_read_only = true;
SET yb_read_from_followers = true;
SET yb_follower_read_staleness_ms = 30000;  -- accept up to 30s stale data

SELECT * FROM global_config WHERE key = 'feature_flags';
```

### xCluster (Cross-Cluster Replication)

For DR or active-active across regions without paying cross-region write latency, **xCluster** asynchronously replicates between two separate universes:

- **Unidirectional (active-passive):** a standby universe in another region for disaster recovery.
- **Bidirectional (active-active):** both universes accept writes and replicate to each other (application must avoid conflicting writes to the same keys).

```bash
# On the target/standby universe, start replicating from the source
yb-admin --master_addresses <target_masters> setup_universe_replication \
  <source_universe_uuid> <source_master_addrs> <comma_separated_table_ids>

# Check replication status
yb-admin --master_addresses <target_masters> get_replication_status
```

Recent releases improved xCluster consistency, including safe replication of `TRUNCATE`.

### Choosing a Topology

- Need strong consistency + region survival + global low latency → **row-level geo-partitioning**.
- Need a hot standby in another region with minimal write cost → **xCluster active-passive**.
- Need fast local reads of shared data everywhere → **read replicas + follower reads / global tables**.
- Single region, want zone-failure tolerance → **multi-zone RF=3**.

### Key Takeaways

- **Tablespaces** are the placement primitive: they pin a table/partition/index to specific cloud/region/zones with a chosen replica layout.
- **Row-level geo-partitioning** = declarative partitioning + per-region tablespaces, giving **strongly consistent, region-local** rows for low latency and data residency.
- **Read replicas** add **asynchronous, read-only** copies in distant regions without increasing write-quorum latency; pair with **follower reads** for local reads.
- **xCluster** provides **asynchronous cross-universe** replication for DR (active-passive) or active-active deployments.
- Multi-region design is about **placing data where it's used** and picking the right consistency/latency trade-off per workload.
