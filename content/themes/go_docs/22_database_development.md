# Go
## Database Development and Persistence

### Overview
Go provides a robust, highly performant, and standard-library-backed database abstraction layer via the `database/sql` package [1]. This package manages connection pooling, thread safety, and SQL parameter escaping out of the box. In modern Go development, developers choose between raw SQL drivers, lightweight query builders, or full-featured Object-Relational Mappers (ORMs) depending on performance and complexity requirements [2].

### The Standard Library: `database/sql`
The `database/sql` package defines generic interfaces for interacting with SQL databases [1]. To connect to a specific database (like PostgreSQL, MySQL, or SQLite), you must import the corresponding database driver package solely for its side effects (using a blank import) [3].

```go
import (
	"database/sql"
	_ "github.com/lib/pq" // PostgreSQL driver registration
)

func main() {
	// Open a database handle (does not establish a connection immediately)
	db, err := sql.Open("postgres", "postgres://user:pass@localhost/db?sslmode=disable")
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	// Verify connection is active
	if err := db.Ping(); err != nil {
		log.Fatal(err)
	}
}
```

### Connection Pool Management
The `*sql.DB` handle is not a single database connection; it represents an active **connection pool** managed automatically by the Go runtime [1] [4]. You must configure this pool to match your database server's capacity and application workload:

```go
db.SetMaxOpenConns(25)                 // Limit total active connections
db.SetMaxIdleConns(25)                 // Limit idle connections to reuse
db.SetConnMaxLifetime(5 * time.Minute) // Close connections after 5 minutes to reclaim resources
```

### Executing Queries and Statement Safety
To prevent **SQL Injection** vulnerabilities, never construct SQL queries using string concatenation. Always use parameterized queries (placeholder arguments) [1] [5]:

```go
// 1. Querying for a single row
var username string
err := db.QueryRow("SELECT username FROM users WHERE id = $1", userID).Scan(&username)

// 2. Querying for multiple rows
rows, err := db.Query("SELECT id, username FROM users WHERE active = $1", true)
if err != nil {
	log.Fatal(err)
}
defer rows.Close() // Crucial: Always close rows to release connection back to pool

for rows.Next() {
	var id int
	var name string
	if err := rows.Scan(&id, &name); err != nil {
		log.Fatal(err)
	}
	fmt.Printf("User: %d - %s\n", id, name)
}

// Check for any errors encountered during iteration
if err := rows.Err(); err != nil {
	log.Fatal(err)
}
```

### Executing Transactions
For multi-step mutations that must succeed or fail atomically, use transactions via `db.BeginTx` [6]:
```go
tx, err := db.BeginTx(ctx, nil)
if err != nil {
	return err
}
// Ensure rollback runs if we exit early without committing
defer tx.Rollback()

_, err = tx.ExecContext(ctx, "UPDATE accounts SET balance = balance - $1 WHERE id = $2", amount, fromID)
if err != nil {
	return err
}

_, err = tx.ExecContext(ctx, "UPDATE accounts SET balance = balance + $1 WHERE id = $2", amount, toID)
if err != nil {
	return err
}

// Commit the transaction
return tx.Commit()
```

### Modern Go Database Ecosystem
Depending on your preference for SQL control versus development speed, choose one of these highly popular tools [2]:

| Library / Tool | Type | Description | Key Advantage |
| :--- | :--- | :--- | :--- |
| **`pgx`** | Native Driver | High-performance, PostgreSQL-specific driver. Bypasses `database/sql` overhead [7]. | Maximum performance and access to PostgreSQL-specific types. |
| **`SQLx`** | Query Builder | Extension of `database/sql` adding struct scanning and named parameters [8]. | Eliminates repetitive `.Scan()` boilerplate while keeping raw SQL. |
| **`Sqlc`** | Code Generator | Generates fully type-safe Go code directly from your raw SQL schema and queries [9]. | Compile-time type safety for SQL queries with zero runtime reflection. |
| **`GORM`** | ORM | Full-featured, developer-friendly ORM supporting migrations, hooks, and associations [10]. | Rapid prototyping, automatic migrations, and complex relations. |

### Production Recommendations
*   **Always Set Deadlines via Context**: Use `QueryContext`, `ExecContext`, and `BeginTx` with a context timeout to ensure database queries do not hang indefinitely and exhaust your connection pool [1].
*   **Use Prepared Statements Sparingly**: While prepared statements can improve performance for repetitive queries, they introduce extra network round-trips for connection setup. Only use them when performance profiling proves they are beneficial.

### Official References
*   [1] [Tutorial: Accessing a relational database](https://go.dev/doc/database/index)
*   [2] [Go Packages Database Drivers and Ecosystem](https://pkg.go.dev/std#database/sql)
*   [3] [Go Language Specification: Import Declarations (Blank Imports)](https://go.dev/ref/spec#Import_declarations)
*   [4] [Go Package sql: DB (Connection Pool)](https://pkg.go.dev/database/sql#DB)
*   [5] [Go Package sql: Avoiding SQL Injection](https://go.dev/doc/database/sql-injection)
*   [6] [Go Package sql: Transactions](https://go.dev/doc/database/execute-transactions)
*   [7] [Pgx - PostgreSQL Driver and Toolkit](https://github.com/jackc/pgx)
*   [8] [Sqlx - General SQL Extensions](https://github.com/jmoiron/sqlx)
*   [9] [Sqlc - Type-Safe SQL Generator](https://sqlc.dev/)
*   [10] [GORM - The Fantastic ORM for Developer](https://gorm.io/)
