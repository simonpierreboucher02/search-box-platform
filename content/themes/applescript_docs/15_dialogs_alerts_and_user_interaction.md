# AppleScript
## Dialogs, Alerts, and User Interaction

### Overview
User interaction commands are essential for building interactive, user-friendly automation scripts on macOS. AppleScript provides native support for rendering modal dialogs, alerts, file choosers, and list selectors through the **Standard Additions** scripting addition [1] [2]. These commands allow scripts to present information, prompt for input, and receive user choices dynamically [1]. However, because user interaction commands halt execution until the user responds, developers must understand how to handle timeouts, manage default selections, and execute dialogs safely within modern security frameworks like TCC [1] [2].

### Core Concepts and Terminology
*   **Modal**: A user interface element that blocks interaction with the rest of the application or system until the user dismisses it [1].
*   **Dialog**: An interactive window that can display text, present up to three custom buttons, and capture user-entered text [1].
*   **Alert**: A specialized dialog designed for warning or critical messages, supporting a bold title, body text, and up to three buttons [1].
*   **File Chooser**: A system-native sheet or dialog that allows users to select files (`choose file`) or directories (`choose folder`) [1].
*   **List Selector**: A dialog that presents a list of items for the user to choose from (`choose from list`) [1].

### Core Interaction Commands
The Standard Additions library defines several commands for interacting with users [1].

The table below details the primary user interaction commands and their parameters [1]:

| Command | Key Parameters | Purpose | Return Value Type |
| :--- | :--- | :--- | :--- |
| `display dialog` | `default answer`, `buttons`, `default button` | Prompts for text input and button clicks [1]. | `record` (e.g., `{button returned:"OK", text returned:"abc"}`) |
| `display alert` | `message`, `as`, `buttons` | Displays a structured warning or critical message [1]. | `record` (e.g., `{button returned:"OK"}`) |
| `choose file` | `with prompt`, `of type` | Prompts user to select one or more files [1]. | `alias` (or list of aliases) |
| `choose folder` | `with prompt` | Prompts user to select a directory [1]. | `alias` |
| `choose from list` | `with title`, `multiple selections allowed` | Presents a list of text options for selection [1]. | `list` of selected items (or `false` if canceled) |

### Implementing Interactive Dialogs Safely
When displaying dialogs, you must always handle the possibility of the user clicking the "Cancel" button, which automatically throws error `-128` (User canceled) [3].

```applescript
try
    set resultRecord to display dialog "Enter your username:" ¬
        default answer "" ¬
        buttons {"Cancel", "OK"} ¬
        default button "OK" ¬
        with icon note
    
    set enteredUsername to text returned of resultRecord
    set clickedButton to button returned of resultRecord
    
    display notification "Welcome, " & enteredUsername with title "System Auth"
    
on error number -128
    -- Handle user cancel gracefully
    log "User canceled the operation."
end try
```

### Prompting for Files and Folders
Restricting file selection to specific file types ensures the script receives valid inputs [1].

```applescript
try
    set selectedFile to choose file with prompt "Select a CSV file to process:" ¬
        of type {"public.comma-separated-values-text", "csv"} ¬
        default location (path to desktop)
    
    set filePOSIXPath to POSIX path of selectedFile
    log "User selected: " & filePOSIXPath
    
on error number -128
    log "File selection canceled."
end try
```

### Common Mistakes
*   **Enclosing Dialogs in External `tell` Blocks**: Nesting `display dialog` inside a `tell application "System Events"` or `tell application "Finder"` block [2]. While this was once done to bring dialogs to the front, in modern macOS it triggers unnecessary TCC security authorization prompts, as the script is seen as trying to control another process [2]. Always execute interaction commands in the global context (outside `tell` blocks) [2].
*   **Exceeding Button Limits**: Attempting to pass more than three buttons to the `buttons` parameter of `display dialog` or `display alert`. AppleScript enforces a strict limit of three buttons; passing four or more will result in a runtime compilation or execution error [1].
*   **Hardcoding Localized Button Names**: Assuming that standard buttons like "Cancel" or "OK" are always returned as-is. While system dialogs automatically localize buttons, custom button names returned in the result record are returned exactly as typed. Always match the returned string exactly to the custom button list.

### References
1. [Apple Inc., "AppleScript Language Guide: Commands Reference (Standard Additions)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_cmds.html)
2. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests (Standard Additions Commands)," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
3. [Apple Inc., "AppleScript Language Guide: Error Numbers and Error Messages," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_error_codes.html)
