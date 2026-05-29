# CockroachDB
## 7. Multi-Region & Survival Goals

Multi-region is CockroachDB's flagship capability: run one logical database across multiple geographic regions to get **low latency near users**, **survival of full region outages**, and **data residency / compliance**. This chapter explains regions, survival goals, table localities, and how to configure them.

### Why Multi-Region

- **Latency**: serve reads and writes from a replica close to the user.
- **Resilience**: survive the loss of an entire cloud region, not just a node or zone.
- **Compliance / data domiciling**: keep specific rows physically within a jurisdiction.

### Step 1: Tag Localities at Startup

Multi-region builds on the `--locality` flags you set when starting nodes. Tag each node with at least `region` and `zone`:

```bash
cockroach start --certs-dir=certs \
  --locality=region=us-east1,zone=us-east1-a \
  --join=... 
```

### Step 2: Declare Regions on the Database

Once nodes are tagged, declare regions at the SQL level:

```sql
-- Add regions; the first becomes the PRIMARY REGION
ALTER DATABASE store SET PRIMARY REGION "us-east1";
ALTER DATABASE store ADD REGION "us-west1";
ALTER DATABASE store ADD REGION "europe-west1";

-- Inspect
SHOW REGIONS FROM DATABASE store;
SHOW REGIONS FROM CLUSTER;
```

The **primary region** is the default home for data and where REGIONAL tables are optimized unless overridden.

### Survival Goals

The **survival goal** dictates how many simultaneous failures the database can tolerate. It is set per database.

| Survival Goal | Survives | Requirement |
|---------------|----------|-------------|
| **ZONE** (default) | Loss of a zone / availability zone | Multiple zones in a region |
| **REGION** | Loss of an entire region | At least **3 regions** in the database |

```sql
-- Survive the loss of an entire region (needs >= 3 regions)
ALTER DATABASE store SURVIVE REGION FAILURE;

-- Or the default: survive zone failure
ALTER DATABASE store SURVIVE ZONE FAILURE;
```

To **survive a region failure**, CockroachDB must place replicas in at least three regions so a quorum survives when one region disappears. This increases write latency for regionally-homed data because a quorum must span regions.

### Table Localities

**Table locality** determines how CockroachDB optimizes access to a table's data. There are three localities:

#### REGIONAL BY TABLE

All rows in the table are optimized for one region (voting replicas and leaseholder placed there). Best when a whole table is "owned" by a single region.

```sql
-- Optimized for the primary region
ALTER TABLE products SET LOCALITY REGIONAL BY TABLE;

-- Optimized for a specific region
ALTER TABLE eu_customers SET LOCALITY REGIONAL BY TABLE IN "europe-west1";
```

#### REGIONAL BY ROW

Each **row** can be homed in a different region, chosen by a hidden (or explicit) `crdb_region` column. Perfect for user-data tables where each user belongs to a region — gives local latency for that user and supports data domiciling.

```sql
-- Each row homed by region; crdb_region column added automatically
ALTER TABLE users SET LOCALITY REGIONAL BY ROW;

-- Use an explicit region column
ALTER TABLE users
  ADD COLUMN region crdb_internal_region
    AS (CASE WHEN country IN ('US','CA') THEN 'us-east1'
             ELSE 'europe-west1' END) STORED;
ALTER TABLE users SET LOCALITY REGIONAL BY ROW AS region;

-- Inserts can specify the home region
INSERT INTO users (crdb_region, id, name) VALUES ('europe-west1', ..., 'Sven');
```

#### GLOBAL

Optimized for **fast, low-latency reads from every region**, at the cost of higher write latency. Voting replicas are placed in the primary region; **non-voting replicas** are placed in remote regions to serve fast present-time reads everywhere. Ideal for rarely-changing, read-everywhere reference data (currency tables, product catalogs, feature flags).

```sql
ALTER TABLE exchange_rates SET LOCALITY GLOBAL;
```

### Choosing a Configuration

| Need | Use |
|------|-----|
| Reference data read everywhere, rarely written | **GLOBAL** table |
| Per-user data with users tied to regions | **REGIONAL BY ROW** |
| A table fully owned by one region | **REGIONAL BY TABLE IN region** |
| Tolerate a full region outage | Database `SURVIVE REGION FAILURE` (3+ regions) |
| Tolerate only a zone outage (lower write latency) | Database `SURVIVE ZONE FAILURE` |

### Latency Trade-offs

There is a fundamental trade-off:

- **SURVIVE ZONE** keeps a write quorum within one region → **fast regional writes**, but a region outage takes that data offline.
- **SURVIVE REGION** spreads the quorum across regions → **survives region loss**, but cross-region writes are **slower** (network round-trips between regions).

GLOBAL tables flip the trade-off for reads: fast reads everywhere, slower writes.

### Non-Voting Replicas and Follower Reads

To get **fast reads** in regions that don't hold voting replicas, CockroachDB adds **non-voting replicas** and supports **follower reads** (`AS OF SYSTEM TIME follower_read_timestamp()`), letting nearby replicas serve slightly stale reads without a cross-region hop.

### Data Domiciling (Compliance)

Combine REGIONAL BY ROW with placement restrictions to keep data physically in-region:

```sql
-- Restrict so even non-voting replicas stay in the row's home region
ALTER DATABASE store PLACEMENT RESTRICTED;
```

This supports GDPR-style residency requirements by ensuring rows for a given region never leave it.

### Inspecting Multi-Region Setup

```sql
SHOW SURVIVAL GOAL FROM DATABASE store;
SELECT name, locality FROM [SHOW TABLES] ;            -- per-table locality
SHOW ZONE CONFIGURATION FROM TABLE users;            -- effective placement
```

### Key Takeaways

- Multi-region builds on **node `--locality` tags** plus **`ADD REGION` / `SET PRIMARY REGION`** at the database level.
- **Survival goals**: **ZONE** (default) survives an AZ; **REGION** survives a whole region but **requires 3+ regions** and adds write latency.
- **Table localities** tune access: **REGIONAL BY TABLE** (one region), **REGIONAL BY ROW** (per-row homing), **GLOBAL** (fast reads everywhere).
- There's a core trade-off between **survival** and **write latency**; GLOBAL trades write latency for fast global reads.
- **Non-voting replicas + follower reads** deliver fast local reads; **PLACEMENT RESTRICTED** enforces data domiciling for compliance.
