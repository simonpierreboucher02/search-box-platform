# Go
## Variables, Constants, and Data Types

### Overview
Go is a strongly, statically typed language. Every variable has a specific type determined at compile time, and types are never implicitly converted. Go provides a rich set of built-in numeric, string, and boolean types, alongside mechanisms for declaring constants and custom types [1].

### Variables
Variables are declared using either the `var` keyword or the short variable declaration operator `:=` [2].

#### Explicit Declaration with `var`
The `var` keyword can specify the type explicitly. If an initial value is omitted, the variable is initialized to its type's **zero value** [2].
```go
var x int          // x is initialized to 0
var s string = "Go" // s is initialized to "Go"
```

#### Short Variable Declaration (`:=`)
Inside functions, the `:=` operator can be used to declare and initialize variables with implicit type inference [2]:
```go
y := 42 // y is inferred as int
```
*Note: `:=` cannot be used at the package level (outside of functions).*

#### Zero Values
In Go, variables are never left uninitialized. If not explicitly assigned, they receive their zero value:

| Type Family | Zero Value |
| :--- | :--- |
| Numeric (`int`, `float64`, etc.) | `0` / `0.0` |
| Boolean (`bool`) | `false` |
| String (`string`) | `""` (empty string) |
| Pointers, Slices, Maps, Channels, Interfaces | `nil` |

### Constants
Constants are declared with the `const` keyword. They must be evaluable at compile time and can only be character, string, boolean, or numeric values [3].

#### Untyped Constants
Constants in Go can be "untyped." An untyped constant possesses a high-precision value but no concrete type until it is used in a context that requires one [3]. This allows constants to be used flexibly without explicit casting:
```go
const Pi = 3.1415926535 // Untyped float constant
var f32 float32 = Pi    // Allowed without casting
var f64 float64 = Pi    // Allowed without casting
```

#### The `iota` Generator
The predeclared identifier `iota` simplifies the definition of incrementing auto-numeric constants within a `const` block [4]:
```go
const (
	Low = iota // 0
	Medium     // 1
	High       // 2
)
```
`iota` can be combined with bitwise operations to define bitmasks:
```go
const (
	Read   = 1 << iota // 1 (0001)
	Write              // 2 (0010)
	Execute            // 4 (0100)
)
```

### Basic Data Types
Go's basic types are categorized into boolean, numeric, and string types [1].

#### Numeric Types
*   **Integers**: Signed (`int8`, `int16`, `int32`, `int64`) and unsigned (`uint8`, `uint16`, `uint32`, `uint64`).
*   **Platform-dependent Integers**: `int` and `uint` are 32 or 64 bits depending on the CPU architecture (usually 64 bits on modern systems).
*   **Aliases**: `byte` is an alias for `uint8`. `rune` is an alias for `int32` (representing a Unicode code point).
*   **Floating-point**: `float32` and `float64` (IEEE 754 standard).
*   **Complex**: `complex64` and `complex128`.

#### Strings
Strings in Go are immutable sequences of bytes, typically representing UTF-8 encoded text [5]. Since strings are immutable, modifying a string creates a new string.
*   **Raw String Literals**: Enclosed in backticks (`` ` ``), they can span multiple lines and do not interpret escape sequences.
*   **Interpreted String Literals**: Enclosed in double quotes (`"`), they interpret escape sequences (like `\n`).

### Type Conversions
Go **never** performs implicit type conversions. You must convert types explicitly, even between compatible types like `int` and `int64` [1]:
```go
var i int = 42
var j int64 = int64(i) // Explicit conversion required
```

### Custom Type Declarations
You can define new types based on existing ones to enforce domain-specific type safety [6]:
```go
type Celsius float64
type Fahrenheit float64

var c Celsius = 100.0
// var f Fahrenheit = c // Compile error: mismatched types!
```

### Best Practices and Idiomatic Design
*   **Use Short Declarations Wisely**: Use `:=` for local variables where the type is obvious. Use `var` when you want to explicitly declare a zero value or when declaring package-level variables.
*   **Group Declarations**: Group related variables or constants in `var` or `const` blocks to improve readability.

### Official References
*   [1] [Go Language Specification: Types](https://go.dev/ref/spec#Types)
*   [2] [Go Language Specification: Variable Declarations](https://go.dev/ref/spec#Variable_declarations)
*   [3] [Go Language Specification: Constant Declarations](https://go.dev/ref/spec#Constant_declarations)
*   [4] [Go Language Specification: Iota](https://go.dev/ref/spec#Iota)
*   [5] [Go Blog: Strings, Runes, and Bytes](https://go.dev/blog/strings)
*   [6] [Go Language Specification: Type Declarations](https://go.dev/ref/spec#Type_declarations)
