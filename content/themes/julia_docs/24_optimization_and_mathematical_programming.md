# Julia
## Optimization and Mathematical Programming

### Optimization in Julia: JuMP and SciML
Julia is an industry-standard language for operations research, mathematical programming, and optimization [1]. It features two distinct, world-class paradigms:
1. **Algebraic Modeling Languages (JuMP.jl)**: Best for constrained optimization (linear, mixed-integer, quadratic, conic, and non-linear programming) [2].
2. **Scientific Machine Learning (Optimization.jl)**: Best for unconstrained or bound-constrained continuous optimization, especially in machine learning and parameter estimation [3].

### Constrained Optimization with JuMP.jl
**`JuMP.jl`** is a domain-specific modeling language for mathematical optimization [2]. It allows users to write down optimization problems using standard algebraic notation, and then translates them into solver-specific formats at compile time, achieving speed matching native C/C++ solvers.

JuMP is solver-agnostic; a single model can be solved using open-source solvers (like HiGHS, Ipopt, Cbc) or commercial solvers (like Gurobi, CPLEX, Mosek) simply by changing the optimizer argument [2].

```julia
using JuMP, HiGHS

# Define an optimization model using the HiGHS solver
model = Model(HiGHS.Optimizer)

# Define decision variables
@variable(model, x >= 0)
@variable(model, y >= 0)

# Define constraints
@constraint(model, x + 2y <= 10)
@constraint(model, 3x + y <= 15)

# Define objective function (Maximize 3x + 5y)
@objective(model, Max, 3x + 5y)

# Solve the optimization problem
optimize!(model)

# Retrieve results
println("Optimal x: ", value(x))
println("Optimal y: ", value(y))
```

### Continuous Optimization with Optimization.jl
For fitting models, training neural networks, or solving continuous non-linear optimization problems, the SciML ecosystem provides **`Optimization.jl`** [3]. It acts as a unified interface wrapping a massive variety of optimization backends (including Optim.jl, NLopt.jl, and evolutionary algorithms), with native support for **Automatic Differentiation (AD)** [4].

```julia
using Optimization, OptimizationOptimJL

# Define an objective function to minimize (Rosenbrock function)
rosenbrock(u, p) = (1.0 - u[1])^2 + 100.0 * (u[2] - u[1]^2)^2

u0 = [-1.2, 1.0]  # Initial guess
prob = OptimizationProblem(rosenbrock, u0)

# Solve using L-BFGS with automatic differentiation!
sol = solve(prob, LBFGS())
```

### Automatic Differentiation (AD)
Julia is unique in its support for high-performance automatic differentiation, which calculates exact mathematical gradients of arbitrary Julia code without symbolic math or finite-difference approximations [4].
* **Forward-Mode AD (`ForwardDiff.jl`)**: Best for functions with few input variables [5].
* **Reverse-Mode AD (`Zygote.jl` / `Enzyme.jl`)**: Best for functions with thousands or millions of inputs (like neural network loss functions) [6].

### References
* [1] Bezanson, J., Edelman, A., Karpinski, S., & Shah, V. B. (2017). [Julia: A fresh approach to numerical computing](https://doi.org/10.1137/141000671). SIAM Review, 59(1), 65-98.
* [2] [JuMP.jl: Modeling language for mathematical optimization](https://jump.dev/JuMP.jl/stable/)
* [3] [Optimization.jl: Unified optimization package for Julia](https://github.com/SciML/Optimization.jl)
* [4] [The State of Julia for Scientific Machine Learning](https://arxiv.org/html/2410.10908v1)
* [5] [JuliaDiff/ForwardDiff.jl: Forward-mode automatic differentiation](https://github.com/JuliaDiff/ForwardDiff.jl)
* [6] [FluxML/Zygote.jl: Source-to-source automatic differentiation](https://github.com/FluxML/Zygote.jl)
