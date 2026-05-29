# Snowflake
## 2. Architecture: Storage, Compute, Cloud Services & Micro-Partitions

Snowflake's architecture is a hybrid of two classic database designs. It uses a **shared-disk** model for data (a single, central copy that all compute can reach) and a **shared-nothing** model for query execution (each compute node has its own local cache and CPU). Snowflake calls this its **multi-cluster, shared-data architecture**, and it is implemented as **three physically separated layers**.

```
        +-------------------------------------------+
        |        CLOUD SERVICES LAYER               |
        |  auth, optimizer, metadata, txns, infra   |
        +-------------------------------------------+
        |        COMPUTE LAYER (Query Processing)   |
        |  [Virtual WH]  [Virtual WH]  [Virtual WH] |
        +-------------------------------------------+
        |        DATABASE STORAGE LAYER             |
        |  micro-partitions in cloud object storage |
        +-------------------------------------------+
```

### 1. Database Storage Layer

When you load data, Snowflake reorganizes it into an **internally optimized, compressed, columnar format** and writes it to cloud object storage (Amazon S3, Azure Blob Storage, or Google Cloud Storage, depending on your cloud). 

Crucially, this stored data is **completely managed by Snowflake**: you cannot see or directly access the files. All access is through SQL. Snowflake handles file sizing, structure, compression, statistics, and metadata. Storage scales elastically and independently of compute—you never run out of disk.

### 2. Compute Layer — Virtual Warehouses

A **virtual warehouse** is a cluster of compute resources (CPU, memory, and fast local SSD cache) that executes queries and DML. Key properties:

- **Independent** — Each warehouse runs in isolation. A heavy ETL job in one warehouse does not slow down BI dashboards in another, even though both read the same data.
- **Elastic sizing** — Warehouses come in **T-shirt sizes**: X-Small (1 credit/hour), Small (2), Medium (4), Large (8), X-Large (16), and on up to 6X-Large. Each size up roughly **doubles compute and cost**.
- **On-demand** — Start and stop instantly. **Auto-suspend** stops a warehouse after an idle period; **auto-resume** restarts it on the next query. You pay only while running.
- **Local cache** — Each warehouse caches table data on local SSD. Repeated queries against the same data benefit greatly, which is why suspending then resuming clears this cache.

```sql
CREATE WAREHOUSE etl_wh
  WAREHOUSE_SIZE = 'LARGE'
  AUTO_SUSPEND   = 60        -- seconds idle before suspend
  AUTO_RESUME    = TRUE
  INITIALLY_SUSPENDED = TRUE;

-- Resize on the fly (takes effect for new queries)
ALTER WAREHOUSE etl_wh SET WAREHOUSE_SIZE = 'X-LARGE';
```

#### Multi-cluster warehouses (Enterprise+)

For high **concurrency**, a single warehouse can scale **out** to multiple identical clusters. As queued queries pile up, Snowflake automatically adds clusters; as load drops, it removes them. This handles spiky concurrent user load without manual intervention.

```sql
CREATE WAREHOUSE bi_wh
  WAREHOUSE_SIZE = 'MEDIUM'
  MIN_CLUSTER_COUNT = 1
  MAX_CLUSTER_COUNT = 5
  SCALING_POLICY = 'STANDARD';   -- or 'ECONOMY'
```

- **Scale UP** (bigger size) → faster individual queries / larger datasets.
- **Scale OUT** (more clusters) → more concurrent users.

### 3. Cloud Services Layer

The cloud services layer is the "brain" that coordinates everything. It is a collection of **stateless services** (backed by a distributed metadata store) that handle:

- **Authentication & access control** (RBAC, sessions, MFA, SSO).
- **Infrastructure management** (provisioning warehouses, cloud resource coordination).
- **Metadata management** — table definitions, micro-partition statistics, file locations.
- **Query parsing and optimization** — the cost-based optimizer that builds execution plans.
- **Transaction management** — ACID guarantees, concurrency control.
- **Security** — encryption key management, data masking enforcement.

Because metadata (min/max values, counts, distinct counts per micro-partition) lives here, many queries—like `SELECT COUNT(*)`, `MIN()`, `MAX()`—can be answered from metadata **without starting a warehouse at all**.

### Micro-Partitions

All Snowflake tables are automatically divided into **micro-partitions**: immutable, contiguous storage units of **50–500 MB of uncompressed data each** (smaller once compressed). You do not define or manage them.

For every micro-partition, Snowflake stores rich **metadata**:

- The **range (min/max)** of each column's values.
- The number of distinct values.
- Counts of NULLs and other properties used for optimization.

#### Partition pruning

When a query has a filter, the optimizer compares the predicate to each micro-partition's min/max metadata and **skips ("prunes") partitions that cannot contain matching rows**. This is the single most important performance mechanism in Snowflake.

```sql
-- Snowflake prunes micro-partitions whose date range
-- falls outside Q4 2025, scanning only the relevant ones.
SELECT product, SUM(revenue)
FROM sales
WHERE order_date BETWEEN '2025-10-01' AND '2025-12-31'
GROUP BY product;
```

Because micro-partitions are **immutable**, an UPDATE/DELETE does not modify a partition in place—Snowflake writes new micro-partitions and tracks versions. This immutability is what enables **Time Travel** and **zero-copy cloning** (covered later).

#### Columnar storage benefits

Within each micro-partition, data is stored **column by column**. Queries read only the columns they reference, dramatically reducing I/O for wide tables, and similar values stored together compress extremely well.

### How the layers work together (query lifecycle)

1. A client sends SQL to the **cloud services layer**.
2. Services authenticate, parse, and optimize the query using **metadata**.
3. The plan is dispatched to a **virtual warehouse**.
4. The warehouse reads only the **non-pruned micro-partitions** from the **storage layer**, leveraging its local cache.
5. Results return through cloud services and are cached (result cache) for 24 hours.

### Caching layers

Snowflake has three caches that accelerate workloads:

| Cache | Location | Purpose |
|-------|----------|---------|
| **Result cache** | Cloud Services | Returns identical query results for 24h without compute. |
| **Local disk (warehouse) cache** | Compute node SSD | Caches micro-partition data for reuse. |
| **Metadata cache** | Cloud Services | Answers aggregate/metadata queries instantly. |

### Key Takeaways

- Snowflake uses a **multi-cluster, shared-data architecture** with three independent layers: **storage**, **compute (virtual warehouses)**, and **cloud services**.
- **Virtual warehouses** are isolated, elastically sized compute clusters billed per-second; scale **up** for speed, **out** (multi-cluster) for concurrency.
- The **cloud services layer** handles auth, optimization, metadata, and transactions—often answering metadata queries with no warehouse.
- Data lives in **immutable micro-partitions** (50–500 MB) with per-partition min/max metadata enabling **partition pruning**, the core of Snowflake performance.
- Immutability of micro-partitions underpins **Time Travel** and **zero-copy cloning**; three **caches** (result, local, metadata) further speed queries.
