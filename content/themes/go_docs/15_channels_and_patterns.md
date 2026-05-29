# Go
## Channels and Communication Patterns

### Overview
Channels are the typed conduits through which concurrent goroutines communicate and synchronize [1]. By design, channels enforce thread-safe data transfer without requiring explicit locking or mutual exclusion. Combining channels with the `select` statement enables developers to implement complex coordination patterns with minimal syntax [2].

### Channel Fundamentals
A channel is declared using the `chan` keyword and instantiated using the built-in `make` function [1]:
```go
ch := make(chan int) // Unbuffered channel of integers
```

#### Channel Operations
Go uses the arrow operator `<-` to send and receive data from channels:
*   **Send**: `ch <- value` (Sends `value` into channel `ch`) [3].
*   **Receive**: `value := <-ch` (Receives data from channel `ch` and assigns it to `value`) [4].
*   **Close**: `close(ch)` (Closes the channel, signaling that no more values will be sent) [5].

### Unbuffered vs. Buffered Channels
The behavior of channel operations depends heavily on whether the channel is unbuffered or buffered [1]:

| Channel Type | Capacity | Sender Behavior | Receiver Behavior | Primary Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **Unbuffered** | `0` | **Blocks** until a receiver is ready to take the value. | **Blocks** until a sender is ready to transmit a value. | Guaranteed synchronization, handshakes. |
| **Buffered** | `> 0` | **Blocks** only if the buffer is full. | **Blocks** only if the buffer is empty. | Asynchronous processing, rate limiting, queuing. |

```go
ch := make(chan string, 2) // Buffered channel with capacity 2
ch <- "A" // Does not block
ch <- "B" // Does not block
// ch <- "C" // Would block because the buffer is full!
```

### Channel States and Blocking Behavior
It is critical to memorize how channel operations behave depending on the channel's state, as performing operations on invalid channels can trigger deadlocks or panics [1] [5]:

| Operation | Nil Channel | Open Channel | Closed Channel |
| :--- | :--- | :--- | :--- |
| **Send** (`ch <- v`) | **Blocks forever** (Deadlock) | Succeeds (or blocks if full) | **Panics!** |
| **Receive** (`<-ch`) | **Blocks forever** (Deadlock) | Succeeds (or blocks if empty) | Returns **Zero Value** immediately without blocking. |
| **Close** (`close(ch)`) | **Panics!** | Succeeds | **Panics!** |

#### Safe Channel Closing Rule
> **Never close a channel from the receiver side, and never close a channel if there are multiple active senders.** Only the sender should close the channel when it has finished sending data [1].

### The `select` Statement
The `select` statement lets a goroutine wait on multiple channel operations [6]. It blocks until one of its cases can run, then executes that case. If multiple cases are ready, it chooses one at random.

```go
select {
case msg1 := <-ch1:
	fmt.Println("Received from ch1:", msg1)
case ch2 <- "data":
	fmt.Println("Sent data to ch2")
default:
	fmt.Println("No channels are ready (Non-blocking fallback)")
}
```

### Common Concurrency Patterns

#### 1. Generator (Producer)
A function that returns a read-only channel through which it streams generated data [2]:
```go
func RangeGenerator(limit int) <-chan int {
	ch := make(chan int)
	go func() {
		for i := 0; i < limit; i++ {
			ch <- i
		}
		close(ch) // Close channel to signal EOF
	}()
	return ch
}
```

#### 2. Fan-Out, Fan-In
*   **Fan-Out**: Launching multiple goroutines to read from a single channel, distributing work across multiple CPU cores.
*   **Fan-In**: Multiplexing multiple channels into a single unified channel [2].

```go
func Merge(channels ...<-chan int) <-chan int {
	var wg sync.WaitGroup
	out := make(chan int)

	output := func(c <-chan int) {
		for n := range c {
			out <- n
		}
		wg.Done()
	}

	wg.Add(len(channels))
	for _, c := range channels {
		go output(c)
	}

	go func() {
		wg.Wait()
		close(out)
	}()
	return out
}
```

#### 3. Pipelines
A pipeline is a series of stages connected by channels, where each stage is represented by a group of goroutines running the same function [2].

```
+------------+             +------------+             +------------+
|  Stage 1   |--->[Ch1]--->|  Stage 2   |--->[Ch2]--->|  Stage 3   |
| (Generate) |             |  (Square)  |             |  (Print)   |
+------------+             +------------+             +------------+
```

### Official References
*   [1] [Effective Go: Channels](https://go.dev/doc/effective_go#channels)
*   [2] [Go Blog: Go Concurrency Patterns: Pipelines and cancellation](https://go.dev/blog/pipelines)
*   [3] [Go Language Specification: Send Statements](https://go.dev/ref/spec#Send_statements)
*   [4] [Go Language Specification: Receive Operator](https://go.dev/ref/spec#Receive_operator)
*   [5] [Go Language Specification: Close](https://go.dev/ref/spec#Close)
*   [6] [Go Language Specification: Select Statements](https://go.dev/ref/spec#Select_statements)
