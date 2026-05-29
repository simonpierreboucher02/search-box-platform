# Go
## Microservices and Distributed Systems

### Overview
Distributed systems and microservices architectures require robust, high-performance, and lightweight communication protocols. While REST/JSON is standard for public APIs, internal microservice-to-microservice communication in Go typically leverages **gRPC** and **Protocol Buffers (Protobuf)** for maximum serialization efficiency, type safety, and streaming support [1].

### Communication Protocols: REST vs. gRPC
Choosing the right communication protocol is critical for scaling distributed systems [2]:

| Protocol | Serialization Format | Network Transport | Type Safety | Streaming Support |
| :--- | :--- | :--- | :--- | :--- |
| **REST API** | JSON (Text-based) | HTTP/1.1 or HTTP/2 | Weak (Runtime validation) | No (Unary only) |
| **gRPC** | Protocol Buffers (Binary) | HTTP/2 (Multiplexed) | Strong (Compile-time contract) | Yes (Bidirectional streaming) |

gRPC uses Protocol Buffers to serialize structured data into a highly compressed binary format, reducing network payload size and CPU serialization overhead by up to **10x** compared to JSON [2].

### Implementing gRPC in Go
To build a gRPC microservice, define your API contract in a `.proto` file, and compile it to Go code using the `protoc` compiler [1].

#### 1. Defining the Protobuf Contract (`user.proto`)
```protobuf
syntax = "proto3";

package user;
option go_package = "github.com/username/myapp/proto/user";

message GetUserRequest {
  string user_id = 1;
}

message UserResponse {
  string id = 1;
  string username = 2;
  string email = 3;
}

service UserService {
  rpc GetUser (GetUserRequest) returns (UserResponse);
}
```

#### 2. Implementing the gRPC Server in Go
Once the `.proto` file is compiled, implement the generated server interface [1] [3]:
```go
package main

import (
	"context"
	"net"
	"google.golang.org/grpc"
	pb "github.com/username/myapp/proto/user"
)

type UserServer struct {
	pb.UnimplementedUserServiceServer // Embedded for forward compatibility
}

func (s *UserServer) GetUser(ctx context.Context, req *pb.GetUserRequest) (*pb.UserResponse, error) {
	// Business logic...
	return &pb.UserResponse{
		Id:       req.UserId,
		Username: "Alice",
		Email:    "alice@example.com",
	}, nil
}

func main() {
	listener, _ := net.Listen("tcp", ":50051")
	grpcServer := grpc.NewServer()
	
	pb.RegisterUserServiceServer(grpcServer, &UserServer{})
	
	log.Println("gRPC Server listening on :50051")
	grpcServer.Serve(listener)
}
```

### Resiliency Patterns in Distributed Systems
In a microservices architecture, network calls are unreliable. To prevent cascading failures across services, implement these critical resiliency patterns [4]:

#### 1. Circuit Breaking
If an external service is failing repeatedly, a **circuit breaker** immediately trips, failing fast and returning a cached fallback response instead of blocking network threads and overloading the downstream service [4].

#### 2. Retries and Exponential Backoff
When a network request fails due to a transient issue, retry the request with an exponential delay to prevent "thundering herd" problems:
$$\text{Delay} = \text{Base} \times 2^{\text{attempt}} + \text{Jitter}$$

#### 3. Rate Limiting (Token Bucket)
Protect your microservices from being overloaded by implementing rate-limiting algorithms. The `golang.org/x/time/rate` package provides an out-of-the-box implementation of the **Token Bucket** algorithm [5]:
```go
import "golang.org/x/time/rate"

// Allow 100 requests per second with a burst capacity of 10 requests
limiter := rate.NewLimiter(100, 10)

func handleRequest() error {
	if !limiter.Allow() {
		return fmt.Errorf("rate limit exceeded")
	}
	return nil
}
```

### Service Discovery and Consensus
In a dynamic cloud environment, microservice IP addresses are constantly changing. Use service discovery registries (like Consul, Etcd, or Kubernetes DNS) to register and resolve service endpoints dynamically [6].

### Official References
*   [1] [gRPC Go Quick Start Guide](https://grpc.io/docs/languages/go/quickstart/)
*   [2] [Protocol Buffers Language Guide](https://protobuf.dev/)
*   [3] [Go Package grpc Documentation](https://pkg.go.dev/google.golang.org/grpc)
*   [4] [Microsoft Architecture: Resiliency Patterns in Microservices](https://learn.microsoft.com/en-us/dotnet/architecture/microservices/implement-resilient-applications/)
*   [5] [Go Package golang.org/x/time/rate Documentation](https://pkg.go.dev/golang.org/x/time/rate)
*   [6] [Etcd - Distributed reliable key-value store](https://etcd.io/)
