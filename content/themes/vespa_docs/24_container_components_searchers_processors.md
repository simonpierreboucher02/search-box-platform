# Vespa
## 24. Container Components: Searchers And Processors

The **container** (JDisc) is where your custom logic lives. Vespa exposes well-defined extension points — **searchers**, **document processors**, **handlers**, and **renderers** — implemented as Java components packaged in OSGi bundles. They let you customize query handling, enrich documents at write time, expose custom endpoints, and shape responses, all running inside the stateless tier alongside Vespa's own logic.

### The Component Model

Custom code is built as an **OSGi bundle** (`*-deploy.jar`), placed in the application package's `components/` directory, and wired up in `services.xml`. Components are dependency-injected with config and other components.

### Searchers And Search Chains

A **searcher** intercepts a query on its way to the content cluster and the result on its way back. Searchers are composed into ordered **chains**.

```java
package com.example;

import com.yahoo.search.*;
import com.yahoo.search.searchchain.Execution;
import com.yahoo.search.searchchain.Searcher;
import com.yahoo.search.query.QueryTree;

public class BoostRecentSearcher extends Searcher {
    @Override
    public Result search(Query query, Execution execution) {
        // Modify the query before dispatch
        query.getRanking().getFeatures()
             .put("query(boost)", 1.5);

        Result result = execution.search(query);   // pass to next searcher

        // Post-process the result on the way back
        execution.fill(result);
        return result;
    }
}
```

Register it in a chain:

```xml
<container id="default" version="1.0">
  <search>
    <chain id="default" inherits="vespa">
      <searcher id="com.example.BoostRecentSearcher" bundle="my-app"/>
    </chain>
  </search>
  <nodes><node hostalias="node0"/></nodes>
</container>
```

`inherits="vespa"` includes Vespa's built-in searchers (query parsing, dispatch, blending, summary fetching). Your searcher slots into that pipeline.

### Common Searcher Use Cases

- Query rewriting, synonym expansion, spell correction.
- Injecting ranking features or selecting rank profiles dynamically.
- Federating results from multiple schemas or external sources.
- Business rules: pinning, blocklists, personalization.
- Adding `nearestNeighbor` operators or embedding the query.

### Document Processors

A **document processor** (docproc) runs on the **write path**, enriching or transforming documents before they are indexed.

```java
import com.yahoo.docproc.*;
import com.yahoo.document.*;

public class EnrichProcessor extends DocumentProcessor {
    @Override
    public Progress process(Processing processing) {
        for (DocumentOperation op : processing.getDocumentOperations()) {
            if (op instanceof DocumentPut put) {
                Document doc = put.getDocument();
                doc.setFieldValue("indexed_at",
                    new com.yahoo.document.datatypes.LongFieldValue(
                        System.currentTimeMillis()));
            }
        }
        return Progress.DONE;
    }
}
```

```xml
<container id="default" version="1.0">
  <document-processing>
    <chain id="enrich">
      <documentprocessor id="com.example.EnrichProcessor" bundle="my-app"/>
    </chain>
  </document-processing>
</container>
```

Use docprocs for normalization, derived fields, language detection, or calling out to enrichment services at feed time.

### Request Handlers

A **handler** exposes a custom HTTP endpoint — useful for bespoke APIs, RAG orchestration, or admin operations.

```xml
<handler id="com.example.MyApiHandler" bundle="my-app">
  <binding>http://*/api/v1/*</binding>
</handler>
```

The handler implements `com.yahoo.container.jdisc.ThreadedHttpRequestHandler` and returns a custom response.

### Renderers

A **renderer** controls response serialization (e.g., a custom JSON or protobuf shape) when the default formats don't fit.

### Configuration Injection

Components receive typed config generated from a `.def` file, enabling deploy-time configuration without recompiling:

```java
public BoostRecentSearcher(MyConfig config) {
    this.factor = config.boostFactor();
}
```

Values come from `services.xml`:

```xml
<searcher id="com.example.BoostRecentSearcher" bundle="my-app">
  <config name="com.example.my">
    <boostFactor>1.5</boostFactor>
  </config>
</searcher>
```

### Lifecycle And Threading

Components are constructed at config activation and reused across requests, so they must be **thread-safe**. Vespa supports graceful **component reconfiguration** — new generations are built before old ones are torn down, enabling zero-downtime deploys of custom code.

### Key Takeaways

- Custom container logic is built as **OSGi bundles** and wired in `services.xml`.
- **Searchers** in **chains** customize the query/result path; inherit `vespa` to keep built-in stages.
- **Document processors** enrich documents on the **write path**; **handlers** expose custom HTTP endpoints; **renderers** shape responses.
- Components are **dependency-injected**, **config-driven**, **thread-safe**, and reconfigure with zero downtime.

### References

- Searcher development: https://docs.vespa.ai/en/searcher-development.html
- Document processing: https://docs.vespa.ai/en/document-processing.html
- Container components: https://docs.vespa.ai/en/jdisc/
