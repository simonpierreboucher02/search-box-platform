# Go
## REST API Development

### Overview
Building RESTful APIs is one of Go's most prominent use cases. Go's simplicity, concurrency model, and fast compilation make it ideal for high-throughput web services. While the standard library's `net/http` package is fully capable of building REST APIs, the modern ecosystem offers lightweight routers and robust frameworks to accelerate development while preserving idiomatic design [1].

### Choosing a Router or Framework
The Go community generally prefers lightweight routers over heavy, monolithic frameworks. Below is a comparison of the most popular options in the modern Go ecosystem [2]:

| Router / Framework | Type | Key Features | Primary Use Case |
| :--- | :--- | :--- | :--- |
| **`net/http` (Mux)** | Standard Library | Built-in, zero external dependencies, highly stable. Enhanced routing in Go 1.22+ supports methods and wildcards [3]. | Minimalist services, microservices. |
| **`Chi`** | Router | 100% compatible with `net/http` handler signatures, extremely lightweight, excellent sub-routing. | Production-grade REST APIs requiring clean middleware chaining. |
| **`Gin`** | Minimal Framework | Custom handler signature, high-performance Radix-tree router, built-in JSON validation and binding [4]. | Rapid API development with high performance. |
| **`Fiber`** | Framework | Built on top of `Fasthttp` (not compatible with `net/http`), Express.js-like syntax [5]. | Ultra-low latency, microservices with massive throughput requirements. |

### REST API Architecture: Clean Architecture
For production APIs, a structured, layered architecture is essential to ensure maintainability, testability, and scalability. The standard approach is a **Clean Architecture** or **Hexagonal Architecture** [1]:

```
+--------------------------------------------------------+
|                    Clean Architecture                  |
|                                                        |
|   [Handler (HTTP)]  -->  [Service (Business Logic)]   |
|                                |                       |
|                                v                       |
|                      [Repository (Database)]           |
|                                                        |
+--------------------------------------------------------+
```

1.  **Handler Layer (Transport)**: Handles HTTP requests, parses JSON input, validates payloads, and writes JSON responses.
2.  **Service Layer (Domain Logic)**: Implements core business rules, orchestrates transactions, and remains entirely decoupled from HTTP details.
3.  **Repository Layer (Data Access)**: Interacts with databases, caches, or external APIs to persist and retrieve domain entities.

### Complete REST Handler Example (Using Chi)
Below is an idiomatic example of a REST resource handler implementing a JSON POST endpoint [1] [3]:

```go
package main

import (
	"encoding/json"
	"net/http"
	"github.com/go-chi/chi/v5"
)

type CreateUserRequest struct {
	Username string `json:"username"`
	Email    string `json:"email"`
}

type UserResponse struct {
	ID       string `json:"id"`
	Username string `json:"username"`
	Email    string `json:"email"`
}

type UserHandler struct {
	// Inject dependencies (e.g., service layer) via interface
	userService UserService
}

func (h *UserHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req CreateUserRequest
	
	// 1. Decode and validate request payload
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON payload", http.StatusBadRequest)
		return
	}
	if req.Username == "" || req.Email == "" {
		http.Error(w, "Missing required fields", http.StatusUnprocessableEntity)
		return
	}

	// 2. Call service layer
	user, err := h.userService.CreateUser(r.Context(), req.Username, req.Email)
	if err != nil {
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}

	// 3. Write JSON response
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(UserResponse{
		ID:       user.ID,
		Username: user.Username,
		Email:    user.Email,
	})
}
```

### Production Best Practices
1.  **Always Enforce Content-Type**: Ensure your API handlers validate that incoming requests have a `Content-Type: application/json` header before processing, and always set `Content-Type: application/json` on all outgoing responses [1].
2.  **Graceful Shutdown**: Always implement graceful shutdown to allow the server to finish processing active requests before exiting during deployments or scaling events [3]:
    ```go
    ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
    defer stop()
    
    // Shut down server gracefully
    if err := server.Shutdown(ctx); err != nil {
    	log.Fatal("Server forced to shutdown:", err)
    }
    ```
3.  **Structured JSON Errors**: Instead of raw text strings, return structured JSON error payloads (e.g., `{"error": "invalid_email", "message": "The email format is invalid"}`) to make it easier for frontend clients to parse and display errors.

### Official References
*   [1] [Tutorial: Developing a RESTful API with Go and Gin](https://go.dev/doc/tutorial/web-service-gin)
*   [2] [Go Packages Router Benchmarks and Comparison](https://github.com/julienschmidt/httprouter)
*   [3] [Go 1.22 Release Notes: Enhanced routing patterns](https://go.dev/doc/go1.22)
*   [4] [Gin Web Framework Documentation](https://gin-gonic.com/)
*   [5] [Fiber Web Framework Documentation](https://gofiber.io/)
