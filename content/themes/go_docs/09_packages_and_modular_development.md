# Go
## Packages and Modular Development

### Overview
Go uses a simple, highly structured packaging system designed to enforce modularity, manage dependencies, and enable rapid compilation. A **package** is a collection of source files in the same directory compiled together, while a **module** is a collection of related packages versioned and distributed as a single unit [1].

### Package Fundamentals
Every Go source file must begin with a `package` clause [2].
```go
package math // Declares that this file belongs to the math package
```

#### Directory-to-Package Mapping
In Go, all files in a single directory **must** belong to the same package [3]. You cannot have files from different packages in the same directory (with the exception of test files ending in `_test.go`, which can belong to an external test package like `math_test`).

#### Package Naming Conventions
*   Keep package names short, concise, and lowercase.
*   Do not use underscores or mixedCaps (camelCase) [4].
*   The package name should match the base name of its directory. For example, files in `src/encoding/json` belong to package `json`.

### Visibility and Exporting
Go uses a simple, compiler-enforced visibility rule based on letter casing:
*   **Exported Identifiers**: Any identifier (variable, constant, function, struct, interface, method) starting with an **uppercase letter** is exported and visible outside its package [5].
*   **Unexported Identifiers**: Any identifier starting with a **lowercase letter** is unexported and private to the package [5].

```go
package auth

const SessionTimeout = 3600 // Exported
const secretKey = "super-secret" // Unexported (private)
```

### Import Declarations
To use exported identifiers from other packages, import them using their import path [6]:

```go
package main

import (
	"fmt"                 // Standard library package
	"github.com/google/uuid" // External module package
)

func main() {
	id := uuid.New()
	fmt.Println(id)
}
```

#### Import Aliasing and Blank Imports
*   **Alias Import**: Rename a package to resolve naming collisions:
    ```go
    import (
        mongodb "github.com/mongodb/mongo-go-driver/mongo"
    )
    ```
*   **Blank Import (`_`)**: Import a package solely for its side effects (such as running its `init` functions) without referencing its identifiers [6]:
    ```go
    import _ "github.com/lib/pq" // Registers PostgreSQL driver with database/sql
    ```

### Package Initialization (`init` Functions)
Each package can define one or more parameterless, returnless `init` functions. The Go runtime executes these functions automatically when the program starts [7].

```go
package config

var ConfigMap map[string]string

func init() {
	ConfigMap = make(map[string]string)
	ConfigMap["env"] = "production"
}
```

#### Initialization Order
1.  **Imported Packages**: Imported packages are initialized first, recursively.
2.  **Package-level Variables**: Package-level variables are evaluated and initialized.
3.  **`init` Functions**: `init` functions are executed in the order they appear in the source files.

### Modular Project Layout (Standard Go Project Layout)
While Go does not enforce a rigid directory layout, the community has adopted a standard project layout for large, production-grade applications [1]:

```
/my-project
  ├── go.mod            # Module definition
  ├── go.sum            # Cryptographic checksums of dependencies
  ├── /cmd              # Entry points (main packages) for binaries
  │     └── /myapp      # Main package for 'myapp' binary
  │           └── main.go
  ├── /internal         # Private application code (cannot be imported by other modules)
  │     ├── /auth
  │     └── /db
  ├── /pkg              # Public library code (can be imported by other modules)
  └── /configs          # Configuration files
```

### Internal Packages
Code placed inside a directory named `internal/` is protected by the compiler. It can only be imported by packages rooted under the parent directory of `internal` [8]. This allows developers to modularize their application without exposing internal APIs to external consumers.

### Official References
*   [1] [How to Write Go Code](https://go.dev/doc/code)
*   [2] [Go Language Specification: Package Clause](https://go.dev/ref/spec#Package_clause)
*   [3] [Go Language Specification: Packages](https://go.dev/ref/spec#Packages)
*   [4] [Effective Go: Package Names](https://go.dev/doc/effective_go#package-names)
*   [5] [Go Language Specification: Exported Identifiers](https://go.dev/ref/spec#Exported_identifiers)
*   [6] [Go Language Specification: Import Declarations](https://go.dev/ref/spec#Import_declarations)
*   [7] [Go Language Specification: Package Initialization](https://go.dev/ref/spec#Package_initialization)
*   [8] [Go Design Document: Internal Packages](https://go.dev/doc/go1.4#internal)
