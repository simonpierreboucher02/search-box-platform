# Julia
## Composite Types and Data Modeling

### Overview of Composite Types
Composite types (commonly referred to as `struct`s) are the primary mechanism for creating user-defined data structures in Julia [1]. They group named fields together under a single type name, representing a collection of related data.

Unlike traditional object-oriented classes, Julia structs **do not contain methods**. Methods are defined on generic functions outside of the struct, decoupling data modeling from behavioral implementation.

### Immutable vs. Mutable Structs
Julia makes a sharp, performance-critical distinction between immutable and mutable composite types [2].

#### Immutable Structs (`struct`)
By default, structs declared with the `struct` keyword are **immutable**. Once instantiated, the values of their fields cannot be changed.
* **Performance**: Immutable structs have zero runtime overhead. The compiler can store them on the stack or in CPU registers, and they do not require garbage collection.
* **Memory**: They are stored inline inside arrays (contiguous blocks of memory), leading to highly efficient cache usage.

```julia
struct ImmutablePoint
    x::Float64
    y::Float64
end
p = ImmutablePoint(1.0, 2.0)
# p.x = 3.0  # Throws an Error: "type ImmutablePoint is immutable"
```

#### Mutable Structs (`mutable struct`)
Declared using the `mutable struct` keyword. Fields can be reassigned at runtime.
* **Performance**: Mutable structs are allocated on the heap and tracked by the garbage collector. They are represented by pointers, which introduces indirection.
* **Use Case**: Best used when the object represents an entity with a persistent identity whose state changes over time.

```julia
mutable struct MutablePoint
    x::Float64
    y::Float64
end
p_mut = MutablePoint(1.0, 2.0)
p_mut.x = 3.0  # Valid!
```

### Type Parameters in Composite Types
Structs can be parameterized, allowing them to hold fields of generic types without sacrificing performance [3].

```julia
# T is a type parameter
struct ParametricPoint{T <: Real}
    x::T
    y::T
end

# The compiler automatically infers T
p1 = ParametricPoint(1, 2)         # ParametricPoint{Int64}
p2 = ParametricPoint(1.0, 2.0)     # ParametricPoint{Float64}
```

#### Performance Warning: Abstract Fields
A critical performance rule in Julia is to **avoid abstract type annotations in struct fields** [4]. 

```julia
# VERY SLOW (Bad)
struct BadStruct
    x::Real  # Abstract type!
end

# EXTREMELY FAST (Good)
struct GoodStruct{T <: Real}
    x::T     # Concrete type determined at instantiation!
end
```
In `BadStruct`, the field `x` can be any subtype of `Real` (e.g., `Int64`, `Float64`, `BigInt`). Because their memory sizes differ, the compiler cannot know the layout of `BadStruct` in advance. It must store `x` as a pointer (boxing), which ruins type stability and memory layout. In `GoodStruct`, the type parameter `T` resolves to a concrete type at instantiation, allowing the compiler to generate optimal, specialized machine code.

### Constructors
Constructors are functions that create new instances of a composite type [5].

#### Outer Constructors
Standard functions defined outside the struct definition. They provide convenient ways to instantiate a type by wrapping the default constructor.
```julia
struct Time
    hour::Int
    minute::Int
end

# Outer constructor: allows creating Time with just hours (defaults minutes to 0)
Time(hour::Int) = Time(hour, 0)
```

#### Inner Constructors
Defined *inside* the struct block. They have access to the special keyword `new` and are used to enforce invariants or constraints on the fields during instantiation [5].
```julia
struct NormalizedProbability
    p::Float64
    # Inner constructor enforcing 0 <= p <= 1
    function NormalizedProbability(p::Float64)
        if p < 0.0 || p > 1.0
            throw(ArgumentError("Probability must be between 0 and 1"))
        end
        return new(p)
    end
end
```

### Parametric Type Constructors and Outer Constructors
When dealing with parametric structs, you often want to define outer constructors that simplify instantiation:

```julia
struct Measurement{T}
    value::T
    uncertainty::T
end

# Outer constructor to automatically promote mismatched types
Measurement(v::Real, u::Real) = Measurement(promote(v, u)...)
```

### References
* [1] [Julia Documentation: Types - Composite Types](https://docs.julialang.org/en/v1/manual/types/#Composite-Types)
* [2] [Julia Documentation: Types - Mutable Composite Types](https://docs.julialang.org/en/v1/manual/types/#Mutable-Composite-Types)
* [3] [Julia Documentation: Types - Parametric Composite Types](https://docs.julialang.org/en/v1/manual/types/#Parametric-Composite-Types)
* [4] [Julia Documentation: Performance Tips - Avoid fields with abstract type](https://docs.julialang.org/en/v1/manual/performance-tips/#Avoid-fields-with-abstract-type)
* [5] [Julia Documentation: Constructors](https://docs.julialang.org/en/v1/manual/constructors/)
