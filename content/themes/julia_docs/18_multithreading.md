# Julia
## Multithreading

### Multithreading Architecture
Julia features a sophisticated, task-based multithreading runtime [1]. Unlike traditional OS-level threading where each thread has a fixed stack and high context-switching overhead, Julia uses **M:N hybrid threading**.
* **M** Tasks (lightweight coroutines) are mapped and scheduled dynamically onto **N** operating system threads (worker threads) by Julia's runtime scheduler [2].
* This allows tasks to migrate between OS threads dynamically at yield points, optimizing load balancing across CPU cores [2].

### Starting Julia with Multiple Threads
By default, Julia starts with a single thread. To enable multithreading, you must specify the number of threads before starting Julia:
* **Command Line**:
  ```bash
  julia -t 4       # Start with 4 default worker threads
  julia -t auto    # Automatically match the number of physical CPU cores
  ```
* **Environment Variable**:
  ```bash
  export JULIA_NUM_THREADS=4
  ```

In Julia 1.12, threadpools are split into `:default` (for general computing) and `:interactive` (for responsive user interfaces or high-priority tasks) [3].

```julia
using Base.Threads
println(nthreads(:default))      # Check default pool threads
println(nthreads(:interactive))  # Check interactive pool threads
```

### The `@threads` Macro
The simplest way to parallelize a loop is using the `Threads.@threads` macro [4]. It splits the loop iteration space evenly across available worker threads.

```julia
# Simple parallel loop
a = zeros(10)
Threads.@threads for i in 1:10
    a[i] = Threads.threadid()
end
```

### The `@spawn` Macro (Task Parallelism)
For complex, non-uniform, or dynamic parallel workloads, the `Threads.@spawn` macro is the preferred and more flexible approach [5]. It spawns a new `Task` and schedules it to run on any available worker thread.

```julia
# Spawning tasks dynamically and fetching results
task1 = Threads.@spawn heavy_computation(data1)
task2 = Threads.@spawn heavy_computation(data2)

# Wait for tasks to complete and retrieve values
result1 = fetch(task1)
result2 = fetch(task2)
```

### Thread Safety and Data Races
Because all threads in a Julia process share the same memory space, **writing to the same variable from multiple threads simultaneously causes data races**, which lead to corrupted data, segmentation faults, or crashes [6].

#### Unsafe (Race Condition) Example
```julia
# UNSAFE: Multiple threads writing to 's' simultaneously
function parallel_sum_bad(arr)
    s = 0
    Threads.@threads for x in arr
        s += x  # Race condition!
    end
    return s
end
```

#### Safe Solutions
To avoid data races, use locks or atomic operations [6].

1. **Locks (`ReentrantLock`)**: Ensures that only one thread can execute a block of code at a time.
   ```julia
   const my_lock = ReentrantLock()
   global_counter = 0

   function increment_safe()
       # Ensures exclusive access
       lock(my_lock) do
           global global_counter += 1
       end
   end
   ```
2. **Atomics (`Threads.Atomic`)**: Low-overhead hardware-level atomic operations, ideal for simple counters or accumulators.
   ```julia
   # Safe parallel sum using atomic addition
   function parallel_sum_atomic(arr)
       s = Threads.Atomic{Int}(0)
       Threads.@threads for x in arr
           Threads.atomic_add!(s, x)
       end
       return s[]
   end
   ```

### References
* [1] [Julia Documentation: Multi-Threading](https://docs.julialang.org/en/v1/manual/multi-threading/)
* [2] [Julia Documentation: Multi-Threading - Task Migration](https://docs.julialang.org/en/v1/manual/multi-threading/#Task-Migration)
* [3] [Julia Documentation: Multi-Threading - Threadpools](https://docs.julialang.org/en/v1/manual/multi-threading/#Threadpools)
* [4] [Julia Documentation: Multi-Threading - The @threads Macro](https://docs.julialang.org/en/v1/manual/multi-threading/#The-@threads-Macro)
* [5] [Julia Documentation: Multi-Threading - Task-Parallelism](https://docs.julialang.org/en/v1/manual/multi-threading/#Task-Parallelism)
* [6] [Julia Documentation: Multi-Threading - Communication and data-races between threads](https://docs.julialang.org/en/v1/manual/multi-threading/#Communication-and-data-races-between-threads)
