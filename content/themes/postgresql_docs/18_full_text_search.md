# PostgreSQL
## Full Text Search

PostgreSQL features a highly advanced, built-in **Full-Text Search (FTS)** engine [1]. It provides a powerful alternative to external search engines like Elasticsearch or Solr for small-to-medium datasets, allowing developers to perform complex linguistic searches, ranking, and highlighting directly inside the database [1] [2].

### Core FTS Concepts: `tsvector` and `tsquery`

Full-text search in PostgreSQL relies on two specialized data types [1] [2]:

* **`tsvector` (Text Search Vector):** A document optimized for search [1]. It is a sorted list of distinct **lexemes** (words normalized to their linguistic roots, e.g., "running", "runs", and "ran" are all normalized to the lexeme "run") [1]. It also stores the physical positions of the lexemes within the original text to support ranking and phrase matching [1].
* **`tsquery` (Text Search Query):** A search query consisting of search terms combined using boolean operators (`&` for AND, `|` for OR, `!` for NOT, and `<->` for phrase/proximity matching) [1].

```sql
-- Convert plain text to a tsvector (normalizes to lexemes)
SELECT to_tsvector('english', 'The database administrators are tuning the query planner.');
-- Output: 'administr':3 'databas':2 'planner':8 'queri':7 'tune':6

-- Convert a query string to a tsquery
SELECT to_tsquery('english', 'database & planning');
-- Output: 'databas' & 'plan'
```

### The Matching Operator (`@@`)

The **`@@`** operator is used to perform full-text search matching, returning `true` if a `tsvector` matches a `tsquery` [1].

```sql
-- Basic FTS query
SELECT * FROM articles 
WHERE to_tsvector('english', body) @@ to_tsquery('english', 'database & optimization');
```

### Indexing Full-Text Search

Executing `to_tsvector` on the fly for every single row in a large table results in a slow sequential scan [1]. To ensure sub-millisecond search performance, the search vector must be indexed [1] [3].

#### 1. GIN Index with Generated Column (Recommended)
The most robust approach is to define a stored `GENERATED` column of type `tsvector` and build a **GIN** index over it [1]. This ensures the search vector is updated automatically whenever the row is inserted or modified [1].

```sql
-- Create a table with a generated tsvector column
CREATE TABLE documents (
    id serial PRIMARY KEY,
    title text,
    body text,
    search_vector tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(body, '')), 'B')
    ) STORED
);

-- Create a GIN index on the generated column
CREATE INDEX idx_documents_search_vector ON documents USING GIN (search_vector);

-- Query using the index
SELECT title, ts_rank(search_vector, query) AS rank
FROM documents, to_tsquery('english', 'database & query') query
WHERE search_vector @@ query
ORDER BY rank DESC;
```

* **`setweight`:** Assigns a priority weight (`A`, `B`, `C`, or `D`) to different parts of the document [1]. In the example above, matches in the `title` (weight `A`) are ranked higher than matches in the `body` (weight `B`) [1].
* **`ts_rank`:** Computes a relevance score based on lexeme frequency and proximity, allowing results to be sorted by relevance [1].

#### 2. Expression GIN Index
If you want to avoid the storage overhead of a generated column, you can create a GIN index directly over the `to_tsvector` expression [1]:
```sql
CREATE INDEX idx_documents_expr_fts ON documents USING GIN (to_tsvector('english', body));
```

---

### References

* [1] [PostgreSQL Full-Text Search: A Powerful Alternative to Elasticsearch - Medium](https://iniakunhuda.medium.com/postgresql-full-text-search-a-powerful-alternative-to-elasticsearch-for-small-to-medium-d9524e001fe0)
* [2] [Full-Text Search in PostgreSQL - ParadeDB](https://www.paradedb.com/learn/search-in-postgresql/full-text-search)
* [3] [PostgreSQL: Documentation: Preferred Index Types for Text Search](https://www.postgresql.org/docs/current/textsearch-indexes.html)
