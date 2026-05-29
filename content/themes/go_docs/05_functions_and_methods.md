# Go
## Functions and Methods

### Overview
Functions are the fundamental building blocks of Go programs, serving as first-class citizens. Methods are functions declared with a specific receiver, enabling object-oriented style programming without class inheritance. Go's support for multiple return values, variadic parameters, closures, and deferred execution shapes its unique approach to control flow and error handling [1].

### Functions
A function in Go is declared using the `func` keyword. It specifies parameter names and types, along with return types [2].

```go
func Add(a int, b int) int {
	return a + b
}
```
*Note: If consecutive parameters share the same type, you can omit the type for all but the last: `func Add(a, b int) int`.*

#### Multiple Return Values
Go functions can return multiple values. This is heavily utilized across the ecosystem, primarily to return a result alongside an `error` [1] [3]:
```go
func Divide(a, b float64) (float64, error) {
	if b == 0 {
		return 0, fmt.Errorf("division by zero")
	}
	return a / b, nil
}
```

#### Named Return Values
Return values can be named in the function signature. They act as variables initialized to their zero values at the start of the function [2]:
```go
func Split(sum int) (x, y int) {
	x = sum * 4 / 9
	y = sum - x
	return // "Naked" return returns x and y
}
```
*Best Practice: Use named return values only in short, simple functions to avoid harming readability.*

#### Variadic Functions
A function can accept zero or more arguments of a specific type by using the `...` prefix on the final parameter [4]:
```go
func Sum(nums ...int) int {
	total := 0
	for _, num := range nums {
		total += num
	}
	return total
}
```

### First-Class Functions and Closures
Functions in Go are first-class citizens, meaning they can be assigned to variables, passed as arguments to other functions, and returned from functions [1].

#### Anonymous Functions and Closures
An anonymous function can be declared inline and can form a closure by capturing variables from its outer scope [5]:
```go
func Generator() func() int {
	i := 0
	return func() int {
		i++
		return i
	}
}
```

### Methods
A method is a function with an explicit **receiver** argument placed between the `func` keyword and the method name [6]. The receiver binds the method to a specific type.

```go
type Circle struct {
	Radius float64
}

// Method with a value receiver
func (c Circle) Area() float64 {
	return math.Pi * c.Radius * c.Radius
}
```

#### Value vs. Pointer Receivers
You can declare methods with either a **value receiver** or a **pointer receiver** [6] [7]:

| Receiver Type | Modifies Receiver? | Copying Behavior | Invocation Compatibility |
| :--- | :--- | :--- | :--- |
| **Value Receiver** (`T`) | No | Copies the entire struct value on call. | Can be called on both values and pointers. |
| **Pointer Receiver** (`*T`) | Yes | Passes only the pointer address (no copying). | Can be called on both values and pointers (Go automatically dereferences/references). |

```go
// Pointer receiver modifies the struct state
func (c *Circle) Scale(factor float64) {
	c.Radius *= factor
}
```

#### Choosing the Right Receiver
1.  **Use a pointer receiver if**:
    *   The method needs to modify the receiver's state.
    *   The receiver is a large struct (to avoid copying overhead).
2.  **Use a value receiver if**:
    *   The receiver is a small, basic type or a map, channel, or function.
    *   The type needs to be immutable.
3.  **Consistency**: If some methods of a type require pointer receivers, **all** methods of that type should use pointer receivers [7].

### Deferred Function Calls (`defer`)
The `defer` statement schedules a function call to be executed immediately when the surrounding function returns [8]. Deferred arguments are evaluated immediately, but the function execution is delayed.

```go
func ReadFile(filename string) error {
	f, err := os.Open(filename)
	if err != nil {
		return err
	}
	defer f.Close() // Guaranteed to run when ReadFile returns

	// Process file...
	return nil
}
```
*Note: Deferred calls are executed in LIFO (Last-In, First-Out) order.*

### Official References
*   [1] [Effective Go: Functions](https://go.dev/doc/effective_go#functions)
*   [2] [Go Language Specification: Function Declarations](https://go.dev/ref/spec#Function_declarations)
*   [3] [Go Language Specification: Return Statements](https://go.dev/ref/spec#Return_statements)
*   [4] [Go Language Specification: Passing Arguments to Variadic Parameters](https://go.dev/ref/spec#Passing_arguments_to_..._parameters)
*   [5] [Go Language Specification: Function Literals](https://go.dev/ref/spec#Function_literals)
*   [6] [Go Language Specification: Method Declarations](https://go.dev/ref/spec#Method_declarations)
*   [7] [Effective Go: Pointers vs. Values](https://go.dev/doc/effective_go#pointers_vs_values)
*   [8] [Go Blog: Defer, Panic, and Recover](https://go.dev/blog/defer-panic-and-recover)
