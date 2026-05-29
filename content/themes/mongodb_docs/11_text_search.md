# MongoDB
## Text Search

### Self-Managed Text Search (Text Indexes)

MongoDB provides built-in, self-managed text search capabilities through a specialized **Text Index** type. When created on string fields, a text index tokenizes the text, strips common stop words (e.g., "the", "a", "and" in over 15 supported languages), and performs stemming to reduce words to their base form (e.g., "running" and "runs" stem to "run").

```javascript
// Create a text index on the title and description fields
db.articles.createIndex({ title: "text", description: "text" });
```

Once a text index is defined, applications can execute queries using the `$text` operator and the `$search` specifier:

```javascript
// Search for articles containing "database" or "performance"
db.articles.find({ $text: { $search: "database performance" } });
```

### Search Scores and Relevance Sorting

To determine which documents best match a search query, MongoDB computes a **text score** for each document during execution. The score represents the relevance of the document relative to the search term, taking into account factors like term frequency and field weights. To sort results by relevance, applications must project the text score using the `$meta` operator:

```javascript
db.articles.find(
   { $text: { $search: "database performance" } },
   { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } });
```

While self-managed text indexes are highly useful for basic search requirements, they have several notable limitations:

* A collection can have **at most one text index**.
* Text indexes are heavy and can significantly degrade write performance.
* They do not support advanced features like fuzzy matching, autocomplete, or synonyms out of the box.

### Cloud-Native Search: Atlas Search

For enterprise applications requiring robust, production-grade search experiences, **Atlas Search** is the recommended architecture [1]. Atlas Search integrates the database seamlessly with **Apache Lucene**, a industry-standard, high-performance information retrieval library, running as a co-located service alongside MongoDB within the Atlas environment.

```
┌────────────────────────────────────────────────────────┐
│                     MongoDB Atlas                      │
│                                                        │
│  ┌──────────────────┐            ┌──────────────────┐  │
│  │  MongoDB Daemon  │ ◄─────────►│  Lucene Search   │  │
│  │     (mongod)     │  Sync via  │   Engine (Tailable│  │
│  │                  │  Oplog     │     Cursor)      │  │
│  └──────────────────┘            └──────────────────┘  │
└────────────────────────────────────────────────────────┘
```

#### Key Advantages of Atlas Search over Legacy Text Indexes

* **Dynamic and Custom Analyzers**: Allows precise control over tokenization, stemming, character filtering, and multi-language parsing.
* **Fuzzy Search**: Handles typos and spelling variations seamlessly using Levenshtein distance algorithms.
* **Autocomplete and Synonyms**: Powers search-as-you-type inputs and maps search intents across distinct vocabulary mappings.
* **Rich Faceted Navigation**: Computes real-time facet counts for filtering search results dynamically (e.g., e-commerce category sidebars).
* **Unified API**: Queries are executed directly within the MongoDB Aggregation Pipeline using the `$search` stage, eliminating the need to synchronize data manually with an external Elasticsearch cluster.

### References

[1] [Atlas Search Overview](https://www.mongodb.com/docs/atlas/atlas-search/overview/) - Documentation on cloud-native Apache Lucene integration.
