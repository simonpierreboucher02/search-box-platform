# Julia
## Type System and Abstract Types

### Characteristics of the Julia Type System
Julia's type system is the structural backbone of the language. It has three primary characteristics [1]:
1. **Dynamic**: Types exist and can be queried, constructed, and modified at runtime.
2. **Nominative**: Subtyping relationships are explicitly declared by name, not inferred from structure or fields (unlike structural subtyping).
3. **Parametric**: Types can be parameterized by other types or values (e.g., `Array{T, N}`), enabling powerful generic programming [2].

### The Type Graph and Inheritance
A unique and fundamental rule of Julia's type system is: **concrete types cannot inherit from other concrete types** [1]. All inheritance relationships must go through **abstract types**.
* Concrete types (e.g., `Int64`, `Float64`, `String`) are final and cannot have subtypes.
* Abstract types (e.g., `Real`, `Integer`) cannot be instantiated, but they act as nodes in the type graph to group related concrete types and define behavior.

This design choice prevents the **"fragile base class"** problem found in traditional object-oriented languages. It decouples the inheritance of *behavior* (methods defined on abstract types) from the inheritance of *data structure* (fields defined in concrete structs) [1].

```
                 Any (Top Type)
                  |
                Number
                  |
                Real
               /    \
       AbstractFloat  Integer
            |         /     \
         Float64   Signed  Unsigned
                     |        |
                   Int64    UInt64
```

### Declaring Abstract Types
Abstract types are declared using the `abstract type` keyword, optionally specifying a supertype using the subtype operator `<:` [3]. If no supertype is specified, the type defaults to subtyping `Any` (the top of the type graph).

```julia
abstract type Asset end
abstract type TangibleAsset <: Asset end
```

### The Subtype Operator (`<:`)
The `<:` operator is used both to declare inheritance in type definitions and as a runtime comparison operator returning a boolean [3].

```julia
julia> Int64 <: Integer
true

julia> Float64 <: Integer
false
```

### Special Types: `Any` and `Union{}`
* **`Any` (Top Type)**: The root of the entire type graph. Every type is a subtype of `Any`, and every value is an instance of `Any` [1].
* **`Union{}` (Bottom Type)**: The nadir of the type graph. It represents the empty set of types. No value can be an instance of `Union{}`, and `Union{}` is a subtype of all other types [1].

### Type Unions
A `Union` type is a special abstract type representing a choice between several specified types [4]. It is highly useful for handling optional values (e.g., `Union{Float64, Nothing}`).

```julia
# A variable of this type can hold either an Int64 or a String
const Identifier = Union{Int64, String}
```

### Parametric Abstract Types
Abstract types can take parameters, allowing you to define parametric hierarchies [2].

```julia
# T is a type parameter restricted to subtypes of Real
abstract type Point2D{T <: Real} end
```

### Type Promotion and Conversion
Julia provides a sophisticated, extensible system for converting values between types and promoting multiple values to a common type during mathematical operations [5].
* **`convert(T, x)`**: Converts value `x` to type `T`.
* **`promote(x, y)`**: Promotes both arguments to a common type, returning a tuple of the converted values.

```julia
# Automatic promotion in addition: Int64 and Float64 promote to Float64
result = 1 + 2.5  # 1 is promoted to 1.0, result is 3.5 (Float64)
```

To extend this system for custom types, you define methods for `Base.convert` and `Base.promote_rule` [5].

```julia
# Custom promotion rule: promoting a custom MyInt with Float64 yields Float64
Base.promote_rule(::Type{MyInt}, ::Type{Float64}) = Float64
```

### References
* [1] [Julia Documentation: Types](https://docs.julialang.org/en/v1/manual/types/)
* [2] [Julia Documentation: Types - Parametric Types](https://docs.julialang.org/en/v1/manual/types/#Parametric-Types)
* [3] [Julia Documentation: Types - Abstract Types](https://docs.julialang.org/en/v1/manual/types/#Abstract-Types)
* [4] [Julia Documentation: Types - Type Unions](https://docs.julialang.org/en/v1/manual/types/#Type-Unions)
* [5] [Julia Documentation: Conversion and Promotion](https://docs.julialang.org/en/v1/manual/conversion-and-promotion/)
