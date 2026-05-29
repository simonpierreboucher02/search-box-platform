# PostgreSQL
## Database Creation and Management

In PostgreSQL, a database is a physical and logical container of tables, schemas, functions, and other database objects. Managing databases involves understanding database creation mechanics, templates, and physical storage organization.

### Logical Structure of a Database Cluster

A PostgreSQL server instance manages a single **Database Cluster** [1]. A cluster is not a group of physical servers; rather, it is a single directory structure on disk (the data directory) that contains one or more individual databases [1].

```
+-----------------------------------------------------------------+
|                       DATABASE CLUSTER                          |
|  (Single PostgreSQL instance / $PGDATA directory)               |
+-----------------------------------------------------------------+
|  +---------------------+  +-----------------+  +-------------+  |
|  |  Template Databases |  | Global Catalog  |  | Tablespaces |  |
|  |  (template0, 1)     |  | (pg_database)   |  | (pg_default)|  |
|  +---------------------+  +-----------------+  +-------------+  |
+-----------------------------------------------------------------+
|  +---------------------+  +-----------------+  +-------------+  |
|  |    User Database    |  |  User Database  |  |    User     |  |
|  |      (mydb01)       |  |    (mydb02)     |  | Tablespaces |  |
|  +---------------------+  +-----------------+  +-------------+  |
+-----------------------------------------------------------------+
```

#### Template Databases
When a new database cluster is initialized using `initdb`, three default databases are created [1]:
* **`template0`:** The pristine, initial state template database [1]. It should never be modified or accessed by users.
* **`template1`:** The default template database used when creating new databases [1]. Any custom schemas, extensions, or objects created in `template1` will be automatically cloned into any new database created by the user [1].
* **`postgres`:** A default user database meant for administrative use or basic connection testing [1].

### Creating and Dropping Databases

Database creation is executed via the `CREATE DATABASE` SQL command or the `createdb` shell utility.

```sql
-- Create a new database with custom options
CREATE DATABASE enterprise_db
    WITH OWNER = db_admin
    TEMPLATE = template1
    ENCODING = 'UTF8'
    LC_COLLATE = 'en_US.UTF-8'
    LC_CTYPE = 'en_US.UTF-8'
    TABLESPACE = fast_ssd_tbs
    ALLOW_CONNECTIONS = true
    CONNECTION LIMIT = -1;
```

#### Internals of `CREATE DATABASE`
When PostgreSQL executes `CREATE DATABASE`, it performs a physical directory copy [1]. It locks the template database (typically `template1`), copies its subdirectory under `$PGDATA/base/` to a new subdirectory named after the OID of the newly created database, and registers the database metadata in the global system catalog table `pg_database` [1]. Because this is a physical copy operation, any custom configurations, tables, or data present in `template1` are replicated instantly into the new database [1].

### Tablespaces and Physical File Layout

A **Tablespace** is a location on the filesystem where the actual data files representing database objects are stored. Tablespaces allow administrators to distribute database storage across different physical drives or storage tiers.

#### Default Tablespaces
Two tablespaces are created automatically during cluster initialization [1]:
* **`pg_default`:** Located under `$PGDATA/base/`, it stores all database objects where no explicit tablespace is specified [1].
* **`pg_global`:** Located under `$PGDATA/global/`, it stores cluster-wide system catalog tables [1].

#### User-Defined Tablespaces
To store highly active indexes on fast NVMe drives and historical partition data on cheaper HDD storage, custom tablespaces can be defined:
```sql
-- Create a physical directory on the OS
-- Shell: mkdir -p /mnt/nvme1/pg_tbs && chown postgres:postgres /mnt/nvme1/pg_tbs

-- Define the tablespace in PostgreSQL
CREATE TABLESPACE fast_ssd_tbs LOCATION '/mnt/nvme1/pg_tbs';

-- Assign a table to the tablespace
CREATE TABLE active_transactions (
    id serial PRIMARY KEY,
    amount numeric
) TABLESPACE fast_ssd_tbs;
```

When a user-defined tablespace is created, PostgreSQL creates a symbolic link inside the `$PGDATA/pg_tblspc/` directory [1]. The link name is the OID of the tablespace, and it points to the external directory path [1]. Inside that external directory, PostgreSQL organizes files into subdirectories named after the database OIDs, maintaining isolation between databases sharing the same tablespace [1].

---

### References

* [1] [Understanding the PostgreSQL Architecture - Severalnines](https://severalnines.com/blog/understanding-postgresql-architecture/)
