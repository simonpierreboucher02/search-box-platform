# TigerGraph
## 7. Accumulators and Parallel Computation

**Accumulators** are GSQL's signature feature and the mechanism behind TigerGraph's parallel computation. They are runtime variables that **accumulate values during traversal**, safely aggregating contributions from many parallel threads without explicit locking. Mastering accumulators is the key to writing efficient graph algorithms.

### What Is an Accumulator?

An accumulator is a typed container with a defined **accumulation operator** (`+=`). When many edges or vertices are processed in parallel during an `ACCUM` clause, each thread's `+=` contribution is merged according to the accumulator's semantics (sum, max, list-append, etc.). This makes parallel aggregation **declarative and thread-safe**.

Two operators apply:

- `=` **assignment**: sets/resets the accumulator's value.
- `+=` **accumulation**: merges a new value per the accumulator's type-specific rule.

### Accumulator Scopes

| Prefix | Scope | Lifetime |
|--------|-------|----------|
| `@@name` | **Global** | One value for the whole query. |
| `@name` | **Vertex-attached** | One independent value per vertex. |
| `@name` on edge alias | **Edge-attached** | One value per edge (declared/used with the edge alias). |

```sql
SumAccum<INT> @@totalEdges;     # global
SumAccum<INT> @vertexDegree;    # vertex-attached
```

### Accumulator Types

| Accumulator | Behavior of `+=` |
|-------------|------------------|
| `SumAccum<INT/FLOAT/DOUBLE>` | Numeric addition. |
| `SumAccum<STRING>` | String concatenation. |
| `MaxAccum<T>` | Keeps the maximum value seen. |
| `MinAccum<T>` | Keeps the minimum value seen. |
| `AvgAccum` | Maintains a running average. |
| `OrAccum` (`BOOL`) | Logical OR (a "sticky" flag). |
| `AndAccum` (`BOOL`) | Logical AND. |
| `BitwiseOrAccum` / `BitwiseAndAccum` | Bitwise combine. |
| `ListAccum<T>` | Appends to an ordered list (allows duplicates). |
| `SetAccum<T>` | Adds to a set (de-duplicated). |
| `BagAccum<T>` | Multiset (duplicates kept, unordered). |
| `MapAccum<K, V>` | Merges into a map; nesting V with another accumulator combines per key. |
| `HeapAccum<Tuple>(capacity, field [ASC|DESC])` | Bounded top-K heap, kept sorted. |
| `GroupByAccum<...>` | Group-by aggregation with nested accumulators per group. |
| `ArrayAccum<T>` | Fixed-size indexed array of accumulators. |

### Example: Degree with Vertex Accumulators

```sql
CREATE QUERY degrees() FOR GRAPH Social {
  SumAccum<INT> @deg;

  R = SELECT s
      FROM Person:s -(Friendship:e)- Person:t
      ACCUM s.@deg += 1;          # each matched edge adds 1, in parallel

  PRINT R[R.@deg];
}
```

### Example: Global Aggregation

```sql
CREATE QUERY graphStats() FOR GRAPH Social {
  SumAccum<INT>    @@edgeCount = 0;
  MaxAccum<INT>    @@maxAge = 0;
  AvgAccum         @@avgAge;
  SetAccum<STRING> @@genders;

  V = SELECT s FROM Person:s
      ACCUM @@maxAge += s.age,         # MaxAccum keeps the largest
            @@avgAge += s.age,         # running mean
            @@genders += s.gender;     # de-duplicated set

  E = SELECT s FROM Person:s -(Friendship:e)- Person:t
      ACCUM @@edgeCount += 1;

  PRINT @@edgeCount, @@maxAge, @@avgAge, @@genders;
}
```

### Example: Top-K with HeapAccum

```sql
CREATE QUERY topInfluencers(INT k) FOR GRAPH Social {
  TYPEDEF TUPLE <STRING name, INT deg> Ranked;
  HeapAccum<Ranked>(k, deg DESC) @@top;   # bounded, auto-sorted
  SumAccum<INT> @deg;

  D = SELECT s FROM Person:s -(Friendship)- Person:t
      ACCUM s.@deg += 1;

  D = SELECT s FROM D:s
      POST-ACCUM @@top += Ranked(s.name, s.@deg);

  PRINT @@top;
}
```

### Example: MapAccum for Grouped Counts

```sql
CREATE QUERY countByGender() FOR GRAPH Social {
  MapAccum<STRING, SumAccum<INT>> @@byGender;   # nested accumulator

  V = SELECT s FROM Person:s
      ACCUM @@byGender += (s.gender -> 1);       # sums per key

  PRINT @@byGender;   # e.g. {"M": 1203, "F": 1188, "unknown": 42}
}
```

### ACCUM vs. POST-ACCUM Timing

This is the most important parallelism concept:

- **`ACCUM`** runs **once per matched edge** (the cross-product of the traversal pattern), executed **in parallel**. Use it to gather contributions across edges.
- **`POST-ACCUM`** runs **once per vertex**, **after all ACCUM work for the iteration completes**. Use it to read finalized accumulator values and compute per-vertex results or write attributes.

```sql
SumAccum<DOUBLE> @received;

R = SELECT t
    FROM   Account:s -(Transfer:e)-> Account:t
    ACCUM  t.@received += e.amount        # parallel sum across incoming edges
    POST-ACCUM
      IF t.@received > 100000 THEN
        t.status = "high_volume"          # read final value, write once
      END;
```

### Building PageRank with Accumulators

The classic illustration of accumulator-based parallel computation:

```sql
CREATE QUERY pageRank(FLOAT damping, INT maxIter) FOR GRAPH G {
  SumAccum<FLOAT> @score = 1.0;
  SumAccum<FLOAT> @received;
  SumAccum<INT>   @outDeg;

  All = {Page.*};
  All = SELECT s FROM All:s -(Link:e)-> Page:t
        ACCUM s.@outDeg += 1;                       # compute out-degree

  WHILE maxIter > 0 LIMIT maxIter DO
    All = SELECT s FROM All:s -(Link:e)-> Page:t
          ACCUM t.@received += s.@score/(s.@outDeg) # distribute score
          POST-ACCUM
            s.@score = (1-damping) + damping*s.@received,
            s.@received = 0;                         # reset for next iter
  END;

  PRINT All[All.@score];
}
```

### Performance Notes

- Prefer `SetAccum`/`MapAccum` over `ListAccum` when you do not need duplicates or order, to reduce memory.
- Reset vertex accumulators (`@a = 0`) between iterations of `WHILE` loops to avoid carryover.
- Keep heavy work in `ACCUM` (parallel) rather than serial post-processing.
- Bounded `HeapAccum` avoids materializing then sorting a huge list for top-K.

### Key Takeaways

- **Accumulators** are typed, parallel-safe aggregation variables; `+=` merges contributions per type, `=` assigns/resets.
- Scopes: **global `@@`**, **vertex-attached `@`**, and **edge-attached `@`** (via the edge alias).
- A rich type set covers numerics (`SumAccum`, `Max/MinAccum`, `AvgAccum`), booleans (`Or/AndAccum`), collections (`List/Set/Bag/MapAccum`), and `HeapAccum`/`GroupByAccum`/`ArrayAccum`.
- **`ACCUM` runs per matched edge in parallel; `POST-ACCUM` runs once per vertex afterward** — this timing is central to correct, fast algorithms.
- Iterative algorithms like **PageRank, BFS, and community detection** are expressed naturally by accumulating across edges and resetting per iteration.
