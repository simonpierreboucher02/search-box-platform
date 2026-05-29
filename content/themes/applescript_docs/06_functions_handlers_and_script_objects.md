# AppleScript
## Functions, Handlers, and Script Objects

### Overview
In AppleScript, subroutines are referred to as **handlers** [1]. Handlers are the primary mechanism for modularizing code, facilitating reuse, and organizing complex automation workflows into manageable, logical blocks [1]. Additionally, AppleScript supports **Script Objects**—first-class object-oriented structures that can define properties, contain handlers, inherit from other script objects, and be passed dynamically as arguments [1] [2]. This document covers the syntax, parameter passing models, scope rules, and advanced object-oriented paradigms of handlers and script objects in the Open Scripting Architecture (OSA) [1] [2].

### Core Concepts and Terminology
*   **Handler**: A named block of code that performs a specific task and optionally returns a value. Synonymous with function or subroutine [1].
*   **Positional Parameters**: A parameter-passing model where arguments must be passed in the exact order they are defined [1].
*   **Labeled Parameters**: A unique AppleScript model that allows arguments to be passed in any order using natural English prepositions (e.g., `to`, `from`, `with`, `against`) [1].
*   **Script Object**: An object-oriented container within AppleScript that encapsulates data (properties) and behavior (handlers) [1] [2].
*   **Inheritance**: The ability of a script object to inherit properties and handlers from a parent script object [2].

### Handler Types and Parameter Models
AppleScript supports two distinct syntax models for defining and calling handlers [1]:

#### 1. Positional Parameters
Arguments are enclosed in parentheses and separated by commas [1]. This is the standard functional model used in most programming languages.

```applescript
-- Definition
on calculateTax(amount, rate)
    return amount * rate
end calculateTax

-- Calling
set tax to calculateTax(100, 0.08) -- Returns 8.0
```

#### 2. Labeled Parameters
Arguments are passed using prepositions, allowing the call to read like a natural English sentence [1]. The order of the labeled arguments in the call does not matter.

```applescript
-- Definition
on copyFile theFile to targetFolder given replaceExisting:shouldReplace
    log "Copying " & theFile & " to " & targetFolder
    if shouldReplace then
        log "Overwriting existing files"
    end if
end copyFile

-- Calling (order can be varied)
copyFile "data.csv" to "Backup" given replaceExisting:true
```

The prepositions supported for labeled parameters include: `about`, `above`, `against`, `apart from`, `around`, `at`, `back of`, `before`, `behind`, `below`, `beneath`, `beside`, `between`, `by`, `for`, `from`, `instead of`, `into`, `on`, `onto`, `out of`, `over`, `since`, `through`, `thru`, `to`, `under`, `until`, `up to`, `with`, `without` [1].

### Script Objects: Object-Oriented AppleScript
Script objects allow developers to create modular, stateful components [2]. They are defined using the `script` keyword [2].

```applescript
script DatabaseConnector
    property hostAddress : "localhost"
    property isConnected : false
    
    on connect()
        set isConnected to true
        log "Connected to " & hostAddress
    end connect
    
    on disconnect()
        set isConnected to false
        log "Disconnected"
    end disconnect
end script

-- Using the Script Object
tell DatabaseConnector
    set hostAddress to "192.168.1.100"
    connect()
end tell
```

#### Inheritance and Polymorphism
Script objects can inherit from other script objects using the `parent` property, allowing for code reuse and polymorphism [2].

```applescript
script ParentLogger
    on logInfo(message)
        log "INFO: " & message
    end logInfo
end script

script CustomLogger
    property parent : ParentLogger -- Inherit from ParentLogger
    
    -- Override the logInfo handler
    on logInfo(message)
        log "CUSTOM INFO: " & message
        -- Call the parent handler explicitly if needed
        continue logInfo(message)
    end logInfo
end script

tell CustomLogger to logInfo("System initialized")
```

### Best Practices and Production Recommendations
1.  **Use Labeled Parameters for Readability**: When writing public APIs or shared libraries, prefer labeled parameters [1]. They make scripts significantly easier to read and maintain for other developers.
2.  **Avoid Global Namespace Pollution**: Variables declared inside handlers are local by default [1]. However, if a handler accesses a variable declared at the top level of the script, it may implicitly treat it as global [1]. Explicitly declare `local` variables inside handlers to prevent accidental side effects.
3.  **Use `continue` for Parent Calls**: When overriding a handler in a child script object, use the `continue` keyword to forward the execution to the parent handler, maintaining the inheritance chain [2].

### Common Mistakes
*   **Incorrect Target Context**: Attempting to call a local handler from within an application `tell` block [1]. The application will try to resolve the handler in its own dictionary and fail.
    ```applescript
    tell application "Finder"
        -- WRONG: processFile()
        -- RIGHT: my processFile() -- Redirects execution back to the script context
    end tell
    
    on processFile()
        -- handler logic
    end processFile
    ```
*   **Redefining System Handlers**: Naming a handler with a reserved term (e.g., `on open`, `on run`, `on quit`). These are special system-level handlers invoked by macOS [1]. Redefining them incorrectly can prevent the script from launching or executing standard actions.

### Advanced Techniques: Libraries using Load Script
Script objects and compiled scripts can be saved as separate files and loaded dynamically at runtime, serving as external libraries [4].

```applescript
-- Save a compiled script containing handlers to /Users/Shared/MathLib.scpt
-- Then load and use it in another script:

set MathLib to load script POSIX file "/Users/Shared/MathLib.scpt"
set resultVal to MathLib's addNumbers(10, 20)
```

### References
1. [Apple Inc., "AppleScript Language Guide: About Handlers," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [Apple Inc., "AppleScript Language Guide: Script Objects," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_script_objects.html)
3. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
4. [Apple Inc., "AppleScript Language Guide: Libraries using Load Script," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_load_script.html)
