# AppleScript
## File and Folder Management

### Overview
File and folder management is a core pillar of macOS automation. While the Finder application is commonly used for basic file interactions, professional AppleScript development relies on a combination of native language reference forms, the **Standard Additions** library, and the **System Events** background database to manage files securely and efficiently [1] [2]. This document covers the distinctions between path formats, file reference types, directory traversal, and safe file creation/deletion operations across the Open Scripting Architecture (OSA) [1] [2].

### Core Concepts and Terminology
*   **HFS Path**: Legacy Mac OS pathing using colons as delimiters (e.g., `"Macintosh HD:Users:Shared:"`). Required by legacy AppleScript commands and the Finder [3].
*   **POSIX Path**: Standard Unix style pathing using forward slashes (e.g., `"/Users/Shared/"`). Required by shell commands and modern Cocoa APIs [3].
*   **Alias**: A persistent reference to a file system object [1]. Unlike a hardcoded path string, an AppleScript `alias` dynamically tracks the file even if the user renames or moves it, as long as it remains on the same volume [1].
*   **POSIX File**: A specifier class used to convert a POSIX path string into an AppleScript file object [3].
*   **Folder Actions**: A macOS feature that triggers a specific AppleScript handler automatically when the contents of a designated folder are modified [4].

### Path Formats and Conversions
Navigating between Unix-based shell tools and AppleScript's native object model requires constant conversion between HFS and POSIX path formats [3].

The table below details path conversion techniques in AppleScript [1] [3]:

| Source Format | Target Format | Conversion Code Example |
| :--- | :--- | :--- |
| **POSIX String** | **AppleScript Alias** | `set myAlias to POSIX file "/Users/Shared/data.txt" as alias` |
| **HFS String** | **AppleScript Alias** | `set myAlias to alias "Macintosh HD:Users:Shared:data.txt"` |
| **AppleScript Alias** | **POSIX String** | `set unixPath to POSIX path of myAlias` |
| **POSIX String** | **Quoted POSIX String** | `set safePath to quoted form of "/Users/Shared/My Folder/file.txt"` |

#### Quoting Paths for Shell Execution:
When passing paths to shell commands via `do shell script`, spaces and special characters must be escaped [3]. Always use the `quoted form` property [3]:
```applescript
set rawPath to "/Users/Shared/My Folder/data.txt"
-- Evaluates to: '"/Users/Shared/My Folder/data.txt"'
set safePath to quoted form of rawPath 
do shell script "cat " & safePath
```

### Traversing Directories with System Events
For administrative tasks involving directory traversal (such as listing files or filtering by extension), targeting the background application **System Events** is significantly faster than using the Finder [2].

```applescript
on listPDFsInFolder(folderPOSIXPath)
    set folderAlias to POSIX file folderPOSIXPath as alias
    set pdfList to {}
    
    tell application "System Events"
        -- System Events handles file queries very quickly
        set allFiles to files of folderAlias
        repeat with currentFile in allFiles
            if name extension of currentFile is "pdf" then
                copy POSIX path of currentFile to end of pdfList
            end if
        end repeat
    end tell
    
    return pdfList
end listPDFsInFolder
```

### Common Mistakes
*   **Hardcoding Boot Volume Names**: Writing HFS paths that start with `"Macintosh HD:"`. If the user has renamed their boot drive (e.g., to `"macOS"`), the script will fail with a file-not-found error. Always use dynamic paths via `path to` [1].
    ```applescript
    -- WRONG: set myPath to alias "Macintosh HD:Users:Shared:"
    -- RIGHT: set sharedPath to (path to users folder as text) & "Shared:"
    ```
*   **Attempting to Resolve Missing Aliases**: Creating an `alias` reference to a file that does not exist yet. AppleScript resolves aliases at compilation/instantiation; if the file is missing, it throws error `-43` [1]. Use the `file` class or a raw string path instead for files that are to be created.

### Advanced Techniques: Temporary File Creation
Creating temporary files securely is essential for logging or intermediate data processing. This handler uses standard additions and shell integration to create a secure temporary file.

```applescript
on createTempFile(prefix)
    -- Use the shell to generate a secure temp file path in /tmp
    set tempPath to do shell script "mktemp -t " & quoted form of prefix
    -- Convert to an AppleScript file object
    set tempFile to POSIX file tempPath
    return tempFile
end createTempFile

set myTempFile to createTempFile("applescript_log")
```

### References
1. [Apple Inc., "AppleScript Language Guide: Variables and Properties (Path to Command)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works (System Events)," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
3. [A. Briegel, "Launching Scripts #3: Shell scripts from AppleScript (POSIX Paths)," Scripting OS X, Apr. 2022.](https://scriptingosx.com/2022/04/launching-scripts-3-from-applescripts/)
4. [Apple Inc., "AppleScript Language Guide: Folder Actions Reference," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_folder_actions.html)
