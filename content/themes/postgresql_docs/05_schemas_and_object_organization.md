# PostgreSQL
## Schemas and Object Organization

A PostgreSQL database contains one or more named **Schemas**. Schemas are logical namespaces that organize database objects (tables, views, indexes, data types, functions, and operators) within a database. Schemas prevent name collisions and facilitate granular security control.

### Logical Organization and Namespaces

A schema is analogous to a directory at the operating system level, except that schemas cannot be nested. A complete database object name is uniquely identified by its fully qualified name: `database.schema.object`.

```
+-----------------------------------------------------------------+
|                           DATABASE                              |
+-----------------------------------------------------------------+
|  +-----------------------------------------------------------+  |
|  |                        SCHEMA: public                     |  |
|  |  +--------------------+  +------------------+             |  |
|  |  |   Table: orders    |  |   Table: users   |             |  |
|  |  +--------------------+  +------------------+             |  |
|  +-----------------------------------------------------------+  |
|  +-----------------------------------------------------------+  |
|  |                        SCHEMA: sales                      |  |
|  |  +--------------------+  +------------------+             |  |
|  |  |   Table: orders    |  |  Function: calc  |             |  |
|  |  | (No name collision)|  +------------------+             |  |
|  |  +--------------------+                                   |  |
|  +-----------------------------------------------------------+  |
+-----------------------------------------------------------------+
```

#### The `public` Schema
Every newly created database contains a default schema named `public`. If no schema is specified when creating or querying an object, PostgreSQL defaults to the `public` schema. For security reasons, it is highly recommended to revoke the default write permissions on the `public` schema in production environments to prevent unprivileged users from creating objects there.

### Schema Creation and Modification

Creating a schema is executed via the `CREATE SCHEMA` command. It can optionally define authorization and create objects within a single statement.

```sql
-- Create a new schema owned by a specific role
CREATE SCHEMA sales AUTHORIZATION sales_manager;

-- Create a schema and define multiple objects within it atomically
CREATE SCHEMA marketing
    CREATE TABLE campaigns (
        id serial PRIMARY KEY,
        name text,
        budget numeric
    )
    CREATE VIEW active_campaigns AS
        SELECT * FROM campaigns WHERE budget > 10000;
```

### The Search Path

When an SQL query references an object by its unqualified name (e.g., `SELECT * FROM orders`), PostgreSQL uses the `search_path` configuration parameter to determine which schema to search [1].

The `search_path` is a comma-separated list of schema names [1]. PostgreSQL scans these schemas sequentially from left to right, using the first matching object it finds [1].

```sql
-- View the current search path
SHOW search_path;
-- Default output: "$user", public

-- Modify the search path for the current session
SET search_path TO sales, marketing, public;

-- Modify the search path permanently for a specific user
ALTER USER sales_rep SET search_path TO sales, public;
```
* **`"$user"`:** If a schema exists with the same name as the current session user, that schema is searched first [1].

### System Catalogs and Information Schema

PostgreSQL maintains metadata about all database objects in specialized system tables.

#### 1. System Catalogs (`pg_catalog`)
The system catalog schema `pg_catalog` contains internal tables and views that store structural metadata [1]. These tables are optimized for database performance but can be complex to query directly.
* `pg_class`: Tracks all tables, indexes, views, sequences, and composite types [1].
* `pg_namespace`: Stores all schemas defined in the database.
* `pg_attribute`: Stores metadata about columns (attributes) of tables tracked in `pg_class`.

#### 2. Information Schema (`information_schema`)
The `information_schema` is an ANSI SQL-standard compliant set of views. It provides a highly portable, user-friendly interface to query metadata. While slower than querying `pg_catalog` directly, queries written against `information_schema` will run unmodified on other SQL-compliant databases like SQL Server or MySQL.

```sql
-- Query table metadata using information_schema
SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
ORDER BY table_schema, table_name;
```

---

### References

* [1] [PostgreSQL Architecture - Bright DBA](https://www.br8dba.com/postgresql-architecture/)
