# Go
## Testing, Benchmarking, and Quality Assurance

### Overview
Testing is a core tenet of Go's development philosophy. The language does not rely on third-party test frameworks; instead, it includes a highly optimized, standard-library-backed testing framework via the `testing` package and the `go test` toolchain [1]. This built-in integration supports unit testing, table-driven tests, benchmarking, fuzzing, and code coverage analysis out of the box [2].

### Unit Testing Fundamentals
Go test files must be placed in the same directory as the code being tested, with filenames ending in `_test.go` [1]. Test functions must begin with `Test` and accept a single parameter of type `*testing.T` [3].

```go
// calculator.go
package math

func Add(a, b int) int {
	return a + b
}
```

```go
// calculator_test.go
package math

import "testing"

func TestAdd(t *testing.T) {
	result := Add(2, 3)
	if result != 5 {
		t.Errorf("Add(2, 3) failed; expected 5, got %d", result)
	}
}
```

### Table-Driven Tests
The standard and idiomatic way to write tests in Go is the **table-driven test** pattern [1]. It uses an array or slice of anonymous structs representing inputs and expected outputs, iterating over them to run subtests:

```go
func TestAddTableDriven(t *testing.T) {
	tests := []struct {
		name     string
		a, b     int
		expected int
	}{
		{"positive numbers", 2, 3, 5},
		{"negative numbers", -1, -1, -2},
		{"zero value", 0, 5, 5},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := Add(tt.a, tt.b)
			if result != tt.expected {
				t.Errorf("Add(%d, %d) = %d; expected %d", tt.a, tt.b, result, tt.expected)
			}
		})
	}
}
```

### Benchmarking
To measure the performance and memory allocations of your code, write a benchmark function [3]. Benchmark functions must start with `Benchmark` and accept a parameter of type `*testing.B`.

```go
func BenchmarkAdd(b *testing.B) {
	// Run the function b.N times
	for i := 0; i < b.N; i++ {
		Add(2, 3)
	}
}
```
Run benchmarks using the `-bench` flag [1]:
```bash
go test -bench=. -benchmem
```
*   `-benchmem`: Reports memory allocations per operation (`B/op` and `allocs/op`).

### Fuzz Testing (Go 1.18+)
Fuzzing is a type of automated testing where a fuzzing engine generates random inputs to find edge cases, security vulnerabilities, or panics that manual tests might miss [4]. Fuzz tests must start with `Fuzz` and accept a parameter of type `*testing.F`.

```go
func FuzzReverse(f *testing.F) {
	// Add seed corpus
	f.Add("hello")
	
	f.Fuzz(func(t *testing.T, orig string) {
		rev := Reverse(orig)
		doubleRev := Reverse(rev)
		if orig != doubleRev {
			t.Errorf("Double reverse failed; expected %q, got %q", orig, doubleRev)
		}
	})
}
```
Run fuzzing using the `-fuzz` flag [4]:
```bash
go test -fuzz=FuzzReverse -fuzztime=30s
```

### Code Coverage Analysis
Go provides built-in code coverage analysis to measure how much of your source code is executed by your tests [5].
```bash
# Run tests and generate coverage profile
go test -coverprofile=coverage.out ./...

# View coverage details in a web browser
go tool cover -html=coverage.out
```

### Quality Assurance Best Practices
1.  **Run the Race Detector**: Always run your tests with the race detector enabled (`go test -race ./...`) in local development and CI/CD pipelines to catch concurrent data races [6].
2.  **Avoid Assertion Libraries**: While libraries like `testify` are popular, the idiomatic Go approach is to use standard `if` statements and `t.Errorf` to write clear, descriptive error messages [1].
3.  **Separate Integration Tests**: Use build tags to separate fast-running unit tests from slow-running integration tests (e.g., those requiring a database) [7]:
    ```go
    // +build integration
    
    package db_test
    ```
    Run them explicitly using: `go test -tags=integration ./...`

### Official References
*   [1] [Tutorial: Getting started with unit testing](https://go.dev/doc/tutorial/add-a-test)
*   [2] [Go Package testing Documentation](https://pkg.go.dev/testing)
*   [3] [Go Command: Test Flags and Commands](https://go.dev/cmd/go/#hdr-Test_packages)
*   [4] [Go Blog: Fuzzing in Go 1.18](https://go.dev/blog/fuzzing)
*   [5] [Go Blog: The Cover Tool](https://go.dev/blog/cover)
*   [6] [Go Blog: Introducing the Go Race Detector](https://go.dev/blog/race-detector)
*   [7] [Go Command: Build Constraints / Build Tags](https://pkg.go.dev/go/build#hdr-Build_Constraints)
