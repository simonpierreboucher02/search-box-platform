# Julia
## Julia Syntax and Language Basics

### Core Syntax and Design Philosophy
Julia's syntax is clean, expressive, and highly reminiscent of mathematical notation. It borrows elements from Python (readability, clean blocks), MATLAB (matrix syntax, 1-based indexing), and Lisp (homoiconicity and expressions) [1]. 

A defining syntactic feature of Julia is **optional typing**. You can write entire programs without declaring a single type, and Julia will execute them dynamically. However, adding type annotations allows you to leverage multiple dispatch and enforce structural constraints.

### Variables and Scope
Variables in Julia are dynamic labels bound to values in memory. They do not have types; only the values they point to have types [2].

#### Scope Rules
Julia has lexical scoping, meaning the scope of a variable is determined by its position in the source code.
* **Global Scope**: Variables defined at the top level of a module or file. Global variables are slow unless declared as constants using the `const` keyword [3].
* **Local Scope**: Introduced by functions, loops, `let` blocks, and try-catch blocks.
  * *Soft Scope*: In interactive contexts (like the REPL), loops can read and modify outer global variables. In non-interactive contexts (like running a script), loops require the `global` keyword to modify a global variable inside a loop [4].

```julia
const GRAVITY = 9.81  # Fast, type-stable global constant

function calculate_velocity(t)
    v = GRAVITY * t   # v is local to the function
    return v
end
```

### Basic Data Types
Julia features a rich set of primitive types that map directly to hardware representations:

| Category | Concrete Types | Examples | Notes |
| :--- | :--- | :--- | :--- |
| **Integers** | `Int8`, `Int16`, `Int32`, `Int64`, `Int128` | `42`, `-100` | Default is `Int64` on 64-bit systems |
| **Unsigned** | `UInt8`, `UInt16`, `UInt32`, `UInt64` | `0x0f` | Useful for binary data, hashing |
| **Floating-Point** | `Float16`, `Float32`, `Float64` | `3.14159`, `1e-3` | Default is `Float64` |
| **Boolean** | `Bool` | `true`, `false` | Stored as an 8-bit byte |
| **Characters** | `Char` | `'A'`, `'α'` | Represents a single Unicode codepoint |
| **Strings** | `String` | `"Hello, Julia!"` | UTF-8 encoded, immutable |

### Mathematical Operations and Operators
Julia supports standard mathematical operators with some powerful extensions:
* **Numeric Literal Coefficients**: You can omit the multiplication operator `*` when multiplying a variable by a numeric literal (e.g., `2x + 3y` is equivalent to `2*x + 3*y`) [5].
* **Bitwise Operators**: `&` (AND), `|` (OR), `xor` (XOR), `~` (NOT), `<<` (logical left shift), `>>` (arithmetic right shift).
* **Comparison Operators**: Support chaining (e.g., `0 < x <= 10` is valid and evaluated correctly).

### Control Flow Basics
Julia provides standard control flow constructs:
* **Conditional Blocks**: `if-elseif-else-end`
* **Loops**: `for` and `while`
* **Ternary Operator**: `condition ? true_expression : false_expression`

```julia
# Chained comparison and loop
for x in 1:5
    if x % 2 == 0
        println("$x is even")
    else
        println("$x is odd")
    end
end
```

### String Manipulation and Interpolation
Strings in Julia are enclosed in double quotes `"`. Single quotes `'` are reserved for characters (`Char`).
* **String Interpolation**: Use `$` to evaluate expressions inside strings [6].
* **String Concatenation**: Done using the `*` operator or the `string()` function, *not* the `+` operator.
* **Triple-Quoted Strings**: Used for multi-line strings; they strip common leading indentation.

```julia
name = "Julia"
version = 1.12
# Interpolation
message = "Welcome to $name version $version!" 

# Concatenation
greeting = "Hello " * "World"  # "Hello World"
```

### Element-wise Broadcasting (The Dot Operator)
One of Julia's most powerful syntactic features is **broadcasting**. Affixing a dot (`.`) to any operator or function call instructs Julia to apply that operation element-wise over collections or arrays [7]. This bypasses the need to write explicit loops or allocate temporary intermediate arrays.

```julia
A = [1, 2, 3]
B = [4, 5, 6]

# Element-wise addition
C = A .+ B  # [5, 7, 9]

# Element-wise function application
y = sin.(A)  # Applies sin() to each element of A
```

### References
* [1] [The Julia Programming Language: Home](https://julialang.org/)
* [2] [Julia Documentation: Variables](https://docs.julialang.org/en/v1/manual/variables/)
* [3] [Julia Documentation: Performance Tips - Avoid global variables](https://docs.julialang.org/en/v1/manual/performance-tips/#Avoid-untyped-global-variables)
* [4] [Julia Documentation: Scope of Variables](https://docs.julialang.org/en/v1/manual/variables-and-scoping/)
* [5] [Julia Documentation: Mathematical Operations](https://docs.julialang.org/en/v1/manual/mathematical-operations/)
* [6] [Julia Documentation: Strings](https://docs.julialang.org/en/v1/manual/strings/)
* [7] [Julia Documentation: Multi-dimensional Arrays - Broadcasting](https://docs.julialang.org/en/v1/manual/arrays/#Broadcasting)
