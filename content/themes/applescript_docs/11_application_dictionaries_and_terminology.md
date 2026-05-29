# AppleScript
## Application Dictionaries and Terminology

### Overview
Every scriptable application on macOS exposes its automation capabilities through a specialized interface description file called a **Scripting Dictionary** (SDEF) [1]. Written in XML format, the scripting dictionary acts as a public contract, defining the precise classes, properties, commands, and elements that AppleScript can use to interact with the application [1] [2]. When you write a script, the AppleScript compiler reads the dictionaries of targeted applications to translate natural English-like terms into the raw four-character Apple Event codes required for execution [1] [2]. This document covers the structure of scripting dictionaries, terminology resolution, and techniques for navigating and interpreting application-specific object models.

### Core Concepts and Terminology
*   **Scripting Dictionary (SDEF)**: An XML-based resource embedded inside macOS applications (usually under `Contents/Resources/`) that lists all scriptable classes, commands, properties, and elements [1] [2].
*   **Suite**: A logical grouping of related scripting terms within a dictionary (e.g., the "Required Suite" for core application lifecycle commands, or the "Finder Basics Suite" for file management) [1].
*   **Class**: A blueprint for a scriptable object, defining its attributes (properties) and relationships to other objects (elements) [1].
*   **Property**: An attribute of a class that can be read, and optionally modified, by a script (e.g., `name` of a file, or `bounds` of a window) [1].
*   **Element**: An object container that can reside inside another object, representing a one-to-many relationship (e.g., a `window` can contain multiple `document` elements) [1].

### Scripting Dictionary Structure
An SDEF is organized hierarchically into suites, which contain classes and commands [1].

The table below illustrates the standard hierarchy of an application scripting dictionary [1]:

| Component | Level | Description | Example |
| :--- | :--- | :--- | :--- |
| **Dictionary** | Root | The entire set of scriptable capabilities for an application [1]. | `Finder.sdef` |
| **Suite** | 1 | A logical category grouping related automation features [1]. | `Standard Suite`, `Text Suite` |
| **Class** | 2 | An object template with properties and elements [1]. | `window`, `document`, `tab` |
| **Property** | 3 | A specific data field belonging to a class [1]. | `name`, `index`, `visible` |
| **Element** | 3 | A collection of child objects contained within the class [1]. | `every tab of window 1` |
| **Command** | 2 | An action that can be performed on classes or elements [1]. | `make`, `delete`, `duplicate` |

### Terminology Resolution and Compilation
When you compile a script containing a `tell application "Safari"` block, the AppleScript compiler locates Safari on the system, reads its scripting dictionary, and maps the English-like terms to raw Apple Event codes [1] [2].

For example, the property `URL` of a Safari tab is resolved to the raw code `'purl'` [2]. If Safari is not installed, the compiler cannot read the dictionary, resulting in a compilation error. If you compile a script on one machine and run it on another where the application is missing, AppleScript displays the raw four-character codes in double angle brackets (`«»`) [3].

### Best Practices for Navigating Dictionaries
1.  **Check for "Read-Only" Properties**: Many properties in a dictionary are marked as read-only (indicated by `[r]` or `r/o` in Script Editor). Attempting to modify them using the `set` command will throw a runtime error.
2.  **Use the Correct Containment Hierarchy**: Always refer to the dictionary to understand the object containment model [1]. For example, in Safari, a `tab` is contained within a `window`, not directly within the `application` class.
3.  **Identify Required Commands**: Some applications implement custom commands that are not part of the standard suite. Always check the application's specific suites to discover highly optimized native commands rather than writing complex workaround logic.

### Common Mistakes
*   **Namespace Collisions**: Declaring a local variable with the same name as an application property or class within a `tell` block [1]. This confuses the compiler and can lead to unexpected runtime behavior.
    ```applescript
    -- BAD PRACTICE
    tell application "Finder"
        set name to "My File" -- "name" is a Finder property, causing a collision
    end tell
    ```
*   **Assuming Standard Behavior**: Assuming that a command works identically across all applications. For example, the `make` command requires different parameters depending on the application's implementation of its scripting dictionary.

### Advanced Techniques: Bypassing Terminology with Raw Codes
If you need to write a script that targets an application that may not be installed during compilation, you can bypass the compiler's dictionary lookup by using raw four-character Apple Event codes [3].

```applescript
-- Instead of: tell application "Safari" to set currentURL to URL of tab 1 of window 1
-- You can use raw codes to prevent compilation dependency:
tell application "Safari"
    set currentURL to «class purl» of «class ktab» 1 of «class cwin» 1
end tell
```

### References
1. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works (Scripting Dictionaries)," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
2. [Apple Inc., "AppleScript Overview: Open Scripting Architecture," Apple Developer Archive, Oct. 2007.](https://leopard-adc.pepas.com/documentation/AppleScript/Conceptual/AppleScriptX/Concepts/osa.html)
3. [Apple Inc., "AppleScript Language Guide: Double Angle Brackets," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_chevrons.html)
