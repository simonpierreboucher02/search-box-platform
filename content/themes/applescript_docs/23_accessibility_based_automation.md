# AppleScript
## Accessibility-Based Automation

### Overview
**Accessibility-Based Automation** is an advanced subset of UI Scripting that leverages the macOS Accessibility API to inspect, navigate, and control application user interfaces [1] [2]. Unlike standard UI Scripting, which relies on static element indexes, accessibility-based automation uses semantic descriptions, roles, and attributes exposed by applications to assistive technologies [1]. This approach is highly robust and is used for automating complex, non-scriptable enterprise software, extracting hidden interface data, and building accessible workflow tools [1] [2].

### Core Concepts and Terminology
*   **Accessibility API**: A low-level macOS framework (part of CoreGraphics and AppKit) that exposes the structure of application interfaces to assistive devices [1].
*   **Role**: A standard identifier defining the function of a UI element (e.g., `AXButton`, `AXTextField`, `AXWindow`) [1].
*   **Subrole**: A more specific classification of an element's role (e.g., `AXCloseButton` under `AXButton`) [1].
*   **Attribute**: A key-value pair describing a property of an accessibility element (e.g., `AXTitle`, `AXValue`, `AXEnabled`) [1].
*   **Accessibility Inspector**: A developer tool included with Xcode used to inspect the accessibility hierarchy and attributes of any UI element on the screen [1].

### Querying Accessibility Attributes
To write robust accessibility scripts, you must query elements based on their roles and attributes rather than their positions [1].

The table below maps common accessibility roles to their AppleScript equivalents in System Events [1]:

| Accessibility Role (AXRole) | AppleScript Class | Common Attributes |
| :--- | :--- | :--- |
| `AXWindow` | `window` | `AXTitle`, `AXMain`, `AXCloseButton` |
| `AXButton` | `button` | `AXTitle`, `AXEnabled`, `AXDescription` |
| `AXTextField` | `text field` | `AXValue`, `AXPlaceholderValue` |
| `AXCheckBox` | `checkbox` | `AXValue` (0 for unchecked, 1 for checked) |
| `AXStaticText` | `static text` | `AXValue` (the displayed label text) |

### Inspecting and Querying UI Elements
You can query System Events to list all elements of a specific role within a window, helping you map out the interface structure [1].

```applescript
on inspectActiveWindowElements(processName)
    tell application "System Events"
        tell process processName
            set frontmost to true
            -- Query all UI elements in the front window
            set elementList to UI elements of window 1
            
            repeat with currentElement in elementList
                set elementRole to role of currentElement
                set elementDescription to accessibility description of currentElement
                log "Element: " & elementRole & " (Description: " & elementDescription & ")"
            end repeat
        end tell
    end tell
end inspectActiveWindowElements
```

### Advanced Interaction: Toggling a Checkbox
Using accessibility attributes, you can verify if a checkbox is enabled and toggle its state safely [1].

```applescript
on setCheckboxState(processName, windowTitle, checkboxName, targetState)
    tell application "System Events"
        tell process processName
            set frontmost to true
            tell window windowTitle
                set targetCheckbox to checkbox checkboxName
                
                -- Verify the element is enabled (AXEnabled)
                if enabled of targetCheckbox is true then
                    set currentState to value of targetCheckbox as integer
                    -- targetState: 0 for unchecked, 1 for checked
                    if currentState is not targetState then
                        click targetCheckbox
                        log "Checkbox state updated."
                    else
                        log "Checkbox is already in the target state."
                    end if
                else
                    error "Checkbox '" & checkboxName & "' is disabled."
                end if
            end tell
        end tell
    end tell
end setCheckboxState
```

### Common Mistakes
*   **Assuming Universal Role Mapping**: Assuming every application developer has properly implemented accessibility roles. Non-native frameworks (like Electron or Java Swing) often export flat or unmapped accessibility trees, making elements invisible to System Events. Always verify the hierarchy using Xcode's Accessibility Inspector first [1].
*   **Hardcoding Localized Titles**: Relying on the `AXTitle` attribute for buttons in multi-lingual environments. For example, a button titled "Cancel" in English will be "Annuler" in French. Use the `accessibility description` or static index fallbacks if localization is an issue.
*   **TCC Failures in Background Services**: Running accessibility-based scripts inside background daemons or launch agents. Accessibility interactions require a valid user session and explicit TCC approval; background daemons running as root cannot execute these actions [3].

### References
1. [Apple Inc., "Mac Automation Scripting Guide: Automating the User Interface," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/AutomatetheUserInterface.html)
2. [N. Henrie, "A Strategy for UI Scripting in AppleScript," n8henrie.com, Mar. 2013.](https://n8henrie.com/2013/03/a-strategy-for-ui-scripting-in-applescript/)
3. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests (PPPC Profiles)," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
