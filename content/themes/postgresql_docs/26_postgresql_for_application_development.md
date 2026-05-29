# PostgreSQL
## PostgreSQL for Application Development

Developing high-performance, resilient applications on top of PostgreSQL requires understanding transaction boundaries, utilizing connection pooling, and managing schema migrations safely [1].

### Connection Lifecycle Management

Establishing a new database connection in PostgreSQL is computationally expensive [2]. It involves DNS resolution, TCP handshakes, SSL/TLS negotiation, and the operating system `fork()` call to spawn a new backend process [2].

#### Application Best Practices:
* **Never Open/Close Connections per Request:** Always use a persistent connection pool (e.g., HikariCP, generic pools in Node.js/Python, or external PgBouncer) [2].
* **Keep Connections Short-Lived:** Release connections back to the pool as soon as the database operation is complete, ensuring they are not held open while the application performs external API calls or heavy CPU processing [2].
* **Size the Pool Correctly:** A common mistake is allocating too many connections to the pool. A small, highly active pool (e.g., 10–20 connections per application instance) is usually sufficient and prevents connection exhaustion on the database server [2].

### Handling Schema Migrations Safely

Modifying database schemas in a production environment with zero downtime requires extreme care, as many `ALTER TABLE` commands acquire exclusive locks that block application reads and writes [3].

#### Safe Migration Strategies:
* **Adding Columns with Defaults:** In modern PostgreSQL versions (11+), adding a column with a default value is an instantaneous operation that does not rewrite the table or lock it for extended periods [3].
* **Creating Indexes:** Never run a standard `CREATE INDEX` on a live production table, as it locks the table against writes. Always use the `CONCURRENTLY` option [3]:
  ```sql
  CREATE INDEX CONCURRENTLY idx_users_created_at ON users (created_at);
  ```
* **Adding Foreign Keys Safely:** Adding a foreign key constraint normally locks the table while validating existing rows. To do this safely:
  1. Add the constraint as `NOT VALID` (acquires a brief lock, does not validate existing rows):
     ```sql
     ALTER TABLE orders ADD CONSTRAINT fk_orders_customer 
         FOREIGN KEY (customer_id) REFERENCES customers(id) NOT VALID;
     ```
  2. Validate the constraint concurrently (does not block concurrent reads or writes):
     ```sql
     ALTER TABLE orders VALIDATE CONSTRAINT fk_orders_customer;
     ```

### Managing Long-Running Transactions

Applications must avoid leaving transactions open (in an `idle in transaction` state) [1]. An open transaction prevents `VACUUM` from reclaiming dead tuples generated after the transaction's snapshot was taken, leading to severe table bloat and performance degradation across the entire database [1].

To mitigate this, configure timeouts in `postgresql.conf` or per session:
```ini
# Automatically terminate any transaction that remains idle for more than 1 minute
idle_in_transaction_session_timeout = 60000

# Automatically terminate any query that takes longer than 30 seconds
statement_timeout = 30000
```

---

### References

* [1] [PostgreSQL for Application Developers - Neon](https://neon.com/postgresql/guides)
* [2] [Connection Pooling Patterns: Optimizing Database Connections - Medium](https://medium.com/@artemkhrenov/connection-pooling-patterns-optimizing-database-connections-for-scalable-applications-159e78281389)
* [3] [Safe Schema Migrations in PostgreSQL - Crunchy Data](https://www.crunchydata.com/blog/safe-schema-migrations-in-postgresql)
