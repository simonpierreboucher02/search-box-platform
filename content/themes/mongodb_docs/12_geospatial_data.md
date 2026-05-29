# MongoDB
## Geospatial Data

### Geospatial Data Representations

MongoDB supports rich geospatial queries, allowing applications to store, index, and query location-based data efficiently. Geospatial data is represented using two distinct models:

#### Legacy Coordinate Pairs

Flat, two-dimensional coordinate pairs stored as an array or sub-document (e.g., `[longitude, latitude]`). This model is used for flat-plane geometries (Euclidean space) using the **`2d` index**.

#### GeoJSON Objects

The industry-standard format for representing geographic shapes on a spherical surface (the Earth's WGS84 ellipsoid) using the **`2dsphere` index** [1]. GeoJSON objects are represented as nested BSON documents specifying a `type` and a list of `coordinates`.

```javascript
// GeoJSON Point representation
{
   type: "Point",
   coordinates: [ 2.3522, 48.8566 ] // [ Longitude, Latitude ] - order is critical!
}
```

### Supported GeoJSON Geometries

MongoDB supports several GeoJSON geometry types to represent different geographic features:

* **`Point`**: A single geographic location.
* **`LineString`**: A path consisting of two or more coordinate points.
* **`Polygon`**: A closed shape representing a geographic area (supports holes inside the polygon).
* **`MultiPoint` / `MultiLineString` / `MultiPolygon`**: Collections of points, lines, or areas.

### Geospatial Indexing

To optimize geospatial queries, specialized indexes must be defined on the coordinate fields:

* **`2dsphere` Index**: Supports queries that calculate geometries on a spherical Earth. It is highly recommended for all modern geographic applications.
* **`2d` Index**: Supports queries on flat, two-dimensional coordinate planes. Ideal for virtual grids, game maps, or warehouse layouts.

```javascript
// Create a 2dsphere index on the location field
db.places.createIndex({ location: "2dsphere" });
```

### Advanced Geospatial Query Operators

MongoDB provides a comprehensive suite of query operators to perform spatial analysis:

* **`$near`**: Finds points within a specified distance of a target coordinate, returning results sorted by proximity.
* **`$geoWithin`**: Selects documents with geometries that fall entirely within a specified bounding shape (e.g., a circle or polygon). It does not sort results.
* **`$geoIntersects`**: Selects documents with geometries that intersect with a specified GeoJSON geometry (ideal for checking if a route crosses a boundary).

```javascript
// Find places within 5 kilometers of Paris, sorted by proximity
db.places.find({
   location: {
      $near: {
         $geometry: { type: "Point", coordinates: [ 2.3522, 48.8566 ] },
         $maxDistance: 5000 // Distance in meters
      }
   }
});
```

### Aggregation and Distance Calculation

For advanced geospatial workflows requiring precise distance calculations or coordinate transformations, the `$geoNear` aggregation stage is utilized. This stage must be the first stage in the aggregation pipeline and outputs documents containing a calculated distance field:

```javascript
db.places.aggregate([
   {
      $geoNear: {
         near: { type: "Point", coordinates: [ 2.3522, 48.8566 ] },
         distanceField: "calculatedDistance",
         spherical: true,
         maxDistance: 10000
      }
   }
]);
```

### References

[1] [Geospatial Queries](https://www.mongodb.com/docs/manual/geospatial-queries/) - MongoDB manual on geospatial indexing and operators.
