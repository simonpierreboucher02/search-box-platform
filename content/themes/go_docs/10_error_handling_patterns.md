# Go
## Error Handling Patterns

### Overview
Go does not use traditional try-catch exceptions to handle runtime anomalies. Instead, it treats errors as **explicit values** returned from functions [1]. This design choice forces developers to handle errors immediately, keeping control flow clear, predictable, and aligned with the happy path.

### The `error` Interface
In Go, an error is any value that implements the built-in, single-method `error` interface [2]:
```go
type error interface {
	Error() string
}
```

#### Creating Basic Errors
To create a simple, static error message, use `errors.New` or `fmt.Errorf` [1] [3]:
```go
var ErrNotFound = errors.New("resource not found")

func FindUser(id int) (*User, error) {
	if id <= 0 {
		return nil, fmt.Errorf("invalid user ID: %d", id)
	}
	// ...
}
```

### Basic Error Handling Pattern
The standard Go error handling pattern involves checking the returned error value immediately after a function call [1]:
```go
val, err := doSomething()
if err != nil {
	// Handle error (log, return, or wrap)
	return fmt.Errorf("failed to do something: %w", err)
}
// Continue with the happy path (using val)
```

### Modern Error Handling (Go 1.13+)
Go 1.13 introduced powerful features for error wrapping, inspection, and traversal, standardizing how nested errors are analyzed [4].

#### 1. Error Wrapping with `%w`
To add contextual information to an error while preserving the original error for inspection, use `fmt.Errorf` with the `%w` verb [4]:
```go
if err := database.Query(); err != nil {
	return fmt.Errorf("failed to fetch user: %w", err)
}
```

#### 2. Error Inspection with `errors.Is`
Use `errors.Is` to check if an error (or any nested error in its chain) matches a specific sentinel error value [4]:
```go
if errors.Is(err, sql.ErrNoRows) {
	// Handle case where no rows were found
}
```

#### 3. Error Extraction with `errors.As`
Use `errors.As` to check if an error belongs to a specific custom error type, and if so, extract it into a typed variable [4]:
```go
type QueryError struct {
	Query string
	Err   error
}

func (e *QueryError) Error() string { return e.Query + ": " + e.Err.Error() }

// Extracting custom error
var qErr *QueryError
if errors.As(err, &qErr) {
	fmt.Println("Failed query was:", qErr.Query)
}
```

### Custom Error Types
For complex scenarios where an error must carry additional structured metadata, define a custom struct type that implements the `error` interface [1]:

```go
type APIError struct {
	StatusCode int
	Message    string
}

func (e *APIError) Error() string {
	return fmt.Sprintf("API Error (Status: %d): %s", e.StatusCode, e.Message)
}
```

### Advanced Error Patterns

#### 1. Sentinel Errors
Sentinel errors are pre-declared global variables representing specific, expected error conditions (e.g., `io.EOF`, `sql.ErrNoRows`) [1]. Always prefix sentinel errors with `Err` (e.g., `ErrUnauthorized`).

#### 2. Panic and Recover (Avoid for Errors)
Do not use `panic` and `recover` for normal error handling. `panic` should only be used for unrecoverable, catastrophic programming errors (like out-of-bounds array access or nil pointer dereferences) [5].

#### 3. Error-reducing API Design (The `errWriter` Pattern)
If you find yourself writing repetitive error checks, you can design your structs to track their own internal error state, reducing syntactic noise [1]:
```go
type SafeWriter struct {
	w   io.Writer
	err error
}

func (sw *SafeWriter) Write(p []byte) {
	if sw.err != nil {
		return // Skip writing if an error already occurred
	}
	_, sw.err = sw.w.Write(p)
}
```

### Best Practices and Idiomatic Design
*   **Keep the Happy Path Aligned Left**: Handle errors early using guard clauses and return. Avoid deeply nested `if` blocks.
*   **Wrap Errors with Context**: Always add context when returning an error up the stack so that logs are meaningful (e.g., `"failed to open database: %w"` instead of just returning the raw error).
*   **Do Not Silently Ignore Errors**: Never discard errors using `_`. If an error must be ignored, add a comment explaining why.

### Official References
*   [1] [Effective Go: Errors](https://go.dev/doc/effective_go#errors)
*   [2] [Go Language Specification: Error Types](https://go.dev/ref/spec#Error_types)
*   [3] [Go Blog: Error Handling and Go](https://go.dev/blog/error-handling-and-go)
*   [4] [Go Blog: Working with Errors in Go 1.13](https://go.dev/blog/go1.13-errors)
*   [5] [Go Blog: Defer, Panic, and Recover](https://go.dev/blog/defer-panic-and-recover)
