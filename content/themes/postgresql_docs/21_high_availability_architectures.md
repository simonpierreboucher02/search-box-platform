# PostgreSQL
## High Availability Architectures

While PostgreSQL includes robust native physical streaming replication, it does not provide built-in automatic failover, health checking, or connection routing [1]. Building a highly available (HA) PostgreSQL cluster requires integrating external orchestration layers and consensus protocols [1].

### The Split-Brain Problem and Consensus

The primary challenge in database HA is **Split-Brain** [2]. This occurs when a network partition isolates the primary node from the standby nodes [2]. If the standbys mistakenly assume the primary is dead and promote one of themselves to primary, the application may write to both nodes simultaneously, resulting in catastrophic data divergence and corruption [2].

To prevent split-brain, production HA architectures utilize a **Distributed Consensus Store (DCS)** like **etcd**, Consul, or ZooKeeper [1] [2]. These stores use consensus algorithms (such as Raft or Paxos) to guarantee that only a single primary node can hold the cluster's leader lock at any given time [1] [2].

### Patroni: The Standard HA Template

**Patroni** is an open-source, template-driven orchestration tool written in Python that manages PostgreSQL HA clusters [1] [2]. It acts as a controller wrapper around the physical `postgres` process, communicating continuously with a DCS to monitor health and manage state [1] [2].

```
                +-------------------------+
                |     Client / Proxy      |
                +-------------------------+
                             |
                             v
                +-------------------------+
                |        HAProxy          |
                +-------------------------+
                 /                       \
                v                         v
       +-----------------+       +-----------------+
       |     Patroni     |       |     Patroni     |
       |  (Leader Lock)  |       |    (Follower)   |
       +-----------------+       +-----------------+
       |   PostgreSQL    |       |   PostgreSQL    |
       |    (Primary)    |       |    (Standby)    |
       +-----------------+       +-----------------+
                \                       /
                 v                     v
                +-------------------------+
                |   DCS (etcd / Consul)   |
                |  (Cluster State Store)  |
                +-------------------------+
```

#### How Patroni Manages Failover:
1. **Heartbeat:** The Patroni leader node continuously renews its lease (leader lock) in the DCS (e.g., every 10 seconds) [2].
2. **Failure:** If the primary node crashes or experiences a network partition, its Patroni agent fails to renew the lease [2].
3. **Promotion:** Once the lease expires, the standby Patroni agents detect the vacant leader lock [2]. The standby that is most up-to-date (based on LSN) acquires the lock and promotes its local PostgreSQL instance to primary [2].
4. **Reconfiguration:** The remaining standbys are automatically reconfigured to stream from the newly promoted primary [2].

### Load Balancing and Connection Routing

To ensure client applications connect to the correct primary node after a failover, a routing layer must be deployed in front of the cluster [1] [2].

* **HAProxy:** A TCP load balancer configured to query Patroni's REST API endpoints (e.g., port `8008`) [2]. Patroni returns HTTP status `200 OK` if the node is the primary, and `503 Service Unavailable` if it is a standby. HAProxy routes write traffic only to the node returning `200`.
* **PgBouncer:** A connection pooler that integrates with Patroni to pause, resume, and redirect client connections seamlessly during a failover, minimizing application-level errors.

---

### References

* [1] [How Patroni Brings High Availability to Postgres - pgEdge](https://www.pgedge.com/blog/how-patroni-brings-high-availability-to-postgres)
* [2] [How to Set Up PostgreSQL with Patroni for High Availability - OneUptime](https://oneuptime.com/blog/post/2026-01-21-postgresql-patroni-ha/view)
