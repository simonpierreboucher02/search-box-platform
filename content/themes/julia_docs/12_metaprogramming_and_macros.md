# Julia
## Metaprogramming and Macros

### The Philosophy of Metaprogramming in Julia
Julia is **homoiconic**: its code is represented as a data structure of the language itself [1]. This Lisp-like quality allows programs to inspect, generate, and transform Julia code at compile time, bypassing the need for separate preprocessors or build steps.

> "Every Julia program starts life as a string. The next step is to parse each string into an object called an expression, represented by the Julia type `Expr`." [1]

### Program Representation: `Expr` and `Symbol`
To manipulate code programmatically, you must understand how Julia represents it internally:
* **`Symbol`**: An interned string identifier (e.g., `:x`, `:+`, `:my_variable`). In expressions, symbols represent variable names or function calls [2].
* **`Expr`**: A structured object representing a node in the Abstract Syntax Tree (AST). It consists of:
  * `.head`: A symbol identifying the kind of expression (e.g., `:call`, `:(=)`, `:block`).
  * `.args`: A vector of arguments, which can be symbols, literals, or other `Expr` objects [1].

```julia
# Quoting code to create an Expr object
ex = :(2x + 1)
println(typeof(ex))  # Expr
println(ex.head)     # :call
```

### Quoting, Interpolation, and Evaluation
* **Quoting (`:()` or `quote-end`)**: Converts a block of code into an unevaluated `Expr` object [1].
* **Interpolation (`$`)**: Evaluates a variable or expression and inserts its value directly into a quoted expression [1].
* **Evaluation (`eval()`)**: Evaluates an `Expr` object at global scope in the current module [1].

```julia
x_val = 10
# Interpolating the value of x_val into the quoted expression
ex = :($x_val + y)  # Evaluates to :(10 + y)
```

### Macros: Compile-Time Code Transformers
A **macro** is a special function that takes an unevaluated `Expr` (and optionally symbols or literals) as input, transforms it, and returns a new `Expr` which is then compiled in place of the macro call [3]. Macros are prefixed with `@`.

```julia
# Defining a simple macro to measure execution time
macro my_time(ex)
    return quote
        local t0 = time_ns()
        local val = $(esc(ex))  # Escape to prevent hygiene issues
        local t1 = time_ns()
        println("Elapsed time: ", (t1 - t0) / 1e9, " seconds")
        val
    end
end

# Usage
@my_time sleep(1.0)
```

### Macro Hygiene and Escaping
By default, Julia macros are **hygienic**: they automatically rename variables generated inside the macro to prevent them from accidentally overwriting variables in the calling scope [3]. 

However, if a macro needs to access or modify variables from the caller's environment, you must explicitly **escape** them using `esc()`. Failing to escape variables when necessary is the most common bug in macro development.

| Concept | Macro Behavior | Code Pattern | Purpose |
| :--- | :--- | :--- | :--- |
| **Hygienic (Default)** | Renames local variables | `x = 1` | Prevents variable pollution and name clashes |
| **Escaped** | Keeps original names | `$(esc(x)) = 1` | Allows the macro to read/write variables in caller's scope |

### Advanced Metaprogramming: Code Generation
Metaprogramming is heavily used in Julia to automate repetitive code patterns (boilerplate) or generate optimized mathematical formulas at compile time.

```julia
# Generating methods for multiple operators in a loop
for op in (:+, :-, :*, :/)
    @eval begin
        # Dynamically defines a custom method for each operator
        operate(::Type{MyType}, x, y) = $op(x, y)
    end
end
```

### References
* [1] [Julia Documentation: Metaprogramming](https://docs.julialang.org/en/v1/manual/metaprogramming/)
* [2] [Julia Documentation: Metaprogramming - Symbols](https://docs.julialang.org/en/v1/manual/metaprogramming/#Symbols)
* [3] [Julia Documentation: Metaprogramming - Macros](https://docs.julialang.org/en/v1/manual/metaprogramming/#Macros)
