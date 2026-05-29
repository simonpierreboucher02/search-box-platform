# Julia
## High-Performance Computing (HPC)

### Scaling Julia to Supercomputers
High-Performance Computing (HPC) involves executing massive calculations across thousands of CPU cores and GPUs in clustered environments [1]. Julia's native performance, combined with its advanced parallel and distributed compilation capabilities, makes it uniquely suited for modern supercomputing [2].

In 2017, Julia officially joined C, C++, and Fortran as one of the few languages to achieve **petaflop-scale performance** [3]. The Celeste project processed 178 terabytes of astronomical image data, scaling to 1.3 million threads on 9,300 Intel Xeon Phi nodes on the Cori supercomputer, achieving a peak performance of 1.54 petaflops [3].

### MPI (Message Passing Interface)
The standard communication protocol in supercomputers is MPI. **`MPI.jl`** provides a highly optimized, type-stable wrapper over standard MPI libraries (like OpenMPI, MPICH, or Intel MPI), allowing Julia to execute point-to-point and collective communications across cluster nodes [4].

```julia
using MPI

# Initialize MPI environment
MPI.Init()

comm = MPI.COMM_WORLD
rank = MPI.Comm_rank(comm)
size = MPI.Comm_size(comm)

# Execute collective reduction: sum ranks across all nodes!
val = rank
sum_val = MPI.Allreduce(val, +, comm)

println("Rank $rank: Sum is $sum_val")

MPI.Finalize()
```

### Slurm and Cluster Managers
HPC clusters use job schedulers like Slurm, PBS, or LSF to manage resources. The **`ClusterManagers.jl`** package integrates Julia's distributed computing runtime directly with these schedulers [5]. It allows a Julia master process to submit jobs and dynamically spawn worker processes across allocated cluster nodes.

```julia
using Distributed, ClusterManagers

# Submit a Slurm job to spawn 64 worker processes across cluster nodes!
addprocs(SlurmManager(64))

@everywhere println("Hello from an HPC node!")
```

### SIMD and Vectorization
Modern CPUs feature SIMD (Single Instruction, Multiple Data) registers that can execute math operations on multiple data points simultaneously [6]. Julia's compiler automatically vectorizes code when possible. You can use the `@simd` macro to explicitly instruct the compiler that a loop is safe to vectorize (i.e., contains no loop-carry dependencies) [6].

```julia
function parallel_add!(y, x)
    # Instructs the compiler to generate SIMD vector instructions (e.g., AVX-512)
    @simd for i in eachindex(x)
        y[i] += x[i]
    end
end
```

### References
* [1] [The Julia Programming Language: Parallel Computing](https://julialang.org/packages/)
* [2] Bezanson, J., Edelman, A., Karpinski, S., & Shah, V. B. (2017). [Julia: A fresh approach to numerical computing](https://doi.org/10.1137/141000671). SIAM Review, 59(1), 65-98.
* [3] Regier, J., et al. (2017). [Cataloging the visible universe through petaflop supercomputing](https://arxiv.org/abs/1801.10277). ACM Association for Computing Machinery.
* [4] [JuliaParallel/MPI.jl: MPI wrappers for Julia](https://github.com/JuliaParallel/MPI.jl)
* [5] [JuliaParallel/ClusterManagers.jl: Support for submitting Julia jobs to cluster schedulers](https://github.com/JuliaParallel/ClusterManagers.jl)
* [6] [Julia Documentation: Performance Tips - SIMD Vectorization](https://docs.julialang.org/en/v1/manual/performance-tips/#SIMD-Vectorization)
