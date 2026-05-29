# Julia
## Functions and Method Dispatch

### Functions vs. Methods
In Julia, it is critical to distinguish between a **generic function** and a **method** [1]:
* **Generic Function**: An abstract concept representing a named operation or mapping. It is a single object that maps a name to a collection of behaviors (e.g., `+`, `show`, `fit`).
* **Method**: A concrete implementation of a generic function for a specific combination of argument types. A single generic function can have dozens or even hundreds of distinct methods [2].

```julia
# A generic function is created automatically when we define a method
f(x::Float64) = x^2   # Method 1 of generic function f
f(x::Int) = x * 2     # Method 2 of generic function f
```

### Method Definition Syntax
Julia offers multiple ways to define functions and methods, catering to different use cases:

#### Standard Syntax
Best for multi-line functions with complex logic:
```julia
function calculate_area(width::Real, height::Real)
    area = width * height
    return area
end
```

#### Compact (Assignment) Syntax
Excellent for short, single-expression mathematical functions:
```julia
f(x, y) = x^2 + y^2
```

#### Anonymous Functions
Functions without names, useful as arguments to higher-order functions:
```julia
# Syntax 1: Using ->
x -> x^2 + 1

# Syntax 2: Compact block
map(x -> x^2, [1, 2, 3])
```

### Argument Handling and Features
Julia's function signatures are highly flexible, supporting optional arguments, keyword arguments, and varargs.

#### Optional Arguments
Positional arguments with default values. Defining a function with optional arguments automatically generates multiple methods behind the scenes [3].
```julia
# Generates two methods: greet(name) and greet(name, greeting)
function greet(name, greeting="Hello")
    return "$greeting, $name!"
end
```

#### Keyword Arguments
Arguments specified by name, separated from positional arguments by a semicolon (`;`) in the function signature [3]. **Keyword arguments do not participate in multiple dispatch**; they are processed at runtime or resolved statically if type-stable.
```julia
function plot_point(x, y; color="blue", size=5)
    # color and size are keyword arguments
end
plot_point(1.0, 2.0, color="red")
```

#### Varargs (Variable Number of Arguments)
Indicated by three dots (`...`). It allows a function to accept an arbitrary number of positional arguments [4].
```julia
# x is bound to a tuple containing all passed arguments
sum_all(x...) = sum(x)
```

### Parametric Methods
Methods can be parameterized by type variables, allowing you to restrict arguments relative to each other or extract type parameters for use inside the function body [5].

```julia
# Ensures both arguments have the EXACT same type T, which must be a subtype of Number
function add_identical(x::T, y::T) where {T <: Number}
    return x + y
end
```

### Function Call Pipeline and Composition
Julia provides elegant operators for functional programming workflows:
* **Function Composition (`∘`)**: Combines two functions mathematically (e.g., `(f ∘ g)(x)` is equivalent to `f(g(x))`) [6].
* **Piping Operator (`|>`)**: Passes the output of one expression as the first argument to the next function [6].

```julia
# Composition
double_and_square = (x -> x^2) ∘ (x -> 2x)
println(double_and_square(3)) # (2*3)^2 = 36

# Piping
result = 1:5 |> sum |> sqrt  # sqrt(sum(1:5)) = 3.8729...
```

### Overloading Operators
In Julia, operators (like `+`, `-`, `*`) are simply generic functions with special syntax. You can extend them to work with your own custom types by importing them from `Base` and defining new methods [7].

```julia
import Base: +

struct Point
    x::Float64
    y::Float64
end

# Overloading the + operator for Point structs
+(p1::Point, p2::Point) = Point(p1.x + p2.x, p1.y + p2.y)
```

### References
* [1] [Julia Documentation: Methods](https://docs.julialang.org/en/v1/manual/methods/)
* [2] [The Unreasonable Effectiveness of Multiple Dispatch](https://www.youtube.com/watch?v=kc9HwsxE1OY)
* [3] [Julia Documentation: Functions](https://docs.julialang.org/en/v1/manual/functions/)
* [4] [Julia Documentation: Functions - Varargs Functions](https://docs.julialang.org/en/v1/manual/functions/#Varargs-Functions)
* [5] [Julia Documentation: Methods - Parametric Methods](https://docs.julialang.org/en/v1/manual/methods/#Parametric-Methods)
* [6] [Julia Documentation: Functions - Function composition and piping](https://docs.julialang.org/en/v1/manual/functions/#Function-composition-and-piping)
* [7] [Julia Documentation: Methods - Redefining Operators](https://docs.julialang.org/en/v1/manual/methods/#Redefining-Operators)
