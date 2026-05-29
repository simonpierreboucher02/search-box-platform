# Go
## Cloud-Native Development

### Overview
Go is the foundational language of the cloud-native ecosystem. The core infrastructure of modern cloud computing—including Docker, Kubernetes, Prometheus, Terraform, and CoreDNS—is written almost entirely in Go [1]. Go's fast compilation, minimal memory footprint, and ability to compile to a single static binary make it uniquely suited for containerized, highly distributed environments [2].

### Containerization with Docker
Because Go compiles directly to native machine code, a Go binary does not require a virtual machine, runtime environment, or external shared libraries to run. This allows us to construct extremely small, secure, and optimized Docker containers using **multi-stage builds** [3].

#### Production-Grade Multi-Stage Dockerfile
```dockerfile
# --- Stage 1: Build the Go binary ---
FROM golang:1.26-alpine AS builder

# Set system dependencies
RUN apk add --no-cache git ca-certificates

WORKDIR /app

# Copy dependency manifests first (improves build caching)
COPY go.mod go.sum ./
RUN go mod download

# Copy application source code
COPY . .

# Compile static binary with optimization flags
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build \
    -ldflags="-s -w" \
    -o /app/myapp ./cmd/myapp

# --- Stage 2: Final minimal execution container ---
FROM scratch

# Copy SSL certificates for secure HTTPS outgoing requests
COPY --from=builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/

# Copy compiled static binary
COPY --from=builder /app/myapp /myapp

# Expose application port
EXPOSE 8080

# Run as non-root user (scratch defaults to root, so we specify an unprivileged user ID)
USER 10001:10001

ENTRYPOINT ["/myapp"]
```
*   **`CGO_ENABLED=0`**: Disables dynamic C library linking, ensuring the binary is 100% statically linked and can run inside the empty `scratch` container [2].
*   **`scratch`**: An empty Docker image containing absolutely nothing. Deploying a statically linked Go binary on `scratch` results in a container image of just **15MB to 25MB**, with zero attack surface.

### Kubernetes Integration: Health Probes
When deploying Go services in Kubernetes, the application must expose dedicated HTTP endpoints for **Liveness** and **Readiness** probes [4]. This allows Kubernetes to monitor the container's health and coordinate zero-downtime rolling updates.

```go
func RegisterProbes(mux *http.ServeMux) {
	// Liveness Probe: Indicates if the container is running.
	// If this fails, Kubernetes kills the container and restarts it.
	mux.HandleFunc("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("OK"))
	})

	// Readiness Probe: Indicates if the container is ready to receive network traffic.
	// If this fails, Kubernetes removes the container from the service load balancer.
	mux.HandleFunc("/readyz", func(w http.ResponseWriter, r *http.Request) {
		if err := checkDatabaseConnection(); err != nil {
			w.WriteHeader(http.StatusServiceUnavailable)
			w.Write([]byte("Database disconnected"))
			return
		}
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("Ready"))
	})
}
```

### Graceful Shutdown (Signal Handling)
In cloud-native environments, containers are frequently stopped, started, and rescheduled. When Kubernetes terminates a container, it sends a `SIGTERM` signal. The Go application must intercept this signal and shut down gracefully, allowing active database transactions and HTTP requests to complete [5].

```go
func main() {
	server := &http.Server{Addr: ":8080", Handler: myHandler}

	go func() {
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("listen: %s\n", err)
		}
	}()

	// Channel to listen for OS signals
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, os.Interrupt, syscall.SIGTERM)
	<-quit // Block until SIGTERM or SIGINT is received
	log.Println("Shutting down server gracefully...")

	// Create a 10-second timeout context for graceful shutdown
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		log.Fatal("Server forced to shutdown:", err)
	}
	log.Println("Server exited cleanly")
}
```

### Twelve-Factor App Configurations
Following cloud-native best practices, configure your Go applications using environment variables rather than hardcoded configuration files [6]. Use the standard library's `os.Getenv` or the popular `Viper` package to bind configuration parameters dynamically.

### Official References
*   [1] [Why Go is the language of Cloud-Native Infrastructure](https://go.dev/solutions/cloud/)
*   [2] [Go Command: Cross-Compilation and Static Linking](https://go.dev/cmd/go/)
*   [3] [Docker Documentation: Multi-stage builds](https://docs.docker.com/build/building/multi-stage/)
*   [4] [Kubernetes Documentation: Configure Liveness, Readiness and Startups Probes](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
*   [5] [Go Package os/signal Documentation](https://pkg.go.dev/os/signal)
*   [6] [The Twelve-Factor App Methodology: Config](https://12factor.net/config)
