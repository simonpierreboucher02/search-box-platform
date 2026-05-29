# Vespa
## 27. Vespa Cloud Operations

**Vespa Cloud** is the managed service that runs Vespa for you: provisioning, auto-scaling, mTLS, upgrades, backups, and monitoring are handled by the platform. You keep the same application package and CLI; the difference is in deployment topology (`deployment.xml`), multi-zone production rollouts, and managed operations. This chapter covers the Cloud operational model.

### Tenancy Model

```
Tenant  (your organization / billing entity)
  └── Application
        └── Instance   (e.g. default, staging)
              └── deployed to Zones (region + environment)
```

The CLI targets a fully-qualified application:

```bash
vespa config set target cloud
vespa config set application my-tenant.my-app.default
vespa auth login
```

### Environments And Zones

| Environment | Purpose |
|-------------|---------|
| **dev** | Fast iteration; single small deployment |
| **perf** | Performance/load testing |
| **test** / **staging** | Automated system & staging tests in the CD pipeline |
| **prod** | Production zones (regions) serving live traffic |

A **zone** is an `environment` + `region` (e.g., `prod.aws-us-east-1c`).

### Dev Deploys

```bash
vespa deploy --wait 600        # deploys to the dev zone
vespa feed docs.jsonl
vespa query 'select * from doc where userQuery()'
```

Dev deployments auto-expire when idle to save cost and are ideal for prototyping.

### Production Deploys With deployment.xml

Production rollouts are declarative and go through an automated **continuous deployment pipeline**: the package is built, run through `test`/`staging`, then rolled out region by region.

```xml
<!-- deployment.xml -->
<deployment version="1.0">
  <prod>
    <region>aws-us-east-1c</region>
    <region>aws-eu-west-1a</region>
  </prod>
</deployment>
```

```bash
vespa prod deploy        # uploads & deploys to all prod zones via the pipeline
```

The pipeline blocks promotion if `test`/`staging` fail, giving safe, repeatable releases. You can add **block windows** (no deploys during peak hours) and **upgrade policies**.

```xml
<deployment version="1.0">
  <block-change days="mon-fri" hours="9-17" time-zone="UTC"/>
  <prod>
    <region>aws-us-east-1c</region>
    <delay hours="2"/>                 <!-- canary soak before next region -->
    <region>aws-eu-west-1a</region>
  </prod>
</deployment>
```

### Auto-Scaling

Declare resource and group **ranges**; Cloud scales within them based on load and rebalances automatically:

```xml
<nodes groups="[1, 4]">
  <resources vcpu="[4, 16]" memory="[16Gb, 64Gb]" disk="[100Gb, 1Tb]"/>
</nodes>
```

This applies to both container and content clusters, matching cost to traffic without manual intervention.

### Security On Cloud

All traffic is **mTLS** by default. Use `vespa auth cert` for data-plane certificates and optionally token auth. Endpoints are HTTPS with managed certificates and per-application trusted-client policies (see the Security chapter).

### Managed Operations

| Operation | Handled by Cloud |
|-----------|------------------|
| OS / Vespa version upgrades | Automatic rolling upgrades, redundancy-preserving |
| Node failure recovery | Automatic re-provisioning + rebalancing |
| Backups | Managed snapshots / restore |
| Certificate rotation | Managed for internal mTLS |
| Capacity provisioning | Auto-scaling within ranges |
| Multi-region failover | DNS/global endpoints |

### Global Endpoints And Multi-Region

For low latency and resilience, deploy to multiple regions and expose a **global endpoint** that routes clients to the nearest healthy zone. Each region holds a full deployment; clients fail over transparently.

### The Model Hub

Vespa Cloud offers a **Model Hub** of preconfigured embedding and ranking models you can reference by id in `services.xml`, avoiding manual ONNX/tokenizer URLs and benefiting from GPU-accelerated, tested configurations.

### Cost Management

- Right-size auto-scaling ranges; set sensible minimums for cost floors.
- Let dev deployments expire when idle.
- Use `int8`/`bfloat16` and binarization to shrink memory-resident vectors (memory is the main vector cost driver).
- Monitor the tenant console's cost and utilization views.

### Console And API

The Vespa Cloud console provides deployment status, metrics dashboards, logs, and the CD pipeline view. Everything is also scriptable via the CLI and the Cloud API for GitOps-style automation.

### Key Takeaways

- Vespa Cloud structures work as **tenant → application → instance → zones (env+region)**.
- **dev** for iteration; production uses **`deployment.xml`** + **`vespa prod deploy`** through an automated **test/staging/prod CD pipeline** with block windows and canary delays.
- **Auto-scaling** within declared ranges, **mTLS by default**, and managed **upgrades/recovery/backups**.
- Use **global endpoints** for multi-region resilience and the **Model Hub** for ready-made models.

### References

- Vespa Cloud: https://cloud.vespa.ai/
- vespa prod deploy: https://docs.vespa.ai/en/reference/vespa-cli/vespa_prod_deploy.html
- Application packages: https://docs.vespa.ai/en/application-packages.html
