# Go
## Observability, Monitoring, and Logging

### Overview
In production-grade distributed systems, **observability** is critical for understanding system health, diagnosing failures, and optimizing performance. Observability is structured around the three pillars of telemetry: **Metrics**, **Structured Logs**, and **Distributed Traces** [1]. The modern Go ecosystem leverages open-source standards like **OpenTelemetry** and **Prometheus** to implement robust observability [2].

### The Three Pillars of Telemetry

```
                    +------------------------------------+
                    |     Observability Framework        |
                    +------------------------------------+
                    |  Metrics (Prometheus / OTel)       |
                    |  Logs (Slog / Structured JSON)     |
                    |  Traces (Jaeger / OpenTelemetry)   |
                    +------------------------------------+
```

### 1. Structured Logging (`log/slog`)
Introduced in Go 1.21, the standard library includes the **`log/slog`** package, providing high-performance, structured logging [3]. Unlike traditional text-based logs, structured logs are output as JSON, allowing search engines (like Elasticsearch, Loki, or Datadog) to parse and index them efficiently.

```go
package main

import (
	"context"
	"os"
	"log/slog"
)

func main() {
	// Configure JSON logging handler outputting to standard output
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	slog.SetDefault(logger)

	// Log structured key-value pairs
	slog.Info("user logged in",
		slog.String("user_id", "usr_12345"),
		slog.String("ip_address", "192.168.1.50"),
	)
}
```

### 2. Metrics (Prometheus)
Metrics measure numeric values over time (e.g., request rate, error rate, memory utilization). The industry standard for Go monitoring is the **Prometheus** client library [4].

#### Common Metric Types
*   **Counter**: A cumulative metric that only increases (e.g., total HTTP requests).
*   **Gauge**: A single numerical value that can go up and down (e.g., active memory usage, concurrent connections).
*   **Histogram**: Samples observations (usually durations) and counts them in configurable buckets (e.g., request latency).

#### Implementing Prometheus Metrics
```go
import (
	"net/http"
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promhttp"
)

// Declare a counter metric
var httpRequestsTotal = prometheus.NewCounterVec(
	prometheus.CounterOpts{
		Name: "http_requests_total",
		Help: "Total number of HTTP requests processed",
	},
	[]string{"path", "status"}, // Metric labels
)

func init() {
	// Register metric with Prometheus
	prometheus.MustRegister(httpRequestsTotal)
}

func handleRequest(w http.ResponseWriter, r *http.Request) {
	// Business logic...
	httpRequestsTotal.WithLabelValues(r.URL.Path, "200").Inc()
}

func main() {
	http.HandleFunc("/api/data", handleRequest)
	
	// Expose /metrics endpoint for Prometheus scraper
	http.Handle("/metrics", promhttp.Handler())
	http.ListenAndServe(":8080", nil)
}
```

### 3. Distributed Tracing (OpenTelemetry)
Distributed tracing tracks the lifecycle of a request as it flows across multiple microservices [2]. It propagates a **Trace ID** in the HTTP/gRPC headers, allowing developers to visualize the entire call chain in tools like Jaeger or Zipkin.

*   **Span**: Represents a single unit of work (e.g., a database query or an API call).
*   **Trace**: A collection of nested spans representing the complete request execution flow.

### Production Recommendations
1.  **Do Not Log Sensitive Data**: Ensure your structured logs do not contain personally identifiable information (PII) like passwords, credit cards, or authentication tokens. Use custom log filters to sanitize fields.
2.  **Correlate Logs and Traces**: Always inject the active OpenTelemetry `TraceID` into your structured log fields. This allows developers to click on a slow trace and immediately view all associated log entries across all microservices.
3.  **Expose Metrics on a Separate Port**: To prevent public users from accessing your `/metrics` or `/debug/pprof` endpoints, expose your administrative and monitoring endpoints on a dedicated internal port (e.g., `:9090`) accessible only to your monitoring system [4].

### Official References
*   [1] [CNCF: Observability Whitepaper](https://github.com/cncf/tag-observability/)
*   [2] [OpenTelemetry Go Documentation](https://opentelemetry.io/docs/languages/go/)
*   [3] [Go Package log/slog Documentation](https://pkg.go.dev/log/slog)
*   [4] [Prometheus Go Client Documentation](https://prometheus.io/docs/guides/go-application/)
