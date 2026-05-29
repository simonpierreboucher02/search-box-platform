# Vespa
## 3. Installation And Deployment

Vespa offers three deployment surfaces that share **the same application package**: a single Docker container for development, self-hosted multi-node clusters for full control, and **Vespa Cloud** for a fully managed experience. This chapter walks through installing the tooling and standing up each environment.

### The Vespa CLI

The `vespa` command-line tool is the primary interface for deploying, feeding, and querying.

```bash
# macOS
brew install vespa-cli

# Or download a release binary
# https://github.com/vespa-engine/vespa/releases

vespa version
```

Configure a **target** (where commands act):

```bash
vespa config set target local        # Docker on localhost
# or
vespa config set target cloud        # Vespa Cloud
vespa config set application my-tenant.my-app.default
```

### Option 1: Docker (Development)

The fastest way to run Vespa locally is the official container image.

```bash
docker run --detach --name vespa --hostname vespa-container \
  --publish 8080:8080 --publish 19071:19071 \
  vespaengine/vespa

# Wait until the config server is ready
vespa status deploy --wait 300
```

- Port **19071**: config server (deploy endpoint).
- Port **8080**: query/feed (the default container).

Deploy and test:

```bash
vespa deploy --wait 300 my-app/
vespa feed my-app/docs.jsonl
vespa query 'select * from product where true'
```

### Option 2: Self-Hosted Multi-Node

For production on your own hardware/VMs/Kubernetes, install the RPM (RHEL/Rocky/Alma) or run containers per role. A self-hosted cluster needs:

1. **Config servers** (1 for dev, 3 for HA) — set `VESPA_CONFIGSERVERS` to the comma-separated hostnames on every node.
2. **Container nodes** and **content nodes** as declared in `services.xml` and `hosts.xml`.

```bash
# On every node, point at the config server quorum:
export VESPA_CONFIGSERVERS=cfg1.example.com,cfg2.example.com,cfg3.example.com

# Start the Vespa services
/opt/vespa/bin/vespa-start-configserver   # on config nodes
/opt/vespa/bin/vespa-start-services       # on all nodes
```

`hosts.xml` maps physical hosts to the **host aliases** referenced in `services.xml`:

```xml
<hosts>
  <host name="cfg1.example.com"><alias>config0</alias></host>
  <host name="node1.example.com"><alias>node0</alias></host>
  <host name="node2.example.com"><alias>node1</alias></host>
</hosts>
```

Deploy by pointing the CLI at a config server:

```bash
vespa config set target http://cfg1.example.com:19071
vespa deploy --wait 600 my-app/
```

### Option 3: Vespa Cloud (Managed)

Vespa Cloud removes operational burden: provisioning, auto-scaling, mTLS, upgrades, and monitoring are managed.

```bash
vespa config set target cloud
vespa auth login                       # browser-based auth
vespa config set application TENANT.APP.INSTANCE

# Generate and register a data-plane certificate
vespa auth cert

# Deploy to the dev zone
vespa deploy --wait 600 my-app/
```

For production, add a `deployment.xml` describing zones and use:

```bash
vespa prod deploy
```

### The Deploy Lifecycle

When `vespa deploy` returns successfully, the application package has been **validated** (schemas parse, models load, config is consistent) and **activated** on the config servers, which then push generated config to all nodes. Most changes are applied with **zero downtime**; certain destructive changes (e.g., removing a field, changing index structure) require a `validation-overrides.xml` acknowledgment.

```xml
<validation-overrides>
  <allow until="2026-06-30">field-type-change</allow>
</validation-overrides>
```

### Verifying a Deployment

```bash
vespa status                # overall health
vespa status deploy         # config convergence
curl http://localhost:8080/state/v1/health
curl http://localhost:8080/ApplicationStatus
```

### Choosing A Surface

| Need | Surface |
|------|---------|
| Laptop prototyping | Docker |
| Full infra control / air-gapped | Self-hosted |
| Hands-off, auto-scaling, SLA | Vespa Cloud |

### Key Takeaways

- One application package deploys unchanged to **Docker, self-hosted, and Vespa Cloud**.
- The **Vespa CLI** drives deploy/feed/query against a configurable **target**.
- Config servers (port **19071**) validate and distribute config; the container (port **8080**) serves traffic.
- Production self-hosting needs **3 config servers**; Vespa Cloud manages this for you.

### References

- Deploy an application: https://docs.vespa.ai/en/deploy-an-application.html
- vespa deploy: https://docs.vespa.ai/en/reference/vespa-cli/vespa_deploy.html
- Vespa Cloud: https://cloud.vespa.ai/
