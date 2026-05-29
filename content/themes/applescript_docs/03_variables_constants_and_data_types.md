# AppleScript
## Variables, Constants, and Data Types

### Overview
AppleScript is a dynamically typed scripting language [1]. Variables do not require explicit type declarations before use; their types are determined at runtime based on the values assigned to them [1]. Despite this dynamic nature, AppleScript enforces strict data type validation during operations, meaning that performing incompatible operations (such as adding a string to an integer) will result in runtime coercion errors unless explicitly handled [1]. This document covers the declaration, scope, and management of variables, predefined constants, and the native data types supported by the Open Scripting Architecture (OSA) [1] [2].

### Core Concepts and Terminology
*   **Variable**: A named storage location in memory that holds a value. Declared implicitly using the `set` or `copy` command [1].
*   **Property**: A special class of variable whose value is persisted within the compiled script file even after execution terminates [1].
*   **Coercion**: The process of converting a value from one data type to another (e.g., converting the integer `10` to the string `"10"`) [1].
*   **Scope**: The visibility and lifetime of a variable, which can be local to a handler, global across the script, or bound to a script property [1].

### Native Data Types
AppleScript supports a robust set of basic and complex data types. The table below outlines the core native types [1]:

| Data Type | Description | Literal Example | Coercion Target |
| :--- | :--- | :--- | :--- |
| `integer` | A whole number (32-bit or 64-bit depending on OS). | `42` or `-105` | `real`, `text` |
| `real` | A floating-point number. | `3.14159` | `integer`, `text` |
| `text` (or `string`) | A sequence of characters. | `"AppleScript"` | `integer`, `real`, `list` |
| `boolean` | Logical truth values. | `true` or `false` | `text` (returns `"true"`/`"false"`) |
| `list` | An ordered collection of values of any type. | `{1, "two", true}` | `text` (via `text item delimiters`) |
| `record` | A collection of key-value properties. | `{name:"John", age:30}` | N/A (cannot easily coerce) |
| `alias` | A reference to a file system object. | `alias "Macintosh HD:Users:"` | `text` (POSIX path) |

### Variable Declaration and Scope
Variables are declared by assigning them a value using `set` or `copy` [1].

```applescript
set myNumber to 10 -- Implicitly typed as integer
set myString to "Hello" -- Implicitly typed as text
```

#### Scope Rules: Local, Global, and Properties
The lifetime and visibility of a variable depend on how and where it is declared [1]:

```applescript
property persistentCounter : 0 -- Persists across script runs
global globalVariable -- Visible in all handlers

on run
    set localVariable to "I am local" -- Visible only inside the run handler
    set persistentCounter to persistentCounter + 1
    set globalVariable to "I am global"
end run

on checkScope()
    -- localVariable is NOT accessible here
    -- persistentCounter and globalVariable ARE accessible here
end checkScope
```

*   **Properties**: Declared at the top level of a script using the `property` keyword [1]. Their values are saved back into the script file upon successful execution, making them ideal for storing state across separate script invocations.
*   **Globals**: Declared using the `global` keyword. They are shared across all handlers in the script but do not persist their values between separate runs [1].
*   **Locals**: Declared implicitly inside handlers or explicitly using the `local` keyword. They are destroyed when the handler finishes executing [1].

### Important Commands and Best Practices
1.  **Explicit Coercion**: Use the `as` operator to safely coerce types and prevent runtime errors when interacting with dynamic inputs [1].
    ```applescript
    set userAgeText to "25"
    set userAge to userAgeText as integer -- Safe coercion
    ```
2.  **Using `copy` vs. `set`**: `set` creates a reference for mutable structures like lists and records, while `copy` duplicates the actual data in memory [1]. Modifying a list assigned via `set` will modify the original list.
    ```applescript
    set listA to {1, 2, 3}
    set listB to listA -- Creates a reference
    copy listA to listC -- Creates a physical copy
    
    set item 1 of listB to 99
    -- listA is now {99, 2, 3}
    -- listC remains {1, 2, 3}
    ```

### Common Mistakes
*   **Forgetting to Coerce Input**: Text returned from dialog input fields is always of type `text`. Attempting to perform mathematical operations on it directly will fail.
    ```applescript
    set response to text returned of (display dialog "Enter number:" default answer "")
    -- WRONG: set total to response + 10
    -- RIGHT: set total to (response as integer) + 10
    ```
*   **Property Persistence Pitfalls**: Assuming properties reset to their default values on subsequent runs. If a property is modified during a run, its new value is written to the compiled script [1]. If you need a clean slate every run, use a global or local variable instead.

### Advanced Techniques: Persistence and State Management
Properties can be used to track application states or user preferences locally without requiring external plist files.

```applescript
property lastRunDate : missing value

on run
    if lastRunDate is missing value then
        display dialog "Welcome! This is your first run."
    else
        display dialog "Welcome back. Last run was on: " & (lastRunDate as text)
    end if
    set lastRunDate to (current date)
end run
```

### Security and Sandbox Considerations
In sandboxed environments, persisting properties back into the compiled script file may fail if the script is stored in a read-only directory or if the execution context restricts write-back capabilities (such as scripts executed within certain restricted system folders) [3]. In such cases, standard property persistence will fail silently, and the property will act as a standard global variable, resetting on every execution.

### References
1. [Apple Inc., "AppleScript Language Guide: Variables and Properties," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
3. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
