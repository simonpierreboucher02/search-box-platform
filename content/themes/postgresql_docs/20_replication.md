# PostgreSQL
## Replication

Replication is the process of copying data from one PostgreSQL database server (the **primary**) to one or more secondary servers (the **standbys** or **replicas**) [1]. Replication is used to scale read workloads, provide high availability, and facilitate disaster recovery [1].

### Physical vs. Logical Replication

PostgreSQL supports two distinct replication architectures [1] [2]:

| Metric | Physical Replication | Logical Replication |
| :--- | :--- | :--- |
| **Mechanism** | Copies raw, byte-by-byte physical disk blocks [1] [2] | Streams logical data changes based on replication identity [1] [2] |
| **Granularity** | Entire cluster (all databases, tables, schemas) [1] [2] | Granular (selective databases, tables, or columns) [1] [2] |
| **Standby State** | Read-Only (Hot Standby) [1] [2] | Read-Write (active database) [1] [2] |
| **PostgreSQL Versions** | Must be identical major versions [1] [2] | Can replicate across different major versions [1] [2] |
| **Operating Systems** | Must be identical OS and architecture [1] [2] | Can replicate across different platforms (e.g., Linux to Windows) [1] [2] |
| **Temporary Tables** | Supported on standby | Supported locally |

### Physical Streaming Replication

Physical replication is built on top of the **Write-Ahead Log (WAL)** [1]. The primary server streams its WAL records continuously over a TCP/IP connection to the standby server [1]. The standby's **WAL Receiver** process receives the stream and applies the physical changes directly to its own data pages, ensuring a byte-for-byte identical copy [1].

```
      PRIMARY SERVER                         STANDBY SERVER
+-----------------------+              +-----------------------+
|  Backend Writes WAL   |              |      WAL Receiver     |
+-----------------------+              +-----------------------+
            |                                      |
            v                                      v
+-----------------------+   TCP Stream   +-----------------------+
|      WAL Sender       | -------------> |     Startup Process   |
|   (Streams bytes)     |              | (Applies block changes)|
+-----------------------+              +-----------------------+
```

#### Replication Modes:
* **Asynchronous Replication (Default):** The primary commits transactions as soon as the WAL record is written to its local disk. It does not wait for the standby to receive or apply the WAL. This provides maximum write performance but introduces a risk of minor data loss (replication lag) during a failover.
* **Synchronous Replication:** The primary blocks the committing transaction until at least one standby acknowledges that it has received the WAL record and written it to its own disk. This ensures zero data loss, at the cost of increased transaction write latency.

### Logical Replication

Logical replication utilizes a **Publish and Subscribe** model [1] [2]. It is built on top of **Logical Decoding**, which decodes raw physical WAL records into logical SQL-like insert, update, and delete events [1] [2].

```sql
-- ON THE PUBLISHER (Primary)
-- Step 1: Create a publication for specific tables
CREATE PUBLICATION sales_pub FOR TABLE sales, customers;

-- ON THE SUBSCRIBER (Replica)
-- Step 2: Create a subscription to pull data from the publisher
CREATE SUBSCRIPTION sales_sub 
    CONNECTION 'host=publisher_ip dbname=enterprise_db user=rep_user password=secret' 
    PUBLICATION sales_pub;
```

#### Key Logical Replication Use Cases:
* Consolidating multiple regional databases into a single data warehouse for analytical processing [2].
* Replicating data across different major PostgreSQL versions to perform zero-downtime upgrades [2].
* Firing custom triggers on the subscriber database as replicated changes arrive [2].

### Replication Slots

In physical and logical replication, if a standby server goes offline for maintenance, the primary server must retain all WAL segments generated during that downtime [1]. If the primary deletes those WAL segments before the standby reconnects, the standby will fall out of sync and must be rebuilt from a fresh base backup [1].

To solve this, PostgreSQL uses **Replication Slots** [1]. A replication slot is a register on the primary that tracks the exact Log Sequence Number (LSN) last acknowledged by the standby [1]. The primary guarantees that it will **never delete any WAL segments** that have not yet been consumed and acknowledged by the registered replication slot [1].

* **Operational Warning:** While replication slots prevent standbys from falling out of sync, an offline standby with an active replication slot will cause the primary's disk space to fill up rapidly as it accumulates unconsumed WAL files, potentially crashing the primary database.

---

### References

* [1] [Streaming Replication Internals for High Availability in PostgreSQL - Hexacluster](https://hexacluster.ai/blog/streaming-replication-internals-for-high-availability-in-postgresql)
* [2] [PostgreSQL: Documentation: Logical Replication](https://www.postgresql.org/docs/current/logical-replication.html)
