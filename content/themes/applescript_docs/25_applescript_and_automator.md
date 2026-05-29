# AppleScript
## AppleScript and Automator

### Overview
**Automator** is a visual workflow application included with macOS that allows users to build automated pipelines by chaining together ready-made, configurable blocks called "Actions" [1] [2]. While Automator is designed to be codeless, its capabilities can be significantly extended by integrating custom AppleScript code via the **Run AppleScript** action [1] [2]. This integration allows developers to inject complex, branching logic, custom user interfaces, and multi-application coordination into an otherwise linear Automator workflow [1] [2].

### Core Concepts and Terminology
*   **Workflow**: A linear sequence of Automator actions that processes data from top to bottom [1] [2].
*   **Action**: An individual, reusable block in a workflow that performs a specific task (e.g., "Get Specified Finder Items" or "Rename PDF Documents") [1] [2].
*   **Run AppleScript**: A specialized Automator action that compiles and executes an AppleScript handler within the workflow stream [1] [2].
*   **Input**: The data passed into the "Run AppleScript" action from the preceding action in the workflow [1].
*   **Output**: The data returned by the "Run AppleScript" action, which is passed down to the subsequent action in the workflow [1].

### The "Run AppleScript" Action Structure
When you insert a "Run AppleScript" action into a workflow, Automator provides a default template with a specific handler structure [1].

```applescript
on run {input, parameters}
    -- "input" is a list containing the data passed from the previous action
    -- "parameters" contains any configuration parameters defined in the action UI
    
    set outputList to {}
    
    repeat with currentItem in input
        -- Process each item (e.g., files, text strings)
        set itemPath to POSIX path of currentItem
        log "Automator Input: " & itemPath
        copy currentItem to end of outputList
    end repeat
    
    -- Return the list to pass it to the next action
    return outputList
end run
```

### Data Flow and Type Handling
Understanding the data types flowing through the workflow is critical. Automator passes data as lists of specific object types [1].

The table below outlines common Automator input types and how to handle them in AppleScript [1]:

| Preceding Action Type | Input Data Type | AppleScript Handling Technique |
| :--- | :--- | :--- |
| **Finder Operations** | List of file system aliases [1]. | Iterate with `repeat with fileRef in input` and coerce to POSIX paths [1]. |
| **Text Operations** | List of text strings [1]. | Access strings directly or join them using `text item delimiters`. |
| **Web Operations** | List of URL strings [1]. | Target Safari or use `curl` via `do shell script` to fetch content. |
| **No Preceding Action** | Empty list `{}` | Check if input is empty and prompt user or generate default data. |

### Building a Practical Workflow: Batch PDF Renaming
In this example, the AppleScript action receives a list of PDF files from a preceding Finder action, extracts their creation date, and renames the files.

```applescript
on run {input, parameters}
    set renamedFiles to {}
    
    tell application "Finder"
        repeat with currentFile in input
            -- Ensure we are working with a file alias
            set fileAlias to currentFile as alias
            set creationDate to creation date of fileAlias
            
            -- Format date as YYYY-MM-DD
            set yearStr to year of creationDate as text
            set monthNum to (month of creationDate as integer) as text
            if length of monthNum is 1 then set monthNum to "0" & monthNum
            set dayStr to day of creationDate as text
            if length of dayStr is 1 then set dayStr to "0" & dayStr
            
            set datePrefix to yearStr & "-" & monthNum & "-" & dayStr
            set oldName to name of fileAlias
            
            -- Rename the file
            set name of fileAlias to datePrefix & "_" & oldName
            copy fileAlias to end of renamedFiles
        end repeat
    end tell
    
    return renamedFiles
end run
```

### Common Mistakes
*   **Assuming Flat Inputs**: Treating the `input` variable as a single item instead of a list. Even if the preceding action only outputs a single file or string, Automator always wraps it in a list [1]. Failing to iterate or access `item 1 of input` will cause compilation or runtime errors.
*   **Blocking UI inside Services**: Creating an Automator "Quick Action" (Service) that displays modal dialogs using `display dialog` without bringing the script to the front. This can cause the dialog to get lost behind active windows, making the system appear non-responsive.
*   **Mismatched Output Types**: Returning a data type that the subsequent action in the workflow does not understand. For example, if the next action expects Finder files, returning a list of raw POSIX path strings will cause the workflow to crash.

### References
1. [Apple Support, "Add AppleScript scripts to a workflow in Automator on Mac," Apple Support Portal, Jan. 2016.](https://support.apple.com/en-is/guide/automator/add-applescript-scripts-to-a-workflow-aut4bb6b2b4f/2.10/mac/15.0)
2. [A. Briegel, "Launching Scripts #3: Shell scripts from AppleScript (Automator)," Scripting OS X, Apr. 2022.](https://scriptingosx.com/2022/04/launching-scripts-3-from-applescripts/)
