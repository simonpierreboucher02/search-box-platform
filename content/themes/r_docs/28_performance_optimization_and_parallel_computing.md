# R
## Performance Optimization and Parallel Computing

R is an interpreted, single-threaded language that executes calculations primarily in system memory (RAM). While highly flexible, R can suffer from performance bottlenecks when handling large-scale datasets, high-dimensional simulations, or iterative algorithms. Optimizing R code requires a structured, diagnostic approach: profiling to find bottlenecks, vectorizing operations, integrating C++ via `Rcpp`, and parallelizing execution [1]. This document details these techniques.

### 1. Code Profiling and Benchmarking

Never optimize blindly. Always measure execution time and memory allocation to identify the specific lines of code causing the bottleneck [2].

#### Micro-benchmarking
To compare the speed of short, competing code expressions, use the `bench` package [2].

```R
library(bench)

# Comparing vectorized multiplication vs. a loop
x <- runif(1000)
results <- mark(
  vectorized = x * 2,
  loop = {
    out <- numeric(length(x))
    for (i in seq_along(x)) {
      out[i] <- x[i] * 2
    }
    out
  }
)
```

#### Profiling Large Scripts
To profile complete scripts and visualize memory allocation, use the `profvis` package [2].

```R
library(profvis)

# Opens an interactive HTML visualization of code execution bottlenecks
profvis({
  data <- replicate(1000, rnorm(1000))
  means <- apply(data, 2, mean)
})
```

### 2. Integrating C++ with `Rcpp`

For computationally intensive loops that cannot be easily vectorized, writing the bottleneck function in C++ and calling it from R via **`Rcpp`** can result in speedups of several orders of magnitude [3].

```R
library(Rcpp)

# Defining a C++ function inline inside R
cppFunction('
  double sum_cpp(NumericVector x) {
    int n = x.size();
    double total = 0;
    for(int i = 0; i < n; ++i) {
      total += x[i];
    }
    return total;
  }
')

# Calling the C++ function from R (executes at compiled C++ speeds)
sum_cpp(runif(1e6))
```

### 3. Parallel Computing in R

Parallel computing involves dividing a large computation into smaller, independent sub-tasks and executing them simultaneously across multiple CPU cores [4].

#### The `parallel` Package (Base R)
Base R provides the `parallel` package to spawn multiple worker processes [4].

```R
library(parallel)

# 1. Detecting available CPU cores
num_cores <- detectCores() - 1 # Leave one core free for system stability

# 2. Creating a cluster of workers (Windows/Linux/macOS compatible)
cl <- makeCluster(num_cores)

# Exporting variables or packages to the workers
clusterExport(cl, "x")

# 3. Executing a parallel lapply
parallel_results <- parLapply(cl, 1:100, function(i) {
  # Perform heavy simulation
  mean(rnorm(100000))
})

# 4. Always stop the cluster when finished to free system memory
stopCluster(cl)
```

#### The `future` and `future.apply` Ecosystem
The modern **`future`** package provides a unified, user-friendly API for parallel and distributed computing, allowing developers to switch from sequential to parallel execution with a single line of configuration [5].

```R
library(future)
library(future.apply)

# 1. Set the plan to multisession (parallel background R sessions)
plan(multisession, workers = detectCores() - 1)

# 2. Run a parallel map (automatically manages cluster setup and teardown)
results <- future_lapply(1:100, function(i) {
  mean(rnorm(100000))
})

# 3. Revert back to standard sequential execution
plan(sequential)
```

### References

* [1] Gillespie, C., & Lovelace, R. (2016). *Efficient R Programming: A Practical Guide to Smarter Programming*. O'Reilly Media. [https://csgillespie.github.io/efficientR/](https://csgillespie.github.io/efficientR/)
* [2] Wickham, H. (2019). *Advanced R* (2nd ed.). Chapman and Hall/CRC. [https://adv-r.hadley.nz/](https://adv-r.hadley.nz/)
* [3] Eddelbuettel, D., & François, R. (2011). *Rcpp: Seamless R and C++ Integration*. Journal of Statistical Software, 40(8), 1-18. [https://doi.org/10.18637/jss.v040.i08](https://doi.org/10.18637/jss.v040.i08)
* [4] McCallum, Q. E., & Weston, S. (2011). *Parallel R*. O'Reilly Media.
* [5] Bengtsson, H. (2021). *A Unifying Framework for Parallel and Distributed Processing in R using Futures*. The R Journal, 13(2), 208-227. [https://doi.org/10.32614/RJ-2021-048](https://doi.org/10.32614/RJ-2021-048)
