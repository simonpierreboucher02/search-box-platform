# Milvus
## 6. Dependencies: etcd, Object Storage, and Message Queue

A distributed Milvus cluster relies on three external **stateful dependencies**. The stateless Milvus components delegate all durability to these systems, which is what makes nodes disposable and the cluster elastic.

### 1. etcd — Metadata Store

**etcd** is a distributed, strongly consistent key-value store used as Milvus's **meta store**. It holds:

- Collection and partition **schemas** (DDL).
- **Segment metadata** (which segments exist, where, and their state).
- **Channel assignments**, timestamps, and service discovery information.

etcd is on the **control path**, not the data path — it stores small metadata, not vectors. It is latency-sensitive, so give it fast disks (SSD) and an odd number of replicas (3 or 5) for quorum.

```yaml
# etcd configuration in milvus.yaml
etcd:
  endpoints:
    - etcd-0.etcd:2379
    - etcd-1.etcd:2379
    - etcd-2.etcd:2379
  rootPath: by-dev      # key prefix isolating this Milvus instance
  metaSubPath: meta
```

### 2. Object Storage — Data Persistence

Milvus persists **all bulk data** to S3-compatible **object storage**: vector data, scalar columns, index files, and binlogs. Supported backends include **MinIO** (self-hosted default), **AWS S3**, **Google Cloud Storage**, and **Azure Blob Storage**.

```yaml
minio:
  address: minio          # or s3.amazonaws.com
  port: 9000
  accessKeyID: minioadmin
  secretAccessKey: minioadmin
  useSSL: false
  bucketName: a-milvus-bucket
  rootPath: files
  cloudProvider: aws      # aws | gcp | azure | minio
```

Object storage is cheap and durable but high-latency, which is why query nodes load segments into **memory** before searching.

### 3. Message Queue (Log Broker) — Streaming Backbone

The **log broker** implements Milvus's "log as data" design, durably storing recent inserts/deletes as **log streams** that worker nodes subscribe to.

| Broker | When used |
|--------|-----------|
| **Pulsar** | Default for distributed clusters (2.x) |
| **Kafka** | Alternative for teams standardized on Kafka |
| **RocksMQ** | Embedded broker used by Standalone mode |
| **Woodpecker** | New in 2.6 — diskless, S3-backed WAL that **removes** the external MQ dependency |

```yaml
# Selecting Kafka instead of Pulsar
mq:
  type: kafka
kafka:
  brokerList: kafka-0:9092,kafka-1:9092
  saslUsername: ""
  saslPassword: ""
```

### How the Three Work Together

```text
  Write:  Proxy → Message Queue (WAL) → Data Node → Object Storage (sealed segments)
                                                   → etcd (segment metadata)
  Read:   Proxy → Query Node ← loads segments from Object Storage
                            ← reads metadata from etcd
```

### Woodpecker: The 2.6 Simplification

Milvus 2.6 introduces **Woodpecker**, a built-in WAL with a **diskless architecture** that writes directly to object storage. It eliminates the need to operate Pulsar or Kafka, reduces infrastructure cost, and reaches higher throughput (S3 mode ~750 MB/s, far above Kafka in benchmarks). New deployments on 2.6 can run with just **etcd + object storage**.

### Operational Guidance

- **etcd**: SSD-backed, 3–5 node quorum, monitor `etcd_disk_wal_fsync_duration`.
- **Object storage**: use managed S3/GCS in the cloud; size for raw data + index files.
- **Message queue**: prefer Woodpecker on 2.6; otherwise size Pulsar/Kafka for peak write rate.
- Isolate multiple Milvus instances with distinct `rootPath` prefixes in shared etcd/storage.

### Key Takeaways

- Three stateful dependencies: etcd (metadata), object storage (bulk data + indexes), message queue (WAL).
- etcd is small and latency-sensitive; object storage is cheap, durable, and high-latency.
- Pulsar/Kafka back the streaming WAL on 2.x; Woodpecker removes that requirement on 2.6.
- Stateless Milvus nodes recover by reloading from these dependencies.
