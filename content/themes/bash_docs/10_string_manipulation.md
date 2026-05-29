# Bash
## String Manipulation

### Introduction to String Manipulation in Bash

String manipulation is a fundamental aspect of shell scripting, enabling dynamic processing and transformation of textual data. In Bash, strings are sequences of characters that can represent anything from filenames and user input to complex configuration parameters. The ability to effectively manipulate these strings is crucial for writing robust, flexible, and efficient scripts for system administration, DevOps automation, and general-purpose programming. Bash provides a rich set of built-in features and leverages external utilities to perform a wide array of string operations, including extraction, substitution, concatenation, and pattern matching. This chapter delves into the intricacies of Bash string manipulation, covering its core mechanisms, advanced techniques, performance considerations, security implications, and the distinctions between Bash-specific and POSIX-compliant behaviors.

### Fundamentals of Bash Strings

In Bash, strings are typically defined by assigning a sequence of characters to a variable. The way a string is quoted significantly impacts how it is interpreted by the shell.

#### Defining Strings: Single vs. Double Quotes

**Single quotes (`'`)** preserve the literal value of each character within the quotes. No character inside single quotes is treated specially; variable expansion, command substitution, and escape sequences are all ignored. This makes single quotes ideal for defining strings that contain special characters that should not be interpreted by the shell.

```bash
#!/bin/bash

my_variable="World"
# Single quotes: '$my_variable' is treated literally
literal_string='Hello, $my_variable! The current date is $(date).'
echo "Literal string: $literal_string"
# Expected output: Literal string: Hello, $my_variable! The current date is $(date).
```

**Double quotes (`"`)** allow for variable expansion, command substitution, and certain escape sequences (like `\$`, `\``, `\"`, `\\`). However, other special characters, such as `*`, `?`, and `[`, lose their special meaning and are treated literally. Double quotes are generally preferred when you need to embed variable values or command outputs within a string while preventing word splitting and pathname expansion.

```bash
#!/bin/bash

my_variable="World"
# Double quotes: $my_variable and $(date) are expanded
expanded_string="Hello, $my_variable! The current date is $(date)."
echo "Expanded string: $expanded_string"
# Expected output: Expanded string: Hello, World! The current date is [current date].

# Preventing word splitting and pathname expansion
files="* .txt"
# Without quotes, `ls` would expand * and .txt
echo "Listing files:"
ls $files # This might expand to all files and a literal '.txt'

echo "Listing files (quoted):"
ls "$files" # This will likely result in an error if no file named '* .txt' exists
```

It is a **best practice** to always quote your variables, especially when they might contain spaces or special characters, to prevent unexpected word splitting or pathname expansion [1]. Failure to do so is a common source of bugs and security vulnerabilities.

#### String Length

The length of a string can be obtained using the `${#parameter}` expansion. This is a simple and efficient way to determine the number of characters in a string.

```bash
#!/bin/bash

my_string="Bash String Manipulation"
string_length=${#my_string}
echo "The length of '$my_string' is $string_length characters."
# Expected output: The length of 'Bash String Manipulation' is 22 characters.

empty_string=""
empty_length=${#empty_string}
echo "The length of an empty string is $empty_length characters."
# Expected output: The length of an empty string is 0 characters.
```

#### Concatenation

String concatenation in Bash is straightforward. You can simply place two string variables or literals next to each other, or assign them sequentially to a new variable.

```bash
#!/bin/bash

string1="Hello"
string2="World"

# Method 1: Direct concatenation
combined_string="$string1 $string2"
echo "Combined string 1: $combined_string"

# Method 2: Appending to an existing variable
string3="Bash"
string3+=" Scripting"
echo "Combined string 2: $string3"

# Method 3: Concatenating literals and variables
message="Welcome to ${string1} ${string2}!"
echo "Message: $message"
```

### Parameter Expansion for String Manipulation

Bash's parameter expansion mechanisms are powerful tools for manipulating strings directly within the shell without invoking external programs. These expansions are highly efficient and should be preferred for most common string operations.

#### Substring Extraction: `${parameter:offset:length}`

This expansion allows extracting a portion of a string. `offset` specifies the starting position (0-indexed for Bash 4.2+, 1-indexed for older Bash versions and POSIX shells when using `expr` or `cut`), and `length` specifies the number of characters to extract. If `length` is omitted, the substring from `offset` to the end of the string is returned.

```bash
#!/bin/bash

full_string="The quick brown fox jumps over the lazy dog."

# Extract from position 4 (0-indexed) with length 5
substring1="${full_string:4:5}"
echo "Substring 1: '$substring1'"
# Expected output: Substring 1: 'quick'

# Extract from position 10 to the end
substring2="${full_string:10}"
echo "Substring 2: '$substring2'"
# Expected output: Substring 2: 'brown fox jumps over the lazy dog.'

# Negative offset (Bash 4.2+): starts from the end of the string
# Extract last 4 characters
substring3="${full_string: -4}" # Space before -4 is important for clarity
echo "Substring 3: '$substring3'"
# Expected output: Substring 3: 'dog.'

# Edge case: offset out of bounds
substring4="${full_string:100:5}"
echo "Substring 4 (out of bounds): '$substring4'" # Returns empty string
```

#### Pattern Removal: `${parameter#word}`, `${parameter##word}`, `${parameter%word}`, `${parameter%%word}`

These expansions remove patterns from the beginning or end of a string. The `#` operator removes the shortest matching prefix, while `##` removes the longest. Similarly, `%` removes the shortest matching suffix, and `%%` removes the longest.

```bash
#!/bin/bash

filename="/home/user/documents/report.2026.pdf"

# Remove shortest prefix matching '*/' (path up to first slash)
base_name_short="${filename#*/}"
echo "Base name (shortest prefix): $base_name_short"
# Expected output: Base name (shortest prefix): home/user/documents/report.2026.pdf

# Remove longest prefix matching '*/' (full path except filename)
base_name_long="${filename##*/}"
echo "Base name (longest prefix): $base_name_long"
# Expected output: Base name (longest prefix): report.2026.pdf

# Remove shortest suffix matching '.2026.pdf' (file extension)
file_no_ext_short="${filename%.2026.pdf}"
echo "File no ext (shortest suffix): $file_no_ext_short"
# Expected output: File no ext (shortest suffix): /home/user/documents/report

# Remove longest suffix matching '.*' (any extension)
file_no_ext_long="${filename%%.*}"
echo "File no ext (longest suffix): $file_no_ext_long"
# Expected output: File no ext (longest suffix): /home/user/documents/report

# Real-world example: Extracting directory, filename, and extension
path="/var/log/nginx/access.log.2026-05-29.gz"
dir_name="${path%/*}"        # /var/log/nginx
file_name="${path##*/}"      # access.log.2026-05-29.gz
extension="${file_name##*.}" # gz

echo "Directory: $dir_name"
echo "Filename: $file_name"
echo "Extension: $extension"
```

#### String Replacement: `${parameter/pattern/string}`, `${parameter//pattern/string}`

These expansions replace occurrences of `pattern` with `string`. The single slash `/` replaces only the first match, while the double slash `//` replaces all matches. If `string` is omitted, the `pattern` is deleted.

```bash
#!/bin/bash

text="The quick brown fox jumps over the lazy dog. The fox is quick."

# Replace first occurrence of 'fox' with 'cat'
replaced_first="${text/fox/cat}"
echo "Replaced first: $replaced_first"
# Expected output: Replaced first: The quick brown cat jumps over the lazy dog. The fox is quick.

# Replace all occurrences of 'fox' with 'cat'
replaced_all="${text//fox/cat}"
echo "Replaced all: $replaced_all"
# Expected output: Replaced all: The quick brown cat jumps over the lazy dog. The cat is quick.

# Delete all occurrences of 'the '
deleted_pattern="${text//the /}"
echo "Deleted pattern: $deleted_pattern"
# Expected output: Deleted pattern: quick brown fox jumps over lazy dog. fox is quick.

# Conditional replacement: replace only if pattern matches prefix/suffix
path="/usr/local/bin/myapp"
# Replace prefix '/usr/local' with '/opt' if it matches
new_path_prefix="${path/#\/usr\/local/\/opt}"
echo "New path (prefix): $new_path_prefix"
# Expected output: New path (prefix): /opt/bin/myapp

# Replace suffix 'myapp' with 'myprogram' if it matches
new_path_suffix="${path/%myapp/myprogram}"
echo "New path (suffix): $new_path_suffix"
# Expected output: New path (suffix): /usr/local/bin/myprogram
```

#### Case Modification: `${parameter^pattern}`, `${parameter^^pattern}`, `${parameter,pattern}`, `${parameter,,pattern}`

These expansions (available in Bash 4.0+) allow changing the case of characters within a string. `^` converts the first character of `pattern` to uppercase, `^^` converts all characters of `pattern` to uppercase. Similarly, `,` converts the first character to lowercase, and `,,` converts all characters to lowercase. If `pattern` is omitted, it defaults to `*`, affecting the entire string.

```bash
#!/bin/bash

word="hello world"

# Uppercase first character
upper_first="${word^}"
echo "Uppercase first: $upper_first"
# Expected output: Uppercase first: Hello world

# Uppercase all characters
upper_all="${word^^}"
echo "Uppercase all: $upper_all"
# Expected output: Uppercase all: HELLO WORLD

# Lowercase first character (if already uppercase)
WORD="HELLO WORLD"
lower_first="${WORD,}"
echo "Lowercase first: $lower_first"
# Expected output: Lowercase first: hELLO WORLD

# Lowercase all characters
lower_all="${WORD,,}"
echo "Lowercase all: $lower_all"
# Expected output: Lowercase all: hello world
```

### External Utilities for String Processing

While Bash's built-in parameter expansions are powerful, complex string manipulations often benefit from or require external utilities like `cut`, `awk`, `sed`, `grep`, and `tr`. These tools offer specialized functionalities, especially for text processing tasks involving structured data, regular expressions, or stream editing.

#### `cut`

`cut` is used for extracting sections from each line of files or piped input. It can select based on byte positions, character positions, or field delimiters.

```bash
#!/bin/bash

csv_data="id,name,email\n1,Alice,alice@example.com\n2,Bob,bob@example.com"

# Extract the second field (name) using comma as delimiter
echo -e "$csv_data" | cut -d',' -f2
# Expected output:
# name
# Alice
# Bob
```

#### `awk`

`awk` is a powerful pattern-scanning and processing language. It excels at processing structured text files, allowing complex operations based on fields and regular expressions.

```bash
#!/bin/bash

log_entry="2026-05-29 10:30:00 INFO User 'john.doe' logged in from 192.168.1.100"

# Extract timestamp and username
echo "$log_entry" | awk '{print $1, $2, $5}' | sed "s/'//g"
# Expected output: 2026-05-29 10:30:00 john.doe
```

#### `sed`

`sed` (stream editor) is primarily used for text transformations. It can perform substitutions, deletions, insertions, and other edits on text streams, often using regular expressions.

```bash
#!/bin/bash

config_line="DATABASE_HOST=localhost"

# Replace 'localhost' with 'db.production.com'
echo "$config_line" | sed 's/localhost/db.production.com/'
# Expected output: DATABASE_HOST=db.production.com

# Delete lines containing 'temp'
multi_line_text="Line 1\nLine 2 temp\nLine 3\nLine 4 temp"
echo -e "$multi_line_text" | sed '/temp/d'
# Expected output:
# Line 1
# Line 3
```

#### `grep`

`grep` is used for searching plain-text data sets for lines that match a regular expression. It's excellent for filtering and finding specific patterns within strings or files.

```bash
#!/bin/bash

access_log="192.168.1.1 - [29/May/2026:10:00:00 +0000] "GET /index.html HTTP/1.1" 200 1234\n"
access_log+="192.168.1.2 - [29/May/2026:10:00:05 +0000] "POST /api/data HTTP/1.1" 500 0"

# Find lines with HTTP status code 500
echo -e "$access_log" | grep '" 500 '
# Expected output: 192.168.1.2 - [29/May/2026:10:00:05 +0000] 
"POST /api/data HTTP/1.1" 500 0
```

#### `tr`

`tr` (translate) is used for translating or deleting characters. It operates on standard input and writes to standard output.

```bash
#!/bin/bash

text="This is a mixed-case string."

# Convert to uppercase
echo "$text" | tr '[:lower:]' '[:upper:]'
# Expected output: THIS IS A MIXED-CASE STRING.

# Delete specific characters (e.g., spaces)
echo "$text" | tr -d ' '
# Expected output: Thisisamixed-casestring.
```

### Comparison of String Manipulation Methods

The choice between Bash built-ins and external utilities depends on the complexity of the task, performance requirements, and portability considerations.

| Feature/Operation | Bash Built-in (Parameter Expansion) | External Utility (`awk`, `sed`, `cut`, etc.) |
| :--- | :--- | :--- |
| **Performance** | **High**: Executes within the shell process, avoiding the overhead of forking new processes. Ideal for simple operations or tight loops. | **Lower**: Requires forking a new process for each invocation. Can be significantly slower in loops or for simple tasks. |
| **Complexity** | **Low to Medium**: Syntax can be cryptic but is concise for basic extraction, substitution, and pattern removal. | **High**: Offers advanced features like complex regular expressions, multi-line processing, and sophisticated logic. |
| **Portability** | **Medium**: Some advanced expansions (e.g., case modification, negative offsets) are Bash-specific and may not work in POSIX `sh` or older Bash versions. | **High**: Standard utilities like `awk`, `sed`, and `cut` are generally available across POSIX-compliant systems. |
| **Use Case** | Simple string manipulation, variable assignments, performance-critical scripts, avoiding external dependencies. | Complex text processing, parsing structured data, advanced regular expressions, stream editing. |

### POSIX vs. Bash-Specific Behaviors

When writing shell scripts, it's crucial to understand the differences between POSIX-compliant shell (`sh`) and Bash (`bash`). POSIX defines a standard set of features that should be available across all compliant Unix-like systems. Bash implements the POSIX standard but adds numerous extensions.

If a script must be highly portable across different Unix systems (e.g., Solaris, AIX, minimal Linux distributions using `dash` or `ash`), it should strictly adhere to POSIX standards. If the script is intended only for environments where Bash is guaranteed to be available (e.g., most modern Linux distributions), Bash-specific features can be used for convenience and performance.

| Operation | POSIX Compliant (`sh`) | Bash Specific (`bash`) |
| :--- | :--- | :--- |
| **String Length** | `${#parameter}` | `${#parameter}` |
| **Substring Extraction** | Use `expr` or `cut` (e.g., `expr substr "$string" 1 5`) | `${parameter:offset:length}` |
| **Pattern Removal** | `${parameter#word}`, `${parameter##word}`, `${parameter%word}`, `${parameter%%word}` | Same as POSIX |
| **String Replacement** | Use `sed` or `awk` (e.g., `echo "$string" \| sed 's/pattern/replacement/'`) | `${parameter/pattern/string}`, `${parameter//pattern/string}` |
| **Case Modification** | Use `tr` or `awk` (e.g., `echo "$string" \| tr '[:lower:]' '[:upper:]'`) | `${parameter^}`, `${parameter^^}`, `${parameter,}`, `${parameter,,}` (Bash 4.0+) |
| **Arrays** | Not supported (use space-separated strings or `eval` workarounds) | Supported (indexed and associative arrays) |

When Bash is invoked in POSIX mode (e.g., `bash --posix` or `set -o posix`), it alters its behavior to conform more strictly to the POSIX standard [2]. However, many Bash-specific parameter expansions still function in POSIX mode, although relying on them in scripts intended for strict POSIX compliance is not recommended.

### Security Considerations

String manipulation in Bash can introduce security vulnerabilities if not handled carefully, particularly when dealing with user input or external data.

#### Command Injection

Command injection occurs when untrusted data is improperly sanitized and executed as a command by the shell. This often happens when user input is directly embedded into a command string without proper quoting or validation.

**Vulnerable Example:**

```bash
#!/bin/bash
# VULNERABLE SCRIPT
read -p "Enter filename to read: " filename
# If user enters: file.txt; rm -rf /
cat $filename
```

**Secure Example:**

```bash
#!/bin/bash
# SECURE SCRIPT
read -p "Enter filename to read: " filename
# Always quote variables to prevent word splitting and globbing
# Validate input to ensure it only contains expected characters
if [[ "$filename" =~ ^[a-zA-Z0-9_.-]+$ ]]; then
    cat "$filename"
else
    echo "Invalid filename."
fi
```

#### Proper Quoting

As emphasized earlier, always quote variables unless you explicitly want word splitting and pathname expansion. This is the most fundamental defense against many shell scripting vulnerabilities.

```bash
#!/bin/bash

user_input="file with spaces.txt"
# Vulnerable: `ls` will look for 'file', 'with', 'spaces.txt'
ls $user_input

# Secure: `ls` will look for the exact filename 'file with spaces.txt'
ls "$user_input"
```

#### Avoiding `eval`

The `eval` command evaluates its arguments as a shell command. It is notoriously dangerous when used with untrusted input, as it can execute arbitrary code. Avoid `eval` whenever possible. If you must use it, ensure the input is rigorously sanitized.

### Performance Considerations

When processing large amounts of text or executing string operations within tight loops, performance becomes a critical factor.

1.  **Prefer Built-ins over External Utilities:** Bash parameter expansions execute within the shell process, making them significantly faster than invoking external utilities like `sed`, `awk`, or `cut`, which require forking a new process. For simple string manipulations, always use built-ins.
2.  **Minimize Subshells:** Command substitution (`$(command)`) creates a subshell, which incurs overhead. While sometimes necessary, excessive use of subshells in loops can degrade performance.
3.  **Use `read` for Parsing:** When parsing structured text line by line, the built-in `read` command is often faster and safer than using external tools like `awk` or `cut` within a loop.

```bash
#!/bin/bash

# Efficiently parsing a CSV file using `read`
while IFS=',' read -r col1 col2 col3; do
    echo "Column 1: $col1, Column 2: $col2"
done < data.csv
```

### Real-World System/DevOps Examples

String manipulation is ubiquitous in system administration and DevOps tasks. Here are a few practical examples.

#### Example 1: Parsing Configuration Files

Extracting values from configuration files is a common requirement.

```bash
#!/bin/bash

config_file="/etc/myapp/config.ini"

# Extract the value of 'DATABASE_URL'
# Using grep and sed
db_url=$(grep '^DATABASE_URL=' "$config_file" | sed 's/^DATABASE_URL=//')

# Using Bash parameter expansion (more efficient if reading line by line)
while IFS='=' read -r key value; do
    if [[ "$key" == "DATABASE_URL" ]]; then
        db_url="$value"
        break
    fi
done < "$config_file"

echo "Database URL: $db_url"
```

#### Example 2: Generating Dynamic Filenames

Creating filenames based on timestamps or other variables is essential for logging and backups.

```bash
#!/bin/bash

backup_dir="/var/backups"
app_name="myapp"
timestamp=$(date +%Y%m%d_%H%M%S)

# Construct the backup filename
backup_file="${backup_dir}/${app_name}_backup_${timestamp}.tar.gz"

echo "Creating backup: $backup_file"
# tar -czf "$backup_file" /opt/myapp
```

#### Example 3: Validating IP Addresses

Ensuring that input matches a specific format, such as an IP address, requires pattern matching.

```bash
#!/bin/bash

ip_address="192.168.1.100"

# Simple validation using Bash regular expressions (Bash 3.0+)
if [[ "$ip_address" =~ ^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}$ ]]; then
    echo "Valid IP address format."
else
    echo "Invalid IP address format."
fi
```

### References

[1] GNU Bash Reference Manual, "Quoting", https://www.gnu.org/software/bash/manual/bash.html#Quoting
[2] GNU Bash Reference Manual, "Bash POSIX Mode", https://www.gnu.org/software/bash/manual/html_node/Bash-POSIX-Mode.html
