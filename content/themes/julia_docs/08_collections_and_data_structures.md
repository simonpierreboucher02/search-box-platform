# Julia
## Collections and Data Structures

### Built-in Collection Types
Julia provides a powerful, highly optimized set of standard collection types, implemented directly in Julia itself [1]. These collections are parameterized, allowing for type-stable operations and efficient memory layout.

| Collection Type | Syntax | Mutable? | Key Characteristics |
| :--- | :--- | :--- | :--- |
| **Tuple** | `(1, "two", 3.0)` | No | Fixed size, heterogeneous types. Highly optimized by the compiler [2]. |
| **NamedTuple** | `(a=1, b=2.0)` | No | Heterogeneous, fields accessible by name (like lightweight structs) [2]. |
| **Array (Vector/Matrix)** | `[1, 2, 3]`, `[1 2; 3 4]` | Yes | Homogeneous, contiguous memory layout, 1-based indexing [3]. |
| **Dictionary (`Dict`)** | `Dict("A"=>1, "B"=>2)` | Yes | Hash map mapping keys to values. |
| **Set** | `Set([1, 2, 2, 3])` | Yes | Collection of unique elements, backed by a hash table. |

### Memory Layout and Performance of Arrays
Arrays in Julia are represented by the parametric type `Array{T, N}`, where `T` is the element type and `N` is the number of dimensions [3].
* **Contiguous Memory**: If `T` is an `isbits` type (immutable, concrete, contains no pointers—such as `Float64` or `Int32`), the array is stored as a contiguous block of raw memory. This allows the CPU to load data into caches with maximum efficiency.
* **Array of Pointers**: If `T` is an abstract type or a mutable type (e.g., `Array{Real, 1}` or `Array{Any, 1}`), the array stores *pointers* to individually allocated heap objects [4]. This introduces cache misses and garbage collection overhead, significantly degrading performance.

```julia
# EXTREMELY FAST: contiguous 64-bit floats
fast_array = Float64[]

# SLOW: array of pointers to different numeric types
slow_array = Real[]
```

### Iteration Protocol
In Julia, any custom type can become iterable by implementing the iteration protocol [5]. This protocol consists of defining methods for the `iterate` function:
* `iterate(iter)`: Starts the iteration, returning a tuple `(next_item, state)` or `nothing` if empty.
* `iterate(iter, state)`: Continues the iteration, returning `(next_item, new_state)` or `nothing` if finished.

```julia
# Under the hood, a for loop:
for x in collection
    # body
end

# Is lowered by the compiler to:
next = iterate(collection)
while next !== nothing
    (x, state) = next
    # body
    next = iterate(collection, state)
end
```

### Advanced Data Structures in the Ecosystem
While the standard library covers core collections, the broader Julia ecosystem provides highly specialized data structures:
* **DataStructures.jl**: Provides standard computer science data structures like Deques, Stacks, Queues, Accumulators, Circular Buffers, Priority Queues, and Red-Black Trees [6].
* **StaticArrays.jl**: Provides arrays whose sizes are known at compile time (e.g., `SVector{3, Float64}`). Because the size is fixed, the compiler can unroll loops and allocate the array entirely on the stack, bypassing heap allocation. This is critical for high-performance graphics, physics simulations, and linear algebra in 2D/3D space [7].

```julia
using StaticArrays
# Allocated on the stack, no heap allocation overhead!
v = SVector(1.0, 2.0, 3.0)
```

### Common Operations and Workflows
* **Comprehensions**: Elegant syntax to construct collections.
  ```julia
  # Vector comprehension
  squares = [x^2 for x in 1:10 if x % 2 == 0]
  ```
* **Generators**: Similar to comprehensions but evaluated lazily, saving memory.
  ```julia
  # Summing squares without allocating an intermediate array
  total = sum(x^2 for x in 1:1000)
  ```

### References
* [1] [Julia Documentation: Collections and Data Structures](https://docs.julialang.org/en/v1/base/collections/)
* [2] [Julia Documentation: Types - Tuple Types](https://docs.julialang.org/en/v1/manual/types/#Tuple-Types)
* [3] [Julia Documentation: Multi-dimensional Arrays](https://docs.julialang.org/en/v1/manual/arrays/)
* [4] [Julia Documentation: Performance Tips - Avoid containers with abstract type parameters](https://docs.julialang.org/en/v1/manual/performance-tips/#Avoid-containers-with-abstract-type-parameters)
* [5] [Julia Documentation: Interfaces - Iteration](https://docs.julialang.org/en/v1/manual/interfaces/#Iteration)
* [6] [JuliaCollections/DataStructures.jl: Julia implementations of many data structures](https://github.com/JuliaCollections/DataStructures.jl)
* [7] [JuliaArrays/StaticArrays.jl: Statically sized arrays for Julia](https://github.com/JuliaArrays/StaticArrays.jl)
