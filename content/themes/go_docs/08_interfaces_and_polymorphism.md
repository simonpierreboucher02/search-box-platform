# Go
## Interfaces and Polymorphism

### Overview
Interfaces are Go's primary mechanism for achieving polymorphism, abstraction, and decoupling. Unlike interfaces in languages like Java or C#, Go interfaces are satisfied **implicitly** (structurally). A concrete type does not need to declare that it implements an interface; it simply needs to implement the methods defined by the interface [1].

### Interface Declarations
An interface is defined as a set of method signatures [2].

```go
type Reader interface {
	Read(p []byte) (n int, err error)
}
```

#### Implicit Implementation
If a concrete type implements all methods in an interface, it automatically implements the interface [1] [3]:
```go
type File struct {
	// fields...
}

// File implements Reader because it has a Read method with the matching signature
func (f *File) Read(p []byte) (n int, err error) {
	// implementation...
	return len(p), nil
}
```

### The Empty Interface (`interface{}` / `any`)
An interface with zero methods is known as the **empty interface** [2]. Since every type implements at least zero methods, every type satisfies the empty interface.
*   **Go 1.18+ Alias**: `any` is a built-in alias for `interface{}` [4].
```go
func PrintAnything(v any) {
	fmt.Println(v)
}
```
*Best Practice: Use `any` sparingly. It bypasses compile-time type checking, increasing the likelihood of runtime bugs.*

### Internal Mechanics: The Interface Value
Under the hood, an interface value is not just a pointer; it is a **two-word data structure** [5]:
1.  **Type Pointer (`_type` or `itab`)**: Points to information about the concrete type (including its method table).
2.  **Data Pointer (`data`)**: Points to the actual concrete value.

```
+---------------------------------------+
|             Interface Value           |
+-------------------+-------------------+
|  Tab Pointer (Type|  Data Pointer     |
|   & Method Table) |   (Concrete Val)  |
+-------------------+-------------------+
```

#### The `nil` Interface Pitfall
Because an interface value contains both type and data pointers, an interface is only `nil` if **both** pointers are `nil` [5]. This leads to a common bug:
```go
var buf *bytes.Buffer = nil
var r io.Reader = buf

if r != nil {
	// This block runs! 
	// Because r's Type Pointer is *bytes.Buffer, even though Data Pointer is nil.
}
```
*Best Practice: Never return a concrete nil pointer as an interface value. Always return an explicit `nil` interface.*

### Type Assertions and Type Switches
To retrieve the underlying concrete value from an interface, use a **type assertion** [6]:

```go
var r io.Reader = &File{}

// Single-value assertion (panics if it fails)
f := r.(*File)

// Two-value assertion (safe, does not panic)
f, ok := r.(*File)
if ok {
	// Use f safely
}
```

#### Type Switches
For branching on multiple possible concrete types, use a **type switch** [7]:
```go
switch v := r.(type) {
case *File:
	// v is of type *File
case *bytes.Buffer:
	// v is of type *bytes.Buffer
default:
	// Unknown type
}
```

### Interface Composition (Embedding)
Interfaces can embed other interfaces to construct larger, composed interfaces [2]:
```go
type Writer interface {
	Write(p []byte) (n int, err error)
}

type ReadWriter interface {
	Reader // Embedded interface
	Writer // Embedded interface
}
```

### Idiomatic Interface Guidelines
1.  **Keep Interfaces Small**: "The bigger the interface, the weaker the abstraction" (Go Proverb). One-method interfaces (like `io.Reader`, `io.Writer`) are highly reusable and flexible [1].
2.  **Accept Interfaces, Return Structs**: Design functions to accept interfaces as parameters (maximizing flexibility) but return concrete structs (simplifying usage for callers) [1].
3.  **Define Interfaces Where Used**: Do not define interfaces in the producer package alongside the concrete implementation. Instead, define interfaces in the consumer package where the behavior is actually required.

### Official References
*   [1] [Effective Go: Interfaces](https://go.dev/doc/effective_go#interfaces)
*   [2] [Go Language Specification: Interface Types](https://go.dev/ref/spec#Interface_types)
*   [3] [Go Language Specification: Method Sets](https://go.dev/ref/spec#Method_sets)
*   [4] [Go 1.18 Release Notes (any alias)](https://go.dev/doc/go1.18)
*   [5] [Go Data Structures: Interfaces](https://research.swtch.com/interfaces)
*   [6] [Go Language Specification: Type Assertions](https://go.dev/ref/spec#Type_assertions)
*   [7] [Go Language Specification: Type Switches](https://go.dev/ref/spec#Type_switches)
