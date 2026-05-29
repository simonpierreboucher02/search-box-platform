# Greenplum
## 2. MPP Architecture: Coordinator, Segments, and Interconnect

Greenplum's performance comes entirely from its architecture. Understanding how the **coordinator**, **segments**, and **interconnect** cooperate is essential before designing schemas, tuning queries, or operating a cluster. This chapter dissects each component and traces the life of a query through the system.

### Shared-Nothing MPP

In a **shared-nothing** architecture, every node owns a private subset of CPU, memory, and disk. Nodes never contend over a shared buffer pool or shared storage; the only thing they share is the network. This eliminates the central bottleneck found in shared-disk or shared-memory systems and lets the cluster scale **horizontally** by adding nodes. Greenplum is the canonical shared-nothing MPP database.

```text
                        +-------------------------------+
   psql / JDBC  ----->  |   COORDINATOR (master host)   |
                        |  - global system catalog       |
                        |  - query parser & rewriter     |
                        |  - GPORCA / Postgres planner   |
                        |  - dispatcher (QD)             |
                        |  - result gather               |
                        +---------------+----------------+
                                        |
              ==================  INTERCONNECT  ==================
              (UDPIFC over 10/25/100 GbE switching fabric)
              |              |              |              |
        +-----------+  +-----------+  +-----------+  +-----------+
        | Segment   |  | Segment   |  | Segment   |  | Segment   |
        | host A    |  | host A    |  | host B    |  | host B    |
        | primary0  |  | primary1  |  | primary2  |  | primary3  |
        | mirror2   |  | mirror3   |  | mirror0   |  | mirror1   |
        +-----------+  +-----------+  +-----------+  +-----------+
```

### The Coordinator (Master)

The **coordinator** is the single point of client contact. In Greenplum 7 the term *coordinator* replaces the older *master*, though many utilities and catalog names still use "master" (e.g. `MASTER_DATA_DIRECTORY`, `gpactivatestandby` for the standby master). The coordinator:

- Maintains the **global system catalog** — the authoritative metadata about databases, tables, distribution policies, users, and the cluster topology.
- **Authenticates** client connections and enforces access control.
- **Parses, rewrites, and optimizes** SQL into a distributed query plan.
- Acts as the **query dispatcher (QD)**, slicing the plan and sending plan fragments to segments.
- **Gathers** intermediate and final results and returns them to the client.

Crucially, the coordinator stores **no user table data** for distributed tables. It is metadata-and-coordination only, which keeps it from becoming a data bottleneck.

```sql
-- The coordinator's catalog knows every segment in the cluster
SELECT dbid, content, role, preferred_role, status, hostname, port
FROM gp_segment_configuration
ORDER BY content;
-- content = -1 is the coordinator/standby; content >= 0 are data segments
```

### Segments

A **segment** is an independent PostgreSQL instance ("**segment instance**") that stores a partition of every distributed table and executes query plan fragments against its local data. Each segment is identified by a **content id** (0, 1, 2, ...). Multiple segment instances typically run on each physical **segment host** — commonly one primary segment per CPU core group, sized to the host's memory and storage.

- **Primary segment:** the active copy that participates in queries.
- **Mirror segment:** a hot standby of a primary, kept in sync via WAL streaming; lives on a *different* host so a host failure cannot take down both.

When a query runs, each segment spawns **query executor (QE)** processes that work entirely on local rows, then exchange data with peers over the interconnect as the plan requires.

### The Interconnect

The **interconnect** is the inter-process communication layer between the coordinator and all segments and among segments. It rides on a standard **Ethernet switching fabric**; **10 GbE or faster (25/100 GbE)** is recommended for production. By default the interconnect uses **UDP with flow control (UDPIFC)** rather than TCP.

| Protocol | Behavior |
|----------|----------|
| **UDPIFC** (default) | Reliability equivalent to TCP, but higher performance and scalability; supports very large segment counts |
| **TCP** | Available, but imposes a practical limit of ~1000 segment instances |

The interconnect carries **motion** operators — the data movement primitives that make distributed joins and aggregations possible.

### Motion Operators: How Data Moves

Because rows live on different segments, the planner inserts **Motion** nodes to redistribute or broadcast tuples so that matching rows meet on the same segment.

| Motion type | Purpose |
|-------------|---------|
| **Redistribute Motion** | Re-hash rows on a new key so join keys align on the same segment |
| **Broadcast Motion** | Send every row of a small table to all segments |
| **Gather Motion** | Collect results from all segments up to the coordinator |

```sql
-- EXPLAIN reveals motion operators in the distributed plan
EXPLAIN
SELECT c.region, sum(s.amount)
FROM sales s JOIN customers c ON s.customer_id = c.customer_id
GROUP BY c.region;
-- Look for "Redistribute Motion" or "Broadcast Motion" and "Gather Motion"
```

If both tables are distributed on `customer_id`, the join is **co-located** (no motion) — the fastest case. Mismatched distribution keys force a redistribute or broadcast, which costs network bandwidth.

### Slices and Gangs

The planner splits a distributed plan into **slices** at each motion boundary. For each slice the dispatcher starts a **gang** — a set of QE processes (one per segment) that execute that slice in parallel. Pipelines of gangs stream tuples through motions until the final Gather Motion returns results to the client.

### Query Lifecycle (End to End)

1. Client sends SQL to the **coordinator**.
2. Parser and rewriter produce a query tree.
3. **GPORCA** (or the Postgres planner) builds a parallel plan with motion nodes.
4. The plan is sliced; the **dispatcher** launches gangs of QE processes on all segments.
5. Segments scan local data, exchange tuples via **interconnect motions**, and compute partial results.
6. A final **Gather Motion** returns the result set to the coordinator and then the client.

### Two Optimizers

Greenplum ships with **GPORCA**, a cost-based optimizer designed specifically for MPP and complex analytical queries (good at partition elimination, multi-table joins, and subqueries), and the **Postgres planner** as a fallback.

```sql
SHOW optimizer;                 -- on = GPORCA, off = Postgres planner
SET optimizer = on;             -- enable GPORCA for this session
EXPLAIN SELECT ...;             -- plan header shows which optimizer was used
```

### Key Takeaways

- Greenplum is **shared-nothing MPP**: a **coordinator** for planning/dispatch and many **segments** for parallel local execution.
- The **coordinator** holds the global catalog and stores no distributed user data; **segments** hold the data and do the work.
- **Primary** segments serve queries; **mirror** segments on other hosts provide fault tolerance via WAL streaming.
- The **interconnect** (default **UDPIFC** over 10 GbE+) carries **Motion** operators — Redistribute, Broadcast, and Gather — that move data between segments.
- **Co-located joins** (matching distribution keys) avoid motion and are fastest; **GPORCA** is the MPP-aware cost-based optimizer.
