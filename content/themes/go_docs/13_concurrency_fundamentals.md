# Go
## Concurrency Fundamentals

### Overview
Concurrency is a first-class citizen in Go, integrated directly into the language's syntax and runtime. Go's concurrency model is based on **Communicating Sequential Processes (CSP)**, a formal model of concurrency introduced by C.A.R. Hoare [1]. The core philosophy is summarized by the famous Go Proverb:

> "Do not communicate by sharing memory; instead, share memory by communicating." [2]

### Concurrency vs. Parallelism
It is critical to distinguish between concurrency and parallelism, as explained by Rob Pike [1]:

| Concept | Definition | Analogy |
| :--- | :--- | :--- |
| **Concurrency** | The composition of independently executing processes. It is a **design property** of how your program is structured. | Having multiple tasks in progress at once, such as one person juggling three balls. |
| **Parallelism** | The simultaneous execution of multiple things. It is a **runtime property** requiring multiple physical CPUs. | Having multiple tasks executing at the exact same physical instant, such as three people juggling one ball each. |

Go allows you to write concurrent programs that run concurrently on single-core processors (via time-slicing) or run in parallel on multi-core processors without modifying your code.

### The CSP Model in Go
Traditional concurrency models (like those in Java, C++, or Python) rely on shared memory and synchronization primitives (like Mutexes, Semaphores, and condition variables) to coordinate threads. This model is notoriously error-prone, leading to race conditions, deadlocks, and hard-to-debug code.

Go's CSP model introduces two core primitives that simplify concurrent programming:
1.  **Goroutines**: Lightweight, concurrent threads of execution [3].
2.  **Channels**: Typed conduits used to pass messages safely between goroutines [4].

```
+------------------+                    +------------------+
|   Goroutine A    |-----[ Channel ]--->|   Goroutine B    |
+------------------+                    +------------------+
```

By passing data through channels, ownership of the data is transferred between goroutines. Only one goroutine has access to the data at any given moment, eliminating race conditions by design.

### The Go Runtime Scheduler (The GMP Model)
To execute thousands of concurrent goroutines efficiently, the Go runtime implements an $M:N$ scheduler, often called the **GMP Model** [5].

```
+--------------------------------------------------------+
|                    GMP Scheduler                       |
|                                                        |
|   [G] Goroutine  --->  [P] Logical Processor  ---> [M] |
|                                                        |
+--------------------------------------------------------+
```

*   **G (Goroutine)**: Represents the goroutine itself, its stack, and its current instruction pointer.
*   **M (Machine)**: Represents an actual operating system thread managed by the OS scheduler.
*   **P (Processor)**: Represents a logical processor or execution resource. The number of $P$s defaults to the number of logical CPU cores (`runtime.GOMAXPROCS`) [6].

#### Work-Stealing and Cooperative Preemption
*   **Work-Stealing**: If a logical processor $P$ runs out of goroutines to execute, it will "steal" half of the goroutines from another processor's run queue, ensuring all CPU cores remain fully utilized [5].
*   **Preemption**: The Go scheduler is cooperative and asynchronous. It can preempt long-running goroutines (e.g., those stuck in tight loops) to prevent starvation of other goroutines, utilizing compiler-inserted safe points or OS signals [5].

### Controlling Parallelism: `GOMAXPROCS`
The environment variable `GOMAXPROCS` limits the number of operating system threads that can execute user-level Go code simultaneously [6].
```go
import "runtime"

func init() {
	// Query or modify GOMAXPROCS at runtime
	cores := runtime.GOMAXPROCS(0)
	fmt.Println("Logical CPU cores allocated:", cores)
}
```

### Best Practices and Idiomatic Design
*   **Use Channels for Orchestration**: Use channels to pass data and signal events between concurrent tasks.
*   **Use Mutexes for State**: For simple, local, in-memory state synchronization, a `sync.Mutex` is often simpler and more performant than channels. Use the right tool for the job.
*   **Always Manage Goroutine Lifetimes**: Never start a goroutine without knowing how and when it will terminate. Uncontrolled goroutines lead to memory leaks (goroutine leaks).

### Official References
*   [1] [Go Blog: Concurrency is not Parallelism](https://go.dev/blog/waza-concurrency)
*   [2] [Effective Go: Share Memory by Communicating](https://go.dev/doc/effective_go#sharing)
*   [3] [Go Language Specification: Go Statements](https://go.dev/ref/spec#Go_statements)
*   [4] [Go Language Specification: Channel Types](https://go.dev/ref/spec#Channel_types)
*   [5] [Go Scheduler Design Doc](https://go.dev/src/runtime/proc.go)
*   [6] [Go Package runtime GOMAXPROCS](https://pkg.go.dev/runtime#GOMAXPROCS)
