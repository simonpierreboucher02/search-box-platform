# JanusGraph
## 7. Gremlin Traversal Language

**Gremlin** is the graph traversal language of **Apache TinkerPop**, and it is the native query language of JanusGraph. A Gremlin query is a **traversal**: a lazy, composable chain of **steps** that flows traversers (objects) from one set of graph elements to another. This chapter covers the core step vocabulary, filtering, projection, mutation, and patterns you will use daily.

### The Traversal Source

Everything starts from a `GraphTraversalSource`, conventionally `g`:

```groovy
g = graph.traversal()                 // embedded
g = traversal().withRemote(conn)      // remote (driver)
```

A traversal is **lazy** until a **terminal step** (`next()`, `toList()`, `iterate()`, `count()`) pulls results.

### Starting and Moving Through the Graph

```groovy
g.V()                          // all vertices (use only with an index/limit!)
g.V(123)                       // vertex by id
g.V().has('person','name','alice')   // by label + indexed property
g.E()                          // all edges

// Vertex -> edge -> vertex movement
g.V().has('name','alice').out('knows')        // out-adjacent vertices via 'knows'
g.V().has('name','alice').in('knows')         // in-adjacent vertices
g.V().has('name','alice').both('knows')       // either direction
g.V().has('name','alice').outE('knows').inV() // explicit edge then vertex
```

| Step       | Meaning                                  |
|------------|------------------------------------------|
| `out(l)`   | Outgoing adjacent vertices via label `l` |
| `in(l)`    | Incoming adjacent vertices               |
| `both(l)`  | Adjacent vertices, either direction      |
| `outE/inE/bothE` | Incident edges                     |
| `inV/outV/otherV/bothV` | From an edge to a vertex    |

### Filtering

```groovy
import static org.apache.tinkerpop.gremlin.process.traversal.P.*

g.V().has('age', gt(21))                       // predicate
g.V().has('age', between(21, 40))
g.V().has('name', within('alice','bob'))
g.V().hasLabel('person').has('age', gte(18))
g.V().has('name','alice').where(out('knows').count().is(gt(2)))   // nested filter
g.V().has('name','alice').not(out('knows').has('name','carol'))
```

### Projection and Shaping Results

```groovy
g.V().hasLabel('person').values('name')                 // property values
g.V().hasLabel('person').valueMap('name','age')         // map of properties
g.V().hasLabel('person').elementMap()                   // id, label, properties
g.V().hasLabel('person')
   .project('person','friends')
   .by('name')
   .by(out('knows').values('name').fold())

g.V().has('name','alice').as('a')
   .out('knows').as('b')
   .select('a','b').by('name')
```

### Aggregation, Grouping, Ordering, Limiting

```groovy
g.V().hasLabel('person').count()
g.V().hasLabel('person').values('age').mean()
g.V().hasLabel('person').groupCount().by('age')
g.V().hasLabel('person').group().by('age').by('name')
g.V().hasLabel('person').order().by('age', desc).limit(10).values('name')
g.V().hasLabel('person').dedup().count()
```

### Path and Repeat (Multi-Hop) Traversals

```groovy
// Friends-of-friends, up to 2 hops, excluding self
g.V().has('name','alice')
   .repeat(out('knows').simplePath())
   .times(2)
   .dedup()
   .values('name')

// Shortest-path-style: reach 'carol' within 4 hops, return the path
g.V().has('name','alice')
   .repeat(out('knows').simplePath())
   .until(has('name','carol').or().loops().is(4))
   .has('name','carol')
   .path().by('name')

// Emit intermediate results
g.V(aliceId).repeat(out()).times(3).emit().path()
```

### Branching and Choice

```groovy
g.V().hasLabel('person').choose(values('age').is(gte(18)),
                                constant('adult'),
                                constant('minor'))

g.V().has('name','alice')
   .union(out('knows').values('name'),
          out('worksAt').values('name'))
```

### Mutating the Graph

```groovy
// Add vertices and edges
alice = g.addV('person').property('name','alice').property('age',30).next()
bob   = g.addV('person').property('name','bob').next()
g.addE('knows').from(alice).to(bob).property('since',2020).iterate()

// Upsert pattern (idempotent create)
g.V().has('person','name','carol')
   .fold()
   .coalesce(unfold(),
             addV('person').property('name','carol'))
   .iterate()

// Update / drop
g.V().has('name','bob').property('age', 26).iterate()
g.V().has('name','bob').drop().iterate()
g.E().hasLabel('knows').has('since', lt(2000)).drop().iterate()

graph.tx().commit()
```

### Side-Effects and `sack`

```groovy
// Accumulate a running value along a traversal with sack()
g.withSack(0).V(aliceId)
   .repeat(outE('owes').sack(sum).by('amount').inV())
   .times(2)
   .sack()
```

### Performance-Critical Gremlin Rules

- **Never run unbounded `g.V()`** in OLTP — always start from an **indexed `has()`** or a known id, and apply `limit()`.
- Put the **most selective `has()` filter first** so JanusGraph picks the best index.
- Prefer **`hasLabel(...).has(key, value)`** patterns that map to a composite index.
- Use **`profile()`** to see which index (if any) was used and where time is spent:

```groovy
g.V().has('person','name','alice').out('knows').profile().next()
```

- Use **`explain()`** to inspect the traversal strategies applied:

```groovy
g.V().has('person','name','alice').out('knows').explain()
```

### Gremlin from Application Code (Java)

```java
GraphTraversalSource g = graph.traversal();
List<String> names = g.V().has("person", "name", "alice")
                         .out("knows").<String>values("name")
                         .toList();
```

### Key Takeaways

- A Gremlin query is a **lazy chain of steps** over a `GraphTraversalSource` (`g`), realized by a terminal step like `toList()`/`next()`/`iterate()`.
- Move with **`out/in/both`** (and edge forms), filter with **`has`/`where`/`P` predicates**, shape with **`valueMap`/`project`/`select`**, and aggregate with **`count`/`group`/`order`**.
- Multi-hop logic uses **`repeat().times()/until().emit()`** with **`simplePath()`** to avoid cycles; mutate with **`addV`/`addE`/`property`/`drop`** and the **`fold().coalesce(...)` upsert** pattern.
- Always start from an **indexed filter or id**, never an unbounded `g.V()`, and use **`profile()`/`explain()`** to confirm index usage.
