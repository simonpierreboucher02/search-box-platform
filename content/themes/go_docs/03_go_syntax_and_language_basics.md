# Go
## Go Syntax and Language Basics

### Overview
Go's syntax is derived from the C family but has been heavily simplified to maximize readability, parsing efficiency, and maintainability. The language designers intentionally removed redundant symbols, shortened declarations, and streamlined control structures to prevent "syntactic noise" [1].

### Source Code Representation and Structure
Every Go program is constructed from source files encoded in **UTF-8** [2]. A source file consists of:
1.  **Package Clause**: Defines the package to which the file belongs (e.g., `package main`) [3].
2.  **Import Declarations**: Lists the external packages required by the file [4].
3.  **Top-level Declarations**: Declares constants, variables, types, functions, and methods.

```go
package main // Package clause

import (
	"fmt" // Import declaration
)

// Top-level declaration (Function)
func main() {
	fmt.Println("Hello, World!")
}
```

### Lexical Elements and Semicolons
Unlike C or Java, Go developers do not write semicolons to terminate statements. Instead, the Go lexer automatically inserts semicolons at the end of lines using a simple rule: if the last token of a line is an identifier, literal, or certain closing punctuation (like `)`, `}`, `]`), a semicolon is inserted [2].

#### Consequence on Brace Placement
Because of the automatic semicolon insertion, the opening brace of a block (such as a function or control structure) **must** be placed on the same line as the declaration [1]:
```go
// Correct
if x > 0 {
    // ...
}

// Compilation Error! (Semicolon inserted after x > 0)
if x > 0 
{
    // ...
}
```

### Comments
Go supports two styles of comments:
*   **Line comments**: Start with `//` and stop at the end of the line. This is the standard style for documenting code.
*   **Block comments**: Start with `/*` and end with `*/`. Mostly used for package-level documentation or commenting out large sections of code.

### Keywords and Identifiers
Go has a very small keyword footprint—only **25 keywords** that are reserved and cannot be used as identifiers [2]:

| | | | | |
| :--- | :--- | :--- | :--- | :--- |
| `break` | `default` | `func` | `interface` | `select` |
| `case` | `defer` | `go` | `map` | `struct` |
| `chan` | `else` | `goto` | `package` | `switch` |
| `const` | `fallthrough` | `if` | `range` | `type` |
| `continue` | `for` | `import` | `return` | `var` |

Identifiers name program entities (variables, types, functions). An identifier is exported (visible to other packages) if its first character is an **uppercase letter**; otherwise, it is unexported (package-private) [5].

### Core Syntax Features

#### Variables and Constants
Variables can be declared explicitly using the `var` keyword, or implicitly inside functions using the short variable declaration operator `:=` [6]:
```go
var name string = "Go" // Explicit
version := 1.26        // Short declaration (only inside functions)
```

#### Slices and Maps (Basics)
Go provides high-level data structures built into the syntax:
```go
numbers := []int{1, 2, 3}          // Slice literal
scores := map[string]int{"A": 95}  // Map literal
```

#### Control Flow (Basics)
Go has only one looping construct: `for` [7]. It replaces `while` and `do-while` loops:
```go
// Traditional for loop
for i := 0; i < 10; i++ { }

// While-like loop
for x < 10 { }

// Infinite loop
for { }
```

### Idiomatic Syntax Guidelines
*   **Keep Lines Clean**: Avoid unnecessary parentheses. `if`, `for`, and `switch` statements do not require parentheses around their conditions [1].
*   **Use gofmt**: Never format code manually. Always configure your editor to run `gofmt` or `goimports` on save to ensure consistent formatting across the entire ecosystem.

### Official References
*   [1] [Effective Go: Formatting & Semicolons](https://go.dev/doc/effective_go#formatting)
*   [2] [Go Language Specification: Lexical Elements](https://go.dev/ref/spec#Lexical_elements)
*   [3] [Go Language Specification: Package Clause](https://go.dev/ref/spec#Package_clause)
*   [4] [Go Language Specification: Import Declarations](https://go.dev/ref/spec#Import_declarations)
*   [5] [Go Language Specification: Exported Identifiers](https://go.dev/ref/spec#Exported_identifiers)
*   [6] [Go Language Specification: Declarations and Scope](https://go.dev/ref/spec#Declarations_and_scope)
*   [7] [Go Language Specification: For Statements](https://go.dev/ref/spec#For_statements)
