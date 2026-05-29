# Go
## HTTP Servers and Clients

### Overview
Go's standard library includes the incredibly powerful and production-grade `net/http` package [1]. Unlike many other languages that require third-party web servers (like Nginx, Apache, or Gunicorn) to handle production traffic, Go's built-in HTTP server is fully capable of handling massive scale, featuring built-in HTTP/1.1, HTTP/2, and TLS support [2].

### The HTTP Server
At the core of Go's HTTP server is the `http.Handler` interface [3]:
```go
type Handler interface {
	ServeHTTP(ResponseWriter, *Request)
}
```
Any type implementing this interface can handle HTTP requests.

#### Simple HTTP Server with `http.HandleFunc`
For basic routing, you can register function handlers directly using `http.HandleFunc` [1]:
```go
func helloHandler(w http.ResponseWriter, r *http.Request) {
	fmt.Fprint(w, "Hello, World!")
}

func main() {
	http.HandleFunc("/hello", helloHandler)
	log.Println("Server starting on :8080...")
	if err := http.ListenAndServe(":8080", nil); err != nil {
		log.Fatal(err)
	}
}
```

#### Configuring a Production-Grade Server
Using `http.ListenAndServe` is fine for local development, but in production, you **must** configure explicit timeouts to prevent slow-loris attacks and resource exhaustion [1] [4]:
```go
server := &http.Server{
	Addr:         ":8080",
	ReadTimeout:  5 * time.Second,   // Max duration for reading request headers/body
	WriteTimeout: 10 * time.Second,  // Max duration for writing response
	IdleTimeout:  120 * time.Second, // Max time to keep connections alive
	Handler:      nil,               // Uses default ServeMux
}
log.Fatal(server.ListenAndServe())
```

### The HTTP Client
The `net/http` package also provides a highly optimized HTTP client [5].

#### Performing a Simple GET Request
```go
resp, err := http.Get("https://api.github.com/users/golang")
if err != nil {
	log.Fatal(err)
}
// Crucial: Always drain and close the response body to reuse the TCP connection
defer func() {
	io.Copy(io.Discard, resp.Body)
	resp.Body.Close()
}()

body, _ := io.ReadAll(resp.Body)
fmt.Println(string(body))
```

#### Crucial HTTP Client Best Practices
1.  **Always Close the Response Body**: Failing to close `resp.Body` leaks network sockets and file descriptors, eventually crashing your application [5].
2.  **Drain Before Closing**: Always drain the remaining body data (e.g., `io.Copy(io.Discard, resp.Body)`) before closing. This allows the underlying TCP connection to be kept alive and reused in the connection pool.
3.  **Do Not Use `http.DefaultClient`**: The default client has **no timeout**, meaning a slow server can hang your entire application indefinitely. Always instantiate a custom client with an explicit timeout [5]:
    ```go
    var httpClient = &http.Client{
    	Timeout: 10 * time.Second, // Hard timeout for the entire request/response cycle
    }
    ```

### Writing HTTP Middleware
Middleware is simply a function that takes an `http.Handler` and returns a new `http.Handler` [3]. This allows you to intercept requests to perform logging, authentication, rate-limiting, or recovery.

```go
func LoggingMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		log.Printf("Started %s %s", r.Method, r.URL.Path)
		
		next.ServeHTTP(w, r) // Call the next handler in the chain
		
		log.Printf("Completed in %v", time.Since(start))
	})
}
```

### Official References
*   [1] [Go Package net/http Documentation](https://pkg.go.dev/net/http)
*   [2] [Go Blog: HTTP/2 in Go](https://go.dev/blog/h2push)
*   [3] [Go Package net/http: Handler Interface](https://pkg.go.dev/net/http#Handler)
*   [4] [Cloudflare Blog: Exposing Go Web Servers to the Internet](https://blog.cloudflare.com/exposing-go-on-the-internet/)
*   [5] [Go Package net/http: Client](https://pkg.go.dev/net/http#Client)
