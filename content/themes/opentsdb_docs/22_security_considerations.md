# OpenTSDB
## 22. Security Considerations

OpenTSDB was designed for trusted internal networks and historically shipped with **no
authentication or authorization** on its API. Securing it is therefore largely an exercise
in **network controls, fronting proxies, and securing the underlying HBase/Hadoop stack**.
This topic lays out a defense-in-depth approach.

### The Default Security Posture

- The TSD's port 4242 serves **both** the telnet `put` protocol and the full HTTP API.
- By default there is **no auth**: anyone who can reach the port can write any metric and run
  any query.
- There is no per-metric or per-tenant authorization.

Treat an unprotected TSD as fully open to anyone with network access.

### Layer 1: Network Segmentation

The first and most important control:

- Bind/firewall port 4242 to **internal subnets only**.
- Place TSDs in a private network segment; never expose them to the public internet.
- Use security groups / iptables to allow only known collectors and dashboard servers.

```properties
# Bind to an internal interface only
tsd.network.bind = 10.0.0.11
```

### Layer 2: A Reverse Proxy For HTTP

Put **nginx** (or another reverse proxy) in front of the HTTP API to add TLS and
authentication:

```nginx
server {
    listen 443 ssl;
    ssl_certificate     /etc/ssl/tsd.crt;
    ssl_certificate_key /etc/ssl/tsd.key;

    location / {
        auth_basic           "OpenTSDB";
        auth_basic_user_file /etc/nginx/.htpasswd;
        proxy_pass http://127.0.0.1:4242;
    }

    # Optionally restrict writes to specific clients
    location /api/put {
        allow 10.0.0.0/24;
        deny  all;
        proxy_pass http://127.0.0.1:4242;
    }
}
```

This adds **TLS encryption** and **basic/SSO auth** that the TSD lacks, and lets you split
read vs. write access by path. Note this protects only the HTTP path — the telnet protocol
must be locked down at the network layer.

### Layer 3: Built-In Authentication Plugin

OpenTSDB 2.3+ includes a pluggable **authentication** hook for the HTTP API:

```properties
tsd.core.authentication.enable = true
tsd.core.authentication.plugin = net.opentsdb.auth.EmbeddedAuthenticationPlugin
```

The interface is extensible, but most deployments still prefer a fronting proxy because the
built-in plugins are minimal and do not cover the telnet path.

### Securing The Storage Tier

OpenTSDB's data is only as secure as HBase/Hadoop beneath it:

- **Kerberos** authentication for HBase, ZooKeeper, and HDFS in hardened clusters.
- **HDFS encryption zones** and/or at-rest disk encryption for data on disk.
- **Transport encryption** (RPC privacy) between TSD and HBase where supported.
- HBase **ACLs** to restrict who can read/alter the `tsdb*` tables directly.

If TSDs authenticate to a Kerberized HBase, configure the appropriate keytabs and JAAS for
the TSD JVM.

### Input Validation Concerns

- **`auto_create_metrics`** open to untrusted writers lets attackers exhaust the UID space —
  keep it **`false`** and restrict who can write.
- Unbounded tag values from untrusted sources cause cardinality explosions (a
  denial-of-service on storage and query). Validate/whitelist tag keys at the proxy or
  collector layer.

### Protecting Against Query Abuse

A single unbounded query can exhaust TSD heap and RegionServer I/O. Enforce:

```properties
tsd.query.timeout = 30000
tsd.query.limits.bytes.default = 100000000
tsd.query.limits.data_points.default = 5000000
```

Combine with a read-only TSD pool so query abuse cannot affect ingestion.

### Auditing And Logging

- Log HTTP access at the reverse proxy (who queried/wrote what, when).
- Forward TSD logs centrally and alert on UID exhaustion warnings and HBase errors.
- Periodically review `tsdb-uid` growth for signs of abuse or runaway clients.

### Security Checklist

| Control | Status to aim for |
|---------|-------------------|
| Port 4242 firewalled to internal only | Required |
| TLS + auth via reverse proxy (HTTP) | Strongly recommended |
| `auto_create_metrics = false` | Recommended for untrusted writers |
| Query timeouts/limits set | Recommended |
| Kerberos/ACLs on HBase/HDFS | For hardened clusters |
| Centralized audit logging | Recommended |

### Key Takeaways

- OpenTSDB ships with **no auth** by default — security is **network + proxy + storage**.
- Firewall port 4242 internally and front HTTP with **nginx (TLS + auth)**.
- Disable `auto_create_metrics` and **validate tags** to prevent UID/cardinality abuse.
- Secure the stack beneath: **Kerberos, HDFS encryption, HBase ACLs**, and audit logging.

### References

- Configuration (auth/limits): https://opentsdb.net/docs/build/html/user_guide/configuration.html
- HBase security: https://hbase.apache.org/book.html#security
