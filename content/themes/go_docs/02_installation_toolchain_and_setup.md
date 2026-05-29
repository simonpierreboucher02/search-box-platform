# Go
## Installation, Toolchain, and Environment Setup

### Overview
Setting up a professional Go development environment requires understanding the Go toolchain, environment variables, workspace layouts, and editor integration. Go's toolchain is incredibly robust, providing built-in commands for compiling, formatting, testing, and dependency management without requiring third-party tools [1].

### Installation and Environment Variables
Go is distributed as a pre-compiled binary package for major operating systems (Linux, macOS, Windows) [2]. After installing the binaries, several key environment variables govern how the Go toolchain operates:

| Environment Variable | Description | Default Value / Recommendation |
| :--- | :--- | :--- |
| `GOROOT` | The path to the Go SDK installation directory. | Automatically set by the installer; rarely needs manual modification. |
| `GOPATH` | The workspace directory where Go downloads external packages and installs binaries. | Defaults to `~/go` on Unix-like systems. |
| `GOBIN` | The directory where `go install` places compiled executable binaries. | Defaults to `$GOPATH/bin`. |
| `GOPROXY` | The proxy server used to download Go modules securely and quickly. | Defaults to `https://proxy.golang.org,direct` [3]. |
| `GOSUMDB` | The checksum database used to verify the integrity of downloaded modules. | Defaults to `sum.golang.org` [3]. |
| `GOPRIVATE` | A comma-separated list of glob patterns for private module repositories that should bypass the proxy and checksum database. | Must be set manually for enterprise/private repositories. |

### The Go Toolchain (The `go` Command)
The `go` command-line interface is the single entry point for all development tasks. Below are the most critical toolchain commands:

*   **`go run`**: Compiles and runs a Go program temporarily without generating a permanent binary. Excellent for quick scripts and development.
*   **`go build`**: Compiles packages and dependencies into an executable binary or object file [1].
*   **`go install`**: Compiles and installs packages and their dependencies into the `$GOBIN` directory [1].
*   **`go fmt`**: Automatically formats Go source files according to the official style guide [4]. It is a wrapper around `gofmt`.
*   **`go vet`**: Runs static analysis on the source code to find common mistakes, such as unreachable code or suspicious struct tags [1].
*   **`go mod`**: Provides access to operations on modules, such as initializing a new module (`go mod init`) or tidying up dependencies (`go mod tidy`) [3].

### Go Modules and Workspace Setup
Modern Go development uses **Go Modules** for dependency management, introduced in Go 1.11 and made the default in Go 1.13 [3]. 

#### Initializing a New Project
To start a new project, create a directory and initialize a module:
```bash
mkdir my-go-project
cd my-go-project
go mod init github.com/username/my-go-project
```
This creates a `go.mod` file, which tracks direct and indirect dependencies, along with their exact cryptographic checksums in `go.sum` [3].

#### Multi-Module Workspaces (`go.work`)
Introduced in Go 1.18, multi-module workspaces allow developers to work on multiple modules simultaneously without modifying their `go.mod` files [5].
To create a workspace:
```bash
go work init ./module1 ./module2
```
This generates a `go.work` file that overrides module resolution locally, facilitating local development across interdependent modules.

### Professional IDE Setup
The Go ecosystem is primarily supported by two major editors:
1.  **VS Code**: Supported by the official `Go` extension maintained by the Go team. It relies on **gopls** (the Go Language Server) to provide autocomplete, formatting, diagnostics, and refactoring [6].
2.  **GoLand**: A commercial JetBrains IDE dedicated entirely to Go, offering out-of-the-box advanced refactoring, database tools, and profiling integrations.

#### Key Linter Integration: `golangci-lint`
While `go vet` is useful, production-grade projects use `golangci-lint`, an aggregator for dozens of specialized linters. It runs in parallel and is highly customizable via a `.golangci.yml` file.

### Production Recommendations
*   **Dockerize the Toolchain**: In CI/CD pipelines, use official, minimal Docker images (e.g., `golang:1.26-alpine`) to compile binaries, and then deploy them in scratch or alpine containers for minimal footprint and maximum security.
*   **Configure GOPRIVATE**: Always configure `GOPRIVATE` in enterprise environments to prevent private repository paths from leaking to public proxies and checksum databases.

### Official References
*   [1] [Command go - Go Toolchain](https://go.dev/cmd/go/)
*   [2] [Go Installation Guide](https://go.dev/doc/install)
*   [3] [Go Modules Reference](https://go.dev/ref/mod)
*   [4] [Gofmt Style Guide](https://go.dev/doc/effective_go#formatting)
*   [5] [Go Workspaces Reference](https://go.dev/doc/tutorial/workspaces)
*   [6] [Gopls - The Go Language Server](https://github.com/golang/tools/blob/master/gopls/README.md)
