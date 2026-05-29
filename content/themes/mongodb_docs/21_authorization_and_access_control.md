# MongoDB
## Authorization and Access Control

### Role-Based Access Control (RBAC)

Once a user's identity is verified through authentication, MongoDB enforces authorization to control which databases, collections, and operations the user can access. This is achieved through **Role-Based Access Control (RBAC)** [1].

In an RBAC system, users are not granted permissions directly. Instead, permissions are grouped into logical **Roles**, and users are assigned one or more roles. This architecture simplifies security management, ensuring consistent permission enforcement across enterprise environments.

### Built-in Roles

MongoDB provides a comprehensive suite of built-in roles tailored for common administrative and application development tasks:

* **Database User Roles**:
  * **`read`**: Allows reading data and indexes on a specified database.
  * **`readWrite`**: Extends `read` to allow writing data and creating indexes.
* **Database Administration Roles**:
  * **`dbAdmin`**: Allows performing administrative tasks (such as schema validation, index creation, and stats collection) without granting read/write access to the actual data.
  * **`userAdmin`**: Allows creating and modifying users and custom roles within the specified database.
* **Cluster Administration Roles**:
  * **`clusterAdmin`**: Grants full administrative access to the entire cluster, including replication and sharding management.
* **All-Database Roles**:
  * **`readAnyDatabase`** / **`readWriteAnyDatabase`**: Grants read or read/write access to all databases on the instance (excluding local/config).
  * **`root`**: The ultimate administrative role, granting complete control over the entire MongoDB instance.

### Custom Roles and Privilege Anatomy

For applications requiring precise, granular permission structures that built-in roles cannot satisfy, administrators can define **Custom Roles**. A role's permissions are defined by an array of **Privileges**, where each privilege consists of a **Resource** and a list of allowed **Actions**:

```javascript
// Create a custom role for a reporting service that can only read specific collections
db.createRole({
   role: "reportingService",
   privileges: [
      {
         resource: { db: "sales", collection: "daily_summaries" },
         actions: [ "find" ]
      },
      {
         resource: { db: "sales", collection: "regions" },
         actions: [ "find" ]
      }
   ],
   roles: [] // Inherit permissions from other roles if needed
});
```

### Client-Side Field-Level Encryption (CSFLE)

While network encryption (TLS) and encryption-at-rest protect data in transit and on physical disk, they do not protect data from a compromised database administrator (DBA) or an attacker who gains root access to the database server. To solve this, MongoDB provides **Client-Side Field-Level Encryption (CSFLE)** [1].

With CSFLE, the client driver encrypts sensitive fields (such as social security numbers, credit card details, or medical records) **on the application server** prior to transmitting the BSON document over the network.

* **Complete Separation of Duties**: The database server only receives, stores, and indexes cryptographically opaque binary payloads. It never has access to the decryption keys.
* **Key Management Integration**: CSFLE integrates with industry-standard Key Management Services (KMS) such as AWS KMS, Azure Key Vault, Google Cloud KMS, or HashiCorp Vault to securely manage and rotate encryption keys.
* **Queryable Encryption**: Modern versions of MongoDB support querying encrypted fields directly using equality matches, allowing applications to perform lookups on encrypted data without decrypting the entire collection first.

### References

[1] [Role-Based Access Control](https://www.mongodb.com/docs/manual/core/authorization/) - MongoDB manual on user authorization and roles.
