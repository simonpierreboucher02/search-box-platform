# Go
## DevOps, Automation, and CLI Development

### Overview
Go is the language of choice for DevOps engineers and system administrators. Its ability to compile to a single, standalone binary with zero runtime dependencies makes it incredibly easy to distribute automation tools, scripts, and Command Line Interfaces (CLIs) across diverse server fleets [1].

### Building Professional CLIs
While the standard library's `flag` package is useful for basic scripts, professional CLI applications in the Go ecosystem are built using two dominant libraries: **Cobra** and **Viper** [2].

#### 1. Cobra (Command Orchestration)
Cobra is a library for creating powerful, modern CLI applications (used by Kubernetes' `kubectl` and Docker's `docker` CLI) [3]. It structures commands as nested trees (e.g., `app user create`).

```go
package main

import (
	"fmt"
	"os"
	"github.com/spf13/cobra"
)

var rootCmd = &cobra.Command{
	Use:   "deployer",
	Short: "Deployer is an automated application deployment tool",
}

var deployCmd = &cobra.Command{
	Use:   "app",
	Short: "Deploys the application",
	Run: func(cmd *cobra.Command, args []string) {
		fmt.Println("Deploying application to cluster...")
	},
}

func init() {
	rootCmd.AddCommand(deployCmd)
}

func main() {
	if err := rootCmd.Execute(); err != nil {
		fmt.Println(err)
		os.Exit(1)
	}
}
```

#### 2. Viper (Configuration Management)
Viper is a complete configuration solution that works seamlessly with Cobra [4]. It supports reading configurations from JSON, TOML, YAML, environment variables, and command-line flags dynamically.

### Interacting with System Commands
DevOps tools often need to execute system shell commands. Use the standard library's `os/exec` package [5].

#### Executing External Commands Safely
```go
import "os/exec"

func RunGitStatus() (string, error) {
	// Execute "git status"
	cmd := exec.Command("git", "status")
	
	// Capture standard output and standard error
	output, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("command failed: %w", err)
	}
	return string(output), nil
}
```
*Security Warning: Never pass raw, unsanitized user input directly to shell execution commands, as this introduces Command Injection vulnerabilities.*

### Cross-Compilation (The DevOps Superpower)
One of Go's greatest features is built-in **cross-compilation** [1]. You can compile binaries for any target operating system and architecture from your local machine without requiring external compilers:

```bash
# Compile for Linux (64-bit AMD)
GOOS=linux GOARCH=amd64 go build -o deployer-linux cmd/deployer/main.go

# Compile for Windows (64-bit Intel)
GOOS=windows GOARCH=amd64 go build -o deployer.exe cmd/deployer/main.go

# Compile for macOS (Apple Silicon ARM)
GOOS=darwin GOARCH=arm64 go build -o deployer-mac cmd/deployer/main.go
```

### Automation Best Practices
1.  **Enforce Non-Zero Exit Codes**: Always terminate CLI applications with a non-zero exit code (`os.Exit(1)`) if an error occurs. This allows CI/CD pipelines (GitHub Actions, GitLab CI) to detect failures and abort workflows immediately [6].
2.  **Support Structured JSON Output**: For automation tools used by other scripts, support a `--json` flag to output results as structured JSON, making it easier to parse using tools like `jq`.
3.  **Stream Long-Running Outputs**: When executing slow commands, do not wait for the command to finish before printing output. Stream standard output directly to the terminal in real-time [5]:
    ```go
    cmd := exec.Command("docker", "build", ".")
    cmd.Stdout = os.Stdout // Redirect output to console
    cmd.Stderr = os.Stderr
    cmd.Run()
    ```

### Official References
*   [1] [Go Command: Cross-Compilation and Environments](https://go.dev/cmd/go/)
*   [2] [Go Packages CLI Ecosystem](https://pkg.go.dev/std)
*   [3] [Cobra CLI Library GitHub](https://github.com/spf13/cobra)
*   [4] [Viper Configuration Library GitHub](https://github.com/spf13/viper)
*   [5] [Go Package os/exec Documentation](https://pkg.go.dev/os/exec)
*   [6] [Go Package os: Exit](https://pkg.go.dev/os#Exit)
