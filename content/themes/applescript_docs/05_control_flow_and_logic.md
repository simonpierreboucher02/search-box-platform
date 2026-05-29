# AppleScript
## Control Flow and Logic

### Overview
Control flow statements determine the execution path of an AppleScript based on logical conditions, loops, and iterations [1]. AppleScript provides structured control blocks that resemble natural English, making the logic highly readable [1]. These constructs allow scripts to make decisions, repeat blocks of code, iterate through collections, and manage execution states dynamically [1]. Mastering control flow is essential for building robust automation scripts that handle complex, branching business logic and multi-step system workflows.

### Core Concepts and Terminology
*   **Conditional (if statement)**: A control structure that branches execution based on whether a boolean expression evaluates to `true` or `false` [1].
*   **Loop (repeat statement)**: A control structure that repeats a block of statements. Loops can be infinite, count-controlled, conditional, or collection-controlled [1].
*   **Exit**: A mechanism to break out of a loop prematurely based on a dynamic runtime condition [1].
*   **Considering/Ignoring**: Specialized blocks that alter how AppleScript evaluates comparisons (e.g., case sensitivity, white space, or punctuation) within their scope [1].

### Conditional Statements
AppleScript's conditional logic is built around the `if`, `then`, `else if`, `else`, and `end if` keywords [1]. It supports both single-line and multi-line block syntax.

```applescript
-- Single-line conditional (no "end if" required)
if x is 10 then display dialog "X is ten"

-- Multi-line block conditional
if status is "success" then
    display dialog "Operation completed successfully."
else if status is "pending" then
    display dialog "Operation is still running."
else
    display dialog "Operation failed."
end if
```

### Loop and Iteration Constructs
The `repeat` statement is the sole looping construct in AppleScript, but it is highly versatile and supports several forms [1]:

The table below outlines the different loop structures available in AppleScript [1]:

| Loop Type | Syntax | Purpose |
| :--- | :--- | :--- |
| **Infinite** | `repeat ... end repeat` | Repeats indefinitely until explicitly exited [1]. |
| **Count-Controlled** | `repeat N times ... end repeat` | Repeats a specific number of times [1]. |
| **Index-Controlled** | `repeat with i from start to finish` | Iterates using an index counter, incrementing by 1 [1]. |
| **Collection-Controlled** | `repeat with anItem in aList` | Iterates through each element of a list or container [1]. |
| **Conditional (While)** | `repeat while condition ... end repeat` | Repeats as long as the condition remains `true` [1]. |
| **Conditional (Until)** | `repeat until condition ... end repeat` | Repeats until the condition becomes `true` [1]. |

#### Loop Control Examples:
```applescript
-- Index-controlled loop
repeat with i from 1 to 5
    log "Iteration: " & i
end repeat

-- Collection-controlled loop
set fileList to {"document.txt", "image.png", "notes.rtf"}
repeat with currentFile in fileList
    -- "currentFile" is a reference to the item in the list
    log "Processing: " & currentFile
end repeat

-- Conditional loop with exit
set counter to 1
repeat
    if counter > 10 then exit repeat
    set counter to counter + 1
end repeat
```

### The Considering and Ignoring Blocks
To fine-tune comparisons, AppleScript provides the `considering` and `ignoring` statements [1]. These are particularly useful when processing strings where case, white space, or punctuation must be explicitly evaluated or bypassed.

```applescript
set userChoice to "  Admin  "

-- Ignore leading/trailing white space and case
ignoring white space and case
    if userChoice is "admin" then
        display dialog "Access approved"
    end if
end ignoring
```

The attributes that can be considered or ignored are: `case`, `white space`, `diacriticals`, `hyphens`, `punctuation`, and `application responses` [1].

### Common Mistakes
*   **Modifying Loop Variables**: Attempting to manually modify the loop counter inside an index-controlled loop. AppleScript manages the counter internally; modifying it will not affect the iteration sequence.
*   **The "Reference" Trap in Collection Loops**: In a `repeat with anItem in aList` loop, `anItem` is not a direct value, but a reference (e.g., `item 1 of {"a", "b"}`) [1]. Attempting to concatenate or pass it to certain handlers can fail unless it is explicitly dereferenced using `contents of` [1].
    ```applescript
    set myList to {"A", "B"}
    repeat with itemRef in myList
        -- WRONG: set currentLetter to itemRef
        -- RIGHT: set currentLetter to contents of itemRef
    end repeat
    ```
*   **Infinite Loops without Exit**: Creating a `repeat` block without a clear `exit repeat` condition, causing the script to hang indefinitely and consume system resources.

### Advanced Techniques: Safe List Mutation
If you need to filter or mutate a list during iteration, never modify the list while iterating through it. Instead, iterate through a copy or build a new list containing the filtered results.

```applescript
set rawFiles to {"data.csv", ".DS_Store", "report.pdf", ".localized"}
set cleanFiles to {}

repeat with fileRef in rawFiles
    set fileName to contents of fileRef
    -- Filter out system hidden files
    if fileName does not start with "." then
        copy fileName to end of cleanFiles
    end if
end repeat

-- cleanFiles is now {"data.csv", "report.pdf"}
```

### References
1. [Apple Inc., "AppleScript Language Guide: Control Statements Reference," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
