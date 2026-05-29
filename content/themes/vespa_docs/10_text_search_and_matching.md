# Vespa
## 10. Text Search And Matching

Before any document can be ranked, it must **match**. Vespa's text-matching subsystem turns raw strings into searchable tokens through linguistic processing, then supports a rich set of matching modes and operators. Matching (recall) and ranking (precision) are deliberately separate concerns.

### The Linguistic Pipeline

When a field is indexed with `index`, its text passes through:

1. **Tokenization** — split text into tokens on language-appropriate boundaries.
2. **Normalization** — fold accents/diacritics, unify Unicode forms.
3. **Lowercasing** — case folding (unless `match: cased`).
4. **Stemming** — reduce words to a base form (`running` → `run`), so queries match inflected variants.

The same pipeline runs on query terms, so index and query representations align. Language can be set per document via `set_language` in indexing or detected automatically.

```
field body type string {
    indexing: summary | index
    index: enable-bm25
    stemming: shortest        # or: best | multiple | none
}
```

### Match Modes

| Mode | Declaration | Behavior |
|------|-------------|----------|
| **text** | default for `index` | Full linguistic tokenization & stemming |
| **word** | `match { word }` | Whole value is one token; no tokenizing |
| **exact** | `match { exact }` | Exact byte match (good for codes/IDs) |
| **prefix** | query annotation | Prefix matching |
| **gram** | `match { gram gram-size: 3 }` | N-gram (substring / CJK / fuzzy) |
| **cased** | `match { cased }` | Case-sensitive matching |

### Matching Operators In YQL

```sql
-- term match (linguistic)
select * from doc where body contains "running"   -- also matches "run", "runs"

-- phrase: terms adjacent and in order
select * from doc where body contains phrase("machine", "learning")

-- prefix
select * from doc where title contains ({prefix:true}"head")

-- substring / fuzzy via n-grams (requires gram field)
select * from doc where name_gram contains "eadpho"

-- fuzzy edit-distance matching
select * from doc where name contains ({maxEditDistance:2}fuzzy("hedphones"))
```

### weakAnd: The Default Web-Search Operator

`weakAnd` (WAND) retrieves the top documents by term score **without** requiring every term to match, while efficiently skipping documents that cannot reach the score threshold. It is far cheaper than a strict `and` of an OR-set and the standard choice for free-text relevance.

```sql
select * from doc
where weakAnd(body contains "wireless", body contains "noise", body contains "cancelling")
```

The `userQuery()` parser typically emits `weakAnd` for multi-term queries by default.

### Stop-Words And Term Importance

Rather than a fixed stop-word list, Vespa relies on **BM25/IDF**: common terms naturally contribute little to the score. You can also attach per-term **weights** and use `rank()` to mark terms that should influence ranking but not matching.

```sql
select * from doc
where rank(weakAnd(body contains "headphones"), body contains "premium")
```

Here only the first argument drives recall; the rest only feed ranking features.

### Filtering vs. Ranking Terms

Combine a **structured filter** (attribute) with **text matching** (index). The filter narrows recall cheaply; the text terms drive relevance:

```sql
select * from product
where category contains "audio"
  and weakAnd(title contains "wireless", title contains "earbuds")
```

Mark filter-only terms so they do not pollute relevance with `{ranked:false}` annotations.

### Linguistics Configuration

Vespa ships with a default linguistics component (OpenNLP-based). You can configure stemming strategy, customize tokenization, or plug a custom linguistics component for specialized languages. Per-field `stemming` and `normalizing` settings override defaults.

### Match Features For Debugging

Expose matching diagnostics with `match-features` in the rank profile to see which terms matched and their contributions, invaluable for relevance tuning.

```
rank-profile debug {
    first-phase { expression: bm25(title) }
    match-features { bm25(title) nativeRank(title) }
}
```

### Key Takeaways

- Indexed text goes through **tokenize → normalize → lowercase → stem**; queries get the same treatment.
- **Match modes** (`text`, `word`, `exact`, `gram`, `cased`) control granularity; n-grams enable substring/fuzzy.
- **`weakAnd`** is the efficient default for multi-term relevance retrieval.
- Separate **filter terms** (attributes) from **ranking terms**; use `rank()` and `{ranked:false}` to control which terms affect recall vs. score.

### References

- Text matching: https://docs.vespa.ai/en/text-matching.html
- Linguistics: https://docs.vespa.ai/en/linguistics.html
- Query language reference: https://docs.vespa.ai/en/reference/query-language-reference.html
