# AppleScript
## Text Processing and String Manipulation

### Overview
Text processing is a fundamental requirement of any scripting language. AppleScript provides native support for Unicode text manipulation, including string concatenation, length calculation, substring extraction, and character/word traversal [1]. While AppleScript's native string processing commands are relatively basic, developers can achieve high-performance text manipulation by leveraging the global `text item delimiters` property, or by integrating Unix command-line utilities via the `do shell script` bridge [2] [3]. This document covers native string operations, advanced text-splitting techniques, and shell-based regular expression processing.

### Core Concepts and Terminology
*   **Text (or String)**: An ordered sequence of characters representing textual data [1].
*   **Character**: An individual textual unit (e.g., `"a"`) [1].
*   **Word**: A sequence of characters separated by white space or punctuation, determined dynamically by the AppleScript compiler [1].
*   **Paragraph**: A sequence of characters bounded by line-ending characters (such as line feeds `\n` or carriage returns `\r`) [1].
*   **Text Item Delimiters**: A global list property of the `AppleScript` object used to define splitting and joining boundaries [2].

### Native Text Operations
AppleScript provides highly readable, natural language properties for querying and slicing strings [1].

The table below details standard native text operations [1]:

| Operation | Syntax | Description | Example Result |
| :--- | :--- | :--- | :--- |
| **Length** | `length of myText` | Returns the number of characters [1]. | `length of "Apple" --> 5` |
| **Substring** | `text 1 thru 3 of myText` | Extracts a range of characters [1]. | `text 1 thru 3 of "Apple" --> "App"` |
| **First/Last** | `first word of myText` | Extracts the first word [1]. | `first word of "Hello World" --> "Hello"` |
| **Reverse** | `reverse of characters of myText` | Returns a list of reversed characters. | `characters of "ABC" --> {"C", "B", "A"}` |
| **Count Words** | `count of paragraphs of myText` | Counts lines in a multi-line string [1]. | Counts total line endings [1]. |

#### Slicing Strings:
```applescript
set sentence to "The quick brown fox"
set subSentence to words 2 thru 4 of sentence
-- Returns {"quick", "brown", "fox"}
```

### High-Performance Text Replacement
AppleScript does not have a native "replace" command. The most efficient way to replace substrings within AppleScript is to use `text item delimiters` to split the string on the target search term and join the resulting list back together using the replacement term [2].

```applescript
on replaceText(searchString, replaceString, originalText)
    set oldDelims to AppleScript's text item delimiters
    set AppleScript's text item delimiters to searchString
    set textItems to text items of originalText
    set AppleScript's text item delimiters to replaceString
    set resultText to textItems as text
    set AppleScript's text item delimiters to oldDelims
    return resultText
end replaceText

-- Usage
set cleanText to replaceText("bad", "good", "This is a bad example.")
-- Returns "This is a good example."
```

### Integrating Shell Tools for Regular Expressions
For advanced text manipulation (such as pattern matching, extraction, or complex substitution), native AppleScript can be slow and cumbersome. Integrating standard Unix utilities like `sed`, `awk`, or `grep` via `do shell script` is highly recommended for production scripts [3].

```applescript
on extractEmail(rawText)
    -- Use grep with a regular expression to extract email addresses
    set shellCommand to "echo " & quoted form of rawText & " | grep -oEi '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}'"
    try
        set emailAddress to do shell script shellCommand
        return emailAddress
    on error
        return "No email found"
    end try
end extractEmail

-- Usage
set email to extractEmail("Contact us at support@example.com for help.")
-- Returns "support@example.com"
```

### Common Mistakes
*   **Case Sensitivity Oversights**: Forgetting that text comparison in AppleScript is case-insensitive by default [1]. If case-sensitive processing is required, wrap the operations in a `considering case` block.
*   **Delimiter Pollution**: Modifying `AppleScript's text item delimiters` globally and failing to restore them in an `on error` block. If the handler crashes midway, the delimiters remain altered, causing subsequent string operations in the script to fail. Always use a `try-finally` pattern or wrap delimiter changes in strict `try` blocks.
*   **Line Ending Mismatches**: Assuming all text files use standard macOS line endings (`\r`). Modern macOS uses Unix line feeds (`\n`), and Windows uses carriage return/line feeds (`\r\n`). When counting paragraphs, normalize line endings first using a search-and-replace routine.

### References
1. [Apple Inc., "AppleScript Language Guide: Class Reference (Text)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [Apple Inc., "AppleScript Language Guide: AppleScript Fundamentals (Text Item Delimiters)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_fundamentals.html)
3. [A. Briegel, "Launching Scripts #3: Shell scripts from AppleScript (Environment)," Scripting OS X, Apr. 2022.](https://scriptingosx.com/2022/04/launching-scripts-3-from-applescripts/)
