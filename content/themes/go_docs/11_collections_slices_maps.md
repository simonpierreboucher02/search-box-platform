# Go
## Collections, Slices, and Maps

### Overview
Go provides three core built-in collection types: **arrays**, **slices**, and **maps**. While arrays have fixed sizes, slices represent dynamic, flexible views over arrays. Maps are highly optimized, built-in hash tables. Understanding the internal mechanics of slices and maps is critical for writing high-performance, memory-efficient Go applications [1].

### Arrays
An array is a numbered sequence of elements of a single type with a **fixed length** defined at compile time [2]. Because the length is part of the array's type, `[5]int` and `[10]int` are entirely distinct, incompatible types.
```go
var a [5]int // Declares an array of 5 integers, initialized to 0
```
*Note: In Go, arrays are value types. Assigning an array to another or passing it to a function copies the entire array contents.*

### Slices: Dynamic Views over Arrays
A slice is a dynamically sized, flexible view into the elements of an array [3]. Slices are reference-like types; modifying a slice's elements modifies the underlying array.

#### Internal Structure of a Slice
A slice value is a small, **three-word header** containing [3] [4]:
1.  **Pointer**: Points to the first element of the underlying array.
2.  **Length (`len`)**: The number of elements currently in the slice.
3.  **Capacity (`cap`)**: The total number of elements in the underlying array starting from the slice's first element.

```
+--------------------------------------------+
|                Slice Header                |
|  +------------------+  +-----+  +-------+  |
|  | Pointer to Array |  | Len |  | Cap   |  |
|  +------------------+  +-----+  +-------+  |
+--------------------------|--------|--------+
                           v        v
                     [ 1, 2, 3, 4, 5 ] (Underlying Array)
```

#### Instantiating Slices
Slices can be created using slice literals, slicing existing arrays/slices, or the built-in `make` function [3]:
```go
s1 := []int{1, 2, 3}          // Slice literal
s2 := make([]int, 5, 10)      // Length: 5, Capacity: 10
s3 := s1[1:3]                 // Slice of s1 (index 1 to 2)
```

#### Appending and Capacity Growth
The built-in `append` function adds elements to a slice. If the underlying array has sufficient capacity, `append` updates the underlying array and increments the slice's length. If the capacity is exceeded, Go allocates a **new, larger array**, copies the data, and returns a new slice pointing to the new array [3]:
```go
var s []int
s = append(s, 1, 2, 3) // Capacity grows dynamically
```
*Note: The capacity growth factor is typically $2.0$ for small slices and decreases to approximately $1.25$ as slices grow larger to prevent memory fragmentation.*

### Maps: Built-in Hash Tables
A map is an unordered collection of key-value pairs where keys must be comparable [5]. Maps are implemented as highly optimized hash tables under the hood.

#### Instantiating and Modifying Maps
```go
// Create a map using make (preferred)
scores := make(map[string]int)

// Add/Update keys
scores["Alice"] = 95

// Delete keys
delete(scores, "Alice")
```

#### The "Comma OK" Idiom
Retrieving a non-existent key from a map returns the value type's zero value. To safely check if a key actually exists, use the "comma ok" idiom [1]:
```go
score, ok := scores["Bob"]
if !ok {
	fmt.Println("Key does not exist")
}
```

#### Internal Mechanics and Concurrency
*   **No Concurrency Safety**: Go maps are **not thread-safe**. Concurrent read/write or write/write operations on a map will trigger a fatal runtime panic [6]. For concurrent map operations, use `sync.Mutex` or `sync.Map`.
*   **Unordered Iteration**: Go intentionally randomizes map iteration order using `for range` to prevent developers from relying on a specific order [5].

### Memory Leak Pitfalls

#### 1. Slices and Large Arrays
If you slice a small segment of a massive array or slice, the entire underlying array remains pinned in memory, preventing garbage collection [3].
```go
// Pitfall: The massive array remains in memory
func GetHeader(filename string) []byte {
	data, _ := os.ReadFile(filename) // data is massive
	return data[:4] // Entire data slice is pinned
}

// Solution: Copy the required data
func GetHeaderSafe(filename string) []byte {
	data, _ := os.ReadFile(filename)
	header := make([]byte, 4)
	copy(header, data[:4]) // Releases the massive data array
	return header
}
```

#### 2. Map Memory Reclamation
Deleting keys from a map does not release the underlying hash buckets or memory. The map's memory footprint will remain at its peak size. To reclaim memory, you must discard the map entirely and let the GC collect it.

### Official References
*   [1] [Effective Go: Slices & Maps](https://go.dev/doc/effective_go#data)
*   [2] [Go Language Specification: Array Types](https://go.dev/ref/spec#Array_types)
*   [3] [Go Blog: Go Slices: usage and internals](https://go.dev/blog/slices-usage-and-internals)
*   [4] [Go Language Specification: Slice Types](https://go.dev/ref/spec#Slice_types)
*   [5] [Go Blog: Go maps in action](https://go.dev/blog/maps)
*   [6] [Go Frequently Asked Questions (FAQ): Map Concurrency](https://go.dev/doc/faq#atomic_maps)
