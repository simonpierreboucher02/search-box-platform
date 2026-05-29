# Apache Solr
## 4. Schema, Fields and Analyzers

The schema is the contract that defines what fields a document may have, how each is typed, and—crucially—how text is **analyzed** at index and query time. Getting the schema right is the single biggest lever on relevance and performance.

### The Managed Schema

Modern Solr uses the **managed schema** (`managed-schema.xml`), introduced in Solr 5 and the default since Solr 6. It replaces the older hand-edited `schema.xml`. The managed schema is read/written by Solr itself via the **Schema API**, so you should generally not edit it by hand in production; instead, modify it through API calls so changes are validated and (in SolrCloud) propagated through ZooKeeper.

### Anatomy of a Schema

A schema declares three kinds of things: **field types**, **fields**, and **copy fields**, plus a few top-level directives.

```xml
<schema name="products" version="1.6">

  <!-- The required uniqueKey -->
  <uniqueKey>id</uniqueKey>

  <!-- Field types: how values are analyzed/stored -->
  <fieldType name="string" class="solr.StrField" sortMissingLast="true" docValues="true"/>
  <fieldType name="pint"   class="solr.IntPointField" docValues="true"/>
  <fieldType name="pdate"  class="solr.DatePointField" docValues="true"/>
  <fieldType name="boolean" class="solr.BoolField"/>

  <!-- Fields -->
  <field name="id"          type="string"  indexed="true" stored="true" required="true"/>
  <field name="title"       type="text_en" indexed="true" stored="true"/>
  <field name="description" type="text_en" indexed="true" stored="true"/>
  <field name="price"       type="pdouble" indexed="true" stored="true"/>
  <field name="in_stock"    type="boolean" indexed="true" stored="true"/>
  <field name="created"     type="pdate"   indexed="true" stored="true"/>
  <field name="category"    type="string"  indexed="true" stored="true" multiValued="true"/>

  <!-- Catch-all search field -->
  <field name="_text_" type="text_en" indexed="true" stored="false" multiValued="true"/>
  <copyField source="title"       dest="_text_"/>
  <copyField source="description" dest="_text_"/>

</schema>
```

### Field Attributes

| Attribute | Meaning |
|-----------|---------|
| `indexed` | Searchable / filterable / sortable via the inverted index. |
| `stored` | Original value can be returned in results. |
| `docValues` | Column-oriented storage for fast **sorting, faceting, function queries**. Preferred over `indexed` for those operations. |
| `multiValued` | Field may hold multiple values. |
| `required` | Document is rejected if the field is missing. |
| `omitNorms` | Skip length normalization (saves space for non-text fields). |
| `default` | Value to use when none supplied. |

Rules of thumb: enable `docValues` for anything you sort/facet/group on; set `stored=false` for large text you only need to search; never sort/facet on a tokenized text field.

### String vs. Text Fields

- **`StrField` (string)** — stored verbatim, **not** tokenized. Use for IDs, codes, exact-match facet values, and enums.
- **`TextField` (text_*)** — runs an **analyzer** chain. Use for human-readable content you want to full-text search.

A frequent pattern is to index a value **both** ways: as `string` for faceting/sorting and as `text` for search, via a `copyField`.

### Analyzers, Tokenizers, and Filters

Field analysis is applied **both** when indexing and when querying. An **analyzer** is a pipeline composed of:

- **one Tokenizer** — splits the input stream into tokens (e.g. words).
- **zero or more Filters** — keep, transform, or drop tokens (lowercasing, stemming, stopword removal, synonyms, n-grams).

The key principle: **index-time and query-time analysis must be compatible** so that processed query terms match processed index terms.

```xml
<fieldType name="text_en" class="solr.TextField" positionIncrementGap="100">
  <!-- Index-time pipeline -->
  <analyzer type="index">
    <tokenizer class="solr.StandardTokenizerFactory"/>
    <filter class="solr.StopFilterFactory" words="lang/stopwords_en.txt" ignoreCase="true"/>
    <filter class="solr.LowerCaseFilterFactory"/>
    <filter class="solr.EnglishPossessiveFilterFactory"/>
    <filter class="solr.PorterStemFilterFactory"/>
  </analyzer>
  <!-- Query-time pipeline: add synonym expansion -->
  <analyzer type="query">
    <tokenizer class="solr.StandardTokenizerFactory"/>
    <filter class="solr.SynonymGraphFilterFactory" synonyms="synonyms.txt" ignoreCase="true" expand="true"/>
    <filter class="solr.StopFilterFactory" words="lang/stopwords_en.txt" ignoreCase="true"/>
    <filter class="solr.LowerCaseFilterFactory"/>
    <filter class="solr.EnglishPossessiveFilterFactory"/>
    <filter class="solr.PorterStemFilterFactory"/>
  </analyzer>
</fieldType>
```

### Common Tokenizers and Filters

| Component | Effect |
|-----------|--------|
| `StandardTokenizerFactory` | General-purpose word boundary tokenization. |
| `WhitespaceTokenizerFactory` | Splits only on whitespace (keeps punctuation). |
| `KeywordTokenizerFactory` | Emits the entire input as a single token. |
| `LowerCaseFilterFactory` | Case-folds tokens. |
| `StopFilterFactory` | Removes stopwords. |
| `SynonymGraphFilterFactory` | Expands synonyms (query-time typically). |
| `PorterStemFilterFactory` / `KStemFilterFactory` | English stemming. |
| `ASCIIFoldingFilterFactory` | Maps accented chars to ASCII (`café` → `cafe`). |
| `EdgeNGramFilterFactory` | Generates prefixes for autocomplete. |
| `ManagedSynonymGraphFilterFactory` | Synonyms editable via REST without reindexing config. |

### Testing Analysis

Use the **Analysis** screen in the Admin UI, or the analysis API, to see exactly how text becomes tokens at each step—invaluable for debugging why a query does not match:

```bash
curl 'http://localhost:8983/solr/products/analysis/field?analysis.fieldtype=text_en&analysis.fieldvalue=Running+quickly'
```

### Dynamic Fields and copyField

**Dynamic fields** apply a type by name pattern, so documents can carry fields the schema did not explicitly declare:

```xml
<dynamicField name="*_s"  type="string" indexed="true" stored="true"/>
<dynamicField name="*_txt" type="text_en" indexed="true" stored="true"/>
<dynamicField name="*_i"  type="pint"   indexed="true" stored="true" docValues="true"/>
```

A document field `color_s` then automatically becomes a `string`. **copyField** funnels several fields into one searchable field (the catch-all `_text_` pattern) so a simple `q=...` searches across all of them.

### Modifying the Schema via the Schema API

```bash
# Add a new field without restarting
curl -X POST -H 'Content-type:application/json' \
  http://localhost:8983/solr/products/schema -d '{
    "add-field": {
      "name": "brand", "type": "string", "stored": true, "docValues": true
    }
  }'

# Add a copyField
curl -X POST -H 'Content-type:application/json' \
  http://localhost:8983/solr/products/schema -d '{
    "add-copy-field": { "source": "brand", "dest": "_text_" }
  }'
```

> **Reindex after changing analysis.** Changing a field type's analyzer only affects documents indexed *after* the change. To apply it to existing data you must reindex.

### Key Takeaways

- Use the **managed schema** and modify it through the **Schema API**, not by hand-editing XML in production.
- Choose field attributes deliberately: `indexed` for search, `stored` to return, **`docValues` for sort/facet/group**.
- Use **`string`** for exact match/facets and **`text_*`** for full-text; index both via **copyField** when you need both.
- An **analyzer = one tokenizer + ordered filters**; index-time and query-time pipelines must stay **compatible**.
- Use the **Analysis UI** to debug tokenization, and **reindex** whenever you change analysis.
- **Dynamic fields** and **copyField** keep schemas flexible and enable catch-all search.
