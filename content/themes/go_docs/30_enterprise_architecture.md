# Go
## Enterprise Architecture and Production Best Practices

### Overview
Designing enterprise-grade Go applications requires transitioning from writing simple code to building resilient, highly maintainable, and observable software systems. This document synthesizes industry-wide architectural standards, design principles, and production guidelines required to run Go services at massive scale [1].

### Architectural Patterns: DDD and Clean Architecture
For large-scale enterprise codebases, developers use **Domain-Driven Design (DDD)** combined with **Clean Architecture** to enforce separation of concerns and ensure that business rules remain decoupled from external frameworks, databases, and transport layers [2].

```
                  +-----------------------------------+
                  |        Clean Architecture         |
                  |  +-----------------------------+  |
                  |  |         Frameworks          |  |
                  |  |  +-----------------------+  |  |
                  |  |  |      Controllers      |  |  |
                  |  |  |  +-----------------+  |  |  |
                  |  |  |  |    Use Cases    |  |  |  |
                  |  |  |  |  +-----------+  |  |  |  |
                  |  |  |  |  |  Entities |  |  |  |  |
                  |  |  |  |  +-----------+  |  |  |  |
                  |  |  |  +-----------------+  |  |  |
                  |  |  +-----------------------+  |  |
                  |  +-----------------------------+  |
                  +-----------------------------------+
```

1.  **Entities (Domain Models)**: Encapsulate core business data and rules. They are pure Go structs with zero external dependencies.
2.  **Use Cases (Services)**: Implement application-specific business logic, orchestrating data flow between entities.
3.  **Interface Adapters (Controllers/Repositories)**: Convert data from the format most convenient for use cases to the format most convenient for external agencies (e.g., databases, web clients).
4.  **Frameworks & Drivers**: The outermost layer containing tools like database drivers, web frameworks, and configuration libraries.

### Dependency Injection (DI)
Enterprise Go applications avoid global variables and global state. Instead, they pass dependencies explicitly using **Dependency Injection** [3].

#### Constructor Injection Pattern
```go
// Define behavior using interfaces
type UserRepository interface {
	FindByID(ctx context.Context, id string) (*User, error)
}

// Implement service injecting the interface dependency
type UserService struct {
	repo UserRepository // Decoupled dependency
}

// Constructor function returning the service
func NewUserService(r UserRepository) *UserService {
	return &UserService{repo: r}
}
```
*Benefits*: This pattern makes unit testing incredibly simple, as you can easily mock the `UserRepository` interface without requiring an active database connection.

### Enterprise Reliability and Fault Tolerance
To ensure high availability, enterprise services must be designed defensively [4]:

#### 1. Graceful Degradation
If a non-critical dependency (e.g., a recommendation engine) fails, the application should degrade gracefully by disabling that feature instead of crashing the entire service.

#### 2. Timeout and Context Propagation
Every single network, database, or external API call **must** have an associated timeout propagated via `context.Context` [5].

#### 3. Connection Pool Optimization
Tune connection pools for databases, HTTP clients, and Redis instances based on performance testing. Monitor pool metrics (e.g., wait time, active connections) to detect starvation early.

### Code Quality and Maintainability
*   **Avoid Clever Code**: "Clear is better than clever" (Go Proverb). Write simple, readable Go code that any junior developer can understand immediately.
*   **Enforce Strict Linting**: Use `golangci-lint` with a comprehensive configuration file to enforce style guidelines, catch performance pitfalls, and block un-idiomatic code patterns in your CI/CD pipelines.
*   **Write Executable Examples**: Use Go's built-in `Example` functions in your test files to generate self-updating documentation that appears directly in your package's `godoc` pages [6].

### Production Checklist
Before deploying any Go service to production, ensure you have completed this checklist:

| Category | Item | Verification Command / Tool |
| :--- | :--- | :--- |
| **Testing** | Code coverage meets target (e.g., >80%). | `go test -cover` |
| **Concurrency** | Verified zero data races under load. | `go test -race` |
| **Performance** | Compiled with Profile-Guided Optimization. | `go build -pgo=auto` |
| **Security** | Scanned dependencies for known vulnerabilities. | `govulncheck ./...` |
| **Observability** | Structured logging, metrics, and tracing enabled. | `log/slog`, Prometheus, OTel |
| **Deployment** | Multi-stage Docker image optimized (<30MB). | `docker images` |

### Official References
*   [1] [Effective Go: Production Guidelines](https://go.dev/doc/effective_go)
*   [2] [Domain-Driven Design (DDD) Reference](https://domainlanguage.com/ddd/reference/)
*   [3] [Go Packages Dependency Injection Best Practices](https://github.com/google/wire)
*   [4] [Microsoft Architecture: Designing Reliable Cloud Applications](https://learn.microsoft.com/en-us/azure/architecture/framework/resiliency/overview)
*   [5] [Go Blog: Go Concurrency Patterns: Context](https://go.dev/blog/context)
*   [6] [Go Blog: Testable Examples in Go](https://go.dev/blog/examples)
