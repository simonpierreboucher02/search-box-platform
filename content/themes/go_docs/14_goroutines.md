# Go
## Goroutines

### Overview
A **goroutine** is a lightweight thread of execution managed entirely by the Go runtime, not the operating system [1]. Goroutines are incredibly cheap, allowing developers to spawn hundreds of thousands of concurrent tasks simultaneously without exhausting system resources. Spawning a goroutine is as simple as prefixing a function call with the `go` keyword [2].

### Creating Goroutines
Any function or method can be executed concurrently as a goroutine by prefixing it with the `go` keyword [2]:

```go
func printNumbers() {
	for i := 1; i <= 5; i++ {
		fmt.Println(i)
		time.Sleep(100 * time.Millisecond)
	}
}

func main() {
	go printNumbers() // Starts printNumbers concurrently
	fmt.Println("Main function continues...")
	time.Sleep(600 * time.Millisecond) // Wait for goroutine to finish
}
```

#### Anonymous Goroutines
You can also spawn anonymous functions as goroutines, which is a common pattern for launching quick, localized background tasks [3]:
```go
go func(msg string) {
	fmt.Println(msg)
}("Hello from background")
```

### Goroutines vs. OS Threads
Understanding the structural differences between goroutines and OS threads explains why Go is so efficient at handling concurrency:

| Property | OS Thread | Goroutine |
| :--- | :--- | :--- |
| **Memory Footprint** | Large (typically 1MB to 8MB stack). | Small (starts at **2KB** stack). |
| **Stack Allocation** | Fixed size, can lead to stack overflow. | **Dynamic / Growable** stack (grows/shrinks as needed) [4]. |
| **Creation Overhead** | Expensive (requires OS system call). | Very cheap (allocated entirely in user-space). |
| **Context Switch Cost** | Expensive (requires saving CPU registers, flushing caches, kernel transit). | Cheap (handled in user-space by the Go runtime scheduler). |
| **Scheduling** | Managed by the OS kernel (preemptive). | Managed by the Go runtime (cooperative/work-stealing) [5]. |

### Goroutine Stack Mechanics
When a goroutine starts, it is allocated a tiny stack of just **2KB** [4]. As the goroutine executes nested function calls, the stack may run out of space. 
*   **Stack Splitting / Copying**: Instead of throwing a stack overflow error, the Go runtime allocates a new, contiguous memory block that is twice the size, copies the existing stack to the new location, adjusts pointers, and releases the old stack [4].
*   This dynamic growth allows Go to support millions of goroutines without wasting memory.

### Goroutine Leaks (The Silent Memory Killer)
A **goroutine leak** occurs when a goroutine is started but can never terminate, remaining blocked in memory indefinitely [6]. This is one of the most common memory leak vectors in Go.

#### Pitfall: Blocked on Channel Send
```go
func QueryData() string {
	ch := make(chan string) // Unbuffered channel
	go func() {
		data := fetchData()
		ch <- data // Blocks forever if QueryData returns early!
	}()

	// If timeout occurs, QueryData returns early, leaving the goroutine blocked
	select {
	case res := <-ch:
		return res
	case <-time.After(100 * time.Millisecond):
		return "timeout" // Goroutine leak occurs here!
	}
}
```

#### Solution: Buffered Channel or Context Cancellation
Using a buffered channel of size 1 ensures the goroutine can send its data and terminate, even if the receiver has already returned:
```go
ch := make(chan string, 1) // Buffered channel prevents blocking
```

### Best Practices and Production Guidelines
1.  **Never Start a Goroutine Without a Termination Plan**: Always know exactly what event, signal, or timeout will cause your goroutine to exit.
2.  **Avoid Shared Mutable State**: Do not allow multiple goroutines to read and write to the same variable without synchronization (Mutex or Channels). Use the Go race detector (`go test -race`) to find race conditions during testing [7].
3.  **Do Not Abuse Goroutines**: For purely CPU-bound tasks, spawning more goroutines than physical CPU cores will not improve performance; it will only increase context-switching overhead.

### Official References
*   [1] [Effective Go: Goroutines](https://go.dev/doc/effective_go#goroutines)
*   [2] [Go Language Specification: Go Statements](https://go.dev/ref/spec#Go_statements)
*   [3] [Go Language Specification: Function Literals](https://go.dev/ref/spec#Function_literals)
*   [4] [Go Thread Stack Design and Evolution](https://go.dev/doc/gc/guide)
*   [5] [The Go Scheduler Mechanics](https://github.com/golang/go/wiki/Learn)
*   [6] [Go Concurrency Patterns: Timing out, moving on](https://go.dev/blog/concurrency-timeouts-to-moving-on)
*   [7] [Go Blog: Introducing the Go Race Detector](https://go.dev/blog/race-detector)
