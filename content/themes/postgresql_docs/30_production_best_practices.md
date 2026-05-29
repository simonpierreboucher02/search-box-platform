# PostgreSQL
## Production Best Practices

Deploying and maintaining PostgreSQL in mission-critical production environments requires establishing rigorous operational standards [1] [2]. This document compiles a comprehensive checklist of best practices across configuration, maintenance, security, and schema design.

### Configuration Checklist

Never run a production database on default configurations [1]. Apply these fundamental adjustments:

| Parameter | Recommended Setting | Operational Impact |
| :--- | :--- | :--- |
| `shared_buffers` | 25% of System RAM | Allocates adequate memory for the database page cache [1]. |
| `work_mem` | 32MB to 64MB | Prevents out-of-memory errors while ensuring efficient sorts [1]. |
| `maintenance_work_mem`| 10% of RAM (up to 2GB) | Accelerates index creation and autovacuum operations [1]. |
| `max_connections` | 100 to 200 | Keeps process scheduling overhead in the OS kernel low. |
| `password_encryption` | `scram-sha-256` | Enforces the most secure password hashing standard [2]. |
| `checkpoint_completion_target` | `0.9` | Spreads checkpoint writes smoothly over time, avoiding I/O spikes [1]. |

### Maintenance and Vacuum Strategy

To prevent table bloat and ensure statistics remain accurate, autovacuum must be tuned aggressively for active production databases [1]:

```ini
# Enable the autovacuum daemon
autovacuum = on

# Increase the number of parallel workers (default 3)
autovacuum_max_workers = 5

# Reduce the cost delay to make vacuum run faster (default 2ms in v12+)
autovacuum_vacuum_cost_delay = 2ms

# Increase the cost limit to allow workers to do more work before sleeping
autovacuum_vacuum_cost_limit = 2000
```

#### Vacuum Best Practices:
* **Never Disable Autovacuum:** Disabling autovacuum leads to catastrophic table bloat, index degradation, and transaction ID wrap-around shutdown [1].
* **Monitor Bloat:** Use extensions like `pgstattuple` or monitoring queries to track table and index bloat. Schedule offline `VACUUM FULL` or online rebuilding (using tools like `pg_repack`) for highly bloated tables.

### Security Hardening Checklist

Ensure the database cluster is fully secured against unauthorized access [2]:

* **Disable Public Schema Write:** Revoke default write permissions on the `public` schema:
  ```sql
  REVOKE CREATE ON SCHEMA public FROM PUBLIC;
  ```
* **Enforce SSL/TLS:** Require SSL for all remote TCP connections in `pg_hba.conf` [2].
* **Use SCRAM-SHA-256:** Migrate all database users to SCRAM-SHA-256 passwords [2].
* **Implement Connection Limits:** Set strict connection limits on application roles to prevent a single compromised service from exhausting all available connection slots.

### Schema Design Guidelines

* **Always Use Primary Keys:** Every table in a production database must have a primary key, preferably using a surrogate key (`bigint` or `uuid`).
* **Index Foreign Keys:** PostgreSQL does not automatically index foreign key columns. Always create explicit indexes on foreign key columns to prevent slow sequential scans during join queries and delete cascades.
* **Avoid `SELECT *`:** Always specify explicit column names in application queries to minimize network payload and enable index-only scans.

---

### References

* [1] [A Production-Ready PostgreSQL Configuration Checklist - Severalnines](https://severalnines.com/blog/postgresql-production-ready-configuration-checklist/)
* [2] [Comprehensive PostgreSQL Security Checklist & Tips - EnterpriseDB](https://www.enterprisedb.com/blog/how-to-secure-postgresql-security-hardening-best-practices-checklist-tips-encryption-authentication-vulnerabilities)
