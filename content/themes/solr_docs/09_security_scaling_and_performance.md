# Apache Solr
## 9. Security, Scaling and Performance

A search platform that is fast in development can fall over in production without attention to security, capacity planning, and tuning. This chapter covers Solr's authentication and authorization framework, TLS, JVM/GC and memory tuning, cache configuration, and horizontal scaling strategies.

### Securing Solr: The Big Picture

By default Solr ships **without authentication**—anyone who can reach the port can read and modify data. Never expose an unsecured Solr to an untrusted network. Solr's security framework supports **authentication**, **authorization**, and **audit logging**, all configured through a single `security.json` file. In SolrCloud this file lives at the **chroot of the ZooKeeper structure** so the whole cluster shares it.

### Authentication: Basic Auth

The **BasicAuthPlugin** is the simplest way to require credentials. Combined with TLS it is genuinely secure.

```json
{
  "authentication": {
    "class": "solr.BasicAuthPlugin",
    "blockUnknown": true,
    "realm": "Solr",
    "credentials": {
      "solr": "IV0EHq1OnNrj6gvRCwvFwTrZ1+z1oBbnQdiVC3otuq0= Ndd7LKvVBAaZIF0QAVi1ekCfAJXr1GGfLtRUXhgrF8c="
    }
  }
}
```

`blockUnknown: true` rejects any request without valid credentials. Passwords are stored as salted SHA-256 hashes. Upload it to ZooKeeper:

```bash
bin/solr zk cp file:security.json zk:/security.json -z localhost:2181
```

Clients then authenticate:

```bash
curl -u solr:SolrRocks 'http://localhost:8983/solr/admin/collections?action=LIST'
bin/solr status --credentials solr:SolrRocks   # CLI auth (Solr 10+)
```

Other authentication options include **JWT/OIDC** (for SSO and token-based access) and **Kerberos**. For inter-node traffic Solr always uses the built-in **PKIAuthenticationPlugin** so nodes authenticate to each other automatically.

### Authorization: Rule-Based (RBAC)

The **RuleBasedAuthorizationPlugin** maps users to roles and roles to permissions. (An `ExternalRoleRuleBasedAuthorizationPlugin` variant sources role mappings from an external system such as an OIDC provider.)

```json
{
  "authorization": {
    "class": "solr.RuleBasedAuthorizationPlugin",
    "user-role": {
      "solr":   ["admin"],
      "search": ["reader"]
    },
    "permissions": [
      { "name": "security-edit", "role": "admin" },
      { "name": "collection-admin-edit", "role": "admin" },
      { "name": "update", "collection": "products", "role": "admin" },
      { "name": "read",   "collection": "products", "role": ["admin", "reader"] }
    ]
  }
}
```

Predefined permission names (`read`, `update`, `security-edit`, `collection-admin-edit`, `config-edit`, etc.) cover the common API surfaces; you can also define custom permissions by path.

### TLS / SSL

Encrypt traffic to/from Solr and between nodes to prevent credential sniffing and data leakage. TLS is effectively a prerequisite for using Basic Auth safely.

```bash
# Generate a keystore (example)
keytool -genkeypair -alias solr-ssl -keyalg RSA -keysize 2048 \
  -keystore solr-ssl.keystore.p12 -storetype PKCS12 -validity 730

# Enable in bin/solr.in.sh
SOLR_SSL_ENABLED=true
SOLR_SSL_KEY_STORE=etc/solr-ssl.keystore.p12
SOLR_SSL_KEY_STORE_PASSWORD=secret
SOLR_SSL_TRUST_STORE=etc/solr-ssl.keystore.p12
SOLR_SSL_TRUST_STORE_PASSWORD=secret
SOLR_SSL_NEED_CLIENT_AUTH=false
```

Additional hardening: bind to internal interfaces / firewall the ZooKeeper and Solr ports, run as a non-root `solr` user, keep the Admin UI off the public internet, and enable **audit logging** for security-relevant events.

### JVM and Garbage Collection

Solr is a long-running JVM service; GC behavior dominates tail latency.

- **Set `-Xms` equal to `-Xmx`** so the heap never resizes at runtime.
- Use **G1GC**, the preferred collector on modern JVMs (Java 9+; Solr 10 runs on Java 21).
- Right-size the heap from **GC logs**, not guesswork—oversized heaps cause long pauses; undersized heaps cause OOM/constant GC.

```bash
# bin/solr.in.sh
SOLR_HEAP="16g"
SOLR_JAVA_MEM="-Xms16g -Xmx16g"
GC_TUNE="-XX:+UseG1GC -XX:MaxGCPauseMillis=200 -XX:+ParallelRefProcEnabled"
```

### Memory: Heap vs. OS Page Cache

A crucial Solr-specific insight: Lucene relies heavily on the **operating system page cache** (memory-mapped index files), not the JVM heap, for fast reads. **Do not give the entire machine's RAM to the JVM heap**—leave a large portion free so the OS can cache index files. A common guideline is allocating up to ~50% of RAM to Solr's heap, but the right split depends on index size and query patterns; the rest should remain available for the page cache.

### Caches

Configure caches in `solrconfig.xml` to match your workload, and monitor hit ratios in the Admin UI.

```xml
<query>
  <filterCache       class="solr.CaffeineCache" size="512"  initialSize="512"  autowarmCount="0"/>
  <queryResultCache  class="solr.CaffeineCache" size="512"  initialSize="512"  autowarmCount="0"/>
  <documentCache     class="solr.CaffeineCache" size="2048" initialSize="2048" autowarmCount="0"/>

  <maxBooleanClauses>1024</maxBooleanClauses>
  <queryResultWindowSize>20</queryResultWindowSize>
</query>
```

| Cache | Caches | Tuning note |
|-------|--------|-------------|
| `filterCache` | `fq` results (DocSets) | Size to your distinct active filters; biggest win for faceted UIs. |
| `queryResultCache` | Ordered doc IDs for `q`+sort | Helps repeated identical queries/pagination. |
| `documentCache` | Stored field values | Size ≈ `max_results × concurrent_queries`. |

Set `autowarmCount=0` to avoid costly cache warm-up cycles on each new searcher; raise it only when warm caches matter more than commit latency. The `documentCache` cannot be autowarmed. Frequent soft commits invalidate caches, so balance NRT visibility against cache effectiveness.

### Horizontal Scaling

- **Shard for write/data scale.** More shards spread indexing and data volume across nodes; keep shards balanced so scatter-gather latency is bounded by the slowest shard.
- **Replicate for read scale and HA.** Add replicas (especially cheap **PULL** replicas) to absorb query load; route reads across them.
- **Separate roles.** Use **TLOG** leaders + **PULL** read replicas so heavy indexing does not steal CPU from queries.
- **Split shards online** with `SPLITSHARD` as data grows; use placement rules to spread replicas across nodes/availability zones.
- **Scale ZooKeeper** as a 3- or 5-node ensemble; it must stay healthy for the cluster to function.

```bash
# Add a PULL replica to scale reads
curl 'http://localhost:8983/solr/admin/collections?action=ADDREPLICA&collection=products&shard=shard1&type=PULL'
```

### Capacity Planning Checklist

1. Estimate index size on disk and target it to fit (mostly) in OS page cache across the cluster.
2. Size heap from GC logs; keep ample RAM for the page cache.
3. Choose shard count from data/indexing volume; replica count from QPS and HA needs.
4. Configure caches to your filter cardinality and result window; monitor hit ratios.
5. Load-test at expected QPS and document size *before* go-live.

### Key Takeaways

- Solr is **unsecured by default**: enable **BasicAuth/JWT** + **rule-based authorization** via `security.json` (stored at the ZooKeeper chroot) and put it all behind **TLS**.
- Set **`-Xms = -Xmx`**, use **G1GC**, and size the heap from **GC logs**—but reserve plenty of RAM for the **OS page cache**, which Lucene depends on.
- Tune **filter/queryResult/document caches** to your workload, use `autowarmCount=0` to avoid warm-up cost, and watch hit ratios.
- **Shard for data/write scale, replicate (PULL) for read scale**, separate indexing and query roles, and split shards online as you grow.
- Keep a healthy odd-sized **ZooKeeper ensemble** and **load-test before production**.
