# MongoDB
## Production Best Practices

### The Production Readiness Checklist

Deploying MongoDB in mission-critical production environments requires adhering to a strict, industry-proven readiness checklist. This checklist encompasses hardware provisioning, operating system configuration, schema design, security hardening, and high availability management.

### Hardware and OS Optimization

* **Memory Sizing**: Ensure that the database server has sufficient RAM to fit the entire **Working Set** (frequently accessed data and indexes) within memory, preventing slow disk reads.
* **Storage Sizing**: Always utilize high-performance Solid State Drives (SSDs) or NVMe storage. Standard hard disk drives (HDDs) cannot handle the random I/O operations required by modern database engines.
* **XFS File System**: For Linux deployments, **always format the data volume using the XFS file system**. WiredTiger is highly optimized for XFS, and using older file systems like ext4 can lead to performance degradation and lock contention under heavy write workloads.
* **Disable Transparent Huge Pages (THP)**: Linux operating systems utilize THP to manage large memory blocks. However, THP can cause memory allocation delays and high CPU utilization for database workloads. THP must be disabled prior to starting MongoDB:

```bash
# Disable Transparent Huge Pages
sudo echo never > /sys/kernel/mm/transparent_hugepage/enabled
sudo echo never > /sys/kernel/mm/transparent_hugepage/defrag
```

### Schema and Indexing Best Practices

1. **Adhere to the ESR Rule**: Always design compound indexes following the **Equality, Sort, Range** rule to optimize query execution and avoid blocking sorts.
2. **Avoid Unbounded Arrays**: Designing schemas with unbounded arrays (arrays that grow indefinitely over time) is a severe anti-pattern. Unbounded arrays will eventually cause documents to exceed the 16 MiB size limit and degrade index update performance.
3. **Set JSON Schema Validation**: Protect data integrity by defining declarative validation rules at the collection level, preventing corrupted or malformed documents from being written to the database.

### Security and Durability Checklist

* **Enable Authorization**: Never run MongoDB without enabling Role-Based Access Control (RBAC).
* **Enforce TLS/SSL**: Encrypt all network traffic in transit using strong TLS configurations and trusted certificates.
* **Use `{ w: "majority" }` Write Concern**: For all critical business transactions, require majority write acknowledgment to guarantee data durability and prevent rollbacks during failovers.
* **Implement Client-Side Field-Level Encryption (CSFLE)**: For highly sensitive data (e.g., PII or financial details), encrypt fields on the application server prior to storage.

### References

[1] [MongoDB Production Notes](https://www.mongodb.com/docs/manual/administration/production-notes/) - Comprehensive operating system and hardware configuration notes.
