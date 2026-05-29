# SingleStore
## 2. Architecture: Aggregators, Leaves, and Partitions

SingleStore uses a **two-tier, shared-nothing, distributed architecture**. Understanding how aggregators, leaves, and partitions interact is the foundation for everything else — schema design, query performance, high availability, and scaling.

### The Two Tiers

```
                 ┌─────────────────────────────────┐
   client  ───►  │   Master Aggregator (MA)        │  DDL, cluster mgmt, query routing
                 ├─────────────────────────────────┤
                 │   Child Aggregator(s)           │  query routing / result merge
                 └───────────────┬─────────────────┘
                                 │ fan-out (parallel)
        ┌────────────┬───────────┼────────────┬────────────┐
        ▼            ▼           ▼            ▼            ▼
     Leaf 1       Leaf 2      Leaf 3       Leaf 4       Leaf 5
   [part 0,4]   [part 1,5]  [part 2,6]   [part 3,7]   [replicas]
```

**Tier 1 — Aggregators** are cluster-aware query routers. They:
- Parse and plan SQL.
- Fan queries out to the leaves in parallel.
- Merge / re-aggregate intermediate results and return them to the client.

There are two kinds of aggregator:

- **Master Aggregator (MA)** — exactly one per cluster. It runs **all DDL**, manages cluster metadata, orchestrates failover, and monitors node health.
- **Child Aggregators (CA)** — optional additional aggregators that share read query routing to scale client concurrency. A child can be promoted to MA if the MA fails.

**Tier 2 — Leaves** store and process data. Each leaf holds one or more **partitions** and performs the heavy lifting: scans, filters, local joins, group-bys, and local aggregation. Leaves are where CPU and storage scale out.

A common rule of thumb is roughly a **5:1 leaf-to-aggregator ratio**, but the right number of aggregators depends on client concurrency and result-merge cost.

### Partitions (Shards)

When you create a database, SingleStore divides it into a fixed number of **partitions** distributed across leaves. Each partition is an independent slice of every sharded table's data.

```sql
-- Control partition count at database creation
CREATE DATABASE retail PARTITIONS 16;

-- Inspect distribution
SHOW PARTITIONS ON retail;
```

The default partition count is typically the number of CPU cores across all leaves (so each core can drive a partition). Choosing partition count is a long-term decision — it is fixed for the life of the database (though you can rebalance partitions across leaves).

### How Data Maps to Partitions: The Shard Key

Rows are assigned to partitions by hashing the **shard key**:

```
partition_id = hash(shard_key_columns) % num_partitions
```

```sql
CREATE TABLE orders (
    order_id    BIGINT,
    customer_id BIGINT,
    amount      DECIMAL(12,2),
    SHARD KEY (customer_id)   -- all orders for a customer co-locate
);
```

Because rows with the same shard-key value always land on the same partition, joins on the shard key can be executed **locally** on each leaf with no data movement (a *local join* / *collocated join*).

If no shard key is specified, the table is **keyless sharded** — rows are distributed round-robin / randomly. This is fine for staging or append-only tables that are not joined on a key.

### Reference Tables

Small, slowly-changing dimension tables can be made **reference tables**, which replicate a full copy to **every partition**. This lets large sharded fact tables join them locally:

```sql
CREATE REFERENCE TABLE country (
    country_code CHAR(2) PRIMARY KEY,
    country_name VARCHAR(100)
);
```

Reference tables are stored on the MA and pushed out to all nodes, so keep them small.

### Query Execution Flow

1. Client sends SQL to an aggregator.
2. Aggregator compiles a **distributed query plan** (and may JIT-compile to machine code via LLVM; plans are cached, and 9.x adds a cluster-shared *Bottomless Plancache*).
3. Aggregator fans the plan to all leaves; each leaf executes against its local partitions in parallel using a **vectorized** engine.
4. Leaves return partial results; the aggregator merges them.
5. For multi-stage queries (e.g., joins not on the shard key), the aggregator may issue **repartition / broadcast** operations, reshuffling rows between leaves over the network.

The two operations that cost network bandwidth are **reshuffle** (repartition by a join key) and **broadcast** (send a whole table to every leaf). Good schema design (matching shard keys, reference tables) minimizes these.

### Cluster Metadata

The MA maintains the authoritative cluster topology. Useful introspection:

```sql
SHOW LEAVES;
SHOW AGGREGATORS;
SELECT * FROM information_schema.MV_NODES;        -- live node view
SELECT * FROM information_schema.DISTRIBUTED_PARTITIONS;
```

### Sizing Intuition

- **More leaves** → more storage and more scan/compute parallelism.
- **More aggregators** → more client connections and faster result merging for high-concurrency or large-result workloads.
- **Partition count** ≈ total leaf cores; set it once and rebalance partitions onto new leaves when scaling.

### Key Takeaways

- SingleStore has **two tiers**: aggregators (routing/planning/merging) and leaves (storage/compute).
- There is exactly **one Master Aggregator** (DDL + cluster management); child aggregators scale concurrency and can be promoted.
- Data is split into a fixed number of **partitions** distributed across leaves; the **shard key** determines partition placement via hashing.
- Matching shard keys enables **local joins**; small dimensions become **reference tables** to avoid network shuffles.
- The two network-costly operations are **reshuffle** and **broadcast** — schema design exists largely to minimize them.
