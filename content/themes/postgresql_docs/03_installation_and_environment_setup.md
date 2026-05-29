# PostgreSQL
## Installation and Environment Setup

Deploying PostgreSQL in a production environment requires careful consideration of the installation source, operating system tuning, and initial cluster initialization. This document outlines the step-by-step setup process on a Linux-based enterprise environment.

### Installation Methods

PostgreSQL can be installed via pre-compiled binary packages or compiled directly from source. For production deployments, using the official PostgreSQL Global Development Group (PGDG) repositories is highly recommended to ensure timely security updates and bug fixes.

#### 1. Repository Setup and Package Installation (Debian/Ubuntu)
```bash
# Add the PostgreSQL official repository
sudo sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'

# Import the repository signing key
wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | sudo apt-key add -

# Install PostgreSQL
sudo apt-get update
sudo apt-get install -y postgresql-18 postgresql-contrib-18
```

#### 2. Source Compilation (For Custom Configurations)
Compiling from source allows for custom optimization flags, custom installation paths, and the integration of specific libraries.
```bash
./configure --prefix=/usr/local/pgsql --with-openssl --with-libxml --with-uuid=e2fs
make
sudo make install
```

### Cluster Initialization

A database cluster is a collection of databases managed by a single running server instance. The `initdb` utility is used to initialize the physical storage layout (the data directory) [1] [2].

```bash
# Initialize a new cluster with custom data directory and SCRAM-SHA-256 password encryption
usr/local/pgsql/bin/initdb -D /var/lib/postgresql/18/main \
    --auth-local=peer \
    --auth-host=scram-sha-256 \
    --encoding=UTF8 \
    --locale=en_US.UTF-8 \
    --data-checksums
```
* **`--data-checksums`:** Enables page-level checksums on data files. This is *critical* for production systems to detect silent data corruption caused by faulty disk controllers or physical drive degradation. It can only be enabled during initialization (or with offline tools like `pg_checksums`).

### Operating System Tuning

PostgreSQL relies heavily on the underlying operating system kernel for I/O scheduling, memory management, and process execution. Production systems require specific kernel parameter adjustments.

#### 1. Memory Management and Overcommit
PostgreSQL uses a multi-process architecture. To prevent the Linux Out-Of-Memory (OOM) killer from terminating the main `postmaster` process, kernel overcommit behavior must be tuned.
Edit `/etc/sysctl.conf`:
```ini
# Prevent aggressive memory overcommitting
vm.overcommit_memory = 2
vm.overcommit_ratio = 80
```

#### 2. Huge Pages
For database servers with large amounts of RAM (greater than 32GB), enabling Huge Pages reduces the overhead of page table management in the Linux kernel.
```ini
# Enable Huge Pages (calculate exact number based on shared_buffers size)
vm.nr_hugepages = 2050
```
In `postgresql.conf`:
```ini
huge_pages = try # or 'on' to force usage
```

#### 3. File Descriptors and Process Limits
Database servers maintain many open files and connections. Increase limits in `/etc/security/limits.d/99-postgres.conf`:
```text
postgres    soft    nofile    65536
postgres    hard    nofile    65536
postgres    soft    nproc     4096
postgres    hard    nproc     4096
```

### Initial Configuration Parameters

Before starting the cluster, adjust key configuration settings in `postgresql.conf`:
* `listen_addresses = '*'` - Listen on all network interfaces.
* `max_connections = 100` - Set the maximum number of concurrent client connections.
* `shared_buffers = 25% of system RAM` - Allocate memory for the database page cache.

---

### References

* [1] [PostgreSQL Architecture Overview - Bright DBA](https://www.br8dba.com/postgresql-architecture/)
* [2] [Understanding the PostgreSQL Architecture - Severalnines](https://severalnines.com/blog/understanding-postgresql-architecture/)
