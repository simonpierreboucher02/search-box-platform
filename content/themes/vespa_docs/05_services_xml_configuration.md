# Vespa
## 5. services.xml Configuration

`services.xml` is the **blueprint of your Vespa system**. It declares which clusters exist, what capabilities they expose, which schemas they serve, how many nodes they use, and what resources those nodes have. It sits at the root of the application package and is the only mandatory file.

### Top-Level Structure

```xml
<services version="1.0">
  <admin version="2.0">...</admin>      <!-- self-hosted only -->
  <container id="..." version="1.0">...</container>
  <content   id="..." version="1.0">...</content>
</services>
```

You may declare **multiple** container and content clusters (e.g., a feed container plus a query container, or separate content clusters per data domain).

### Container Cluster Configuration

```xml
<container id="query" version="1.0">
  <!-- Capabilities (each is an element you opt into) -->
  <document-api/>                 <!-- enables /document/v1 feeding -->
  <search/>                       <!-- enables /search/ query API -->
  <document-processing/>          <!-- enables docproc chains -->

  <!-- Custom components -->
  <search>
    <chain id="default" inherits="vespa">
      <searcher id="com.example.MySearcher" bundle="my-app"/>
    </chain>
  </search>

  <!-- Embedders run in the container -->
  <component id="e5" type="hugging-face-embedder">
    <transformer-model url="https://.../model.onnx"/>
    <tokenizer-model url="https://.../tokenizer.json"/>
  </component>

  <nodes>
    <node hostalias="node0"/>
    <node hostalias="node1"/>
  </nodes>
</container>
```

Key capability elements:

| Element | Enables |
|---------|---------|
| `<search/>` | The `/search/` query endpoint and searcher chains |
| `<document-api/>` | The `/document/v1/` feed/get/update/delete endpoint |
| `<document-processing/>` | Document processor chains for write-time enrichment |
| `<handler>` | Custom HTTP request handlers at chosen paths |
| `<clients>` / `<llm>` | LLM clients for RAG |

### Content Cluster Configuration

```xml
<content id="main" version="1.0">
  <redundancy>2</redundancy>             <!-- replicas per document -->

  <documents>
    <document type="product" mode="index"/>
    <document type="review"  mode="streaming"/>
    <document-processing cluster="query"/>  <!-- which docproc to use -->
  </documents>

  <!-- Tuning -->
  <engine>
    <proton>
      <searchable-copies>2</searchable-copies>
      <tuning>
        <searchnode>
          <requestthreads><persearch>2</persearch></requestthreads>
        </searchnode>
      </tuning>
    </proton>
  </engine>

  <nodes>
    <node hostalias="node2" distribution-key="0"/>
    <node hostalias="node3" distribution-key="1"/>
  </nodes>
</content>
```

The `mode` attribute on `<document>` chooses the indexing strategy: `index` (full inverted index, default), `streaming` (search-on-read, ideal for many small per-user corpora), or `store-only` (no search index).

### Vespa Cloud Node Resources

On Vespa Cloud you specify **resources** rather than host aliases, and the platform provisions/auto-scales:

```xml
<content id="main" version="1.0">
  <redundancy>2</redundancy>
  <documents><document type="product" mode="index"/></documents>
  <nodes count="4" groups="2">
    <resources vcpu="8" memory="32Gb" disk="300Gb">
      <gpu count="1" memory="16Gb"/>     <!-- optional, for ONNX -->
    </resources>
  </nodes>
</content>
```

Auto-scaling ranges:

```xml
<nodes>
  <resources vcpu="[4, 16]" memory="[16Gb, 64Gb]" disk="[100Gb, 1Tb]"/>
</nodes>
```

### Admin (Self-Hosted)

```xml
<admin version="2.0">
  <configservers>
    <configserver hostalias="config0"/>
  </configservers>
  <cluster-controllers>
    <cluster-controller hostalias="config0"/>
  </cluster-controllers>
  <adminserver hostalias="config0"/>
</admin>
```

On Vespa Cloud the admin tier is fully managed and omitted from `services.xml`.

### Multiple Clusters Pattern

Separating a high-throughput **feed container** from a latency-sensitive **query container** isolates feed pressure from query latency — a common production pattern. Each is a distinct `<container>` element with its own node set.

### Key Takeaways

- `services.xml` declares **clusters, capabilities, schemas served, nodes, and tuning**.
- Container **capabilities are opt-in** elements (`<search/>`, `<document-api/>`, etc.).
- Content `<document mode="...">` chooses `index`, `streaming`, or `store-only`.
- Self-hosted uses **host aliases**; Vespa Cloud uses **resource specs** with auto-scaling ranges.

### References

- services.xml reference: https://docs.vespa.ai/en/reference/services.html
- Container clusters: https://docs.vespa.ai/en/applications/containers.html
