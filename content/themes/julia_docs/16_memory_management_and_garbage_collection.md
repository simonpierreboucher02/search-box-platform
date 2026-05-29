# Julia
## Memory Management and Garbage Collection

### The Memory Model: Stack vs. Heap
Julia's memory management model is designed to minimize heap allocations by maximizing stack allocations [1]. Understanding the distinction between the stack and the heap is critical for writing zero-allocation, high-performance code.

#### The Stack
* **Characteristics**: Extremely fast, automatically managed, fixed-size memory.
* **What goes here**: Immutable values whose size is known at compile time (e.g., primitive numbers like `Float64`, `Int32`, immutable structs, `Tuple`s, and `StaticArrays` like `SVector`) [1].
* **Overhead**: Zero. No garbage collection is needed; memory is freed instantly when the function returns.

#### The Heap
* **Characteristics**: Slower, dynamically allocated, variable-size memory.
* **What goes here**: Mutable objects, arrays whose size can change, strings, dictionaries, and any type-unstable objects whose type is only resolved at runtime [1].
* **Overhead**: High. Requires dynamic allocation (`malloc`) and must be tracked and cleaned up by the Garbage Collector (GC).

### Julia's Garbage Collector (GC)
Julia uses a **generational, copying garbage collector** [2]. 
* **Generational**: It divides objects into generations based on their age (young vs. old). Most objects die young. The GC performs frequent, fast "minor collections" on the young generation, and rare, more expensive "major collections" on the old generation.
* **Multi-threaded GC**: Since Julia 1.10, the GC can run on multiple threads, significantly reducing GC pause times in parallel and multi-threaded applications [3].

### Heap Allocation Pathology
Unexpected heap allocations are almost always a sign of code issues, usually type instability or the creation of unnecessary temporary arrays [4].

```julia
# ALLOCATES HEAP MEMORY (Bad)
# Creating temporary arrays during vector math
function bad_math(x, y)
    return sum(x .+ y .* 2.0)  # Allocates temporary arrays for x .+ y and y .* 2.0
end

# ZERO HEAP ALLOCATIONS (Good)
# Using lazy broadcasting and generators
function good_math(x, y)
    return sum(x[i] + y[i] * 2.0 for i in eachindex(x))
end
```

### Techniques for Minimizing Allocations
To eliminate heap allocations in performance-critical sections:

1. **Use In-place Mutations (`!`)**: Pre-allocate output arrays and mutate them inside loops using the `.` broadcasting operator or explicit loops [4].
2. **Use Views (`@views`)**: Slicing an array (e.g., `A[1:10, :]`) allocates a copy of the slice on the heap. Using a view (e.g., `@views A[1:10, :]` or `view(A, 1:10, :)`) creates a lightweight, zero-allocation pointer wrapper over the original memory [5].
3. **Use Statically-Sized Arrays (`StaticArrays.jl`)**: For small arrays (typically size < 100) used in physics, graphics, or geometry, use `SVector` or `SMatrix`. They are allocated entirely on the stack [6].

```julia
# Allocates a copy on the heap (Bad)
sub_array = A[1:100, :]

# Zero allocations view (Good)
sub_array_view = @views A[1:100, :]
```

### Memory Allocation Analysis
Julia provides a built-in mechanism to track exactly where heap allocations occur in your source code [7].
1. Start Julia with the `--track-allocation=user` flag:
   ```bash
   julia --track-allocation=user script.jl
   ```
2. Run your code to compile and execute the target functions.
3. Exit Julia. This generates `*.mem` files next to your source files.
4. Open the `*.mem` files. Each line of code is annotated with the exact number of bytes allocated on the heap during execution, making it incredibly easy to find and fix memory leaks or instabilities.

### References
* [1] [Julia Documentation: Performance Tips - Measure performance with @time and pay attention to memory allocation](https://docs.julialang.org/en/v1/manual/performance-tips/#Measure-performance-with-@time-and-pay-attention-to-memory-allocation)
* [2] [Julia Documentation: Developer Docs - Garbage Collector](https://docs.julialang.org/en/v1/devdocs/gc/)
* [3] [Julia Documentation: Multi-Threading - Multiple GC Threads](https://docs.julialang.org/en/v1/manual/multi-threading/#Multiple-GC-Threads)
* [4] [Julia Documentation: Performance Tips - Pre-allocating outputs](https://docs.julialang.org/en/v1/manual/performance-tips/#Pre-allocating-outputs)
* [5] [Julia Documentation: Performance Tips - Views](https://docs.julialang.org/en/v1/manual/performance-tips/#Views)
* [6] [StaticArrays.jl: Statically sized arrays for Julia](https://github.com/JuliaArrays/StaticArrays.jl)
* [7] [Julia Documentation: Performance Tips - Memory allocation analysis](https://docs.julialang.org/en/v1/manual/performance-tips/#Memory-allocation-analysis)
