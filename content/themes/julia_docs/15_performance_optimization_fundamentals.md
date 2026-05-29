# Julia
## Performance Optimization Fundamentals

### The Julia Performance Model
Julia is designed to achieve performance comparable to C, C++, and Fortran [1]. However, because Julia is a dynamic language with a JIT compiler, achieving this speed requires developers to understand and respect the compiler's optimization model [2].

Julia's performance relies on **type inference and code specialization**. When a function is called, the compiler infers the concrete types of the arguments and generates specialized native machine code for that specific combination. If the compiler can guarantee **type stability**, it can optimize away runtime checks, bypass dynamic dispatch, and generate tight assembly loops [3].

### Fundamental Performance Rules
To write high-performance Julia code, you must adhere to several fundamental rules:

#### 1. Performance-Critical Code Must Be Inside Functions
Never write performance-critical code in global scope [4]. Code in global scope cannot be easily optimized because global variables can change their type at any time.

#### 2. Avoid Untyped Global Variables
If you must use a global variable, declare it as a constant using `const` [4]. If the global variable must change, annotate its type at the point of use.

```julia
# VERY SLOW (Bad)
global_factor = 2.5
multiply(x) = x * global_factor

# EXTREMELY FAST (Good)
const GLOBAL_FACTOR = 2.5
multiply_fast(x) = x * GLOBAL_FACTOR
```

#### 3. Ensure Type Stability
A function is type-stable if its return type depends solely on the types of its input arguments, not their runtime values [3].

```julia
# Type-Unstable (Bad) - Returns Int or Float64 depending on x
function bad_func(x)
    if x > 0
        return 1
    else
        return 1.0
    end
end

# Type-Stable (Good) - Always returns Float64
function good_func(x)
    if x > 0
        return 1.0
    else
        return 1.0
    end
end
```

#### 4. Pre-allocate Outputs to Avoid Heap Allocations
Allocating memory on the heap is slow and triggers garbage collection. For loops that run millions of times, pre-allocate the output arrays and mutate them in-place [5]. By convention, mutating functions in Julia end with an exclamation mark (`!`).

```julia
# Allocates a new array on every call (Bad)
function compute_squares(x)
    return x .^ 2
end

# Mutates the pre-allocated array in-place, zero allocations! (Good)
function compute_squares!(out, x)
    for i in eachindex(x)
        out[i] = x[i]^2
    end
    return out
end
```

### Performance Diagnostic Tools
Julia provides an outstanding suite of tools to measure, analyze, and diagnose performance bottlenecks:

| Tool / Macro | Purpose | Usage Example |
| :--- | :--- | :--- |
| **`@time`** | Measures execution time, heap allocations, and GC overhead | `@time my_function(x)` |
| **`@allocated`** | Returns the number of bytes allocated by an expression | `@allocated my_function(x)` |
| **`@code_warntype`** | Inspects type stability and highlights type uncertainties | `@code_warntype my_function(x)` |
| **`BenchmarkTools.jl`** | Provides highly accurate benchmarks by running code multiple times | `@btime my_function(x)` |
| **`Profile.jl`** | Standard sampling profiler to find execution bottlenecks | `using Profile; @profile my_function(x)` |
| **`ProfileView.jl`** | Visualizes profiling data as an interactive flame graph | `using ProfileView; ProfileView.view()` |

### Code Introspection Macros
Julia allows you to inspect the compiler's output at various stages of the compilation pipeline:
* **`@code_lowered`**: Shows the simplified, lowered AST [6].
* **`@code_typed`**: Shows the typed AST after type inference.
* **`@code_llvm`**: Shows the generated LLVM Intermediate Representation (IR) [6].
* **`@code_native`**: Shows the actual assembly instructions generated for the host CPU [6].

```julia
# View the native assembly code generated for 1 + 2
@code_native 1 + 2
```

### References
* [1] [Julia Documentation: Performance Tips](https://docs.julialang.org/en/v1/manual/performance-tips/)
* [2] [Unlocking Julia's LLVM JIT Compiler](https://www.youtube.com/watch?v=A0VwcXcAz4o)
* [3] Vitek, J. (2023). [Type Stability in Julia](https://janvitek.org/pubs/artem-phd23.pdf)
* [4] [Julia Documentation: Performance Tips - Avoid global variables](https://docs.julialang.org/en/v1/manual/performance-tips/#Avoid-untyped-global-variables)
* [5] [Julia Documentation: Performance Tips - Pre-allocating outputs](https://docs.julialang.org/en/v1/manual/performance-tips/#Pre-allocating-outputs)
* [6] [Julia Documentation: Interactive Utilities - Code Introspection](https://docs.julialang.org/en/v1/stdlib/InteractiveUtils/#InteractiveUtils)
