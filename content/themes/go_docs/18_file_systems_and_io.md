# Go
## File Systems and Input/Output

### Overview
Go's approach to Input/Output (I/O) is highly abstract, modular, and optimized. The standard library provides a rich set of interfaces, primarily `io.Reader` and `io.Writer`, that decouple data producers from data consumers. This design allows the same I/O code to seamlessly read from files, network sockets, memory buffers, or compressed streams without modification [1].

### The Core I/O Interfaces
The foundation of Go's I/O model rests on two single-method interfaces defined in the `io` package [2]:

#### 1. `io.Reader`
```go
type Reader interface {
	Read(p []byte) (n int, err error)
}
```
*   `Read` reads up to `len(p)` bytes into the slice `p`.
*   It returns the number of bytes read (`n`) and any error encountered.
*   When a stream reaches its end, it returns `0` bytes and the special sentinel error `io.EOF` (End of File) [2] [3].

#### 2. `io.Writer`
```go
type Writer interface {
	Write(p []byte) (n int, err error)
}
```
*   `Write` writes `len(p)` bytes from the slice `p` to the underlying data stream.
*   It must return an error if it writes fewer than `len(p)` bytes [2].

### File System Operations (`os` Package)
The `os` package provides platform-independent access to operating system files and directories [4].

#### Reading and Writing Files
For reading or writing an entire file in a single operation, Go provides convenient, high-level functions [4]:
```go
// Read entire file into memory
data, err := os.ReadFile("config.json")

// Write entire file (creates or overwrites)
err = os.WriteFile("output.txt", []byte("Hello Go"), 0644)
```

#### Streaming Files (Memory-Efficient)
For large files, loading the entire content into memory is inefficient. Instead, stream the file using a buffer [1] [4]:
```go
file, err := os.Open("large_log.txt")
if err != nil {
	log.Fatal(err)
}
defer file.Close() // Always close file handles to release OS descriptors

buf := make([]byte, 1024) // 1KB read buffer
for {
	n, err := file.Read(buf)
	if err == io.EOF {
		break // Finished reading
	}
	// Process buf[:n]
}
```

### Buffered I/O (`bufio` Package)
To minimize expensive system calls (which occur every time you read or write directly to a file or network socket), use the `bufio` package to wrap readers and writers in a memory buffer [5].

#### Reading Lines with `bufio.Scanner`
The `Scanner` type provides a convenient interface for reading line-by-line or token-by-token [5]:
```go
file, _ := os.Open("names.txt")
defer file.Close()

scanner := bufio.NewScanner(file)
for scanner.Scan() {
	line := scanner.Text() // Reads current line as string
	fmt.Println(line)
}

if err := scanner.Err(); err != nil {
	log.Fatal(err) // Handle any scanning errors
}
```

### The Modern File System Interface (`io/fs`)
Introduced in Go 1.16, the `io/fs` package defines a read-only interface to file systems, abstracting where files actually reside [6]. This allows you to treat local directories, zip archives, or embedded assets identically.

#### Embedding Static Assets (`embed` Package)
You can embed static assets (like HTML, CSS, or JSON files) directly into your compiled Go binary, simplifying deployment [7]:
```go
import "embed"

//go:embed templates/*
var templateFS embed.FS // Embedded read-only file system

func main() {
	data, _ := templateFS.ReadFile("templates/index.html")
}
```

### Common I/O Utilities
*   **`io.Copy(dst, src)`**: Streams all data from an `io.Reader` directly to an `io.Writer` using an optimized internal buffer, returning when EOF is reached [2].
*   **`bytes.Buffer`**: An in-memory, growable buffer implementing both `io.Reader` and `io.Writer`. Highly useful for manipulating text or accumulating stream outputs [8].

### Official References
*   [1] [Effective Go: Conversions & I/O](https://go.dev/doc/effective_go#conversions)
*   [2] [Go Package io Documentation](https://pkg.go.dev/io)
*   [3] [Go Blog: Error Handling and Go (io.EOF)](https://go.dev/blog/error-handling-and-go)
*   [4] [Go Package os Documentation](https://pkg.go.dev/os)
*   [5] [Go Package bufio Documentation](https://pkg.go.dev/bufio)
*   [6] [Go Package io/fs Documentation](https://pkg.go.dev/io/fs)
*   [7] [Go Package embed Documentation](https://pkg.go.dev/embed)
*   [8] [Go Package bytes Documentation](https://pkg.go.dev/bytes)
