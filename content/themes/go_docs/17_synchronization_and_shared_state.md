# Go
## Synchronization and Shared State

### Overview
While Go's primary concurrency model is based on CSP and channel-based communication, the language also provides low-level synchronization primitives in the `sync` and `sync/atomic` packages [1]. These primitives are essential for coordinating access to shared in-memory state, optimizing critical performance paths, and managing goroutine lifecycles.

### The `sync` Package
The `sync` package provides mutual exclusion locks and orchestration utilities [2].

#### 1. `sync.Mutex` (Mutual Exclusion)
A `Mutex` is used to protect shared variables from concurrent read and write operations, preventing data races [3].
```go
type SafeCounter struct {
	mu    sync.Mutex
	value int
}

func (c *SafeCounter) Increment() {
	c.mu.Lock()
	defer c.mu.Unlock() // Ensure unlock runs even if panic occurs
	c.value++
}
```
*Best Practice: Always place the `sync.Mutex` field directly above the fields it protects, and use `defer mu.Unlock()` immediately after locking.*

#### 2. `sync.RWMutex` (Reader/Writer Mutex)
An `RWMutex` allows multiple goroutines to read a resource simultaneously, but only one goroutine can write to it at a time [3]. This is highly optimized for read-heavy workloads.
*   **Locking for Write**: `mu.Lock()` / `mu.Unlock()`
*   **Locking for Read**: `mu.RLock()` / `mu.RUnlock()`

#### 3. `sync.WaitGroup` (Orchestration)
A `WaitGroup` blocks execution until a group of concurrent goroutines has completed [4].
```go
var wg sync.WaitGroup

for i := 0; i < 3; i++ {
	wg.Add(1) // Increment counter BEFORE spawning goroutine
	go func(id int) {
		defer wg.Done() // Decrement counter on exit
		fmt.Printf("Worker %d finished\n", id)
	}(i)
}

wg.Wait() // Blocks until counter reaches 0
```
*Pitfall: Never call `wg.Add(1)` inside the spawned goroutine, as the scheduler might not run the goroutine before `wg.Wait()` is reached, causing the program to bypass synchronization.*

#### 4. `sync.Once` (One-time Initialization)
`Once` guarantees that a specific function is executed exactly once, regardless of how many goroutines invoke it. This is the standard mechanism for implementing thread-safe singletons or lazy initializations [5].
```go
var once sync.Once
var dbConn *Database

func GetConnection() *Database {
	once.Do(func() {
		dbConn = connectToDatabase() // Guaranteed to run exactly once
	})
	return dbConn
}
```

#### 5. `sync.Pool` (Object Recycling)
`Pool` is a thread-safe cache of temporary objects. It allows developers to reuse objects (like buffers or JSON decoders) to reduce memory allocations and mitigate Garbage Collector pressure [6].
*Note: Objects stored in a `sync.Pool` can be cleared by the runtime at any time during garbage collection.*

### Atomic Operations (`sync/atomic`)
For synchronizing basic numeric types, the `sync/atomic` package provides lock-free, hardware-level atomic operations [7]. These are significantly faster than mutexes because they bypass the runtime scheduler.
```go
import "sync/atomic"

type ConnectionTracker struct {
	activeConnections int64
}

func (t *ConnectionTracker) Connect() {
	atomic.AddInt64(&t.activeConnections, 1) // Thread-safe increment
}

func (t *ConnectionTracker) GetActive() int64 {
	return atomic.LoadInt64(&t.activeConnections) // Thread-safe read
}
```

### Choosing Between Channels and Mutexes
Choosing the correct synchronization mechanism is critical for performance and code clarity:

| Workload / Use Case | Recommended Tool | Why? |
| :--- | :--- | :--- |
| **Passing Ownership of Data** | Channels | Naturally transfers ownership between goroutines without explicit locks. |
| **Orchestrating Control Flow** | Channels / WaitGroup | `select`, timeouts, and cancellation are only possible via channels and context. |
| **Protecting Internal Struct State** | `sync.Mutex` | Simpler, cleaner, and faster for local, in-memory struct updates. |
| **Read-Heavy In-Memory Cache** | `sync.RWMutex` | Maximizes throughput by allowing parallel concurrent reads. |
| **Lock-free Counters / Flags** | `sync/atomic` | Hardware-level performance, bypasses mutex overhead entirely. |

### Detecting Race Conditions
Go includes a built-in race detector to help find concurrent data races during testing and development [8]. Always run your test suites with the `-race` flag enabled:
```bash
go test -race ./...
```

### Official References
*   [1] [Effective Go: Sharing State](https://go.dev/doc/effective_go#sharing)
*   [2] [Go Package sync Documentation](https://pkg.go.dev/sync)
*   [3] [Go Package sync: Mutex](https://pkg.go.dev/sync#Mutex)
*   [4] [Go Package sync: WaitGroup](https://pkg.go.dev/sync#WaitGroup)
*   [5] [Go Package sync: Once](https://pkg.go.dev/sync#Once)
*   [6] [Go Package sync: Pool](https://pkg.go.dev/sync#Pool)
*   [7] [Go Package sync/atomic Documentation](https://pkg.go.dev/sync/atomic)
*   [8] [Go Blog: Introducing the Go Race Detector](https://go.dev/blog/race-detector)
