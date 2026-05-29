# Julia
## Parallel Computing

### The Parallel Computing Paradigm
Julia was designed from its inception with parallel and high-performance computing in mind [1]. Unlike many languages where parallelism is an afterthought or requires external libraries, Julia provides native primitives for parallel execution at multiple levels of abstraction [2].

Julia's parallel computing model is divided into three primary paradigms:

| Paradigm | Level | Memory Model | Use Case |
| :--- | :--- | :--- | :--- |
| **Multithreading** | Instruction & Core | Shared Memory | Multi-core CPU optimization, task-parallelism, loop parallelization [3]. |
| **Distributed Computing** | Process & Machine | Shared-Nothing (Message Passing) | Cluster computing, multi-node supercomputers, cloud deployment [4]. |
| **GPU Computing** | Co-processor | Heterogeneous Memory | Massively parallel array operations, deep learning, simulation [5]. |

### Task-Based Parallelism (Coroutines)
At the heart of Julia's parallel runtime is **task-based parallelism**, implemented via lightweight "green threads" called **Tasks** (coroutines) [3].
* Tasks are managed by Julia's runtime scheduler, not the operating system.
* They are highly lightweight; you can spawn millions of Tasks simultaneously with minimal memory overhead.
* Tasks are cooperative: they run on an available OS thread until they yield (e.g., waiting for I/O, a timer, or a lock) or finish, allowing the scheduler to run another Task [3].

```julia
# Spawning a task to run asynchronously
t = @task begin
    sleep(1)
    println("Task finished!")
end

# Schedule the task to run
schedule(t)
```

### Channels for Safe Inter-Task Communication
Because Tasks can run concurrently on different threads, communicating via shared mutable variables is highly dangerous and causes data races [3]. Julia provides **`Channel`s** as a thread-safe, blocking queue for communication [6].
* `put!(channel, value)`: Adds a value to the channel (blocks if the channel is full).
* `take!(channel)`: Removes and returns a value from the channel (blocks if the channel is empty).

```julia
# Create a buffered channel holding up to 10 integers
chan = Channel{Int}(10)

# Task 1: Producer
@async for i in 1:5
    put!(chan, i)
end

# Task 2: Consumer
@async for i in 1:5
    val = take!(chan)
    println("Consumed: ", val)
end
```

### Heterogeneous and GPU Computing
Julia's compiler is uniquely capable of compiling native Julia code directly to GPU assembly (CUDA, ROCm, or OneAPI) [5].
* **CUDA.jl**: Allows writing CUDA kernels and manipulating GPU arrays in pure Julia, achieving performance identical to native C/C++ CUDA [7].
* **KernelAbstractions.jl**: A high-level package that allows writing platform-independent GPU kernels that can compile and run on CUDA, AMD (ROCm), Intel, or standard CPU threads without modification [8].

```julia
using CUDA
# Move array to GPU memory
x_gpu = cu([1.0, 2.0, 3.0])
# Execute element-wise math on GPU cores!
y_gpu = sin.(x_gpu)
```

### References
* [1] Bezanson, J., Edelman, A., Karpinski, S., & Shah, V. B. (2017). [Julia: A fresh approach to numerical computing](https://doi.org/10.1137/141000671). SIAM Review, 59(1), 65-98.
* [2] [Julia Documentation: Parallel Computing](https://docs.julialang.org/en/v1/manual/parallel-computing/)
* [3] [Julia Documentation: Multi-Threading](https://docs.julialang.org/en/v1/manual/multi-threading/)
* [4] [Julia Documentation: Distributed Computing](https://docs.julialang.org/en/v1/manual/distributed-computing/)
* [5] [JuliaGPU: GPU computing in Julia](https://juliagpu.org/)
* [6] [Julia Documentation: Multi-Threading - Channels](https://docs.julialang.org/en/v1/manual/multi-threading/#Channels)
* [7] [JuliaGPU/CUDA.jl: CUDA programming in Julia](https://github.com/JuliaGPU/CUDA.jl)
* [8] [JuliaGPU/KernelAbstractions.jl: Heterogeneous programming in Julia](https://github.com/JuliaGPU/KernelAbstractions.jl)
