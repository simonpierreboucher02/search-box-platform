# PostgreSQL
## PostgreSQL in Cloud Environments

Deploying PostgreSQL in cloud environments requires choosing between self-hosting (on virtual machines), using Managed Database Services (PaaS), or deploying on Serverless Cloud Databases [1] [2].

### Managed Database Services (PaaS) vs. Self-Hosted

When deploying PostgreSQL in the cloud, organizations must weigh operational overhead against control and customization [1] [2].

| Feature | Self-Hosted (EC2/GCE) | Managed Services (AWS RDS / GCP Cloud SQL) |
| :--- | :--- | :--- |
| **OS Access** | Full root access; custom kernel tuning. | No OS access; restricted parameter changes [1]. |
| **Backups** | Must manage scripts, cron, and storage. | Automated daily backups and point-in-time recovery [1]. |
| **Scaling** | Manual disk expansion and instance resizing. | Single-click instance scaling and auto-expanding storage [1]. |
| **High Availability**| Must configure Patroni, etcd, and load balancers. | Multi-AZ replication and automated failover managed by cloud provider [1]. |
| **Extensions** | Can install any extension from source. | Restricted to a curated list of approved extensions [1]. |

### Cloud-Native PostgreSQL Architectures

Cloud-native database architectures decouple compute from storage to optimize scalability, cost, and durability [1].

#### 1. Amazon Aurora PostgreSQL
Aurora replaces the standard PostgreSQL storage layer with a specialized, log-structured, cloud-native storage service that replicates data 6-way across three Availability Zones [1].
* **No Storage Management:** Storage automatically scales up to 128TB without manual intervention.
* **Fast Failover:** Failover takes less than 30 seconds because standby nodes share the same underlying storage volume as the primary, eliminating replication lag.

#### 2. Serverless and Edge PostgreSQL (Neon, Supabase)
Modern cloud database providers like **Neon** and **Supabase** utilize serverless architectures [1] [2].
* **Compute Scaling to Zero:** Neon can automatically freeze (scale to zero) database compute instances when there are no active connections, saving significant cost [1]. When a new connection arrives, the compute instance resumes instantly [1].
* **Decoupled Storage:** Storage is separated into local SSD caches and remote object storage (e.g., S3), allowing instant database branching and cloning.

### Cloud Configuration Best Practices

When running PostgreSQL in a cloud environment:
* **Enable Storage Auto-Scaling:** To prevent outages caused by full disks, configure storage auto-scaling on managed instances [1].
* **Monitor Network Latency:** Place application servers and database instances in the same Availability Zone (AZ) to minimize network round-trip latency, which is often the primary bottleneck for transactional applications.
* **Utilize IAM Authentication:** Where supported, use cloud Identity and Access Management (IAM) roles instead of static passwords to authenticate database users, simplifying credential rotation and security compliance.

---

### References

* [1] [Top Managed PostgreSQL Cloud Providers Compared - QueryPlane](https://queryplane.com/docs/blog/top-managed-postgresql-cloud-providers)
* [2] [Top Managed PostgreSQL Services Compared - SeeNode](https://seenode.com/blog/top-managed-postgresql-services-compared)
