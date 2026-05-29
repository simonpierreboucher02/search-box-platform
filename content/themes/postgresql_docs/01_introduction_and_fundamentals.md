# PostgreSQL
## Introduction and Fundamentals

PostgreSQL is an advanced, enterprise-class, open-source object-relational database management system (ORDBMS) [1]. Originally developed at the University of California, Berkeley, under the direction of Professor Michael Stonebraker in 1986, it was designed to address the limitations of contemporary relational systems by introducing support for complex data types, extensibility, and rule-based active database features [2]. Over four decades of active development have transformed PostgreSQL into one of the most stable, reliable, and feature-rich database engines in existence.

### Historical Context and Evolution

The lineage of PostgreSQL traces back to the INGRES project (Interactive Graphics and Retrieval System) developed between 1973 and 1985 [2]. Seeking to build a successor that incorporated object-oriented concepts, Stonebraker initiated the POSTGRES (Post-Ingres) project in 1986 [2]. The primary goals of POSTGRES were to provide native support for complex objects, enable user-defined types and functions, and implement a revolutionary rules system for active database behaviors.

In 1994, Andrew Yu and Jolly Chen integrated an SQL interpreter into POSTGRES, replacing the original PostQUEL query language [2]. This modified version was released to the web as "Postgres95" to establish its open-source path. By 1996, the project was renamed "PostgreSQL" to emphasize its SQL compliance, and the version numbering was set to start at 6.0 to align with the historical Berkeley releases [2]. Today, PostgreSQL is maintained by a global, independent developer community—the PostgreSQL Global Development Group—free from single-corporate control.

### Object-Relational Database Management Concepts

Unlike pure relational databases (RDBMS), PostgreSQL is an object-relational database management system (ORDBMS). This architectural paradigm bridges the gap between relational tables and object-oriented programming concepts. Key object-relational capabilities in PostgreSQL include:

* **User-Defined Types (UDTs):** Users can define custom data types, complete with their own internal storage representations, comparison operators, and support functions.
* **Table Inheritance:** Tables can inherit columns and constraints from parent tables, mirroring class inheritance in object-oriented programming.
* **User-Defined Functions (UDFs):** Code can be executed directly inside the database engine, written in SQL, PL/pgSQL, C, or trusted procedural languages like PL/Python, PL/Perl, and PL/Tcl.
* **Operator Overloading:** Custom operators can be created and bound to user-defined functions, allowing natural query syntax for complex types.

### Key Features and Capabilities

PostgreSQL is renowned for its strict adherence to standards, data integrity, and high extensibility. The system provides robust support for modern database workloads across transactional, analytical, and hybrid architectures.

| Feature Category | Description | Core Capabilities |
| :--- | :--- | :--- |
| **SQL Compliance** | Strict adherence to ANSI SQL standards | Supports SQL:2023 features, complex joins, subqueries, window functions, common table expressions (CTEs), and lateral subqueries. |
| **Data Integrity** | Ensuring data correctness and durability | Full ACID compliance, primary/foreign keys, unique constraints, check constraints, exclusion constraints, and explicit row/table locking. |
| **Concurrency** | Handling multi-user access efficiently | Multi-Version Concurrency Control (MVCC) ensures readers do not block writers and writers do not block readers. |
| **Extensibility** | Dynamically extending database capabilities | Support for custom extensions (e.g., PostGIS, TimescaleDB, pgvector), foreign data wrappers (FDW), and custom index types. |

### PostgreSQL Standards Compliance

PostgreSQL is highly compliant with the SQL standards. It supports the vast majority of features required by the SQL:2016 and SQL:2023 standards, including advanced analytical functions, JSON processing, and system-period temporal tables. Its compliance rate is among the highest of any open-source or commercial database engine, making it a highly portable target for database migrations.

### Community and Licensing

PostgreSQL is released under the **PostgreSQL License**, which is a liberal open-source license similar to the BSD or MIT licenses. It permits the software to be used, modified, and distributed free of charge for any purpose, including commercial and closed-source applications. This license, combined with the independent, non-corporate governance model of the PostgreSQL Global Development Group, ensures that the project remains free from commercial lock-in or licensing changes.

---

### References

* [1] [PostgreSQL: About](https://www.postgresql.org/about/)
* [2] [PostgreSQL Documentation: A Brief History of PostgreSQL](https://www.postgresql.org/docs/current/history.html)
