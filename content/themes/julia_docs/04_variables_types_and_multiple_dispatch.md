# Julia
## Variables, Types, and Multiple Dispatch

### The Core Paradigm: Multiple Dispatch
Multiple dispatch is Julia's defining programming paradigm and its "secret sauce" [1]. In traditional object-oriented languages (like Python, Java, or C++), dispatch is **single dispatch**: the method invoked is determined at runtime by the type of the single "receiver" object (the object before the dot, e.g., `obj.method(arg)`).

In Julia, **multiple dispatch** means that the specific method executed is determined at runtime based on the combined types of **all** arguments passed to the function [2]. This matches mathematical operations perfectly, where the behavior of an operator (e.g., `+`) depends on both the left and right operands.

```julia
struct Dog end
struct Cat end

# Defining different methods for the same function name
meet(a::Dog, b::Dog) = "The dogs play together"
meet(a::Dog, b::Cat) = "The dog chases the cat"
meet(a::Cat, b::Dog) = "The cat hisses at the dog"
meet(a::Cat, b::Cat) = "The cats ignore each other"

# Runtime dispatch based on both argument types
println(meet(Dog(), Cat())) # Output: "The dog chases the cat"
```

### The Relationship Between Variables and Types
In Julia, **variables are completely untyped**; they are merely names bound to values in a given scope [3]. Only the **values** themselves have types.
* A variable can be bound to an integer, and later rebound to a string (unless annotated within a local scope).
* When a variable is annotated with a type in a local scope (e.g., `local x::Int8`), it forces any assigned value to be converted to that type using `convert()` [3].

```julia
julia> x = 42        # x is bound to an Int64 value
julia> typeof(x)
Int64

julia> x = "Hello"   # x is rebound to a String value
julia> typeof(x)
String
```

### Dynamic vs. Static Aspects of the Type System
Julia's type system is dynamic, nominative, and parametric [3]. 
* **Dynamic**: Types are evaluated and manipulated at runtime. Types are first-class objects in the language.
* **Nominative**: Type relationships are explicitly declared (e.g., `struct MyType <: AbstractType`), not inferred from structure (unlike Go or TypeScript).
* **Parametric**: Types can take parameters (e.g., `Vector{Float64}` is a vector of 64-bit floats), enabling code reuse without sacrificing performance [3].

### Internal Mechanisms of Multiple Dispatch
When a function is called, the Julia runtime performs the following steps to execute the correct code:
1. **Method Lookup**: The runtime queries the function's method table to find all methods that match the types of the arguments.
2. **Specificity Sorting**: The methods are sorted by specificity. A method with more specific argument types (e.g., `f(::Int64)`) takes precedence over a method with more abstract types (e.g., `f(::Integer)` or `f(::Any)`).
3. **Compilation**: If the most specific method has not been compiled yet for these exact argument types, the JIT compiler compiles a specialized native machine code version [4].
4. **Caching**: The compiled method is cached in the method table. Subsequent calls with the same argument types bypass lookup and compilation, executing the cached native code directly [4].

### Type Stability and Performance
Type stability is the cornerstone of high-performance Julia code [5]. A function is **type-stable** if the compiler can deduce the concrete return type of the function based *solely* on the types of its input arguments.

If a function is type-stable, the compiler can allocate memory on the stack and generate tight, inlined assembly instructions. If a function is **type-unstable** (e.g., it returns an `Int` or a `Float64` depending on a runtime condition), the compiler must generate generic code, box the values (allocate them on the heap), and perform dynamic runtime dispatch, which is orders of magnitude slower.

#### Unstable vs. Stable Code Example
```julia
# TYPE-UNSTABLE (Bad)
# The return type depends on the VALUE of x, not its type.
function unstable_sqrt(x)
    if x < 0
        return "negative"  # Returns String
    else
        return sqrt(x)     # Returns Float64
    end
end

# TYPE-STABLE (Good)
# The return type is always Float64 (or throws an error).
function stable_sqrt(x)
    if x < 0
        throw(DomainError(x, "x must be non-negative"))
    else
        return sqrt(x)
    end
end
```

### Diagnostics: `@code_warntype`
Julia provides built-in macros to inspect compiler behavior and check for type stability. The most important of these is `@code_warntype` [6]. It displays the lowered, typed AST of a function call, highlighting any type instabilities (represented as `Any` or `Union`) in red (in terminal/REPL).

```julia
# Inspecting the type stability of stable_sqrt with a Float64 input
@code_warntype stable_sqrt(4.0)
```

### References
* [1] [The Unreasonable Effectiveness of Multiple Dispatch](https://www.youtube.com/watch?v=kc9HwsxE1OY)
* [2] [Julia Documentation: Methods](https://docs.julialang.org/en/v1/manual/methods/)
* [3] [Julia Documentation: Types](https://docs.julialang.org/en/v1/manual/types/)
* [4] [The Julia Compilation Process](https://testsubjector.github.io/blog/2020/03/26/The-Julia-Compilation-Process)
* [5] Vitek, J. (2023). [Type Stability in Julia](https://janvitek.org/pubs/artem-phd23.pdf)
* [6] [Julia Documentation: Performance Tips - Tools](https://docs.julialang.org/en/v1/manual/performance-tips/#Tools)
