# RavenDB
## 9. Security, Backups & Monitoring

Running RavenDB safely in production means securing access, encrypting sensitive data, backing it up reliably, and watching its health. This chapter covers **authentication & authorization (X.509 certificates)**, **encryption (TLS + at-rest)**, **backups & restore**, and **monitoring (metrics, logs, alerts)**.

### Security Model: Certificates, Not Passwords

RavenDB's primary authentication mechanism is **mutual TLS with X.509 client certificates** — there are no usernames/passwords for API access. A secured server requires every client (including Studio in your browser) to present a trusted client certificate. Authorization is determined by the certificate's **security clearance** and per-database permissions.

| Clearance               | Scope                                                          |
|-------------------------|---------------------------------------------------------------|
| **Cluster Admin**       | Full control of the cluster and all databases.                |
| **Operator**            | Server-level operations, all databases, but not cluster topology changes. |
| **User**                | Access limited to **explicitly granted databases**, each as **Read/Write** or **Read-Only**. |

```csharp
// Issue a new client certificate with scoped permissions
store.Maintenance.Server.Send(new CreateClientCertificateOperation(
    name: "app-readonly",
    permissions: new Dictionary<string, DatabaseAccess>
    {
        { "Northwind", DatabaseAccess.Read }
    },
    clearance: SecurityClearance.ValidUser));
```

The client supplies its certificate when constructing the store:

```csharp
var store = new DocumentStore
{
    Urls = new[] { "https://a.example.ravendb.community" },
    Database = "Northwind",
    Certificate = new X509Certificate2("app-readonly.pfx", "password")
}.Initialize();
```

### Encryption

Two independent layers:

- **In transit (TLS 1.2/1.3).** A secured server runs **HTTPS** only; all client and inter-node traffic is encrypted. Established automatically by the Setup Wizard (chapter 3).
- **At rest (Enterprise).** Optionally enable **database-level encryption** using **XChaCha20-Poly1305** authenticated encryption. The entire database (documents, indexes, journals, even in memory pages) is encrypted with a per-database key you must store safely.

```csharp
// Create an encrypted database (key must be supplied/stored securely)
var key = "base64-encoded-256-bit-key";
store.Maintenance.Server.Send(new PutSecretKeyOperation("SecureDb", key));

var record = new DatabaseRecord("SecureDb") { Encrypted = true };
store.Maintenance.Server.Send(new CreateDatabaseOperation(record));
```

Encryption at rest requires a **secured (HTTPS) server** — you cannot encrypt a database on an unsecured node.

### Other Security Hardening

- Bind to specific interfaces; never expose **8080** unsecured to the internet.
- Restrict `Security.UnsecuredAccessAllowed` to `None` in production.
- Use the **audit log** (`Security.AuditLog.FolderPath`) to record connections and admin actions.
- Rotate client certificates periodically; revoke compromised ones by removing them from the cluster.

### Backups

RavenDB supports automatic, scheduled backups configured as **Ongoing Tasks**, in two flavors:

| Type                | Contents                                                          | Use                          |
|---------------------|------------------------------------------------------------------|------------------------------|
| **Backup (full/incremental)** | Documents + all data, indexes definitions, ongoing tasks, identities. | Standard, restorable backup. |
| **Snapshot**        | A binary snapshot of the on-disk data (including built indexes). | Fastest restore, larger size.|

Backups can run **full** on a schedule (e.g. daily) and **incremental** more frequently (e.g. hourly), and write to **local disk, Amazon S3, Azure Blob, Google Cloud Storage, FTP/SFTP, or Glacier**.

```csharp
var config = new PeriodicBackupConfiguration
{
    Name = "DailyToS3",
    BackupType = BackupType.Backup,
    FullBackupFrequency = "0 2 * * *",      // cron: daily at 02:00
    IncrementalBackupFrequency = "0 * * * *", // cron: hourly
    S3Settings = new S3Settings
    {
        BucketName = "myapp-backups",
        AwsRegionName = "us-east-1",
        AwsAccessKey = "***",
        AwsSecretKey = "***"
    }
};
store.Maintenance.Send(new UpdatePeriodicBackupOperation(config));
```

You can also encrypt backups themselves with a backup encryption key, independent of database encryption.

### Restore

Restore creates a **new database** from a backup folder/file. From Studio (**Databases > New database from backup**) or via operation:

```csharp
store.Maintenance.Server.Send(new RestoreBackupOperation(new RestoreBackupConfiguration
{
    DatabaseName = "Northwind-Restored",
    BackupLocation = "/backups/Northwind/2026-05-29",
    // or RestoreFromS3 / RestoreFromAzure configurations
}));
```

**Always test restores regularly** — a backup you have never restored is not a backup you can trust.

### Monitoring

RavenDB exposes rich operational telemetry:

| Surface              | What It Provides                                                   |
|----------------------|-------------------------------------------------------------------|
| **Studio dashboards**| Live CPU, memory, I/O, requests/sec, indexing rate, storage report.|
| **Prometheus / OpenMetrics** | `/admin/monitoring/v1/...` and metrics endpoints for scraping. |
| **SNMP**             | Built-in SNMP agent exposing OIDs for traditional NMS tools.       |
| **Admin Logs / Logs**| Structured logs to disk; live tail in Studio.                     |
| **Alerts / Notifications** | Surfaced in Studio for index errors, low disk, certificate expiry, etc. |

Enable SNMP and Prometheus in `settings.json`:

```json
{
    "Monitoring.Snmp.Enabled": true,
    "Monitoring.Snmp.Port": 161,
    "Logs.Mode": "Information",
    "Logs.Path": "Logs"
}
```

Pull current server stats from the client:

```csharp
var stats = store.Maintenance.Send(new GetStatisticsOperation());
Console.WriteLine($"Docs: {stats.CountOfDocuments}, Indexes: {stats.CountOfIndexes}, Stale: {stats.StaleIndexes.Length}");

var dbStats = store.Maintenance.ForDatabase("Northwind")
                   .Send(new GetDetailedStatisticsOperation());
```

### Key Things to Watch

- **Stale indexes** count climbing (indexing falling behind writes).
- **Index errors** (a map function failing).
- **Disk space** on the data and journals volumes.
- **Replication lag** between database group members.
- **Certificate expiry** (Let's Encrypt auto-renews; own certs need a process).
- **I/O latency** — Voron's durability depends on healthy `fsync` performance.

### Key Takeaways

- Authentication is via **mutual TLS X.509 certificates** with clearances (**Cluster Admin / Operator / User**) and per-database **Read/Read-Write** access.
- Encrypt **in transit (HTTPS/TLS)** always and **at rest (XChaCha20-Poly1305, Enterprise)** for sensitive data on secured servers.
- Configure **scheduled full + incremental backups** (or snapshots) to **local/S3/Azure/GCP**, encrypt them, and **test restores**.
- Monitor via **Studio dashboards, Prometheus/OpenMetrics, SNMP, and logs**; query stats with **`GetStatisticsOperation`**.
- Watch **stale indexes, index errors, disk, replication lag, and certificate expiry**.
