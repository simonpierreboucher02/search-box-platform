# Go
## Context and Cancellation

### Overview
In Go, the `context` package is the standard mechanism for managing request-scoped values, deadlines, timeouts, and cancellation signals across API boundaries and concurrent goroutine hierarchies [1]. It is an essential tool for building robust, responsive, and resource-efficient backend services.

### Why Context is Necessary
When a client makes an HTTP request to a server, the server typically spawns multiple goroutines to handle the request (e.g., querying databases, calling external APIs, processing data). If the client cancels the request or the connection drops, the server must immediately stop all associated processing to avoid wasting CPU and memory resources. The `context.Context` interface propagates this cancellation signal down the call stack [1] [2].

```
Client Disconnects (Cancel Signal)
         |
         v
   [HTTP Handler]  --->  [Service Layer]  --->  [Database Query]
         |                      |                     |
         v                      v                     v
   (ctx.Done() closed)    (Abort execution)     (Cancel SQL Query)
```

### The `context.Context` Interface
The `Context` interface is defined as follows [3]:
```go
type Context interface {
	Deadline() (deadline time.Time, ok bool)
	Done() <-chan struct{}
	Err() error
	Value(key any) any
}
```
*   **`Done()`**: Returns a channel that is closed when the context is canceled or times out. This is the primary signal for goroutines to stop execution [3].
*   **`Err()`**: Returns why the context was canceled (e.g., `context.Canceled` or `context.DeadlineExceeded`).

### Creating Contexts
The `context` package provides two root contexts and several constructors to derive child contexts [3]:

#### Root Contexts
*   **`context.Background()`**: The default, empty context. Used as the root for main functions, initialization, and tests [3].
*   **`context.TODO()`**: Used when it is unclear which context to use, or when the surrounding code has not yet been updated to accept a context.

#### Deriving Child Contexts
Every constructor takes a parent context and returns a derived child context along with a `CancelFunc` [3]:

| Constructor | Description | Primary Use Case |
| :--- | :--- | :--- |
| `context.WithCancel(parent)` | Returns a context that can be canceled manually by calling the returned `CancelFunc`. | Manual cancellation based on application events. |
| `context.WithTimeout(parent, duration)` | Automatically cancels the context after a specific duration. | Guarding network calls or slow operations against timeouts. |
| `context.WithDeadline(parent, time)` | Automatically cancels the context at a specific timestamp. | Hard scheduling deadlines. |
| `context.WithValue(parent, key, val)` | Associates a key-value pair with the context. | Request-scoped metadata (e.g., Request ID, Auth tokens). |

### Idiomatic Usage: Handling Cancellation
To support context cancellation, a goroutine must monitor the `ctx.Done()` channel using a `select` statement [1]:

```go
func ProcessData(ctx context.Context) error {
	for {
		select {
		case <-ctx.Done():
			// Context was canceled or timed out; clean up and exit immediately
			return ctx.Err()
		default:
			// Perform a small chunk of work
			doWork()
		}
	}
}
```

### Request-Scoped Values (`WithValue`)
Context values should only be used for **request-scoped metadata** that transitively crosses API boundaries, such as trace IDs, authentication tokens, or IP addresses [1] [3]. 
*   **Do not use context values for optional function parameters** or to pass database connections or application configurations. These should be passed explicitly as struct fields or function parameters.
*   **Avoid Key Collisions**: Always use unexported custom types as context keys to prevent other packages from accidentally overwriting your values [1]:
    ```go
    type contextKey string
    const requestIDKey contextKey = "request_id"
    ```

### Best Practices and Rules of Thumb
1.  **Pass Context as the First Parameter**: By convention, `ctx context.Context` should always be the first parameter of any function that performs I/O, network requests, or long-running computations [1].
2.  **Always Call the Cancel Function**: When deriving a context with a timeout or cancel function, **always** call the returned `CancelFunc` (typically via `defer cancel()`) to release associated resources and prevent memory leaks [1] [3].
3.  **Do Not Store Context in Structs**: Pass contexts explicitly through functions. Storing a context in a struct field is an anti-pattern (with rare exceptions like `http.Request`).
4.  **Contexts are Thread-Safe**: The same context instance can be passed to multiple goroutines safely.

### Official References
*   [1] [Go Blog: Go Concurrency Patterns: Context](https://go.dev/blog/context)
*   [2] [Effective Go: Concurrency](https://go.dev/doc/effective_go#concurrency)
*   [3] [Go Package context Documentation](https://pkg.go.dev/context)
