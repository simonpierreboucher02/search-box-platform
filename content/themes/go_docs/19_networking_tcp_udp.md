# Go
## Networking and TCP/UDP Development

### Overview
Go is widely recognized as the premier language for building networked services and cloud-native infrastructure. The standard library's `net` package provides highly optimized, platform-independent APIs for network I/O, supporting TCP, UDP, domain sockets, and DNS resolution [1]. Under the hood, Go combines non-blocking system calls with a runtime **netpoller** to deliver high-performance, asynchronous networking via a simple, synchronous-looking programming model [2].

### The Netpoller: Go's Secret Weapon
In traditional languages, developers must choose between:
1.  **Thread-per-connection**: Easy to write, but scales poorly due to thread memory and context-switch overhead.
2.  **Asynchronous/Event-driven (epoll/kqueue)**: Highly scalable, but requires complex callback or async/await code.

Go solves this using the **netpoller** [2]. When a goroutine performs a network read or write, the operation is non-blocking at the OS level. If the network socket is not ready, the Go runtime parks the goroutine and registers the socket with the OS event loop (`epoll` on Linux, `kqueue` on macOS, `IOCP` on Windows). Once the socket becomes ready, the netpoller wakes up the goroutine, resuming execution [2].
*   **Result**: Developers write simple, sequential, blocking-style code, while the runtime executes it with the performance of an asynchronous event loop.

### TCP Development
TCP (Transmission Control Protocol) is a reliable, connection-oriented protocol [1].

#### Building a TCP Server
To build a TCP server, use `net.Listen` to bind to a port, and accept incoming connections in a loop [1] [3]:
```go
func main() {
	listener, err := net.Listen("tcp", ":8080")
	if err != nil {
		log.Fatal(err)
	}
	defer listener.Close()
	fmt.Println("TCP Server listening on :8080")

	for {
		conn, err := listener.Accept()
		if err != nil {
			log.Println("Connection error:", err)
			continue
		}
		// Handle each connection concurrently in its own goroutine
		go handleConnection(conn)
	}
}

func handleConnection(conn net.Conn) {
	defer conn.Close() // Always close connections to release descriptors
	buf := make([]byte, 1024)
	
	n, err := conn.Read(buf)
	if err != nil {
		return
	}
	fmt.Printf("Received: %s\n", string(buf[:n]))
	conn.Write([]byte("Message received\n"))
}
```

#### Building a TCP Client
To connect to a TCP server, use `net.Dial` [1]:
```go
conn, err := net.Dial("tcp", "localhost:8080")
if err != nil {
	log.Fatal(err)
}
defer conn.Close()

conn.Write([]byte("Hello Server"))
```

### UDP Development
UDP (User Datagram Protocol) is a connectionless, unreliable protocol optimized for low latency and high throughput (e.g., DNS, gaming, video streaming) [1].

#### Building a UDP Server
Since UDP is connectionless, there is no `Accept` loop. The server listens on a packet connection and receives data packets directly [1] [4]:
```go
func main() {
	addr, _ := net.ResolveUDPAddr("udp", ":8080")
	conn, err := net.ListenUDP("udp", addr)
	if err != nil {
		log.Fatal(err)
	}
	defer conn.Close()

	buf := make([]byte, 2048)
	for {
		n, remoteAddr, err := conn.ReadFromUDP(buf)
		if err != nil {
			continue
		}
		fmt.Printf("Received %d bytes from %s: %s\n", n, remoteAddr, string(buf[:n]))
		
		// Respond to the client
		conn.WriteToUDP([]byte("ACK"), remoteAddr)
	}
}
```

### Managing Network Timeouts
Network calls should **never** block indefinitely. Always enforce deadlines on your network connections to prevent resources from being pinned by unresponsive clients [1] [5]:
```go
conn, _ := net.Dial("tcp", "example.com:80")
// Set a read and write deadline of 5 seconds from now
conn.SetDeadline(time.Now().Add(5 * time.Second))
```
*Note: Deadlines are absolute timestamps, not durations. You must recalculate and update them before each network operation if you want to extend the timeout.*

### Official References
*   [1] [Go Package net Documentation](https://pkg.go.dev/net)
*   [2] [The Go Netpoller Mechanics](https://go.dev/src/runtime/netpoll.go)
*   [3] [Go Package net: Listener](https://pkg.go.dev/net#Listener)
*   [4] [Go Package net: UDPConn](https://pkg.go.dev/net#UDPConn)
*   [5] [Go Package net: Conn Interface (Deadlines)](https://pkg.go.dev/net#Conn)
