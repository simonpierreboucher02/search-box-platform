# PostgreSQL
## Data Types

PostgreSQL features an exceptionally rich and extensible set of native data types [1]. This extensibility is a core architectural pillar, allowing developers to choose the exact data representations required for data integrity, storage efficiency, and performance [1].

### Numeric Types

PostgreSQL offers several numeric types to handle different precision, scale, and storage requirements [2].

| Type Name | Storage Size | Description | Range / Precision |
| :--- | :--- | :--- | :--- |
| `smallint` | 2 bytes | Small-range integer | -32,768 to +32,767 [2] |
| `integer` | 4 bytes | Standard integer | -2,147,483,648 to +2,147,483,647 [2] |
| `bigint` | 8 bytes | Large-range integer | -9,223,372,036,854,775,808 to +9,223,372,036,854,775,807 |
| `numeric` | Variable | User-specified precision, exact | Up to 131,072 digits before decimal; up to 16,383 digits after |
| `real` | 4 bytes | Single precision floating-point | 6 decimal digits precision |
| `double precision` | 8 bytes | Double precision floating-point | 15 decimal digits precision |

* **`numeric` vs Floating-Point:** Always use `numeric` (or its alias `decimal`) for monetary values or any calculations requiring absolute exactness. Floating-point types (`real` and `double precision`) are inexact and subject to rounding errors due to binary representation limits.

### Character and Text Types

PostgreSQL provides three primary character types:
* **`character varying(n)` (or `varchar(n)`):** Variable-length with a limit `n`. If the string exceeds `n`, an error is thrown.
* **`character(n)` (or `char(n)`):** Fixed-length, blank-padded to length `n`. It has significant storage overhead and is rarely recommended.
* **`text`:** Variable-length with no upper limit (except the hard 1GB limit for any single value).

Under the hood, `varchar` and `text` are stored identically [1] [2]. There is **no performance difference** between `varchar(n)` and `text` in PostgreSQL. Specifying a limit `n` is purely a logical constraint check, not a storage optimization.

### Date/Time Types

PostgreSQL supports a comprehensive suite of temporal types:
* **`timestamp`:** Date and time without timezone.
* **`timestamptz`:** Date and time *with* timezone. Under the hood, PostgreSQL stores `timestamptz` values in UTC [1] [2]. When queried, the value is automatically converted to the timezone of the current session [1] [2]. Always use `timestamptz` for application development to prevent timezone-related data corruption.
* **`date`:** Calendar date (year, month, day).
* **`time`:** Time of day.
* **`interval`:** Time spans (e.g., `1 day 3 hours`).

### Advanced and Specialized Types

PostgreSQL includes native support for complex, structured, and specialized data formats [1]:

* **Arrays:** Any base type can be declared as an array (e.g., `integer[]`, `text[][]`) [3]. PostgreSQL provides powerful array operators and functions for containment and intersection [3].
* **UUID:** 128-bit Universally Unique Identifiers. It consumes significantly less storage (16 bytes) and provides faster indexing compared to storing UUIDs as `text` or `varchar(36)`.
* **Network Addresses:** `inet` (IPv4 and IPv6 hosts/networks), `cidr` (network specifications), and `macaddr` (MAC addresses). These types validate input formats and support network containment operators (e.g., checking if an IP is within a subnet).
* **Range Types:** Store ranges of values (e.g., `daterange`, `numrange`, `tsrange`). They are highly effective for scheduling, reservation systems, and temporal data, supporting exclusion constraints to prevent overlapping intervals.

---

### References

* [1] [PostgreSQL Architecture - Bright DBA](https://www.br8dba.com/postgresql-architecture/)
* [2] [PostgreSQL® Data Types: SQL, JDBC, and Java - Instaclustr](https://www.instaclustr.com/blog/postgresql-data-types-mappings-to-sql-jdbc-and-java-data-types/)
* [3] [Working with PostgreSQL data types - PostgREST](https://docs.postgrest.org/en/v14/how-tos/working-with-postgresql-data-types.html)
