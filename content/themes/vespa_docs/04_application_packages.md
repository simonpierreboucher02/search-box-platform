# Vespa
## 4. Application Packages

An **application package** is the complete, deployable description of a Vespa system. It is a directory (zipped on the wire) that the config servers validate and turn into the running configuration of every node. Everything about your application — clusters, schemas, ranking, custom code, ML models — lives here, making deployments reproducible and version-controllable.

### Directory Layout

```
my-app/
├── services.xml              # REQUIRED: clusters and their capabilities
├── hosts.xml                 # self-hosted only: host -> alias mapping
├── deployment.xml            # Vespa Cloud: zones / regions for prod
├── schemas/
│   ├── product.sd            # one schema per document type
│   └── review.sd
├── components/               # built .jar bundles (custom Java)
│   └── my-searcher-1.0.0-deploy.jar
├── models/                   # ONNX / ranking models, embedders
│   └── reranker.onnx
├── files/                    # arbitrary files referenced by config
├── search/query-profiles/    # named query profiles
│   └── default.xml
├── security/                 # clients.pem etc. (Vespa Cloud data plane)
└── validation-overrides.xml  # acknowledge destructive changes
```

The **only mandatory file** is `services.xml`. A minimal package can be a single file declaring one container and one content cluster.

### Minimal Application Package

```xml
<!-- services.xml -->
<services version="1.0">
  <container id="default" version="1.0">
    <document-api/>
    <search/>
    <nodes><node hostalias="node0"/></nodes>
  </container>

  <content id="main" version="1.0">
    <redundancy>1</redundancy>
    <documents>
      <document type="product" mode="index"/>
    </documents>
    <nodes><node hostalias="node0" distribution-key="0"/></nodes>
  </content>
</services>
```

### Building Java Components

Custom searchers, document processors, and handlers are packaged as **OSGi bundles** built with Maven using the `bundle-plugin`. The resulting `*-deploy.jar` goes in `components/`.

```xml
<!-- pom.xml (excerpt) -->
<plugin>
  <groupId>com.yahoo.vespa</groupId>
  <artifactId>bundle-plugin</artifactId>
  <version>8.X.Y</version>
  <extensions>true</extensions>
</plugin>
```

```bash
mvn -U package      # produces target/my-app-1.0.0-deploy.jar
```

### Models And Large Files

ONNX models and embedder weights can be bundled in `models/` or referenced by **URL** so they are downloaded at deploy time (keeping the package small):

```xml
<component id="reranker" type="onnx-model">
  <url>https://huggingface.co/.../model.onnx</url>
</component>
```

### Deploying And Versioning

```bash
# Validate without activating
vespa deploy --dry-run my-app/

# Deploy and wait for convergence
vespa deploy --wait 300 my-app/
```

Because the package is a directory, it is naturally stored in **Git**. Each deploy produces a new *application generation*; config servers track generations and roll them out cluster-wide. Treat the package as the single source of truth — never hand-edit live config.

### Query Profiles

Reusable, named bundles of query parameters live under `search/query-profiles/`:

```xml
<!-- search/query-profiles/default.xml -->
<query-profile id="default">
  <field name="ranking.profile">hybrid</field>
  <field name="hits">20</field>
  <field name="timeout">500ms</field>
</query-profile>
```

### Validation Overrides

Some changes are flagged as potentially data-destroying (removing a field, switching `mode`, changing a tensor type). Deploy fails unless you explicitly acknowledge them:

```xml
<validation-overrides>
  <allow until="2026-12-31" comment="planned migration">
    field-type-change
  </allow>
  <allow until="2026-12-31">indexing-change</allow>
</validation-overrides>
```

### Anatomy Summary

| File / Dir | Purpose | Required? |
|------------|---------|-----------|
| `services.xml` | Cluster topology & capabilities | Yes |
| `schemas/*.sd` | Document types & ranking | If serving data |
| `hosts.xml` | Host-to-alias mapping | Self-hosted |
| `deployment.xml` | Prod zones/regions | Vespa Cloud prod |
| `components/*.jar` | Custom Java bundles | If custom code |
| `models/` | ONNX / ML models | If using ML |

### Key Takeaways

- The application package is the **single deployable artifact**; `services.xml` is the only required file.
- Schemas, custom Java bundles, models, and query profiles all live in well-known subdirectories.
- Deploys are **validated** then activated as a new generation; keep the package in **version control**.
- Destructive changes require **validation-overrides.xml** acknowledgments.

### References

- Application packages: https://docs.vespa.ai/en/application-packages.html
- Application package reference: https://docs.vespa.ai/en/reference/application-packages-reference.html
