# YugabyteDB
## 6. Sharding, Replication & Consistency

This chapter goes deep on the three pillars that make YugabyteDB a distributed SQL database: **automatic sharding** (how data is partitioned), **synchronous replication** (how copies stay durable and available), and the **consistency model** (what guarantees applications get).

### Sharding (Partitioning) Strategies

Tables are auto-split into **tablets**. The mapping of a row to a tablet is deterministic and is decided by the sharding strategy on the partition portion of the key.

#### Hash Sharding (default)

A hash function (a 2-byte hash bucket, 0x0000–0xFFFF) is computed over the partition key columns. The hash space is divided across tablets. Benefits: **uniform load distribution**, no hotspots, ideal for point lookups.

```sql
-- YSQL hash sharding (HASH is default for the first PK column)
CREATE TABLE accounts (id UUID, name TEXT, PRIMARY KEY (id HASH))
  SPLIT INTO 12 TABLETS;
```

Downside: range scans must touch all tablets (a scatter-gather), so `WHERE id BETWEEN ...` is inefficient on hash keys.

#### Range Sharding

Rows are kept in **sorted order** of the key and divided into contiguous ranges. Ideal for ordered scans, `ORDER BY`, and time-series. Use `ASC`/`DESC`.

```sql
CREATE TABLE metrics (
   ts TIMESTAMPTZ, host TEXT, value DOUBLE PRECISION,
   PRIMARY KEY (ts ASC, host)
) SPLIT AT VALUES (('2026-01-01'), ('2026-02-01'));
```

Downside: poorly chosen ranges (e.g., monotonically increasing timestamp as the leading key) create a **write hotspot** on the last tablet. Mitigate by prefixing with a hash bucket or hashing a leading column.

### Tablet Lifecycle & Splitting

- **Pre-splitting:** `SPLIT INTO n TABLETS` (hash) or `SPLIT AT VALUES` (range) at create time.
- **Automatic dynamic splitting:** the YB-Master splits a tablet at its mid-key when it crosses configured size thresholds, keeping load balanced as data grows.
- **Rebalancing:** when nodes are added/removed, the YB-Master moves tablet replicas to even out load.

### Replication with Raft

Each tablet is replicated **RF** times into a **Raft group** of tablet peers, each on a distinct fault domain. Replication is **synchronous and strongly consistent**:

1. The client request reaches the **tablet leader**.
2. The leader appends the operation to its **Raft log**.
3. The log entry is replicated to followers.
4. Once a **majority (quorum)** has durably persisted it, the leader applies it to DocDB and acknowledges the client.

Because the write is durable on a quorum before ack, the loss of any minority of replicas never loses committed data.

#### Replication Factor & Fault Tolerance

To survive **f** simultaneous fault-domain failures, set **RF = 2f + 1**:

| RF | Min nodes | Quorum | Tolerates |
|----|-----------|--------|-----------|
| 1  | 1         | 1      | 0 (no HA) |
| 3  | 3         | 2      | 1         |
| 5  | 5         | 3      | 2         |

Set RF and placement so each replica lands in a different zone/region:

```bash
yb-admin --master_addresses <masters> modify_placement_info \
  aws.us-east-1.us-east-1a,aws.us-east-1.us-east-1b,aws.us-east-1.us-east-1c 3
```

### Consistency Model

YugabyteDB defaults to **strong consistency**:

- **Single-row linearizability:** reads always see the latest committed write (served by the tablet leader).
- **Snapshot/serializable** multi-row transactions (see chapter 7).
- **HybridTime** (physical + logical clock) provides a consistent global ordering of events without requiring perfectly synchronized clocks; it does require **bounded clock skew** (run NTP/chrony).

#### Reads

- **Leader reads (default):** linearizable, strongly consistent.
- **Follower reads:** read from a local replica with bounded staleness — lower latency, useful in multi-region. The client accepts data up to a configured staleness window.

```sql
-- YSQL follower reads
SET session characteristics as transaction read only;
SET yb_read_from_followers = true;
SET yb_follower_read_staleness_ms = 30000;   -- up to 30s stale
```

### Asynchronous Replication Options

For cross-cluster scenarios YugabyteDB also offers **asynchronous** replication that does not slow the write path:

- **xCluster replication:** asynchronous replication between two separate universes (clusters), in **unidirectional** (active-passive DR) or **bidirectional** (active-active) modes. Recent releases support consistent replication of operations including `TRUNCATE`.
- **Read replicas:** in-universe, read-only follower nodes that asynchronously copy tablets to remote regions for low-latency local reads without participating in the write quorum.

```bash
# Set up unidirectional xCluster (on target/standby universe)
yb-admin --master_addresses <target_masters> \
  setup_universe_replication <source_universe_uuid> \
  <source_master_addresses> <comma_separated_table_ids>
```

### Avoiding Hotspots: Practical Tips

- Default to **hash sharding** unless you need ordered scans.
- For time-series with range keys, **bucket** the leading column to spread writes.
- **Pre-split** large tables to avoid a single starting tablet bottleneck.
- Keep partition keys high-cardinality so load spreads evenly.
- Co-locate small reference tables (chapter 7) to reduce tablet overhead.

### Inspecting Sharding & Replication

```bash
# Where are a table's tablets and who leads each?
yb-admin --master_addresses <masters> list_tablets ysql.shop orders

# Per-tablet replica placement and leader
yb-admin --master_addresses <masters> list_tablet_servers <tablet_id>

# Current cluster placement / RF
yb-admin --master_addresses <masters> get_universe_config
```

### Key Takeaways

- Tables auto-shard into **tablets** via **hash** (even distribution, default) or **range** (ordered scans) sharding; pre-split and automatic splitting keep load balanced.
- Each tablet is **synchronously replicated** with a per-tablet **Raft group**; writes commit on a **majority quorum**, so a minority failure never loses data.
- Set **RF = 2f + 1** and spread replicas across **fault domains** via placement info.
- Default reads are **linearizable** (leader reads); **follower reads** trade bounded staleness for lower latency.
- Use **xCluster** (cross-universe async) and **read replicas** (in-universe async) for DR and low-latency remote reads; avoid hotspots with hashing/bucketing/pre-splitting.
