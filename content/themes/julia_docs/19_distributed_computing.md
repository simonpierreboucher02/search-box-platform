# Julia
## Distributed Computing

### Distributed Computing Architecture
Julia's **distributed computing** model is based on a **shared-nothing (message passing)** architecture [1]. Unlike multithreading, where threads share a single memory space, distributed computing runs multiple independent Julia processes (workers), each with its own isolated memory space.

This architecture allows Julia to scale from a single multi-core laptop to massive supercomputing clusters and cloud networks [2]. Processes communicate by sending messages, serializing variables, and executing remote calls over TCP/IP sockets or cluster managers.

### Managing Worker Processes
The standard library `Distributed` provides functions to manage worker processes [3].

```julia
using Distributed

# Add 4 local worker processes on the current machine
addprocs(4)

# Check the active worker process IDs
println(workers())  # e.g., [2, 3, 4, 5]
```

### Remote Calls and Code Execution
Because worker processes have isolated memory, you must explicitly load code and variables on all processes.

#### The `@everywhere` Macro
Executes a statement or imports a package on **all** active processes [4].
```julia
# Load a package and define a function on all worker processes
@everywhere using LinearAlgebra
@everywhere compute_norm(x) = norm(x)
```

#### `@spawnat` and `remotecall`
Spawns an expression to run asynchronously on a specific worker process, returning a `Future` [4].
```julia
# Spawn a calculation on worker 2
future_val = @spawnat 2 heavy_calculation(100)

# Fetch the result (blocks until the worker finishes)
result = fetch(future_val)
```

### Distributed Data Parallelism: `@distributed`
For simple loop parallelization across processes, Julia provides the `@distributed` macro [5]. It is highly efficient for map-reduce patterns because it can automatically perform reduction operations (like `+` or `*`) across workers.

```julia
# Safe, race-free parallel sum across multiple processes
total_sum = @distributed (+) for i in 1:1000000
    sin(i)^2 + cos(i)^2
end
```

### Distributed Data Structures
Managing data across separate processes requires specialized structures:
* **`SharedArray`**: A special array type that maps a block of memory into the virtual memory of multiple local processes using system shared memory (`mmap`). This allows local workers to read and write to the same array without serialization overhead, combining the performance of shared memory with the process isolation of distributed computing [6].
* **`Dagger.jl`**: A powerful framework for distributed out-of-core computation. It builds a dynamic Directed Acyclic Graph (DAG) of computations and schedules tasks across processes and machines, acting as Julia's native equivalent to Dask or Apache Spark [7].

```julia
using SharedArrays
# Shared memory array accessible by all local workers without serialization!
shared_data = SharedArray{Float64}(1000000)
```

### References
* [1] [Julia Documentation: Distributed Computing](https://docs.julialang.org/en/v1/manual/distributed-computing/)
* [2] Bezanson, J., Edelman, A., Karpinski, S., & Shah, V. B. (2017). [Julia: A fresh approach to numerical computing](https://doi.org/10.1137/141000671). SIAM Review, 59(1), 65-98.
* [3] [Julia Documentation: Distributed Computing - Cluster Managers](https://docs.julialang.org/en/v1/manual/distributed-computing/#Cluster-Managers)
* [4] [Julia Documentation: Distributed Computing - Code Availability and Loading Packages](https://docs.julialang.org/en/v1/manual/distributed-computing/#Code-Availability-and-Loading-Packages)
* [5] [Julia Documentation: Distributed Computing - Parallel Map and Loops](https://docs.julialang.org/en/v1/manual/distributed-computing/#Parallel-Map-and-Loops)
* [6] [Julia Documentation: Shared Arrays](https://docs.julialang.org/en/v1/stdlib/SharedArrays/)
* [7] [JuliaParallel/Dagger.jl: A framework for out-of-core and parallel task scheduling](https://github.com/JuliaParallel/Dagger.jl)
