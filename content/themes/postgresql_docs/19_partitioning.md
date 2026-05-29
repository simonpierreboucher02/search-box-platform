# PostgreSQL
## Partitioning

Table partitioning is the process of splitting what is logically one large table into smaller physical pieces, called **partitions** [1]. Partitioning dramatically improves query performance, simplifies bulk data loading and archiving, and reduces index maintenance overhead for extremely large tables [1].

### Declarative Partitioning Methods

PostgreSQL supports three built-in methods of declarative partitioning [1]:

* **Range Partitioning:** The table is partitioned into ranges defined by a key column (e.g., partitioning by date ranges or auto-incrementing ID ranges) [1].
* **List Partitioning:** The table is partitioned by explicitly listing which key values appear in each partition (e.g., partitioning by `region_id` or `country_code`) [1].
* **Hash Partitioning:** The table is partitioned by specifying a modulus and a remainder for each partition [1]. PostgreSQL computes a hash of the partition key and routes the row to the corresponding partition [1]. This ensures an even distribution of data across a fixed number of partitions [1].

### Implementing Declarative Partitioning

To implement range partitioning on a sales table:

```sql
-- Step 1: Create the parent partitioned table
CREATE TABLE sales (
    id serial,
    customer_id int not null,
    order_date date not null,
    amount numeric not null
) PARTITION BY RANGE (order_date);

-- Step 2: Create physical partitions
CREATE TABLE sales_y2025m01 PARTITION OF sales
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

CREATE TABLE sales_y2025m02 PARTITION OF sales
    FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');

-- Step 3: Create indexes on the parent table
-- This automatically creates matching indexes on all existing and future partitions
CREATE INDEX ON sales (order_date);
```

### Partition Pruning

The primary performance benefit of partitioning is **Partition Pruning** [1]. When a query contains a filter on the partition key (e.g., `WHERE order_date >= '2025-01-15' AND order_date < '2025-01-20'`), the query planner analyzes the partition bounds and completely excludes (prunes) irrelevant partitions from the execution plan [1].

This means the database only scans the specific 8KB pages of the matching partition (`sales_y2025m01`), bypassing millions of rows in other partitions [1]. This substitute for the upper levels of B-Tree indexes makes it highly likely that the active indexes fit entirely in RAM [1].

### Partition Maintenance

Partitioning simplifies data lifecycle management [1]. Instead of running a slow, resource-intensive `DELETE` query that generates massive WAL overhead and table bloat, old data can be archived or dropped instantaneously [1]:

```sql
-- Detach the partition from the parent table (makes it a standalone table)
ALTER TABLE sales DETACH PARTITION sales_y2025m01 CONCURRENTLY;

-- Drop the partition table entirely (instantaneous, reclaims disk space)
DROP TABLE sales_y2025m01;
```

### Best Practices for Declarative Partitioning

* **Sizing:** A general rule of thumb is that partitioning is beneficial only when the size of the table exceeds the physical memory (RAM) of the database server [1].
* **Partition Count:** Avoid creating too many partitions (e.g., thousands). A massive number of partitions increases query planning time and catalog lookup overhead. Aim for a few dozen to a few hundred partitions.
* **Primary Keys:** Any primary key or unique constraint on a partitioned table **must include the partition key** column. This is because PostgreSQL enforces uniqueness within each partition individually, and cannot verify uniqueness across different physical tables without including the partition key.

---

### References

* [1] [PostgreSQL: Documentation: Table Partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html)
