# PostgreSQL
## Security and Access Control

Securing a production PostgreSQL database requires a defense-in-depth approach [1]. This includes securing network connections, managing user roles with the principle of least privilege, and implementing Row-Level Security (RLS) [1] [2].

### Network Security and `pg_hba.conf`

The **`pg_hba.conf`** (Host-Based Authentication) file controls client connection access [1] [3]. It acts as a firewall, specifying which users can connect to which databases from which IP addresses, using which authentication methods [1] [3].

```text
# TYPE  DATABASE        USER            ADDRESS                 METHOD
# Allow local Unix socket connections via peer authentication
local   all             all                                     peer

# Allow local TCP loopback connections using SCRAM-SHA-256
host    all             all             127.0.0.1/32            scram-sha-256

# Allow remote connections from a specific subnet, forcing SSL and SCRAM-SHA-256
hostssl all             app_user        10.0.1.0/24             scram-sha-256
```

#### Authentication Methods:
* **`peer`:** Uses the client's operating system user name to authenticate [3]. Only available for local Unix socket connections.
* **`scram-sha-256`:** The most secure password-based authentication method [3]. It uses a cryptographic challenge-response mechanism, ensuring that passwords are never transmitted over the network or stored in plain text.
* **`md5`:** An older password hashing method that is vulnerable to dictionary attacks and is deprecated in modern PostgreSQL versions [3].

### Role and Privilege Management

PostgreSQL uses **Roles** to manage database access permissions. A role can represent an individual user, a group of users, or a set of privileges.

```sql
-- Create a group role (cannot log in)
CREATE ROLE read_only_group;

-- Grant select permissions on all tables in public schema to the group
GRANT SELECT ON ALL TABLES IN SCHEMA public TO read_only_group;

-- Create an individual user role (can log in)
CREATE ROLE app_reader WITH LOGIN PASSWORD 'secure_scram_password';

-- Assign the user to the group (inherits all privileges)
GRANT read_only_group TO app_reader;
```

#### Default Privileges
To ensure that newly created tables automatically inherit correct permissions, configure default privileges:
```sql
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO read_only_group;
```

### Row-Level Security (RLS)

**Row-Level Security (RLS)** allows administrators to define security policies on tables [1] [2]. These policies restrict which rows are returned by queries or modified by DML statements, based on the executing user's identity or session context [1] [2].

```sql
-- Enable Row-Level Security on a table
ALTER TABLE customer_accounts ENABLE ROW LEVEL SECURITY;

-- Create an RLS policy restricting access to the user's own account
CREATE POLICY account_isolation_policy ON customer_accounts
    FOR ALL
    TO app_user
    USING (owner_username = current_user);
```
When `app_user` executes `SELECT * FROM customer_accounts`, PostgreSQL automatically injects the policy's `USING` clause into the query plan:
$$\text{Query} \to \text{SELECT * FROM customer_accounts WHERE owner\_username = current\_user}$$
This ensures that users can never access rows belonging to other customers, even if they write a query without a `WHERE` clause [1] [2].

### Connection Encryption (SSL/TLS)

For remote production connections, forcing SSL/TLS encryption is critical to prevent eavesdropping and man-in-the-middle attacks [1].

In `postgresql.conf`:
```ini
ssl = on
ssl_cert_file = '/etc/postgresql/certs/server.crt'
ssl_key_file = '/etc/postgresql/certs/server.key'
```

---

### References

* [1] [PostgreSQL Security: A Comprehensive Guide to Securing Your Database - Percona](https://www.percona.com/blog/postgresql-database-security-what-you-need-to-know/)
* [2] [Row-Level Security (RLS) in PostgreSQL - Neon](https://neon.com/postgresql/security/row-level-security)
* [3] [PostgreSQL: Documentation: The pg_hba.conf File](https://www.postgresql.org/docs/current/auth-pg-hba-conf.html)
