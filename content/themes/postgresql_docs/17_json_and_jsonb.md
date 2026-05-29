# PostgreSQL
## JSON and JSONB

PostgreSQL provides exceptional support for semi-structured data through two native data types: `json` and `jsonb` [1]. This dual-type approach allows developers to store, query, and index JSON documents directly inside a relational database, combining schema flexibility with ACID guarantees [1] [2].

### `json` vs. `jsonb` Storage and Performance

While both types accept valid JSON strings, their internal physical representations and performance characteristics are fundamentally different [1] [2].

| Metric | `json` (Plain JSON) | `jsonb` (Binary JSON) |
| :--- | :--- | :--- |
| **Storage Format** | Stores an exact text copy of the input JSON string [1] [2] | Stores JSON in a decomposed, optimized binary format [1] [2] |
| **Parsing Cost** | Fast insertion (no conversion); parsing occurs on every read [1] [2] | Slower insertion (parsing cost); extremely fast reads [1] [2] |
| **Whitespace** | Preserves original whitespace and formatting [1] [2] | Strips redundant whitespace [1] [2] |
| **Key Ordering** | Preserves the original order of object keys [1] [2] | Normalizes and reorders keys for fast binary search [1] [2] |
| **Duplicate Keys** | Preserves duplicate keys (only the last is typically read) [1] [2] | Keeps only the last value for any duplicate key [1] [2] |
| **Indexing** | Cannot be indexed directly (except via expression indexes) [1] [2] | Supports robust indexing via GIN, B-Tree, and Hash [1] [2] |

* **Key Recommendation:** Always use **`jsonb`** for production application development, unless you have a specific requirement to preserve exact formatting and key ordering.

### Querying JSONB

PostgreSQL provides specialized operators and functions to extract values, check containment, and traverse JSON paths [1] [2].

```sql
-- Sample table with a jsonb column
CREATE TABLE user_profiles (
    id serial PRIMARY KEY,
    metadata jsonb
);

-- Insert a document
INSERT INTO user_profiles (metadata) VALUES 
('{"name": "Alice", "role": "Admin", "skills": ["SQL", "Python"], "contact": {"email": "alice@db.com"}}');
```

#### Key JSONB Operators:
* **`->` (Extract as JSON):** Returns the field value as a JSON/JSONB object [1].
* **`->>` (Extract as Text):** Returns the field value as plain text [1].
* **`#>` (Extract Path as JSON):** Traverses a nested path, returning a JSON/JSONB object [1].
* **`#>>` (Extract Path as Text):** Traverses a nested path, returning plain text [1].
* **`@>` (Contains):** Checks if the left JSONB document contains the right JSONB document [1].

```sql
-- Extract a nested value as text
SELECT metadata->'contact'->>'email' AS email FROM user_profiles;

-- Containment query (extremely fast with GIN indexes)
SELECT * FROM user_profiles WHERE metadata @> '{"role": "Admin"}';
```

### Indexing JSONB Documents

To ensure high-performance queries on large JSONB datasets, PostgreSQL supports specialized indexing strategies [1] [2]:

#### 1. GIN Index (The Default JSONB Index)
A GIN index built over the entire JSONB column indexes every single key, sub-key, and array element within the document, enabling fast arbitrary containment queries [1] [2].
```sql
-- Create a default GIN index on the entire JSONB column
CREATE INDEX idx_user_profiles_metadata ON user_profiles USING GIN (metadata);

-- This query will use the GIN index
SELECT * FROM user_profiles WHERE metadata @> '{"skills": ["SQL"]}';
```

#### 2. JSONB Path Ops GIN Index
A GIN index created with the `jsonb_path_ops` operator class. It is significantly smaller and faster than the default GIN index, but it only supports containment queries (`@>`) [1] [2].
```sql
CREATE INDEX idx_user_profiles_metadata_path ON user_profiles USING GIN (metadata jsonb_path_ops);
```

#### 3. Expression (B-Tree) Index
If your application queries a specific, highly-traversed nested key, a standard B-Tree index built over that specific expression is much smaller and faster than a GIN index [1] [2].
```sql
-- Index a specific nested field as text
CREATE INDEX idx_user_profiles_email ON user_profiles ((metadata->'contact'->>'email'));

-- This query will use the B-Tree index
SELECT * FROM user_profiles WHERE metadata->'contact'->>'email' = 'alice@db.com';
```

---

### References

* [1] [JSONB PostgreSQL: How To Store & Index JSON Data - ScaleGrid](https://scalegrid.io/blog/using-jsonb-in-postgresql-how-to-effectively-store-index-json-data-in-postgresql/)
* [2] [Indexing JSONB in Postgres - Crunchy Data](https://www.crunchydata.com/blog/indexing-jsonb-in-postgres)
