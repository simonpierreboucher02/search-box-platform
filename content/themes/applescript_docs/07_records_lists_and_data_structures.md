# AppleScript
## Records, Lists, and Data Structures

### Overview
AppleScript provides two native compound data structures for organizing and manipulating collections of data: **Lists** and **Records** [1]. A list is an ordered collection of values accessed by index, while a record is an unordered collection of key-value pairs accessed by user-defined or application-defined labels [1]. Both structures are highly dynamic, allowing elements of varying data types to be mixed freely [1]. However, because AppleScript manages memory and references dynamically, developers must understand the performance characteristics, reference mechanics, and manipulation limits of these structures to write high-performance production scripts [1].

### Core Concepts and Terminology
*   **List**: An ordered, 1-indexed collection of items enclosed in braces (e.g., `{"apple", 42, true}`) [1].
*   **Record**: A collection of properties consisting of key-value pairs enclosed in braces (e.g., `{firstName:"John", age:30}`) [1].
*   **1-Indexed**: The first element of an AppleScript list is accessed at index `1`, unlike many programming languages that are 0-indexed [1].
*   **Text Item Delimiters**: A global AppleScript property used to split strings into lists or join lists into strings based on a delimiter character [2].
*   **Reference**: A pointer to a list or record in memory, rather than a physical copy of the data [1].

### List Manipulation and Reference Forms
AppleScript lists are highly flexible. You can access items using standard index forms, negative indexes (counting from the end of the list), or descriptive terms [1].

The table below outlines common list access and manipulation syntax [1]:

| Operation | Syntax | Description | Example Result |
| :--- | :--- | :--- | :--- |
| **Access by Index** | `item 1 of myList` | Retrieves the first item (1-indexed) [1]. | `item 1 of {10, 20} --> 10` |
| **Negative Index** | `item -1 of myList` | Retrieves the last item [1]. | `item -1 of {10, 20} --> 20` |
| **Range Access** | `items 2 thru 3 of myList` | Retrieves a sub-list [1]. | `items 2 thru 3 of {1, 2, 3, 4} --> {2, 3}` |
| **Descriptive** | `last item of myList` | Synonymous with index `-1` [1]. | `last item of {1, 2} --> 2` |
| **Append** | `copy value to end of myList` | Appends an item to the list [1]. | `{1, 2} & 3 --> {1, 2, 3}` |
| **Length** | `count of myList` | Returns the number of elements [1]. | `count of {1, 2, 3} --> 3` |

#### Mutating Lists:
```applescript
set fruits to {"apple", "banana", "cherry"}
set item 2 of fruits to "blueberry"
-- fruits is now {"apple", "blueberry", "cherry"}
```

### Records: Key-Value Mapping
Records store data associated with labels (keys) [1]. Unlike lists, records are unordered, and keys must be valid identifiers rather than strings [1].

```applescript
set userProfile to {firstName:"Alice", lastName:"Smith", age:28}

-- Accessing values
set userAge to age of userProfile -- Returns 28

-- Mutating values
set age of userProfile to 29
```

#### Record Concatenation and Merging:
The `&` operator can be used to merge records. If there are duplicate keys, the value from the *left* operand takes precedence [1].

```applescript
set defaultSettings to {theme:"light", debugMode:false}
set userSettings to {theme:"dark"}

set activeSettings to userSettings & defaultSettings
-- activeSettings is {theme:"dark", debugMode:false}
```

### Text Item Delimiters: Splitting and Joining
The `text item delimiters` property of the global `AppleScript` object is the most efficient way to split a string into a list or join a list of strings [2].

```applescript
on splitString(theText, delimiter)
    set oldDelims to AppleScript's text item delimiters
    set AppleScript's text item delimiters to delimiter
    set theList to text items of theText
    set AppleScript's text item delimiters to oldDelims
    return theList
end splitString

on joinList(theList, delimiter)
    set oldDelims to AppleScript's text item delimiters
    set AppleScript's text item delimiters to delimiter
    set theString to theList as text
    set AppleScript's text item delimiters to oldDelims
    return theString
end joinList

-- Usage
set pathSegments to splitString("/usr/local/bin", "/")
-- Returns {"", "usr", "local", "bin"}
```

### Common Mistakes
*   **Using Strings as Record Keys**: Attempting to define a record key as a quoted string (e.g., `{"first name": "John"}`). This is syntactically invalid; keys must be unquoted identifiers.
*   **Shared Reference Mutation**: Forgetting that assigning a list to another variable via `set` creates a reference [1]. Modifying the new variable will modify the original list [1]. Use `copy` to duplicate the list in memory.
*   **Failing to Restore Delimiters**: Changing `AppleScript's text item delimiters` globally without restoring the original value. This can cause subsequent string operations throughout the script (and other scripts running in the same process) to behave unpredictably [2].

### Advanced Techniques: Referencing for High Performance
When processing large lists (thousands of items), standard operations like `repeat with anItem in myList` can become extremely slow due to safety checks performed by the OSA engine [3]. You can bypass these checks and achieve a 10x to 100x performance increase by accessing the list through a script object reference [3].

```applescript
script FastList
    property largeList : {}
end script

-- Populate a large list
repeat with i from 1 to 10000
    copy i to end of FastList's largeList
end repeat

-- Fast iteration using a reference
set total to 0
repeat with i from 1 to count of FastList's largeList
    -- Accessing via "item i of FastList's largeList" is highly optimized
    set total to total + (item i of FastList's largeList)
end repeat
```

### References
1. [Apple Inc., "AppleScript Language Guide: Class Reference (List and Record)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [Apple Inc., "AppleScript Language Guide: AppleScript Fundamentals (Text Item Delimiters)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_fundamentals.html)
3. [MacScripter Forum, "Performance Overheads - AppleScript," MacScripter, Dec. 2022.](https://www.macscripter.net/t/performance-overheads/15349)
