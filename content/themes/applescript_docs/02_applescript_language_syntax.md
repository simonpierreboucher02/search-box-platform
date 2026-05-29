# AppleScript
## AppleScript Language Syntax

### Overview
AppleScript's syntax is distinctively designed to mimic natural English, employing a "natural language" paradigm intended to make scripts readable even to non-programmers [1]. Behind this deceptive simplicity lies a formal, structured grammar governed by strict lexical conventions, keywords, identifiers, and block-structured constructs [1]. Understanding the syntactic rules of AppleScript—including how statements are formed, how comments are structured, and how line continuations operate—is critical to writing clean, maintainable, and syntactically valid code that compiles reliably within the Open Scripting Architecture (OSA) [1] [2].

### Core Concepts and Terminology
AppleScript syntax relies on several fundamental lexical components:

*   **Statements**: The basic units of execution. A statement is an instruction that AppleScript can compile and execute [1].
*   **Keywords**: Reserved words defined by the language that have specific meanings and cannot be used as identifiers (e.g., `tell`, `set`, `if`, `end`) [1].
*   **Identifiers**: User-defined names for variables, properties, handlers, and script objects. They must begin with a letter or underscore and can contain alphanumeric characters [1].
*   **Literals**: Direct representations of values, such as numbers (`42`), strings (`"Hello"`), and lists (`{1, 2, 3}`) [1].
*   **Line Continuation**: The use of the special symbol `¬` (option-L on Mac keyboards) to split a single logical statement across multiple physical lines for readability [1].

### Lexical Conventions and Formatting
AppleScript is not case-sensitive. The identifiers `myVariable`, `myvariable`, and `MYVARIABLE` are treated as identical by the compiler [1]. However, the Script Editor and the OSA compiler enforce a standardized formatting style upon compilation, automatically adjusting case and color-coding syntax based on user preferences (typically formatting keywords in bold blue, variables in green, and application terminology in purple).

#### Comments
AppleScript supports three styles of comments for documenting code:

```applescript
-- This is a single-line comment (standard SQL style)

# This is also a single-line comment (shell/scripting style)

(*
   This is a multi-line comment.
   It can span multiple lines and can be nested
   within other multi-line comments.
*)
```

### Statements and Block Structures
AppleScript is a block-structured language. Complex operations are enclosed within matching block delimiters, typically beginning with a keyword (e.g., `tell`, `if`, `repeat`) and concluding with `end` followed by the corresponding keyword [1].

The table below illustrates the primary block structures in AppleScript syntax [1]:

| Block Type | Opening Syntax | Closing Syntax | Purpose |
| :--- | :--- | :--- | :--- |
| **Tell Block** | `tell application "AppName"` | `end tell` | Directs commands to a specific target [1]. |
| **Conditional Block** | `if condition then` | `end if` | Executes statements based on logical criteria [1]. |
| **Loop Block** | `repeat with i from 1 to 10` | `end repeat` | Iterates a sequence of statements [1]. |
| **Handler Block** | `on handlerName(parameters)` | `end handlerName` | Defines a reusable subroutine or function [1]. |
| **Try Block** | `try` | `end try` | Implements error trapping and recovery [1]. |

### Important Syntax Rules and Common Mistakes
1.  **The Line Continuation Character (`¬`)**: When breaking a long line of code, the `¬` character must be placed at the end of the line being continued. It cannot be placed inside a quoted string literal [1].
2.  **Parentheses in Expressions**: Parentheses are used to enforce operator precedence or to group complex references [1]. For instance, `(path to desktop as text) & "log.txt"` ensures the path is resolved before concatenation.
3.  **The `it` and `me` Keywords**: `me` refers to the current script instance, while `it` refers to the current target of the active `tell` block [1]. Misusing these can result in the script sending local commands to an external application, causing compilation or runtime errors.

#### Common Syntactic Mistakes:
*   **Mismatched Blocks**: Forgetting to close a block with its corresponding `end` statement (e.g., writing `end` instead of `end tell` or omitting it entirely), which prevents compilation.
*   **Reserved Word Collisions**: Attempting to name a variable or handler using an AppleScript keyword or application-specific term (such as `name`, `count`, or `file`). This leads to cryptic compilation errors.
*   **Splitting Strings across Lines**: Attempting to use the line continuation character (`¬`) inside a quoted string. To break a long string, you must concatenate multiple strings using the `&` operator across lines:
    ```applescript
    -- INVALID:
    set myString to "This is a ¬
    long string"

    -- VALID:
    set myString to "This is a " & ¬
        "long string"
    ```

### Advanced Techniques: Contextual Referencing with `it` and `its`
Using `its` allows you to query properties of the target object in a concise manner, while `my` redirects execution back to the script's own context [1].

```applescript
tell application "Finder"
    -- "its" accesses the property of the target (Finder)
    set desktopName to name of its desktop
    
    -- "my" calls a local handler from within the tell block
    my logMessage("Desktop name retrieved: " & desktopName)
end tell

on logMessage(theMessage)
    log theMessage
end on
```

### Security and Compilation Considerations
Because AppleScript compiles code by communicating with target applications to validate their dictionaries, you must have the target applications installed on the compiling machine [2]. If a script targets an application that is not present, the compiler will fail to resolve the terminology and throw a compilation error. 

Furthermore, since macOS Mojave, compiling a script that contains a `tell` block targeting another application may trigger a security authorization prompt (TCC) during the compilation phase itself, as the compiler sends an Apple Event to fetch the application's scripting dictionary [3].

### References
1. [Apple Inc., "AppleScript Language Guide: AppleScript Lexical Conventions," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
3. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
