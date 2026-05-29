# Go
## Structs and Data Modeling

### Overview
Go does not have classes or object-oriented type inheritance. Instead, it models data using **structs** (structures) and composes behavior using methods and interfaces. Structs are typed collections of fields, enabling developers to build rich, custom data models with precise control over memory layout and visibility [1].

### Struct Declarations
A struct is declared using the `type` and `struct` keywords [2].

```go
type User struct {
	ID        int
	Username  string
	Email     string
	IsActive  bool
}
```

#### Instantiating Structs
Structs can be instantiated using local variables, struct literals, or the built-in `new` function [3]:
```go
// 1. Zero-value initialization
var u1 User // All fields initialized to their zero values

// 2. Struct literal (preferred)
u2 := User{
	ID:       1,
	Username: "alice",
	Email:    "alice@example.com",
	IsActive: true,
}

// 3. Pointer to a struct literal
u3 := &User{ID: 2, Username: "bob"}
```

### Struct Fields and Memory Layout
Go structs are laid out contiguously in memory [4]. This makes struct access incredibly fast but means that field ordering can affect the overall size of the struct due to **struct padding** (alignment requirements of the underlying CPU architecture).

```
// Memory Layout of a Struct (Example on 64-bit architecture)
+------------------+------------------+
| Field 1 (8 bytes)| Field 2 (8 bytes)|  ... Contiguous Memory Block
+------------------+------------------+
```

#### Struct Padding Example
```go
type BadLayout struct {
	A bool  // 1 byte (+ 7 bytes padding)
	B int64 // 8 bytes
	C bool  // 1 byte (+ 7 bytes padding)
} // Total size: 24 bytes

type GoodLayout struct {
	B int64 // 8 bytes
	A bool  // 1 byte
	C bool  // 1 byte (+ 6 bytes padding)
} // Total size: 16 bytes
```
*Best Practice: For memory-critical structures, order fields from largest to smallest to minimize padding overhead.*

### Struct Composition: Embedding
Go does not support class inheritance. Instead, it uses **struct embedding** (composition) to promote fields and methods from one struct to another [1] [5].

```go
type Person struct {
	Name string
	Age  int
}

type Employee struct {
	Person    // Embedded field (anonymous field)
	Company   string
	Salary    float64
}
```

#### Field Promotion
When a struct embeds another struct, the inner struct's fields and methods are "promoted" to the outer struct, allowing direct access [1] [5]:
```go
emp := Employee{
	Person:  Person{Name: "Alice", Age: 30},
	Company: "TechCorp",
}

// Direct access via promotion
fmt.Println(emp.Name) // Equivalent to emp.Person.Name
```

### Struct Tags and Metadata
Fields in a struct can be annotated with string literals called **struct tags** [2]. These tags are readable at runtime using the `reflect` package and are heavily used by serialization libraries (JSON, XML, databases) to map fields [6].

```go
type Product struct {
	ID    int     `json:"id" db:"product_id"`
	Name  string  `json:"name"`
	Price float64 `json:"price,omitempty"`
}
```
*   `json:"id"`: Maps the `ID` field to the lowercase `"id"` key during JSON encoding/decoding.
*   `omitempty`: Omits the field from JSON output if it has its zero value.

### Idiomatic Data Modeling Guidelines
*   **Keep Structs Small and Focused**: Build small, single-purpose structs and compose them to model complex business entities.
*   **Avoid Pointer Fields Unless Necessary**: Only use pointer fields (`*string` instead of `string`) if you need to represent an explicit `nil` value (e.g., in nullable database columns). Pointer fields introduce GC tracking overhead and memory fragmentation.
*   **Encapsulation**: Control visibility using package boundaries. If a struct or field starts with a lowercase letter, it is unexported and private to the package; uppercase names are public [7].

### Official References
*   [1] [Effective Go: Embedding](https://go.dev/doc/effective_go#embedding)
*   [2] [Go Language Specification: Struct Types](https://go.dev/ref/spec#Struct_types)
*   [3] [Go Language Specification: Composite Literals](https://go.dev/ref/spec#Composite_literals)
*   [4] [The Go Memory Model](https://go.dev/ref/mem)
*   [5] [Go Language Specification: Anonymous Fields](https://go.dev/ref/spec#Anonymous_fields)
*   [6] [Go Blog: JSON and Go](https://go.dev/blog/json-and-go)
*   [7] [Go Language Specification: Exported Identifiers](https://go.dev/ref/spec#Exported_identifiers)
