# PostgreSQL
## Statistics and Query Optimization

The query planner relies heavily on statistical information about tables, columns, and indexes to estimate query costs and select the most efficient execution plan [1] [2]. If statistics are missing, corrupted, or severely outdated, the planner will make incorrect assumptions, resulting in poor join strategies, slow sequential scans, or incorrect index selections [1] [2].

### The Role of `ANALYZE`

The `ANALYZE` command collects statistical data about the contents of tables and stores the results in the `pg_statistic` system catalog [1]. Because scanning entire multi-gigabyte tables is prohibitively expensive, `ANALYZE` takes a statistically representative **random sample** of the table's rows to compute these statistics [1].

```sql
-- Manually collect statistics for a specific table
ANALYZE VERBOSE orders;
```

To ensure statistics remain fresh, the **Autovacuum Daemon** automatically triggers an `ANALYZE` run when the number of inserted, updated, or deleted rows since the last analysis exceeds a configurable threshold:
$$\text{Threshold} = \text{autovacuum\_analyze\_threshold} + (\text{autovacuum\_analyze\_scale\_factor} \times \text{reltuples})$$

### Single-Column Statistics (`pg_stats`)

While the raw statistics are stored in `pg_statistic`, they are exposed in a human-readable format via the **`pg_stats`** system view [1]. Key metrics tracked per column include:

* **`null_frac`:** The fraction of column entries that are NULL [1].
* **`avg_width`:** The average physical width in bytes of the column's entries [1].
* **`n_distinct`:** The estimated number of distinct values [1]. A positive number indicates the absolute count of distinct values [1]. A negative number indicates a ratio (e.g., `-0.5` means distinct values equal 50% of total rows) [1].
* **`most_common_vals` (MCV):** An array of the most frequently occurring values in the column [1].
* **`most_common_freqs` (MCF):** An array of the frequencies of the most common values [1].
* **`histogram_bounds`:** A list of values that divide the column's values into equal-population groups, allowing the planner to estimate selectivity for range queries [1].
* **`correlation`:** The statistical correlation between the physical row ordering on disk and the logical value ordering of the column [1]. A correlation close to `1.0` or `-1.0` indicates that an Index Scan will be exceptionally fast because physical disk reads will be sequential [1].

### Extended (Multivariate) Statistics

By default, the query planner assumes that columns are completely independent of one another [1]. For example, if a table contains columns for `make` (e.g., "Toyota") and `model` (e.g., "Corolla"), the planner will multiply their individual selectivities:
$$\text{Selectivity}(\text{make} = \text{'Toyota'} \land \text{model} = \text{'Corolla'}) = \text{Selectivity}(\text{make}) \times \text{Selectivity}(\text{model})$$
Because these columns are highly correlated, this assumption leads to a severe underestimation of the row count, which can cause the planner to select an inefficient Nested Loop join instead of a Hash Join [1].

To solve this, PostgreSQL supports **Extended Statistics**, which track correlations across multiple columns [1].

```sql
-- Create an extended statistics object to track functional dependencies and MCVs
CREATE STATISTICS s_car_make_model (dependencies, mcv) 
ON make, model FROM cars;

-- Analyze the table to compute the extended statistics
ANALYZE cars;
```

* **`dependencies`:** Tracks functional dependencies (e.g., `model` uniquely determines `make`, with a coefficient of `1.0`) [1].
* **`mcv`:** Collects multi-column most common values and frequencies, allowing highly accurate selectivity estimates for combined equality conditions [1].

### Tuning the Statistics Target

For columns with highly irregular, skewed, or complex data distributions, the default sampling size of 100 entries might be insufficient. The statistics target can be raised globally or per column:

```sql
-- Raise the statistics target for a specific column to collect a larger sample
ALTER TABLE orders ALTER COLUMN total_amount SET STATISTICS 500;

-- Re-analyze to apply the change
ANALYZE orders;
```
Raising the statistics target increases the accuracy of the planner's estimates, particularly for complex range queries and skewed data, at the cost of slightly longer `ANALYZE` execution times and increased storage in `pg_statistic` [1].

---

### References

* [1] [PostgreSQL: Documentation: Statistics Used by the Planner](https://www.postgresql.org/docs/current/planner-stats.html)
* [2] [Hacking the Postgres Statistics Tables for Faster Queries - Crunchy Data](https://www.crunchydata.com/blog/hacking-the-postgres-statistics-tables-for-faster-queries)
