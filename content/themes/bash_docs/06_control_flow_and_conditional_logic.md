# Bash
## Control Flow and Conditional Logic

Control flow and conditional logic are fundamental concepts in Bash scripting, enabling scripts to make decisions and execute different commands based on various conditions. This capability transforms simple sequential command execution into dynamic, intelligent automation, crucial for system administration, DevOps, and general-purpose scripting. Understanding these constructs is paramount for writing robust, efficient, and maintainable Bash scripts.

### Introduction to Control Flow

In the context of shell scripting, **control flow** refers to the order in which individual statements, instructions, or function calls are executed or evaluated. Without control flow mechanisms, scripts would simply execute commands from top to bottom. Conditional logic, a core component of control flow, introduces decision-making capabilities, allowing scripts to adapt their behavior based on the state of the system, user input, or the outcome of previous commands.

Bash, being a powerful command-line interpreter and scripting language, provides a rich set of constructs for implementing control flow. These include `if`, `elif`, `else` statements for conditional execution, `case` statements for multi-way branching, and various looping constructs (though loops are outside the scope of this specific document, they are integral to overall control flow).

### Conditional Expressions and Test Commands

At the heart of Bash's conditional logic are **conditional expressions**, which evaluate to either true or false. Bash interprets a command's exit status as its truth value: an exit status of `0` signifies success (true), while any non-zero exit status (typically `1` to `255`) indicates failure (false) [1].

Bash provides several ways to evaluate conditional expressions:

*   **`test` command**: The `test` command evaluates an expression and sets its exit status accordingly. For example, `test "$VAR" -eq 10` checks if the variable `VAR` is numerically equal to 10.
*   **`[` command**: This is a shorthand for the `test` command. `[ "$VAR" -eq 10 ]` is equivalent to the previous example. It's crucial to remember that `[` is a command itself, and thus requires spaces around the brackets and its arguments [1].
*   **`[[` command**: Introduced in Bash, this is an enhanced version of `[` and `test`. The `[[` construct offers several advantages, including improved readability, better handling of word splitting and pathname expansion, and support for regular expression matching (`=~`). It is generally preferred for new Bash scripts due to its flexibility and robustness [1].
*   **`((` command**: This construct is used for arithmetic evaluation and comparison. It allows for C-style arithmetic expressions and returns an exit status of `0` if the expression evaluates to a non-zero value, and `1` if it evaluates to zero. For example, `(( VAR > 10 ))`.

#### Operators for Conditional Expressions

Bash offers a wide array of operators for comparing strings, numbers, and checking file attributes. These operators are used within `[ ]` or `[[ ]]` constructs.

##### String Comparison Operators

| Operator | Description | POSIX `[` / `test` | Bash `[[` | Example |
| :------- | :---------- | :------------------ | :--------- | :------ |
| `=` or `==` | Checks if two strings are equal. `==` is Bash-specific but widely supported. | `=` | `==` or `=` | `[ "$STR1" = "$STR2" ]` |
| `!=` | Checks if two strings are not equal. | `!=` | `!=` | `[ "$STR1" != "$STR2" ]` |
| `<` | Checks if string1 sorts before string2 lexicographically. | `<` (requires escaping or `[[` ) | `<` | `[[ "$STR1" < "$STR2" ]]` |
| `>` | Checks if string1 sorts after string2 lexicographically. | `>` (requires escaping or `[[` ) | `>` | `[[ "$STR1" > "$STR2" ]]` |
| `-z` | True if the length of string is zero (empty). | `-z` | `-z` | `[ -z "$STR" ]` |
| `-n` | True if the length of string is non-zero (not empty). | `-n` | `-n` | `[ -n "$STR" ]` |
| `=~` | Matches a string against a regular expression. (Bash-specific) | N/A | `=~` | `[[ "$STR" =~ ^[0-9]+$ ]]` |

##### Integer Comparison Operators

These operators are used for numerical comparisons and are typically used with `[ ]` or `(( ))`.

| Operator | Description | Example (with `[ ]`) | Example (with `(( ))`) |
| :------- | :---------- | :------------------- | :-------------------- |
| `-eq` | Equal to | `[ "$NUM1" -eq "$NUM2" ]` | `(( NUM1 == NUM2 ))` |
| `-ne` | Not equal to | `[ "$NUM1" -ne "$NUM2" ]` | `(( NUM1 != NUM2 ))` |
| `-gt` | Greater than | `[ "$NUM1" -gt "$NUM2" ]` | `(( NUM1 > NUM2 ))` |
| `-ge` | Greater than or equal to | `[ "$NUM1" -ge "$NUM2" ]` | `(( NUM1 >= NUM2 ))` |
| `-lt` | Less than | `[ "$NUM1" -lt "$NUM2" ]` | `(( NUM1 < NUM2 ))` |
| `-le` | Less than or equal to | `[ "$NUM1" -le "$NUM2" ]` | `(( NUM1 <= NUM2 ))` |

##### File Test Operators

These operators check various attributes of files and directories [1] [3].

| Operator | Description | Example |
| :------- | :---------- | :------ |
| `-e FILE` | True if FILE exists. | `[ -e "/path/to/file" ]` |
| `-f FILE` | True if FILE exists and is a regular file. | `[ -f "/path/to/file.txt" ]` |
| `-d FILE` | True if FILE exists and is a directory. | `[ -d "/path/to/dir" ]` |
| `-s FILE` | True if FILE exists and has a size greater than zero. | `[ -s "/path/to/file" ]` |
| `-r FILE` | True if FILE exists and is readable. | `[ -r "/path/to/file" ]` |
| `-w FILE` | True if FILE exists and is writable. | `[ -w "/path/to/file" ]` |
| `-x FILE` | True if FILE exists and is executable. | `[ -x "/path/to/script.sh" ]` |
| `-L FILE` or `-h FILE` | True if FILE exists and is a symbolic link. | `[ -L "/path/to/link" ]` |
| `-nt FILE1 -ot FILE2` | True if FILE1 is newer than FILE2. | `[ "/file1" -nt "/file2" ]` |
| `-ef FILE1 -ef FILE2` | True if FILE1 and FILE2 refer to the same device and inode numbers (hard links). | `[ "/file1" -ef "/file2" ]` |

### Conditional Statements

Bash provides several constructs for implementing conditional logic, allowing scripts to execute different blocks of code based on the evaluation of expressions.

#### `if` Statement

The `if` statement is the most basic conditional construct. It executes a block of commands if a given condition is true (i.e., its exit status is `0`).

**Syntax:**

```bash
if TEST-COMMANDS; then
  CONSEQUENT-COMMANDS
fi
```

**Example:**

```bash
#!/bin/bash

FILE_TO_CHECK="/var/log/syslog"

# Check if the syslog file exists and is readable
if [ -f "$FILE_TO_CHECK" ] && [ -r "$FILE_TO_CHECK" ]; then
  echo "Syslog file exists and is readable. Displaying last 5 lines:"
  tail -n 5 "$FILE_TO_CHECK"
  exit 0 # Indicate successful execution
fi

echo "Error: Syslog file ($FILE_TO_CHECK) does not exist or is not readable."
exit 1 # Indicate failure
```

In this example, the script checks for the existence and readability of `/var/log/syslog`. If both conditions are met, it prints the last five lines of the file and exits with a success status. Otherwise, it prints an error and exits with a failure status. The `&&` operator combines two test commands, ensuring both must be true for the `then` block to execute.

#### `if-else` Statement

The `if-else` statement allows for alternative execution paths: one block of code runs if the condition is true, and another if it is false.

**Syntax:**

```bash
if TEST-COMMANDS; then
  CONSEQUENT-COMMANDS
else
  ALTERNATIVE-COMMANDS
fi
```

**Example:**

```bash
#!/bin/bash

SERVICE_NAME="nginx"

# Check if a service is active
if systemctl is-active --quiet "$SERVICE_NAME"; then
  echo "$SERVICE_NAME is running."
  # Further actions if service is running, e.g., check status page
  curl -s http://localhost/health
else
  echo "$SERVICE_NAME is not running. Attempting to start..."
  sudo systemctl start "$SERVICE_NAME"
  if [ $? -eq 0 ]; then # Check exit status of the start command
    echo "$SERVICE_NAME started successfully."
  else
    echo "Failed to start $SERVICE_NAME. Please check logs."
    exit 1
  fi
fi
```

This script attempts to start `nginx` if it's not already running. It demonstrates nested `if` statements for robust error handling, checking the exit status (`$?`) of the `systemctl start` command.

#### `if-elif-else` Statement

For scenarios requiring multiple conditions to be checked sequentially, the `if-elif-else` construct is used. `elif` (else if) allows for additional conditions to be evaluated if the preceding `if` or `elif` conditions were false.

**Syntax:**

```bash
if TEST-COMMANDS-1; then
  COMMANDS-1
elif TEST-COMMANDS-2; then
  COMMANDS-2
else
  DEFAULT-COMMANDS
fi
```

**Example:**

```bash
#!/bin/bash

DISK_USAGE=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')

if (( DISK_USAGE > 90 )); then
  echo "Critical disk usage: ${DISK_USAGE}%! Taking emergency action..."
  # Send alert, clean old logs, etc.
elif (( DISK_USAGE > 80 )); then
  echo "High disk usage: ${DISK_USAGE}%. Consider cleaning up."
  # Send warning, suggest cleanup tasks
else
  echo "Disk usage is normal: ${DISK_USAGE}%."
fi
```

This script checks disk usage and provides different responses based on predefined thresholds. It uses the `(( ))` arithmetic expansion for numerical comparison, which is more intuitive for such operations.

#### `case` Statement

The `case` statement provides a clean and efficient way to handle multiple possible values for a single variable or expression. It is particularly useful when dealing with menu-driven scripts or parsing command-line arguments, offering better readability than a long `if-elif-else` chain [4].

**Syntax:**

```bash
case EXPRESSION in
  PATTERN1)
    COMMANDS1
    ;;
  PATTERN2 | PATTERN3)
    COMMANDS2_3
    ;;
  *)
    DEFAULT_COMMANDS
    ;;
esac
```

*   `EXPRESSION`: The value to be matched.
*   `PATTERN`: A glob-style pattern (not a regular expression by default) to match against the expression. Multiple patterns can be separated by `|`.
*   `COMMANDS`: Commands to execute if the pattern matches.
*   `;;`: Terminates a pattern block. By default, execution stops after the first match.
*   `*`: A wildcard pattern that acts as a default case, matching anything not caught by previous patterns.

**Example (Service Control Script):**

```bash
#!/bin/bash

ACTION="$1"
SERVICE_NAME="web_app"

case "$ACTION" in
  start)
    echo "Starting $SERVICE_NAME..."
    sudo systemctl start "$SERVICE_NAME"
    if [ $? -eq 0 ]; then
      echo "$SERVICE_NAME started successfully."
    else
      echo "Failed to start $SERVICE_NAME."
      exit 1
    fi
    ;;
  stop)
    echo "Stopping $SERVICE_NAME..."
    sudo systemctl stop "$SERVICE_NAME"
    if [ $? -eq 0 ]; then
      echo "$SERVICE_NAME stopped successfully."
    else
      echo "Failed to stop $SERVICE_NAME."
      exit 1
    fi
    ;;
  restart)
    echo "Restarting $SERVICE_NAME..."
    sudo systemctl restart "$SERVICE_NAME"
    if [ $? -eq 0 ]; then
      echo "$SERVICE_NAME restarted successfully."
    else
      echo "Failed to restart $SERVICE_NAME."
      exit 1
    fi
    ;;
  status)
    systemctl status "$SERVICE_NAME"
    ;;
  *)
    echo "Usage: $0 {start|stop|restart|status}"
    exit 1
    ;;
esac
```

This script uses a `case` statement to handle different actions for a service, demonstrating how to parse command-line arguments and execute corresponding commands. It includes error handling for each action.

### POSIX vs. Bash-Specific Behaviors

It is crucial for system administrators and DevOps engineers to understand the distinctions between POSIX-compliant shell features and Bash-specific extensions. POSIX (Portable Operating System Interface) defines a standard for operating system interfaces, including a standard shell. Scripts written to be POSIX-compliant are generally more portable across different Unix-like systems [5].

*   **`[` vs. `[[`**: The `[` command is POSIX-compliant, while `[[` is a Bash extension. While `[[` offers more features (like regex matching and better handling of whitespace), relying on it can limit portability to shells that do not support it (e.g., `sh` on some systems might be a symlink to `dash`, which does not support `[[`).
*   **Arithmetic Expansion `(( ))`**: This is a Bash-specific feature for arithmetic evaluation. POSIX-compliant shells would typically use `expr` or external utilities for arithmetic operations, or rely on the `[ ]` command with numerical comparison operators like `-eq`.
*   **Logical Operators**: Within `[ ]`, POSIX-compliant logical operators are `-a` (AND) and `-o` (OR). Bash also supports `&&` and `||` directly within `[[ ]]` or as command separators. For example, `[ condition1 -a condition2 ]` is POSIX, while `[[ condition1 && condition2 ]]` is Bash-specific.

For maximum portability, especially in scripts intended for diverse environments, adhering to POSIX standards is recommended. However, for scripts specifically targeting Bash environments (e.g., on Linux distributions where Bash is the default shell), `[[` and `(( ))` can significantly improve script readability and functionality.

### Security Considerations

Improper use of control flow and conditional logic can introduce security vulnerabilities into Bash scripts. Key considerations include:

*   **Input Validation**: Always validate user input or external data before using it in conditional expressions or commands. Unsanitized input can lead to command injection vulnerabilities. For example, `if [ "$USER_INPUT" = "expected" ]` is safer than `if [ $USER_INPUT = "expected" ]` if `USER_INPUT` could contain spaces or special characters.
*   **Quoting Variables**: Always quote variables (`"$VAR"`) within `[ ]` or `test` commands to prevent word splitting and pathname expansion, which can lead to unexpected behavior or security issues. While `[[ ]]` is more forgiving, quoting is still a good practice.
*   **Minimizing Privileges**: Scripts that perform conditional actions based on sensitive data or execute privileged commands should run with the minimum necessary permissions. Avoid running scripts as `root` unless absolutely essential.
*   **Error Handling**: Robust error handling using conditional logic (e.g., checking exit statuses) can prevent scripts from continuing with unexpected or malicious states. The `set -e` option can be used to exit immediately if a command exits with a non-zero status, enhancing script safety.

### Performance Considerations

While Bash is not designed for high-performance computing, efficient use of control flow can impact script execution speed, especially in frequently run or resource-intensive scripts.

*   **Minimize External Commands**: Each external command (`grep`, `awk`, `sed`, `find`, etc.) incurs overhead due to process creation. Where possible, use Bash built-ins or `[[ ]]` and `(( ))` for comparisons and string manipulations, as they are executed directly by the shell.
*   **Order of Conditions**: In `if` statements with multiple conditions combined by `&&` (AND) or `||` (OR), place the most likely to be true (for `||`) or false (for `&&`) conditions first. This allows for short-circuit evaluation, where Bash stops evaluating as soon as the overall truth value is determined.
*   **`case` vs. `if-elif-else`**: For many conditions checking a single variable, `case` statements are generally more efficient and readable than a long `if-elif-else` chain, as Bash can optimize the pattern matching.

### Real-World System and DevOps Administration Contexts

Control flow and conditional logic are indispensable in system administration and DevOps for automating tasks, ensuring system health, and managing deployments.

*   **Automated Backups**: Scripts can conditionally check if a backup directory exists, if the last backup was successful, or if enough disk space is available before initiating a new backup.
    ```bash
    #!/bin/bash

    BACKUP_DIR="/mnt/backups/daily"
    REQUIRED_SPACE_GB=10

    # Check if backup directory exists, create if not
    if [ ! -d "$BACKUP_DIR" ]; then
      echo "Backup directory $BACKUP_DIR does not exist. Creating..."
      sudo mkdir -p "$BACKUP_DIR" || { echo "Failed to create backup directory."; exit 1; }
      sudo chown "$USER":"$USER" "$BACKUP_DIR"
    fi

    # Check available disk space
    AVAILABLE_SPACE_KB=$(df -k "$BACKUP_DIR" | awk 'NR==2 {print $4}')
    AVAILABLE_SPACE_GB=$((AVAILABLE_SPACE_KB / 1024 / 1024))

    if (( AVAILABLE_SPACE_GB < REQUIRED_SPACE_GB )); then
      echo "Error: Insufficient disk space for backup. Requires ${REQUIRED_SPACE_GB}GB, but only ${AVAILABLE_SPACE_GB}GB available."
      exit 1
    fi

    echo "Starting backup to $BACKUP_DIR..."
    # rsync -avz /data "$BACKUP_DIR/$(date +%F)" || { echo "Backup failed!"; exit 1; }
    echo "Backup completed successfully."
    exit 0
    ```
*   **Deployment Scripts**: Conditional logic can verify prerequisites (e.g., presence of `git`, `docker`), check if a service is already running, or determine the deployment environment (dev, staging, prod) to apply environment-specific configurations.
*   **Monitoring and Alerting**: Scripts can monitor log files for specific error patterns, check service health, or track resource utilization, triggering alerts only when predefined thresholds are exceeded.
*   **Configuration Management**: Conditional statements can be used to ensure idempotency in configuration scripts, applying changes only if a certain state is not already met.

### Conclusion

Control flow and conditional logic are the backbone of effective Bash scripting. By mastering `if`, `elif`, `else`, and `case` statements, along with a thorough understanding of conditional expressions and operators, engineers can write sophisticated, adaptive, and reliable scripts. Adhering to best practices, considering POSIX compatibility, and being mindful of security and performance implications will lead to robust automation solutions essential for modern system administration and DevOps workflows.

### References

[1] GNU Bash Reference Manual. "Conditional Expressions". Available at: [https://www.gnu.org/software/bash/manual/bash.html#Conditional-Expressions](https://www.gnu.org/software/bash/manual/bash.html#Conditional-Expressions)
[2] Earthly. "Using Conditionals in Bash". Available at: [https://earthly.dev/blog/bash-conditionals/](https://earthly.dev/blog/bash-conditionals/)
[3] The Linux Documentation Project. "Bash Guide for Beginners: Introduction to if". Available at: [https://tldp.org/LDP/Bash-Beginners-Guide/html/sect_07_01.html](https://tldp.org/LDP/Bash-Beginners-Guide/html/sect_07_01.html)
[4] Linuxize. "Bash case Statement: Match Patterns in Shell Scripts". Available at: [https://linuxize.com/post/bash-case-statement/](https://linuxize.com/post/bash-case-statement/)
[5] OpenSource.com. "How to program with Bash: Logical operators and shell expansions". Available at: [https://opensource.com/article/19/10/programming-bash-logical-operators-shell-expansions](https://opensource.com/article/19/10/programming-bash-logical-operators-shell-expansions)
