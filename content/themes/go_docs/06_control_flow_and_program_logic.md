# Go
## Control Flow and Program Logic

### Overview
Go's control flow constructs are simple, familiar, and highly optimized. Unlike other C-family languages, Go features only three core control flow structures: `if` (conditional), `for` (looping), and `switch` (multi-way branching). Go has no `while` or `do-while` loops, and it introduces a `select` statement specifically for concurrency orchestration [1].

### Conditionals: `if`
The `if` statement in Go does not require parentheses around the condition, but braces `{}` are mandatory [2].

```go
if x > 10 {
	fmt.Println("x is large")
}
```

#### Initialization Statement
An `if` statement can start with a short initialization statement executed before the condition. Variables declared in this statement are only in scope until the end of the `if` block (including any `else` or `else if` branches) [2]:
```go
if err := process(); err != nil {
	return err // err is only in scope here
}
```

### Looping: `for`
Go features exactly **one** looping construct: `for` [3]. It serves multiple purposes depending on how it is written.

#### 1. Three-Component Loop
Similar to C's traditional `for` loop:
```go
for i := 0; i < 10; i++ {
	fmt.Println(i)
}
```

#### 2. Condition-Only Loop ("While")
Omitting the initialization and post-iteration statements creates a standard `while` loop:
```go
for x < 100 {
	x *= 2
}
```

#### 3. Infinite Loop
Omitting the condition creates an infinite loop, which must be broken out of using `break` or `return`:
```go
for {
	if done() {
		break
	}
}
```

#### 4. Range Loop
The `for range` form iterates over elements in a slice, array, map, string, or channel [3]:
```go
// Iterating over a slice
for index, value := range mySlice {
	fmt.Printf("Index: %d, Value: %d\n", index, value)
}

// Iterating over a map
for key, val := range myMap {
	fmt.Printf("Key: %s, Value: %v\n", key, val)
}
```

### Multi-way Branching: `switch`
The `switch` statement in Go is more flexible than in C or Java. By default, Go runs only the selected case (there is **no automatic fallthrough**) [4].

```go
switch os := runtime.GOOS; os {
case "darwin":
	fmt.Println("macOS")
case "linux":
	fmt.Println("Linux")
default:
	fmt.Println("Other OS")
}
```

#### Key Features of `switch`
*   **Multiple Values**: A case can list multiple comma-separated values: `case "darwin", "ios":`
*   **Expressionless Switch**: Omitting the switch expression is equivalent to `switch true`, which acts as a clean alternative to long `if-else` chains:
    ```go
    switch {
    case score >= 90:
        return "A"
    case score >= 80:
        return "B"
    default:
        return "F"
    }
    ```
*   **The `fallthrough` Keyword**: If you explicitly want a case to fall through to the next one, use the `fallthrough` keyword as the final statement in the case [4].

### Type Switch
Go supports switching on the dynamic type of an interface variable, providing a clean mechanism for runtime type discovery [4]:
```go
func doSomething(i interface{}) {
	switch v := i.(type) {
	case int:
		fmt.Printf("Twice the int: %d\n", v*2)
	case string:
		fmt.Printf("String length: %d\n", len(v))
	default:
		fmt.Println("Unknown type")
	}
}
```

### Deferred Execution and Panic Recovery
Control flow in Go is also managed via `panic` and `recover` [5].
*   **`panic`**: Stops ordinary control flow, runs deferred functions in the current goroutine, and crashes the program with a stack trace.
*   **`recover`**: A built-in function that regains control of a panicking goroutine. It is only useful inside deferred functions [5].

```go
func SafeRun() {
	defer func() {
		if r := recover(); r != nil {
			fmt.Println("Recovered from panic:", r)
		}
	}()
	panic("something went wrong")
}
```

### Best Practices and Idiomatic Design
*   **Avoid Deep Nesting**: Use early returns (guard clauses) to handle errors or simple conditions first, keeping the happy path aligned to the left margin of the code [1].
*   **Use Switch over If-Else**: For complex multi-conditional branching, use expressionless `switch` blocks to improve readability.

### Official References
*   [1] [Effective Go: Control Flow](https://go.dev/doc/effective_go#control-flow)
*   [2] [Go Language Specification: If Statements](https://go.dev/ref/spec#If_statements)
*   [3] [Go Language Specification: For Statements](https://go.dev/ref/spec#For_statements)
*   [4] [Go Language Specification: Switch Statements](https://go.dev/ref/spec#Switch_statements)
*   [5] [Go Blog: Defer, Panic, and Recover](https://go.dev/blog/defer-panic-and-recover)
