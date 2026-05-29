# Bash
## Input, Output, and Redirection

Input/Output (I/O) redirection is a fundamental and powerful feature in Unix-like operating systems, including Linux, and is extensively utilized within the Bash shell. It allows users to alter the default sources of input and destinations of output for commands and scripts, providing immense flexibility in data processing, automation, and system administration. Understanding I/O redirection is crucial for writing robust, efficient, and interconnected shell scripts, enabling complex operations by chaining simple commands together.

### 1. Introduction to I/O Redirection

At its core, I/O redirection involves changing where a command reads its input from (typically the keyboard) and where it sends its output to (typically the screen). This mechanism is built upon the concept of **file descriptors**, which are abstract indicators used by the operating system to access files or other I/O resources. Every running process in a Unix-like system is associated with several default file descriptors:

*   **File Descriptor 0 (stdin)**: Represents the **standard input**. By default, this is connected to the keyboard, allowing users to type input directly to a program.
*   **File Descriptor 1 (stdout)**: Represents the **standard output**. By default, this is connected to the screen (terminal), where programs display their normal results.
*   **File Descriptor 2 (stderr)**: Represents the **standard error**. Also connected to the screen by default, this is where programs send error messages and diagnostic output.

These standard file descriptors are the primary targets for redirection operations, allowing shell users and script developers to control the flow of data between processes and files [1].

### 2. Basic Redirection Operators

Bash provides a concise syntax for redirecting these standard file descriptors. The most common operators allow for redirecting standard output, appending output, and redirecting standard input.

#### 2.1 Redirecting Standard Output (`>`)

The `>` operator redirects the standard output (file descriptor 1) of a command to a specified file. If the file does not exist, it is created. If it does exist, its contents are **truncated** (overwritten) to zero size before the command's output is written to it. This behavior is critical to remember to avoid accidental data loss.

**Syntax:** `command > file`

**Example:**
```bash
#!/bin/bash

echo "This is the first line." > output.txt
echo "This line will overwrite the first." > output.txt
cat output.txt
# Expected output: This line will overwrite the first.

# Using the noclobber option to prevent accidental overwrites
set -o noclobber

echo "Attempting to overwrite again." > output.txt
# Expected error: bash: output.txt: cannot overwrite existing file

# Force overwrite with >| even with noclobber set
echo "Forcing overwrite." >| output.txt
cat output.txt
# Expected output: Forcing overwrite.

set +o noclobber # Disable noclobber for subsequent operations
```

The `set -o noclobber` command enables a shell option that prevents the `>` operator from overwriting an existing file. This is a safety mechanism to prevent accidental data loss. When `noclobber` is active, attempting to overwrite an existing file with `>` will result in an error. To explicitly force an overwrite while `noclobber` is enabled, the `>|` operator can be used [1].

#### 2.2 Appending Standard Output (`>>`)

To add output to the end of an existing file without overwriting its contents, the `>>` operator is used. If the file does not exist, it is created.

**Syntax:** `command >> file`

**Example:**
```bash
#!/bin/bash

echo "Initial content." > log.txt
echo "Appended line 1." >> log.txt
echo "Appended line 2." >> log.txt
cat log.txt
# Expected output:
# Initial content.
# Appended line 1.
# Appended line 2.
```

#### 2.3 Redirecting Standard Input (`<`)

The `<` operator redirects the standard input (file descriptor 0) of a command from a specified file. Instead of reading from the keyboard, the command will read its input from the contents of the file.

**Syntax:** `command < file`

**Example:**
```bash
#!/bin/bash

echo -e "Line 1\nLine 2\nLine 3" > input.txt

# Read input from input.txt and count lines
wc -l < input.txt
# Expected output: 3

# Using 'cat' to demonstrate reading from a file as stdin
cat < input.txt
# Expected output:
# Line 1
# Line 2
# Line 3
```

#### 2.4 Redirecting Standard Error (`2>`)

Error messages, by default, are sent to standard error (file descriptor 2). To redirect these messages to a file, the file descriptor number `2` must precede the redirection operator.

**Syntax:** `command 2> file`

**Example:**
```bash
#!/bin/bash

# Command that generates both stdout and stderr
ls non_existent_file > /dev/null 2> error.log

cat error.log
# Expected output (or similar, depending on system):
# ls: cannot access 'non_existent_file': No such file or directory

# Redirecting only stderr to a file, stdout to screen
ls non_existent_file 2> error_only.log
# No output on screen, error messages are in error_only.log
```

#### 2.5 Appending Standard Error (`2>>`)

Similar to standard output, standard error can also be appended to a file using the `2>>` operator.

**Syntax:** `command 2>> file`

**Example:**
```bash
#!/bin/bash

# Clear previous log
> error_append.log

# First error message
ls non_existent_file_1 2>> error_append.log

# Second error message, appended
ls non_existent_file_2 2>> error_append.log

cat error_append.log
# Expected output:
# ls: cannot access 'non_existent_file_1': No such file or directory
# ls: cannot access 'non_existent_file_2': No such file or directory
```

### 3. Combining Standard Output and Standard Error

In many scripting scenarios, it is desirable to handle both standard output and standard error together, either sending them to the same destination or processing them distinctly. Bash offers several ways to achieve this, with important distinctions regarding POSIX compliance and order of operations.

#### 3.1 Redirecting Both to a Single File (`&>`, `>&`)

Bash provides special operators to redirect both stdout and stderr to the same file. The `&>` operator is a Bash-specific shorthand for `> file 2>&1`, and `>&` is an older, less preferred Bash-specific syntax that achieves the same [1].

**Syntax (Bash-specific):** `command &> file` or `command >& file`

**Syntax (POSIX-compliant):** `command > file 2>&1`

The POSIX-compliant method, `> file 2>&1`, works by first redirecting standard output (file descriptor 1) to `file`. Then, it redirects standard error (file descriptor 2) to the *current* destination of standard output, which is now `file`. The order of these redirections is crucial.

**Example:**
```bash
#!/bin/bash

# Bash-specific redirection
ls /root non_existent_file &> combined_bash.log
cat combined_bash.log
# Expected output will contain both permission errors for /root and 'no such file' for non_existent_file

# POSIX-compliant redirection
ls /root non_existent_file > combined_posix.log 2>&1
cat combined_posix.log
# Expected output is identical to the Bash-specific one, but is portable.
```

#### 3.2 Order of Operations: `command > file 2>&1` vs `command 2>&1 > file`

The order of redirection operators significantly impacts the outcome, especially when duplicating file descriptors. Redirections are processed from left to right [1].

*   **`command > file 2>&1`**: Standard output (1) is first redirected to `file`. Then, standard error (2) is redirected to wherever standard output (1) is currently pointing, which is `file`. Thus, both stdout and stderr go to `file`.

*   **`command 2>&1 > file`**: Standard error (2) is first redirected to wherever standard output (1) is currently pointing. At this point, standard output (1) is still pointing to the terminal. So, stderr goes to the terminal. Then, standard output (1) is redirected to `file`. In this case, only stdout goes to `file`, and stderr still goes to the terminal.

**Example demonstrating order:**
```bash
#!/bin/bash

# Case 1: Both stdout and stderr to file
echo "Stdout message" && echo "Stderr message" >&2 && ls non_existent_file > output_case1.log 2>&1
cat output_case1.log
# Expected: Both stdout, stderr, and ls error in output_case1.log

# Case 2: Stderr to terminal, stdout to file
echo "Stdout message" && echo "Stderr message" >&2 && ls non_existent_file 2>&1 > output_case2.log
cat output_case2.log
# Expected: Only stdout in output_case2.log. Stderr and ls error printed to terminal.
```

#### 3.3 Appending Both to a Single File (`&>>`)

Similar to `&>`, the `&>>` operator is a Bash-specific shorthand for `>> file 2>&1`, used to append both standard output and standard error to a file. The POSIX-compliant equivalent is `command >> file 2>&1` [1].

**Syntax (Bash-specific):** `command &>> file`

**Syntax (POSIX-compliant):** `command >> file 2>&1`

**Example:**
```bash
#!/bin/bash

# Clear log file
> combined_append.log

# First command output and error
ls /root non_existent_file_1 &>> combined_append.log
sleep 1

# Second command output and error, appended
ls /etc/passwd non_existent_file_2 &>> combined_append.log

cat combined_append.log
# Expected: Appended output and errors from both commands.
```

### 4. Here Documents (`<<`)

A **here document** (often abbreviated as 
heredoc) is a form of I/O redirection that allows you to feed multiple lines of input directly within a script or from the command line to a command. This is particularly useful for commands that expect interactive input or for providing configuration blocks [1].

#### 4.1 Purpose and Syntax

The basic syntax for a here document involves the `<<` operator followed by a **delimiter** word. All lines following this until the delimiter word is encountered on a line by itself (with no leading or trailing whitespace) are treated as the standard input for the command.

**Syntax:**
```bash
command << DELIMITER
  line 1 of input
  line 2 of input
  ...
DELIMITER
```

#### 4.2 Delimiter Quoting and Expansion Behavior

The behavior of a here document regarding parameter expansion, command substitution, and arithmetic expansion depends on whether the delimiter word is quoted:

*   **Unquoted Delimiter**: If the delimiter is unquoted, the lines within the here document are subject to parameter expansion, command substitution, and arithmetic expansion. Backslashes (`\`) are treated as escape characters, and `\newline` sequences are treated literally. However, double quotes (`"`) have no special meaning within the here document itself [1].

*   **Quoted Delimiter**: If any part of the delimiter word is quoted (e.g., `"DELIMITER"`, `'DELIMITER'`, or `\DELIMITER`), the lines within the here document are treated literally, and no expansions are performed. The delimiter itself is the result of quote removal on the word [1].

#### 4.3 Stripping Leading Tabs (`<<-`)

To allow for natural indentation of here documents within scripts, the `<<-` operator can be used. This variant strips all leading tab characters from input lines and from the line containing the delimiter. This is particularly useful for making scripts more readable without affecting the input data [1].

**Example:**
```bash
#!/bin/bash

# Unquoted delimiter: expansions occur
cat << EOF_UNQUOTED
  Hello, $USER!
  The current date is $(date).
EOF_UNQUOTED
# Expected: Expansions for $USER and $(date) will occur.

# Quoted delimiter: no expansions
cat << 'EOF_QUOTED'
  Hello, $USER!
  The current date is $(date).
EOF_QUOTED
# Expected: Literal output, $USER and $(date) will not be expanded.

# Stripping leading tabs with <<- (useful for script indentation)
  grep "pattern" <<- END_GREP
	This line has a leading tab.
	Another line with a tab.
  END_GREP
# Expected: grep will receive input without leading tabs.
```

#### 4.4 Real-world Use Cases

Here documents are invaluable for:

*   Providing multi-line configuration to commands like `ssh` (e.g., executing remote commands).
*   Generating dynamic configuration files.
*   Feeding input to interactive programs or scripts.
*   Creating SQL scripts on the fly for database interactions.

### 5. Here Strings (`<<<`)

A **here string** is a simpler form of input redirection, introduced in Bash, that provides a single string as the standard input to a command. It is essentially a compact way to achieve what a here document does for a single line of input [1].

#### 5.1 Purpose and Syntax

The `<<<` operator takes a word (string) as its argument, performs expansions on it, appends a newline, and then feeds the result as standard input to the command.

**Syntax:** `command <<< "string"`

**Example:**
```bash
#!/bin/bash

# Using a here string to provide input to wc -w
word_count=$(wc -w <<< "This is a test string.")
echo "Word count: $word_count"
# Expected: Word count: 5

# Here string with variable expansion
my_var="Hello World"
grep "World" <<< "$my_var"
# Expected: Hello World
```

#### 5.2 Differences from Here Documents

While both here documents and here strings provide input to commands, their primary differences lie in their scope and how they handle input:

*   **Input Size**: Here documents are designed for multi-line input, while here strings are for single-line strings.
*   **Expansion**: Both perform expansions by default, but here documents have more nuanced rules based on delimiter quoting.
*   **Convenience**: Here strings are more concise for short, single-line inputs.

### 6. Duplicating and Moving File Descriptors

Beyond the standard 0, 1, and 2, Bash allows for the manipulation of other file descriptors. This advanced capability is crucial for complex I/O management, such as temporarily redirecting output or swapping streams [1].

#### 6.1 Duplicating Input File Descriptors (`<&`)

The `N<&M` syntax duplicates input file descriptor `N` to be a copy of file descriptor `M`. If `N` is omitted, it defaults to 0 (stdin). If `M` is `-`, file descriptor `N` is closed.

**Syntax:** `[n]<&word`

#### 6.2 Duplicating Output File Descriptors (`>&`)

Similarly, `N>&M` duplicates output file descriptor `N` to be a copy of file descriptor `M`. If `N` is omitted, it defaults to 1 (stdout). If `M` is `-`, file descriptor `N` is closed.

**Syntax:** `[n]>&word`

**Example: Swapping stdout and stderr**
```bash
#!/bin/bash

# Swap stdout and stderr
# 3>&1 saves a copy of stdout (fd 1) to fd 3
# 1>&2 redirects stdout (fd 1) to stderr (fd 2)
# 2>&3 redirects stderr (fd 2) to the saved stdout (fd 3)
( (echo "This is stdout"; echo "This is stderr" >&2) 3>&1 1>&2 2>&3 ) > swap_output.log

cat swap_output.log
# Expected output in swap_output.log: This is stderr\nThis is stdout
```

#### 6.3 Closing File Descriptors (`<&-`, `>&-`)

To explicitly close a file descriptor, the `N<&-` or `N>&-` syntax is used. This can be important for security or resource management, preventing a command from accessing a particular stream [1].

**Example:**
```bash
#!/bin/bash

# Close stdout for a command
# This command will not produce any output to stdout
echo "This will not be seen" >&- 

# Close stderr for a command
# This command will not produce any error messages to stderr
ls non_existent_file 2>&- 
```

#### 6.4 Moving File Descriptors (`<&digit-`, `>&digit-`)

Bash also provides a mechanism to *move* a file descriptor. The `N<&M-` syntax moves file descriptor `M` to `N`, and then closes `M`. This is distinct from duplicating, as the original file descriptor `M` is no longer available after the move [1].

**Syntax:** `[n]<&digit-` or `[n]>&digit-`

**Example:**
```bash
#!/bin/bash

# Open a file on fd 3 for writing
exec 3> temp_file.txt
echo "Content for fd 3" >&3

# Move fd 3 to fd 1 (stdout), then close original fd 3
exec 1>&3-
echo "This now goes to temp_file.txt via original fd 3, now fd 1"

cat temp_file.txt
# Expected output:
# Content for fd 3
# This now goes to temp_file.txt via original fd 3, now fd 1
```

### 7. Opening File Descriptors for Reading and Writing (`<>`)

The `N<>file` operator opens `file` for both reading and writing on file descriptor `N`. If `N` is omitted, it defaults to 0. If the file does not exist, it is created. This is particularly useful for in-place modification of files or for applications that require simultaneous read/write access to a single stream [1].

**Syntax:** `[n]<>file`

**Example:**
```bash
#!/bin/bash

echo "Original line 1" > read_write.txt
echo "Original line 2" >> read_write.txt

# Open file for reading and writing on fd 3
exec 3<> read_write.txt

# Read the first line
read -u 3 line1
echo "Read: $line1"

# Write a new line, overwriting part of the file
echo "New line" >&3

# Close fd 3
exec 3>&-

cat read_write.txt
# Expected output (may vary slightly depending on exact write position and buffering):
# Read: Original line 1
# New line 2
```

### 8. Pipes (`|`)

Pipes are a cornerstone of the Unix philosophy, allowing the output of one command to be directly fed as the input to another. This creates powerful data processing pipelines by connecting standard output (stdout) of the first command to the standard input (stdin) of the second [1].

**Syntax:** `command1 | command2`

#### 8.1 Connecting Commands: Stdout to Stdin

When `command1 | command2` is executed, the shell sets up a pipe. `command1`'s standard output is connected to one end of the pipe, and `command2`'s standard input is connected to the other end. This happens before either command starts executing, ensuring a seamless flow of data.

**Example:**
```bash
#!/bin/bash

# List files, then count them
ls -l | wc -l
# Expected: Number of files/directories in the current directory + 1 (for total line)

# Filter log files for errors
cat /var/log/syslog | grep "ERROR"
# Expected: Lines from syslog containing "ERROR"
```

#### 8.2 `|&` (Bash-specific: Stdout and Stderr to Stdin)

Bash introduces the `|&` operator, which pipes both the standard output and standard error of `command1` to the standard input of `command2`. This is a convenient shorthand for `command1 2>&1 | command2` [1].

**Syntax:** `command1 |& command2`

**Example:**
```bash
#!/bin/bash

# Pipe both stdout and stderr to grep
ls non_existent_file /etc/passwd |& grep "No such file"
# Expected: The error message from ls about the non-existent file.
```

#### 8.3 Performance Considerations with Pipes

Pipes are generally efficient as they avoid writing intermediate data to disk. Data flows directly in memory between processes. However, excessive piping or piping large amounts of data through many commands can introduce overhead due to context switching and inter-process communication. For very large datasets, optimizing the pipeline or using more specialized tools might be necessary.

### 9. Advanced Concepts and Edge Cases

#### 9.1 Redirection in Subshells and Command Groups

Redirections can be applied to entire command groups or subshells, affecting all commands within them. This allows for granular control over I/O for a block of code.

*   **Subshells `(...)`**: Commands within parentheses run in a subshell. Redirections applied to the subshell affect all commands inside it, but changes to file descriptors are local to the subshell and do not affect the parent shell [1].

*   **Command Groups `{...}`**: Commands within curly braces run in the current shell environment. Redirections applied to the group affect all commands inside, and changes to file descriptors persist in the current shell [1].

**Example:**
```bash
#!/bin/bash

# Redirection applied to a subshell
(ls -l; echo "Subshell complete") > subshell_output.log
cat subshell_output.log

# Redirection applied to a command group
{ ls -l; echo "Command group complete"; } > group_output.log
cat group_output.log
```

#### 9.2 Redirection with `exec` Builtin

The `exec` builtin command can be used to permanently change the I/O streams for the current shell process. When `exec` is used with redirection operators but no command, it modifies the file descriptors of the current shell itself [1].

**Example:**
```bash
#!/bin/bash

echo "This goes to stdout initially."

# Redirect stdout of the current shell to a file
exec > permanent_output.log

echo "This now goes to permanent_output.log."

# Restore stdout (optional, requires saving original fd first)
# exec 1>&-
```

#### 9.3 Security Implications

Careless use of redirection can lead to security vulnerabilities. For instance, allowing arbitrary file overwrites (`>`) in scripts can be exploited to corrupt system files. The `noclobber` option (`set -o noclobber`) is a good practice to mitigate this risk. Additionally, ensuring proper permissions on redirected files is crucial to prevent unauthorized access or modification.

#### 9.4 Performance Considerations

While redirection is generally efficient, certain patterns can impact performance:

*   **Frequent File Opens/Closes**: Repeatedly opening and closing files for small writes can be less efficient than appending to an already open file.
*   **Buffering**: The shell and underlying operating system may buffer I/O. This can sometimes lead to delays in output appearing or being written to disk, especially in interactive scenarios or when debugging.

### 10. POSIX vs. Bash-specific Behaviors

While Bash aims for POSIX compliance, it also introduces several extensions that enhance its functionality. Understanding these differences is vital for writing portable shell scripts that can run on various Unix-like systems, not just those with Bash [2].

| Feature/Operator | POSIX Compliant | Bash-specific Extension | Notes |
| :----------------- | :-------------- | :---------------------- | :---- |
| `>` (overwrite)    | Yes             |                         | Overwrites file, `noclobber` can prevent. |
| `>>` (append)      | Yes             |                         | Appends to file. |
| `<` (input)        | Yes             |                         | Reads input from file. |
| `2>` (stderr)      | Yes             |                         | Redirects stderr. |
| `2>&1`             | Yes             |                         | Redirects stderr to stdout's destination. |
| `&>` (stdout+stderr)| No              | Yes                     | Shorthand for `>file 2>&1`. Not portable. |
| `>&` (stdout+stderr)| No              | Yes                     | Older shorthand for `>file 2>&1`. Not portable. |
| `&>>` (append stdout+stderr)| No              | Yes                     | Shorthand for `>>file 2>&1`. Not portable. |
| `<<` (here document)| Yes             |                         | Multi-line input. |
| `<<-` (here document, strip tabs)| Yes             |                         | Strips leading tabs from here document. |
| `<<<` (here string)| No              | Yes                     | Single-line input from string. Not portable. |
| `|` (pipe)         | Yes             |                         | Connects stdout to stdin. |
| `|&` (pipe stdout+stderr)| No              | Yes                     | Connects stdout and stderr to stdin. Not portable. |
| `exec N<>file`     | Yes             |                         | Opens file for read/write on FD N. |
| `exec N>&M`        | Yes             |                         | Duplicates FD M to FD N. |
| `exec N>&-`        | Yes             |                         | Closes FD N. |

### 11. Real-world System and DevOps Administration Contexts

I/O redirection is an indispensable tool in the arsenal of system administrators and DevOps engineers. It underpins many common scripting patterns and automation tasks.

#### 11.1 Logging and Error Handling in Scripts

Robust scripts require effective logging and error handling. Redirection is key to separating normal output from error messages, allowing for easier monitoring and debugging.

**Example: Centralized Logging Function**
```bash
#!/bin/bash

LOG_FILE="/var/log/my_app.log"
ERROR_LOG="/var/log/my_app_errors.log"

# Function to log messages
log_message() {
  local message="$1"
  echo "$(date '+%Y-%m-%d %H:%M:%S') [INFO] $message" >> "$LOG_FILE"
}

# Function to log errors
log_error() {
  local error_message="$1"
  echo "$(date '+%Y-%m-%d %H:%M:%S') [ERROR] $error_message" >> "$ERROR_LOG"
  echo "ERROR: $error_message" >&2 # Also send to stderr for immediate visibility
}

# Example usage
log_message "Application started."

# Simulate a command that might fail
if ! command_that_might_fail; then
  log_error "Command 'command_that_might_fail' failed with exit code $?."
fi

log_message "Application finished."

# To view logs:
# tail -f /var/log/my_app.log
# tail -f /var/log/my_app_errors.log
```

#### 11.2 Data Processing Pipelines

Pipes are fundamental for building data processing pipelines, transforming data through a series of commands.

**Example: Processing web server logs**
```bash
#!/bin/bash

LOG_FILE="/var/log/apache2/access.log"

# Get top 10 most frequent IP addresses from access log
cat "$LOG_FILE" | awk '{print $1}' | sort | uniq -c | sort -nr | head -n 10
# Expected: A list of IP addresses and their counts, sorted by frequency.
```

#### 11.3 Interacting with Special Files

Unix-like systems provide special device files that are often used with redirection:

*   `/dev/null`: The 
null device. Any data written to it is discarded, and reading from it immediately returns EOF. Useful for suppressing unwanted output [1].
*   `/dev/tty`: Refers to the controlling terminal of the current process. Useful for ensuring output goes to the user's terminal even if stdout has been redirected [1].
*   `/dev/stdin`, `/dev/stdout`, `/dev/stderr`: Symbolic links to `/dev/fd/0`, `/dev/fd/1`, and `/dev/fd/2` respectively, providing a convenient way to refer to the standard file descriptors by name [1].

**Example: Suppressing output and forcing output to terminal**
```bash
#!/bin/bash

# Suppress stdout and stderr
ls non_existent_file > /dev/null 2>&1

# Force output to terminal even if script's stdout is redirected
(echo "This message always goes to the terminal." > /dev/tty) > /tmp/script_output.log
```

#### 11.4 Using Named Pipes (FIFOs)

Named pipes (FIFOs - First-In, First-Out) are special files that allow inter-process communication using the file system. They behave like regular pipes but have a name in the file system, allowing unrelated processes to communicate. While not strictly a redirection operator, they extend the concept of I/O flow [1].

**Example: Basic FIFO communication**
```bash
#!/bin/bash

FIFO_PATH="/tmp/my_fifo"

# Create a named pipe
mkfifo "$FIFO_PATH"

# Start a background process to read from the FIFO
cat < "$FIFO_PATH" & 
READER_PID=$!

# Write to the FIFO from another process
echo "Hello from writer" > "$FIFO_PATH"
echo "Another message" > "$FIFO_PATH"

# Give reader time to process
sleep 1

# Clean up
kill "$READER_PID"
rm "$FIFO_PATH"
```

### 12. Code Examples

Here are some comprehensive, production-ready examples demonstrating various I/O redirection techniques.

#### 12.1 Robust Error Logging and Notification

This script demonstrates how to capture and log both standard output and standard error, with an option for email notification on critical errors.

```bash
#!/bin/bash

# Configuration
LOG_DIR="/var/log/myapp"
APP_NAME="MyCriticalApp"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
LOG_FILE="${LOG_DIR}/${APP_NAME}_${TIMESTAMP}.log"
ERROR_FILE="${LOG_DIR}/${APP_NAME}_${TIMESTAMP}.err"
NOTIFY_EMAIL="admin@example.com"

mkdir -p "$LOG_DIR" || { echo "Failed to create log directory: $LOG_DIR" >&2; exit 1; }

# Function to execute a command and log its output/errors
execute_and_log() {
  local cmd="$@"
  echo "[INFO] Running command: $cmd" | tee -a "$LOG_FILE"
  
  # Execute command, redirecting stdout to log, stderr to error file
  # Use tee to also show stdout on console if desired
  if ! eval "$cmd" 1>>"$LOG_FILE" 2>>"$ERROR_FILE"; then
    local exit_code=$?
    echo "[ERROR] Command failed with exit code $exit_code: $cmd" | tee -a "$LOG_FILE" >&2
    echo "[ERROR] See ${ERROR_FILE} for details." | tee -a "$LOG_FILE" >&2
    
    # Send email notification on critical failure
    if [[ -s "$ERROR_FILE" ]]; then # Check if error file is not empty
      mail -s "CRITICAL ERROR in ${APP_NAME} on $(hostname)" "$NOTIFY_EMAIL" < "$ERROR_FILE"
      echo "[INFO] Error notification sent to $NOTIFY_EMAIL." | tee -a "$LOG_FILE"
    fi
    return 1 # Indicate failure
  fi
  echo "[INFO] Command completed successfully: $cmd" | tee -a "$LOG_FILE"
  return 0 # Indicate success
}

# --- Main application logic ---

log_message "${APP_NAME} started at ${TIMESTAMP}"

# Example 1: Successful command
execute_and_log "ls -l /etc/passwd"

# Example 2: Command with expected error
execute_and_log "ls -l /non_existent_path"

# Example 3: Command with both stdout and stderr
execute_and_log "find /proc -maxdepth 1 -print 2>/dev/null"

log_message "${APP_NAME} finished at $(date +"%Y%m%d_%H%M%S")"

# To view logs:
# cat "$LOG_FILE"
# cat "$ERROR_FILE"
```

#### 12.2 Processing Multi-line Configuration with Here Documents

This example uses a here document to generate a configuration file for a fictional service, dynamically inserting variables.

```bash
#!/bin/bash

SERVICE_NAME="web_proxy"
LISTEN_PORT=8080
UPSTREAM_SERVER="backend.example.com"
CONFIG_FILE="/etc/${SERVICE_NAME}/${SERVICE_NAME}.conf"

mkdir -p "$(dirname "$CONFIG_FILE")" || { echo "Failed to create config directory." >&2; exit 1; }

cat << EOF > "$CONFIG_FILE"
# Configuration for ${SERVICE_NAME}
# Generated on $(date)

[server]
port = ${LISTEN_PORT}

[upstream]
host = ${UPSTREAM_SERVER}
protocol = http

[logging]
level = info
access_log = /var/log/${SERVICE_NAME}/access.log
error_log = /var/log/${SERVICE_NAME}/error.log
EOF

if [[ -f "$CONFIG_FILE" ]]; then
  echo "Configuration file generated successfully at $CONFIG_FILE:"
  cat "$CONFIG_FILE"
else
  echo "Failed to generate configuration file." >&2
  exit 1
fi
```

#### 12.3 Advanced File Descriptor Manipulation for Script Control

This script demonstrates how to use `exec` and file descriptor manipulation to create a custom logging stream that can be toggled or redirected dynamically within a script.

```bash
#!/bin/bash

# Define a custom log file
CUSTOM_LOG="/tmp/custom_script.log"

# Open file descriptor 3 for writing to CUSTOM_LOG
exec 3>"$CUSTOM_LOG"

# Function to log messages to custom FD 3
custom_log() {
  echo "[CUSTOM LOG] $(date +%H:%M:%S): $1" >&3
}

# Function to temporarily redirect custom log to stderr
log_to_stderr() {
  exec 3>&2 # Redirect FD 3 to stderr
}

# Function to restore custom log to file
log_to_file() {
  exec 3>"$CUSTOM_LOG" # Redirect FD 3 back to file
}

custom_log "Script started."

echo "Normal stdout message."

custom_log "Performing some operation..."

# Temporarily log custom messages to stderr for debugging
log_to_stderr
custom_log "DEBUG: This custom log message goes to stderr!"
echo "Another normal stdout message."

# Restore custom log to file
log_to_file
custom_log "Operation completed. Logging back to file."

# Close custom file descriptor
exec 3>&-

echo "Script finished."

cat "$CUSTOM_LOG"
# Expected output in /tmp/custom_script.log will contain messages from custom_log function
# DEBUG message will appear on stderr during script execution, not in the file.
```

### 13. References

[1] GNU Bash Reference Manual. "3.6 Redirections." Available at: [https://www.gnu.org/s/bash/manual/html_node/Redirections.html](https://www.gnu.org/s/bash/manual/html_node/Redirections.html)

[2] The Open Group Base Specifications Issue 7, 2018 edition. "Shell Command Language." Available at: [https://pubs.opengroup.org/onlinepubs/9699919799/utilities/V3_chap02.html](https://pubs.opengroup.org/onlinepubs/9699919799/utilities/V3_chap02.html)
