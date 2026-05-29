# Apache Solr
## 6. Querying and Query Parsers

A query parser turns a user's query string into a Lucene `Query` object. Solr ships several parsers, each suited to different needs. The three you must know are the **Standard (Lucene)** parser, **DisMax**, and **Extended DisMax (eDisMax)**. This chapter covers their syntax, the parameters that control them, and how to debug relevance.

### Selecting a Parser

The `defType` parameter chooses the main query parser; local-params (`{!parser ...}`) can override it per clause.

| `defType` | Parser | Best for |
|-----------|--------|----------|
| `lucene` (default) | Standard | Precise, structured, developer-authored queries. |
| `dismax` | DisMax | Simple, robust end-user search across multiple fields. |
| `edismax` | Extended DisMax | End-user search **plus** full Lucene syntax and boosts. |

### Standard (Lucene) Query Parser

Exposes the full Lucene syntax: field-qualified terms, boolean operators, ranges, wildcards, fuzzy, proximity, and boosts.

```text
# Field-qualified term
q=title:lucene

# Boolean operators (AND, OR, NOT, +, -)
q=title:search AND (category:books OR category:guides)
q=+search -deprecated

# Phrase and proximity (~N = max word distance)
q=title:"enterprise search"
q=title:"enterprise search"~3

# Range queries ([] inclusive, {} exclusive)
q=price:[10 TO 50]
q=created:[2026-01-01T00:00:00Z TO NOW]
q=price:{0 TO 100}

# Wildcards and fuzzy (~ = edit distance)
q=title:lucen*
q=title:roam~2

# Term boosting (^)
q=title:lucene^5 OR description:lucene
```

The downside for end users: a stray `:` or unbalanced quote causes a parse error, and you cannot easily search "the same words across several fields with different weights."

### DisMax Query Parser

**DisMax = Maximum Disjunction.** It is built for raw end-user input: it searches one query string across many fields and is forgiving of syntax. It supports only a simplified subset of Lucene syntax—quotes for phrases and `+`/`-` for mandatory/prohibited terms—so user typos rarely cause errors. A DisMax query produces the **union** of documents matching its subqueries and scores each document with the **maximum** score from any single field plus a tie-breaking increment for additional matches.

Key DisMax parameters:

| Param | Meaning |
|-------|---------|
| `qf` | Query fields with optional boosts, e.g. `title^5 description^2 body`. |
| `pf` | Phrase fields — boost docs where the terms appear as a phrase. |
| `mm` | Minimum-should-match (how many optional clauses must match). |
| `ps` | Phrase slop for `pf`. |
| `qs` | Query slop for explicit user phrases. |
| `tie` | Tie-breaker (0 = pure max; ~0.1 blends in other field scores). |
| `bq` / `bf` | Boost query / boost function (additive boosts). |

```text
# Search "wireless headphones" across title (5x), description (2x), body
q=wireless headphones&defType=dismax&qf=title^5 description^2 body&mm=2<-1 5<80%&pf=title^10&tie=0.1
```

The `mm=2<-1 5<80%` rule reads: "with up to 2 clauses require all; with 5 or more, require 80%."

### Extended DisMax (eDisMax)

eDisMax is the **recommended default for most applications**. It is an improved DisMax that **also accepts full Standard-parser syntax**: boolean operators (`AND`, `OR`, `NOT`, `&&`, `||`), fielded queries (`field:value`), `+`/`-`, and phrase queries—while remaining forgiving via smart partial escaping when syntax is malformed.

Additional eDisMax features:

- **Field aliasing** — expose a friendly field name that maps to several real fields.
- **`boost`** — multiplicative boost function (vs. DisMax's additive `bf`).
- **`uf`** — user fields: restrict which fields users may query explicitly.
- **`pf2` / `pf3`** — bigram/trigram phrase boosting for partial phrase matches.

```text
# Mix free text with an explicit field clause and a multiplicative recency boost
q=sysadmin name:Mike
&defType=edismax
&qf=title^4 description^2 last_name first_name
&f.name.qf=last_name first_name           # 'name:' aliases to these fields
&pf=title^8&pf2=title^4
&boost=recip(ms(NOW,created),3.16e-11,1,1)  # newer docs scored higher
&mm=2<75%
&tie=0.1
```

### Filter Queries (fq)

Filter queries restrict the result set **without affecting scores** and are cached independently in the **filterCache**, making them extremely efficient for repeated, reusable constraints (facet selections, security filters, category navigation).

```text
q=laptop&fq=in_stock:true&fq=price:[100 TO 800]&fq=brand:(Dell OR HP)
```

Because `fq` clauses are cached separately, reusing the same filter across many queries is far cheaper than folding the constraint into `q`.

### Function Queries

Functions compute per-document values usable for scoring or returning as pseudo-fields.

```text
# Return a computed field
fl=id,title,price,discount:product(price,0.9)

# Sort by a function
sort=geodist(location,45.5,-73.6) asc

# Boost recent documents (eDisMax multiplicative boost)
boost=recip(ms(NOW,created),3.16e-11,1,1)
```

Useful functions: `recip`, `product`, `sum`, `scale`, `geodist`, `ms`, `query`, `field`, `if`, `max`, `min`.

### Local Parameters

Local params (`{!...}`) attach parser/options to a single clause:

```text
# Use the term parser (no analysis) for an exact filter
fq={!term f=category}Home & Garden

# Nested query with a different parser
q={!edismax qf='title^5 body'}v=$userQuery&userQuery=open source search

# Geofilter
fq={!geofilt sfield=location pt=45.5,-73.6 d=10}
```

### Pagination: start/rows vs. cursorMark

- `start` + `rows` works for shallow paging but degrades for deep paging (large `start`).
- For deep paging / exports, use **`cursorMark`** with a deterministic sort that includes a unique key:

```text
q=*:*&sort=created desc,id asc&rows=100&cursorMark=*
# Response returns nextCursorMark; pass it as cursorMark on the next request.
```

### Debugging Relevance

Add `debugQuery=true` to see the parsed query and a full BM25 scoring **explanation** per document:

```bash
curl 'http://localhost:8983/solr/products/select?q=laptop&defType=edismax&qf=title^5+body&debugQuery=true'
```

Inspect `debug.parsedquery` to confirm field boosts and `mm` were applied as intended, and `debug.explain` to understand *why* a document scored as it did.

### Key Takeaways

- Choose a parser with **`defType`**: **standard** for structured queries, **DisMax** for forgiving multi-field user search, **eDisMax** for the best of both (recommended default).
- **`qf`/`pf`/`mm`/`tie`/`boost`** are the relevance dials for DisMax/eDisMax.
- Use **`fq`** for reusable constraints—it does not affect scores and is **cached** independently.
- **Function queries** and **local params** unlock computed scoring, geospatial search, and per-clause parser control.
- Use **`cursorMark`** for deep paging and **`debugQuery=true`** to inspect parsing and BM25 scoring.
