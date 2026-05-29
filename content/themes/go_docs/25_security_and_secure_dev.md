# Go
## Security and Secure Development

### Overview
Go is designed with security in mind. It is a memory-safe language that prevents buffer overflows, dangling pointers, and double-free vulnerabilities that plague languages like C and C++ [1]. However, building secure applications still requires adhering to secure coding practices, protecting against web vulnerabilities, and managing dependencies securely.

### Dependency Security and Vulnerability Auditing
Third-party dependencies are a major attack vector in modern software. Go provides built-in tools to detect, audit, and prevent dependency vulnerabilities [2].

#### Cryptographic Verification (`go.sum`)
When you download a module, Go computes a cryptographic hash of its contents and saves it in the `go.sum` file [3]. Every subsequent build verifies the downloaded module against this checksum database (`sum.golang.org`), preventing "man-in-the-middle" tampering or dependency-hijacking attacks.

#### Built-in Vulnerability Scanning (`govulncheck`)
Go provides an official, highly optimized vulnerability scanner called **`govulncheck`** [2]. Unlike generic scanners that flag any package with a vulnerability, `govulncheck` performs static analysis of your compiled binary's call graph. It only flags a vulnerability if your code **actually calls** the vulnerable function, drastically reducing false positives.

```bash
# Install govulncheck
go install golang.org/x/vuln/cmd/govulncheck@latest

# Run vulnerability scan on your project
govulncheck ./...
```

### Preventing Common Web Vulnerabilities

#### 1. SQL Injection Prevention
Never construct SQL queries using string concatenation. Always use parameterized queries (placeholder arguments) provided by the `database/sql` package [4]:
```go
// Secure (Parameterized)
db.QueryRow("SELECT id FROM users WHERE email = $1", email)

// Insecure (Vulnerable to SQL Injection!)
db.QueryRow(fmt.Sprintf("SELECT id FROM users WHERE email = '%s'", email))
```

#### 2. Cross-Site Scripting (XSS) Prevention
When rendering HTML pages dynamically, never use raw text interpolation. Use the standard library's **`html/template`** package, which automatically contextually escapes all output (HTML, JS, CSS, URI) to prevent XSS [5]:
```go
import "html/template"

// html/template automatically escapes unsafe input like <script>alert('xss')</script>
tmpl := template.Must(template.New("web").Parse("<div>{{.UserInput}}</div>"))
```
*Note: Do not use `text/template` for rendering HTML, as it does not perform automatic contextual escaping.*

#### 3. Secure Cryptography and Randomness
When generating passwords, tokens, API keys, or cryptographic salts, **never** use the `math/rand` package, which is pseudo-random and predictable [6]. Always use the cryptographically secure **`crypto/rand`** package, which reads entropy directly from the host operating system's CSPRNG [7]:
```go
import (
	"crypto/rand"
	"encoding/hex"
)

func GenerateSecureToken(length int) (string, error) {
	bytes := make([]byte, length)
	_, err := rand.Read(bytes) // Reads secure entropy
	if err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}
```

### Secure Compilation and Deployment
1.  **Run as Non-Root**: When containerizing Go applications, never run the compiled binary as the `root` user inside the container. Create a dedicated, unprivileged system user.
2.  **Use Minimal Container Images**: Since Go compiles to a single, standalone static binary, deploy it using a `scratch` or `alpine` base Docker image. This eliminates shell utilities and package managers, drastically reducing the container's attack surface.
3.  **Strip Debugging Information**: To reduce binary size and prevent reverse engineering, compile production binaries with debugging information removed [8]:
    ```bash
    go build -ldflags="-s -w" -o myapp main.go
    ```
    *   `-s`: Omit the symbol table and debugging information.
    *   `-w`: Omit the DWARF symbol table.

### Official References
*   [1] [Go Security Policy and Architecture](https://go.dev/security/)
*   [2] [Go Blog: Vulnerability Management for Go](https://go.dev/blog/vuln)
*   [3] [Go Modules Reference: Checksum Database](https://go.dev/ref/mod#checksum-database)
*   [4] [Go Package sql: Avoiding SQL Injection](https://go.dev/doc/database/sql-injection)
*   [5] [Go Package html/template Documentation](https://pkg.go.dev/html/template)
*   [6] [Go Package math/rand Documentation](https://pkg.go.dev/math/rand)
*   [7] [Go Package crypto/rand Documentation](https://pkg.go.dev/crypto/rand)
*   [8] [Go Command: Linker Flags](https://go.dev/cmd/link/)
