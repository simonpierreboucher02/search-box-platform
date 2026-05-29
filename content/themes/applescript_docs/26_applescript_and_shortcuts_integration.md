# AppleScript
## AppleScript and Shortcuts Integration

### Overview
**Shortcuts** is the modern automation framework on macOS, introduced in macOS Monterey to succeed Automator as the primary system orchestration utility [1]. Shortcuts features a highly integrated, visual block-building interface that works seamlessly across iOS, iPadOS, and macOS [1]. To bridge the gap between modern cross-platform actions and legacy system automation, Shortcuts provides full support for executing AppleScript via the **Run AppleScript** action [1]. This integration allows developers to leverage existing AppleScript libraries, control legacy scriptable applications, and perform complex local macOS operations from within modern, cloud-connected Shortcuts workflows [1].

### Core Concepts and Terminology
*   **Shortcut**: An automation pipeline built within the Shortcuts application, consisting of sequential actions [1].
*   **Run AppleScript Action**: A native Shortcuts action that compiles and executes an AppleScript handler, passing data in and out of the Shortcuts environment [1].
*   **Shortcut Input**: The data stream received by the shortcut (such as text from the share sheet, selected files, or clipboard content) [1].
*   **System Events Process**: The background agent used by Shortcuts to execute scripts and manage system interactions [2].

### The Shortcuts AppleScript Action Structure
When you add the "Run AppleScript" action to a shortcut, it provides a standardized handler template [1].

```applescript
on run {input, parameters}
    -- "input" contains the data passed from the preceding Shortcuts action
    -- "parameters" contains any configuration dictionary variables
    
    set resultList to {}
    
    -- Process input data
    repeat with currentItem in input
        -- Shortcuts passes files as file references, and text as text
        set itemText to currentItem as text
        copy ("Processed: " & itemText) to end of resultList
    end repeat
    
    -- Return data back to Shortcuts
    return resultList
end run
```

### Data Type Translation between Shortcuts and AppleScript
Shortcuts and AppleScript handle data types differently. The table below outlines how data types are translated across the bridge [1]:

| Shortcuts Data Type | AppleScript Received Type | Conversion and Handling Technique |
| :--- | :--- | :--- |
| **Text** | `text` (string) [1] | Can be manipulated directly using native AppleScript string commands. |
| **File / Folder** | `file` reference [1] | Coerce to an alias using `currentItem as alias` to get HFS/POSIX paths. |
| **URL** | `text` (string) [1] | Pass to Safari or use `open location` to trigger default browser. |
| **Dictionary** | `record` [1] | Access keys directly using record syntax (e.g., `keyName of input`). |
| **Boolean** | `boolean` [1] | Evaluate directly in conditional blocks (`if input is true`). |

### Executing a Shortcut from AppleScript
The integration is bi-directional. Not only can you run AppleScript inside Shortcuts, but you can also trigger and pass data to Shortcuts from standalone AppleScript using the **Shortcuts Events** background application [1].

```applescript
on triggerExternalShortcut(shortcutName, inputData)
    tell application "Shortcuts Events"
        -- Verify the shortcut exists
        if exists shortcut shortcutName then
            -- Run the shortcut and pass input data
            set shortcutResult to run shortcut shortcutName with input inputData
            return shortcutResult
        else
            error "Shortcut '" & shortcutName & "' not found." number -2753
        end if
    end tell
end triggerExternalShortcut

-- Usage: Run a shortcut that shortens a URL
set shortURL to triggerExternalShortcut("Shorten URL", "https://www.apple.com/macbook-pro/")
```

### Common Mistakes
*   **Assuming POSIX Paths for Files**: Assuming Shortcuts passes files as POSIX path strings. Shortcuts passes files as complex file references [1]. You must explicitly coerce them to an alias (`currentItem as alias`) or a file specifier to resolve their paths.
*   **Blocking on Background Execution**: Running Shortcuts containing AppleScript from background daemons. Shortcuts require an active GUI user session; running them via SSH or background cron jobs as root will fail with connection or TCC authorization errors [3].
*   **Dictionary Key Mismatches**: Attempting to read keys from a Shortcuts dictionary input where the keys contain spaces or special characters. AppleScript records require keys to be valid, unquoted identifiers. Ensure dictionary keys mapped to AppleScript are alphanumeric and start with a letter.

### References
1. [Apple Support, "Run AppleScript in Shortcuts on Mac," Apple Support Portal, Jan. 2016.](https://support.apple.com/en-is/guide/shortcuts-mac/apd605051e0f/mac)
2. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests (System Events)," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
3. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works (Security)," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
