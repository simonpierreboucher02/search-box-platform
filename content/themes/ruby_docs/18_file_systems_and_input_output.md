# Ruby
## 18. File Systems and Input/Output

### Overview & Introduction
Input and Output (I/O) operations are fundamental to any programming language, enabling applications to interact with the external world. In Ruby, the I/O system is robust, flexible, and deeply integrated into the language's object-oriented paradigm. The `IO` class serves as the foundation for all input and output operations, providing a unified interface for reading from and writing to various streams, including files, standard input/output, and network sockets [1]. 

The `File` class, a direct subclass of `IO`, specializes in interacting with the underlying operating system's file system [2]. It abstracts the complexities of file manipulation, offering a rich set of methods for reading, writing, and managing file metadata. Understanding Ruby's I/O and file system capabilities is crucial for building applications that process data, manage configurations, or interact with external services. This document provides an exhaustive exploration of Ruby's file systems and I/O mechanisms, covering core concepts, runtime behavior, language features, best practices, and advanced techniques.

### Core Concepts & Terminology
To effectively utilize Ruby's I/O capabilities, it is essential to grasp several core concepts and terminologies:

*   **Stream**: A continuous flow of data. In Ruby, an `IO` object represents a stream, which can be duplexed (bidirectional), allowing both reading and writing [1].
*   **File Descriptor**: A low-level integer handle provided by the operating system to identify an open file or stream. Ruby's `IO` objects wrap these file descriptors [1].
*   **Standard Streams**: Pre-defined streams available to every Ruby program: `$stdin` (standard input), `$stdout` (standard output), and `$stderr` (standard error) [1].
*   **Access Modes**: Strings that specify how a file or stream should be opened (e.g., `"r"` for read-only, `"w"` for write-only, `"a"` for append). These modes dictate the permitted operations and the initial position of the stream pointer [1].
*   **Data Mode**: Determines whether the stream is treated as text or binary data. Text mode may involve encoding conversions and newline translations, while binary mode treats data as raw bytes [1].
*   **Encoding**: The character encoding used to interpret text data. Ruby supports both internal and external encodings for `IO` streams, facilitating seamless conversion between different character sets [1].
*   **Position (Offset)**: A non-negative integer representing the byte offset within the stream where the next read or write operation will occur [1].
*   **End-of-Stream (EOF)**: A condition indicating that no more data is available to be read from the stream [1].

| Concept | Description | Key Ruby Classes/Constants |
| :--- | :--- | :--- |
| **Stream** | Continuous flow of data (input or output). | `IO`, `File`, `StringIO`, `Socket` |
| **Standard Streams** | Default streams for input, output, and errors. | `$stdin`, `$stdout`, `$stderr`, `STDIN`, `STDOUT`, `STDERR` |
| **Access Mode** | Specifies read/write permissions and initial position. | `"r"`, `"w"`, `"a"`, `"r+"`, `"w+"`, `"a+"` |
| **Encoding** | Character set interpretation for text data. | `Encoding`, `Encoding::Converter` |

### Runtime Behavior & Ruby Object Model Internals
At runtime, Ruby's I/O operations are tightly coupled with the underlying operating system's system calls (e.g., `read(2)`, `write(2)`, `open(2)`). When an `IO` object is instantiated, Ruby requests a file descriptor from the OS. This descriptor is managed by the Ruby VM, which ensures it is properly closed when the `IO` object is garbage collected, although explicit closing is strongly recommended to prevent resource leaks [1].

The `IO` class is the superclass for `File`, meaning `File` inherits all stream manipulation methods from `IO`. Furthermore, classes in the standard library, such as `TCPSocket` and `UDPSocket`, also inherit from `IO`, allowing network streams to be treated identically to file streams [1].

Ruby's object model utilizes the `Enumerable` module within the `IO` class, enabling powerful iteration capabilities over streams (e.g., iterating line by line using `each_line`). The global constant `ARGF` (also accessible as `$<`) provides a virtual `IO`-like stream that concatenates all files specified in `ARGV` or reads from `$stdin` if `ARGV` is empty. Interestingly, `ARGF` is not a subclass of `IO` but implements a compatible interface [1].

Another crucial internal component is `StringIO`, provided by the `stringio` standard library. It mimics an `IO` object but reads from and writes to a Ruby `String` in memory. Like `ARGF`, `StringIO` is not a subclass of `IO` but duck-types it perfectly, making it invaluable for testing and memory-based stream manipulation [1].

### Language Features
Ruby provides a comprehensive suite of methods for interacting with files and streams. The following sections detail these features, incorporating modern Ruby syntax and idioms.

#### Opening and Closing Streams
The `File.open` and `IO.open` methods are the primary ways to create stream objects. They accept a file path (or file descriptor) and an access mode string.

```ruby
# Opening a file for reading
file = File.open("example.txt", "r")
content = file.read
file.close

# Using a block (recommended)
# The file is automatically closed when the block terminates.
File.open("example.txt", "w") do |f|
  f.write("Hello, Ruby!")
end

# Ruby 3.4+ block parameter syntax (it)
File.open("example.txt", "r") do
  puts it.read
end
```

**Access Modes Table:**

| Mode | Description | File Creation | Truncation | Initial Position |
| :--- | :--- | :--- | :--- | :--- |
| `"r"` | Read-only. | Fails if missing | No | Beginning |
| `"w"` | Write-only. | Creates if missing | Yes | Beginning |
| `"a"` | Append-only (write). | Creates if missing | No | End |
| `"r+"` | Read and write. | Fails if missing | No | Beginning |
| `"w+"` | Read and write. | Creates if missing | Yes | Beginning |
| `"a+"` | Read and append. | Creates if missing | No | End |

Appending `"b"` to any mode (e.g., `"rb"`, `"wb"`) opens the stream in binary mode, bypassing encoding conversions and newline translations [1].

#### Reading from Streams
Ruby offers multiple ways to read data, catering to different memory constraints and parsing requirements.

*   **Reading the entire file:** `File.read("path")` or `io.read`. This slurps the entire content into memory, which is efficient for small files but problematic for large ones [1].
*   **Reading line by line:** `io.gets` reads the next line, advancing the stream position. `io.each_line` (or `io.each`) iterates over all lines [1].
*   **Reading specific bytes:** `io.read(length)` reads up to `length` bytes.

```ruby
# Slurping the entire file
content = File.read("config.json")

# Iterating line by line (memory efficient)
File.open("large_log.txt", "r") do |log|
  log.each_line do |line|
    puts line if line.include?("ERROR")
  end
end

# Reading with a specific line separator
File.open("data.csv", "r") do |csv|
  # Reads until the next comma
  print csv.gets(",") 
end
```

#### Writing to Streams
Writing data is equally straightforward, utilizing methods like `write`, `puts`, and `print`.

*   **`write`**: Writes the exact string provided. Returns the number of bytes written [1].
*   **`puts`**: Writes the string and appends a newline if one is not already present.
*   **`print`**: Writes the string without appending a newline.

```ruby
File.open("output.txt", "w") do |f|
  f.puts "Line 1"
  f.print "Line 2 "
  f.write "continued.\n"
end
```

#### File System Operations
The `File` class, along with the `FileUtils` and `Dir` standard libraries, provides extensive capabilities for managing the file system [3].

*   **File Metadata:** `File.size`, `File.mtime` (modification time), `File.extname` (extension).
*   **Path Manipulation:** `File.join`, `File.basename`, `File.dirname`, `File.expand_path`.
*   **File Tests:** `File.exist?`, `File.file?`, `File.directory?`, `File.readable?`.

```ruby
path = "/var/log/syslog"

if File.exist?(path) && File.readable?(path)
  puts "Size: #{File.size(path)} bytes"
  puts "Last modified: #{File.mtime(path)}"
  puts "Extension: #{File.extname(path)}"
end

# Constructing paths safely across operating systems
log_dir = File.join("var", "log")
full_path = File.expand_path("app.log", log_dir)
```

The `FileUtils` module offers higher-level operations like copying, moving, and deleting files and directories [3].

```ruby
require 'fileutils'

# Create a directory and its parents
FileUtils.mkdir_p("tmp/cache/assets")

# Copy a file
FileUtils.cp("source.txt", "destination.txt")

# Remove a directory recursively
FileUtils.rm_rf("tmp/cache")
```

### Common Workflows & Best Practices
To ensure robust and maintainable I/O operations, developers should adhere to established best practices.

1.  **Always Use Block Form for `open`**: The block form of `File.open` guarantees that the file descriptor is closed immediately after the block executes, even if an exception is raised. This prevents resource exhaustion (e.g., "Too many open files" errors).
2.  **Process Large Files Line-by-Line**: Avoid `File.read` or `IO#readlines` for large files, as they load the entire content into memory. Use `IO#each_line` or `IO#gets` to process data sequentially.
3.  **Specify Encodings Explicitly**: When dealing with text files, especially those originating from external sources, explicitly specify the external and internal encodings to prevent `Encoding::InvalidByteSequenceError` or `Encoding::UndefinedConversionError`.
    ```ruby
    File.open("data.txt", "r:UTF-8:UTF-8") do |f|
      # ...
    end
    ```
4.  **Use `Pathname` for Complex Path Manipulation**: The `Pathname` standard library provides an object-oriented interface for path manipulation, which is often cleaner and more intuitive than using `File` class methods [3].
    ```ruby
    require 'pathname'
    pn = Pathname.new("/usr/bin/ruby")
    puts pn.basename # => ruby
    puts pn.dirname  # => /usr/bin
    ```
5.  **Leverage `Tempfile` for Temporary Data**: When you need to write data temporarily, use the `Tempfile` standard library. It guarantees unique filenames and automatic cleanup upon garbage collection or process exit [3].

### Common Mistakes, Pitfalls & Anti-patterns
Even experienced developers can fall into traps when working with file systems and I/O.

*   **Failing to Close Files**: Opening files without a block and forgetting to call `close` leads to file descriptor leaks.
*   **Assuming Text Mode for Binary Data**: Reading images, PDFs, or compressed files in text mode can corrupt the data due to newline translation and encoding issues. Always use binary mode (`"rb"`, `"wb"`) for non-text files.
*   **Ignoring Race Conditions**: Checking if a file exists (`File.exist?`) before opening it creates a Time-of-Check to Time-of-Use (TOCTOU) race condition. Another process might delete or create the file between the check and the open operation. It is safer to attempt the operation and rescue the resulting `Errno::ENOENT` or `Errno::EEXIST` exception.
    ```ruby
    # Anti-pattern (TOCTOU)
    if File.exist?("config.yml")
      config = YAML.load_file("config.yml")
    end

    # Better approach
    begin
      config = YAML.load_file("config.yml")
    rescue Errno::ENOENT
      # Handle missing file
    end
    ```
*   **Hardcoding Path Separators**: Using `/` or `\` directly can cause cross-platform compatibility issues. Use `File.join` or `Pathname` to construct paths dynamically.

### Advanced Techniques
For complex applications, Ruby provides advanced I/O capabilities.

#### Non-blocking I/O
By default, I/O operations in Ruby are blocking; the thread halts until the operation completes. For high-concurrency applications, non-blocking I/O is essential. The `io/nonblock` extension provides methods like `read_nonblock` and `write_nonblock`. These methods raise `IO::WaitReadable` or `IO::WaitWritable` exceptions if the operation would block, allowing the application to use `IO.select` or modern event loops (like Async or EventMachine) to multiplex I/O.

```ruby
require 'io/nonblock'

begin
  data = file.read_nonblock(1024)
rescue IO::WaitReadable
  IO.select([file])
  retry
end
```

#### Memory-Mapped Files
For extremely large files, memory mapping (mmap) can provide significant performance benefits by mapping the file's contents directly into the process's virtual memory space. While Ruby's core library doesn't provide direct mmap support, gems like `mmap` or `ffi` can be used to achieve this, allowing file data to be accessed as if it were a standard string or array in memory.

#### File Locking
When multiple processes need to access the same file concurrently, file locking is necessary to prevent data corruption. Ruby provides the `File#flock` method, which wraps the `flock(2)` system call.

```ruby
File.open("shared_resource.txt", "r+") do |f|
  # Acquire an exclusive lock
  f.flock(File::LOCK_EX)
  
  # Perform critical section operations
  data = f.read
  f.rewind
  f.write(update_data(data))
  
  # Lock is automatically released when the file is closed
end
```

### Performance, Security, and Scalability Considerations
*   **Performance**: Buffering is critical for I/O performance. Ruby's `IO` class buffers reads and writes by default. However, frequent small writes can still be slow. Using `IO#sysread` and `IO#syswrite` bypasses Ruby's internal buffers, interacting directly with the OS, which can be faster for specific low-level tasks but requires careful manual buffer management.
*   **Security**: When accepting file paths from untrusted sources (e.g., user input in a web application), always sanitize and validate the paths to prevent Directory Traversal attacks. Use `File.expand_path` and verify that the resulting path resides within the expected directory.
*   **Scalability**: In highly scalable network applications, relying on standard blocking I/O or simple `IO.select` can become a bottleneck. Utilizing Fiber-based concurrency models (introduced in Ruby 3.0) or asynchronous I/O frameworks is recommended to handle thousands of concurrent connections efficiently.

### Production Recommendations
For production-grade Ruby applications, adhere to the following recommendations regarding file systems and I/O:

1.  **Centralize Configuration**: Store file paths and I/O-related configurations in environment variables or centralized configuration files rather than hardcoding them.
2.  **Implement Robust Error Handling**: Always anticipate I/O failures (e.g., disk full, permission denied, network timeout). Rescue specific `Errno` exceptions and implement appropriate fallback mechanisms or logging.
3.  **Use Standard Libraries**: Prefer standard libraries like `FileUtils`, `Pathname`, and `Tempfile` over custom implementations for common file system tasks. They are battle-tested and handle edge cases effectively.
4.  **Monitor I/O Metrics**: In production environments, monitor I/O wait times, disk usage, and open file descriptor counts. High I/O wait times often indicate a bottleneck that requires optimization or infrastructure scaling.
5.  **Log Rotation**: When writing logs to files, implement log rotation (e.g., using the `Logger` standard library or system tools like `logrotate`) to prevent log files from consuming all available disk space.

### References
[1] [Ruby Documentation: Class IO](https://docs.ruby-lang.org/en/master/IO.html)
[2] [Ruby Documentation: Class File](https://ruby-doc.org/core-2.7.5/File.html)
[3] [Ruby Reference: Filesystem](https://rubyreferences.github.io/rubyref/builtin/system-cli/filesystem.html)