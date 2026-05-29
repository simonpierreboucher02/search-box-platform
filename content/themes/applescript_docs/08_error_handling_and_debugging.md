# AppleScript
## Error Handling and Debugging

### Overview
Error handling is a critical requirement for building production-grade AppleScript solutions. Because AppleScript interacts with external applications, file systems, and network services, scripts are highly susceptible to runtime failures (e.g., a target application not running, a file not found, or a security permission denied) [1] [2]. AppleScript provides a structured **try-on error** mechanism to trap runtime exceptions, recover gracefully, and prevent scripts from crashing interactively [1]. This document details error-handling patterns, debugging strategies, error number categorization, and techniques for logging execution states [1] [3].

### Core Concepts and Terminology
*   **Try Block**: A control structure that attempts to execute a series of statements while monitoring for runtime errors [1].
*   **On Error**: The catch block that executes if an error occurs within the corresponding `try` block, providing access to the error message and error number [1].
*   **Error Number**: A unique integer returned by the system or target application indicating the specific nature of the failure [1] [3].
*   **Log**: A command that prints a value or string to the Script Editor's Event Log history, invaluable for tracing execution flow without displaying modal dialogs [4].

### The Try-On Error Block Structure
The `try` block is the primary construct for trapping errors [1]. It can capture the error message, the error number, and even the specific object that caused the error [1].

```applescript
try
    -- Code that might fail
    set myFile to alias "Macintosh HD:NonExistentFile.txt"
on error errorMessage number errorNumber
    -- Error recovery logic
    log "Error occurred: " & errorMessage & " (Code: " & errorNumber & ")"
    display alert "Failed to open file." message errorMessage as critical
end try
```

### Categorization of AppleScript Error Numbers
AppleScript errors are grouped into logical ranges, helping developers identify whether an error originated from the AppleScript core, the operating system, or an external application [3].

The table below outlines key error number ranges and common codes [3]:

| Error Range / Code | Category | Description | Example / Common Code |
| :--- | :--- | :--- | :--- |
| **-128** | User Cancel | Thrown when a user clicks the "Cancel" button in a dialog [3]. | Script terminates gracefully without error dialog [3]. |
| **-1700 to -1799** | Apple Event Manager | Errors originating from the underlying Apple Event routing [3]. | `-1708`: Application doesn't understand command [3]. |
| **-1743** | TCC Security | Privacy permission block [2]. | Not authorized to send Apple events to target [2]. |
| **-1712** | Timeout | Apple Event timed out [3]. | Target application failed to respond within 2 minutes [3]. |
| **-2700 to -2799** | AppleScript Core | Internal language and runtime execution errors [3]. | `-2753`: Variable is not defined [3]. |
| **-43** | File System | File or folder not found [3]. | Thrown by Finder or standard file system commands [3]. |

### Debugging and Logging Strategies
Unlike modern languages with interactive step-by-step debuggers, AppleScript developers rely heavily on tracing, logging, and inspection tools within the development environment [1] [4].

#### 1. The `log` Command
The `log` command writes messages directly to the **Event Log** or **Replies** pane in Script Editor [4]. This allows you to monitor variables and execution states in real-time without disrupting the user interface [4].

```applescript
set loopCounter to 1
repeat 5 times
    log "Current loop: " & loopCounter
    set loopCounter to loopCounter + 1
end repeat
```

#### 2. Managing Timeouts Explicitly
By default, AppleScript will wait exactly 2 minutes (120 seconds) for an application to respond to an Apple Event before throwing a timeout error (`-1712`) [3]. You can adjust this timeout using a `with timeout` block [1].

```applescript
with timeout of 10 seconds
    try
        tell application "Safari" to activate
    on error errorMessage number -1712
        log "Safari failed to launch within 10 seconds."
    end try
end with
```

### Common Mistakes
*   **Swallowing Errors Silently**: Implementing an empty `on error` block. This hides failures, making debugging and troubleshooting production issues nearly impossible. Always log the error message at a minimum.
    ```applescript
    -- BAD PRACTICE
    try
        do shell script "rm /some/critical/file"
    on error
        -- Silently ignored
    end try
    ```
*   **Hardcoding Localized Error Messages**: Attempting to match error messages as strings (e.g., checking if the message is `"File not found"`). Error messages are localized based on the system language. Always match against the numeric `errorNumber` instead.

### Advanced Techniques: Throwing Custom Errors
You can explicitly throw your own errors using the `error` command, allowing you to validate business logic and exit handlers cleanly [1].

```applescript
on processAge(userAge)
    if userAge < 18 then
        -- Throw a custom error with a custom code
        error "User must be 18 or older." number -20001
    end if
    log "User age validated successfully."
end processAge

try
    processAge(16)
on error msg number num
    if num is -20001 then
        display dialog "Registration Failed: " & msg buttons {"OK"} default button "OK"
    end if
end try
```

### References
1. [Apple Inc., "AppleScript Language Guide: Control Statements Reference (Try Statement)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
3. [Apple Inc., "AppleScript Language Guide: Error Numbers and Error Messages," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_error_codes.html)
4. [A. Briegel, "Launching Scripts #3: Shell scripts from AppleScript (Logging)," Scripting OS X, Apr. 2022.](https://scriptingosx.com/2022/04/launching-scripts-3-from-applescripts/)
