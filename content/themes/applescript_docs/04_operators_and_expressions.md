# AppleScript
## Operators and Expressions

### Overview
Operators and expressions form the mathematical and logical engine of AppleScript. AppleScript supports a comprehensive suite of operators for performing arithmetic, string concatenation, logical evaluation, and comparison [1]. True to its natural language philosophy, AppleScript provides multiple English-like synonyms for standard operators (e.g., `is equal to`, `equals`, and `=` are all syntactically identical) [1]. However, behind this flexible interface lies a strict set of rules governing operator precedence, type coercion during operations, and object comparison semantics [1].

### Core Concepts and Terminology
*   **Expression**: Any segment of code that can be evaluated to return a value (e.g., `2 + 2`, or `name of window 1`) [1].
*   **Operator**: A symbol or keyword that performs an operation on one or more operands (values) [1].
*   **Precedence**: The order in which AppleScript evaluates operators in a complex expression [1].
*   **Concatenation**: The joining of two or more strings, lists, or records using the `&` operator [1].

### Operator Categories and Synonyms
AppleScript provides a wide range of operators, many of which have natural language synonyms.

The table below outlines the primary operator categories and their common synonyms [1]:

| Category | Standard Operator | English Synonyms | Description |
| :--- | :--- | :--- | :--- |
| **Arithmetic** | `+`, `-`, `*`, `/`, `^` | N/A | Standard mathematical operations. `/` returns a real; `div` performs integer division; `mod` returns the remainder [1]. |
| **Comparison** | `=`, `≠` | `is equal to`, `is not`, `is`, `is not equal to` | Evaluates equality. Case-insensitive by default for text [1]. |
| **Relational** | `<`, `>`, `≤`, `≥` | `is less than`, `is greater than`, `comes before`, `comes after` | Compares values or alphabetical order [1]. |
| **Containment** | `in`, `contains` | `is contained by`, `does not contain` | Checks if a substring is in a string, or an item is in a list [1]. |
| **Logical** | `and`, `or`, `not` | N/A | Combines boolean conditions [1]. |
| **Concatenation** | `&` | N/A | Joins strings, lists, or records [1]. |

### Operator Precedence
When an expression contains multiple operators, AppleScript evaluates them in a specific hierarchical order. To override this default order and ensure correct calculation, use parentheses to group expressions [1].

The order of evaluation from highest precedence to lowest is [1]:
1.  Parentheses `( )`
2.  Unary negation `-` (e.g., `-5`)
3.  Exponentiation `^`
4.  Multiplication `*` and division `/`, `div`, `mod`
5.  Addition `+` and subtraction `-`
6.  Concatenation `&`
7.  Comparisons `=`, `≠`, `<`, `>`, `≤`, `≥`, `contains`, `starts with`, etc.
8.  Logical `not`
9.  Logical `and`
10. Logical `or`

```applescript
set resultA to 2 + 3 * 4 -- Evaluates to 14 (multiplication first)
set resultB to (2 + 3) * 4 -- Evaluates to 25 (parentheses first)
```

### String and List Concatenation Semantics
The `&` operator is highly versatile but behaves differently depending on the data type of the first operand [1]:

*   **Text Concatenation**: If the first operand is a string, the other operand is coerced to a string if possible.
    ```applescript
    set myText to "Version: " & 2.0 -- Returns "Version: 2.0" (real is coerced to text)
    ```
*   **List Concatenation**: If the first operand is a list, the second operand is appended to the list. If both are lists, they are merged.
    ```applescript
    set listA to {1, 2} & 3 -- Returns {1, 2, 3}
    set listB to {1, 2} & {3, 4} -- Returns {1, 2, 3, 4}
    ```

### Common Mistakes
*   **Confusing Division Operators**: Using `/` when expecting an integer. `/` always returns a floating-point `real` number [1]. Use `div` for integer division.
    ```applescript
    set val1 to 5 / 2 -- Returns 2.5
    set val2 to 5 div 2 -- Returns 2
    ```
*   **Case Sensitivity Assumptions**: Assuming comparisons are case-sensitive. By default, AppleScript text comparison is case-insensitive [1].
    ```applescript
    set isEqual to "apple" = "Apple" -- Returns true
    ```
    To enforce case-sensitive comparison, wrap the expression in a `considering case` block:
    ```applescript
    considering case
        set isEqual to "apple" = "Apple" -- Returns false
    end considering
    ```

### Advanced Techniques: The Power of Containment
The `in` and `contains` operators are highly optimized in AppleScript and can be used to perform fast lookups in large datasets or strings without iterating through elements [1].

```applescript
set approvedUsers to {"admin", "manager", "operator"}
set currentUser to "guest"

-- Fast lookup in a list
if currentUser is in approvedUsers then
    display dialog "Access Granted"
else
    display dialog "Access Denied"
end if

-- Fast substring checking
set logMessage to "ERROR: Database connection failed"
if logMessage contains "ERROR" then
    -- Trigger alert
end if
```

### References
1. [Apple Inc., "AppleScript Language Guide: Operators Reference," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
