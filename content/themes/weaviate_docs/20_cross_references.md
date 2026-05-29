# Weaviate
## 20. Cross-References

**Cross-references** model relationships between objects in different (or the same) collections, similar to foreign keys in relational databases or edges in a graph. They let you link, for example, an `Article` to its `Author`, and traverse those links in queries.

### Defining a Reference Property

Add a reference property to a collection, pointing at a target collection.

```python
import weaviate
from weaviate.classes.config import Configure, Property, DataType, ReferenceProperty

client = weaviate.connect_to_local()

# Target collection
client.collections.create(
    "Author",
    properties=[Property(name="name", data_type=DataType.TEXT),
                Property(name="country", data_type=DataType.TEXT)],
)

# Source collection with a reference to Author
client.collections.create(
    "Article",
    properties=[Property(name="title", data_type=DataType.TEXT)],
    references=[ReferenceProperty(name="writtenBy", target_collection="Author")],
)
client.close()
```

### Creating References Between Objects

```python
articles = client.collections.use("Article")
authors = client.collections.use("Author")

author_id = authors.data.insert({"name": "Ada Lovelace", "country": "UK"})
article_id = articles.data.insert({"title": "On computing"})

# Link the article to the author
articles.data.reference_add(
    from_uuid=article_id,
    from_property="writtenBy",
    to=author_id,
)
```

### Adding References in Batch

```python
with articles.batch.dynamic() as batch:
    batch.add_reference(
        from_uuid=article_id,
        from_property="writtenBy",
        to=author_id,
    )
```

### Querying with References

Retrieve linked objects using `QueryReference`.

```python
from weaviate.classes.query import QueryReference

res = articles.query.fetch_objects(
    return_references=[
        QueryReference(
            link_on="writtenBy",
            return_properties=["name", "country"],
        )
    ],
    limit=5,
)
for o in res.objects:
    print(o.properties["title"])
    for ref in o.references["writtenBy"].objects:
        print("   by", ref.properties["name"])
```

### Filtering on Referenced Properties

You can filter source objects by properties of their referenced objects:

```python
from weaviate.classes.query import Filter

res = articles.query.near_text(
    query="mathematics history",
    filters=Filter.by_ref("writtenBy").by_property("country").equal("UK"),
    limit=10,
)
```

### Multi-Target and Many References

- A reference property can point to a **single target collection** (typical) or be configured as **multi-target**.
- An object can hold **many** references on the same property (one-to-many), each added with `reference_add`.

```python
# Replace all references on a property
articles.data.reference_replace(
    from_uuid=article_id,
    from_property="writtenBy",
    to=[author_id_1, author_id_2],
)

# Delete a single reference
articles.data.reference_delete(
    from_uuid=article_id, from_property="writtenBy", to=author_id_1)
```

### GraphQL Traversal

```graphql
{
  Get {
    Article(limit: 5) {
      title
      writtenBy {
        ... on Author { name country }
      }
    }
  }
}
```

### Performance Considerations

- Cross-references are **not free**: resolving them adds lookups, and reference filters traverse the inverted index.
- For read-heavy paths, consider **denormalizing** frequently accessed fields onto the source object instead of resolving references at query time.
- References do **not** affect vectorization unless you explicitly include referenced data.
- Weaviate is not a graph database; deep multi-hop traversals are limited compared to dedicated graph engines.

### Key Takeaways

- Cross-references link objects across (or within) collections like foreign keys.
- Define with `ReferenceProperty`; create links with `reference_add`.
- Retrieve linked data with `QueryReference`; filter via `Filter.by_ref`.
- Denormalize hot fields when reference resolution becomes a bottleneck.

### References

- Cross-references: https://docs.weaviate.io/weaviate/manage-objects/cross-references
- Reference filters: https://docs.weaviate.io/weaviate/search/filters
