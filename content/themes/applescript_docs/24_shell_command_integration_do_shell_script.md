# AppleScript
## Shell Command Integration (do shell script)

### Overview
The **`do shell script`** command is one of the most powerful features in AppleScript, serving as a high-speed bridge between the graphical AppleScript environment and the underlying Unix subsystem of macOS [1] [2]. Introduced in Mac OS X, this command allows scripts to execute shell commands, run Bash/Zsh scripts, call command-line utilities, and process POSIX-compliant data streams directly [1] [2]. However, because the execution environment of `do shell script` differs significantly from an interactive Terminal session, developers must understand pathing, environment variables, quoting, and error-handling mechanics to build secure, reliable production integrations [1] [2].

### Core Concepts and Terminology
*   **`do shell script`**: A command provided by the Standard Additions library that executes a shell command string in a non-interactive Bourne shell (`/bin/sh`) [1] [2].
*   **Non-Interactive**: A shell session that does not load user profile configurations (like `.zshrc` or `.bash_profile`) and cannot accept interactive user input [1] [2].
*   **`quoted form`**: An AppleScript property that automatically wraps a string in single quotes and escapes internal quotes, making it safe for shell execution [1] [2].
*   **Exit Status**: An integer returned by a shell command indicating success (`0`) or failure (non-zero) [1] [2].

### The Execution Environment
When you run a command via `do shell script`, the system spawns a new instance of `/bin/sh` (which on modern macOS is a POSIX-compliant shell wrapper) [1] [2].

The table below contrasts the `do shell script` environment with an interactive Terminal session [1] [2]:

| Environment Attribute | `do shell script` Environment | Interactive Terminal (Zsh) |
| :--- | :--- | :--- |
| **Shell Binary** | `/bin/sh` (POSIX mode) [1] [2] | `/bin/zsh` (default since macOS Catalina) |
| **Default `PATH`** | `/usr/bin:/bin:/usr/sbin:/sbin` [1] [2] | `/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin` etc. |
| **Profile Loading** | None (does not load `.zshrc` or `.profile`) [1] [2] | Loads all interactive user configurations |
| **Execution User** | Current logged-in user (unless `administrator privileges` used) [2] | Logged-in user |
| **Output Capture** | Standard output returned as AppleScript text [1] [2] | Output printed directly to Terminal window |

### Safe Quoting and Path Handling
Because file paths on macOS frequently contain spaces and special characters, you must always use the `quoted form` property when assembling shell commands [1] [2].

```applescript
set userFile to choose file "Select a file to inspect:"
-- Convert to POSIX path and wrap in safe quotes
set safePath to quoted form of POSIX path of userFile

-- Execute command safely
set fileType to do shell script "file " & safePath
log "File type: " & fileType
```

### Error Handling and Exit Codes
If a shell command exits with a non-zero status, AppleScript throws a runtime error, halting execution [1] [2]. You must wrap the command in a `try` block to capture the error and inspect the exit code [1] [2].

```applescript
on checkHostOnline(ipAddress)
    -- "ping -c 1" exits with 0 if online, 1 if offline
    set shellCmd to "ping -c 1 -t 2 " & quoted form of ipAddress
    try
        do shell script shellCmd
        return true
    on error errorMessage number errorCode
        -- Capture the non-zero exit code
        log "Host offline. Code: " & errorCode & " (Message: " & errorMessage & ")"
        return false
    end try
end checkHostOnline
```

### Executing Commands with Administrative Privileges
You can execute commands as the root user by appending `with administrator privileges` [2]. This triggers a standard macOS system password prompt [2].

```applescript
on flushDNSCache()
    -- Flashing DNS requires root privileges
    set shellCmd to "killall -HUP mDNSResponder"
    try
        do shell script shellCmd with administrator privileges
        log "DNS cache flushed."
    on error
        log "Privilege escalation denied by user."
    end try
end flushDNSCache
```

### Common Mistakes
*   **Assuming Terminal `PATH`**: Attempting to call third-party utilities located in `/usr/local/bin` or `/opt/homebrew/bin` without specifying their full absolute paths [1] [2]. Because `do shell script` has a restricted `PATH`, it will fail with a command-not-found error [1] [2]. Always use absolute paths (e.g., `/usr/local/bin/desktoppr`) [1] [2].
*   **Hanging on Background Processes**: Attempting to launch a long-running daemon or background process (like starting a local server). By default, `do shell script` blocks execution until the process *and all its child processes* close their standard output streams [1]. To run a command in the background and return instantly, redirect stdout/stderr to `/dev/null` and append `&` [1].
    ```applescript
    -- Launches a local server in the background without blocking
    do shell script "/usr/local/bin/mydaemon > /dev/null 2>&1 &"
    ```
*   **Improper Quoting of Nested Strings**: Manually escaping spaces using backslashes instead of using `quoted form`. This is highly error-prone and can lead to command injection vulnerabilities.

### References
1. [A. Briegel, "Launching Scripts #3: Shell scripts from AppleScript," Scripting OS X, Apr. 2022.](https://scriptingosx.com/2022/04/launching-scripts-3-from-applescripts/)
2. [Apple Inc., "AppleScript Language Guide: Commands Reference (Do Shell Script)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_cmds.html)
