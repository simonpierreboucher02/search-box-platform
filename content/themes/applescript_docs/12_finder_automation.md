# AppleScript
## Finder Automation

### Overview
The **Finder** is the default file manager and graphical user interface shell on macOS. Automating the Finder with AppleScript is one of the most common and powerful use cases for macOS automation, enabling developers to programmatically manage files, folders, windows, and system volumes [1] [2]. The Finder implements a rich, deeply nested scripting dictionary based on the Open Scripting Architecture (OSA) [1]. However, because Finder operations involve heavy disk I/O and communicate via Apple Events, writing efficient Finder scripts requires strict adherence to proper referencing forms and performance-optimized commands [1] [2].

### Core Concepts and Terminology
*   **Finder Items**: The base class for all file system objects in the Finder dictionary, including `files`, `folders`, `aliases`, and `disks` [1].
*   **Target**: The container object currently displayed in a Finder window [2].
*   **Selection**: A list of currently selected items in the active Finder window [2].
*   **POSIX Path**: A standard Unix style file path (using forward slashes) [3].
*   **HFS Path**: The legacy Mac OS style file path (using colons as separators, e.g., `"Macintosh HD:Users:Shared:"`) [3].

### Fundamental Finder Commands
The Finder dictionary defines specific commands for manipulating file system objects [1].

The table below highlights the most common Finder automation commands [1]:

| Command | Syntax | Description | Example |
| :--- | :--- | :--- | :--- |
| `select` | `select item` | Highlights an item in the active window [1]. | `tell application "Finder" to select file "data.txt"` |
| `open` | `open item` | Launches a file or opens a folder window [1]. | `tell application "Finder" to open folder "Documents"` |
| `reveal` | `reveal item` | Opens the parent folder and highlights the item [1]. | `tell application "Finder" to reveal file "log.txt"` |
| `move` | `move item to container` | Relocates an item to a target folder [1]. | `tell application "Finder" to move file "A" to folder "B"` |
| `duplicate` | `duplicate item` | Creates a copy of an item [1]. | `tell application "Finder" to duplicate file "A"` |
| `delete` | `delete item` | Moves an item to the Trash [1]. | `tell application "Finder" to delete file "temp.txt"` |

### Accessing the Active Selection and Target Window
A common administrative workflow is to perform actions on the files currently selected by the user in the Finder [2].

```applescript
tell application "Finder"
    -- Get the list of selected items
    set userSelection to selection
    
    if userSelection is {} then
        display dialog "No items selected." buttons {"OK"} default button "OK"
    else
        repeat with currentItem in userSelection
            -- Retrieve properties of the selected item
            set itemName to name of currentItem
            set itemSize to physical size of currentItem
            log "Selected: " & itemName & " (" & itemSize & " bytes)"
        end repeat
    end if
end tell
```

To target the active Finder window's folder context [2]:
```applescript
tell application "Finder"
    if (count of Finder windows) > 0 then
        set activeFolder to target of Finder window 1
        set folderPath to POSIX path of (activeFolder as alias)
        log "Active folder path: " & folderPath
    end if
end tell
```

### Common Mistakes
*   **Using Finder for Heavy Calculations**: Attempting to iterate through thousands of files using Finder's `every file of folder` command. The Finder is notoriously slow at processing large datasets because each query generates a separate Apple Event. For high-performance file operations, use `do shell script` with Unix commands like `find` or `rsync` instead [3].
*   **Path Format Mismatches**: Passing a POSIX Unix path directly to a Finder command without converting it to an HFS path or an AppleScript `alias` [3]. The Finder does not understand Unix paths natively.
    ```applescript
    -- WRONG: tell application "Finder" to delete file "/Users/Shared/temp.txt"
    -- RIGHT: tell application "Finder" to delete POSIX file "/Users/Shared/temp.txt"
    ```

### Advanced Techniques: Safe File Moving with Overwrite
By default, the Finder's `move` command will fail with an error if a file with the same name already exists in the target directory. To handle this gracefully, you must explicitly check for existence and delete or rename the conflicting file first.

```applescript
on moveFileWithOverwrite(sourceFilePOSIX, targetFolderPOSIX)
    set sourceAlias to POSIX file sourceFilePOSIX as alias
    set targetFolderAlias to POSIX file targetFolderPOSIX as alias
    
    tell application "Finder"
        set fileName to name of sourceAlias
        -- Check if file already exists in target
        if exists file fileName of targetFolderAlias then
            -- Delete the existing file first (or move to Trash)
            delete file fileName of targetFolderAlias
        end if
        -- Perform the move
        move sourceAlias to targetFolderAlias
    end tell
end moveFileWithOverwrite
```

### References
1. [Apple Inc., "AppleScript Language Guide: AppleScript Fundamentals (Finder Example)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests (Finder Windows)," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
3. [A. Briegel, "Launching Scripts #3: Shell scripts from AppleScript (POSIX Paths)," Scripting OS X, Apr. 2022.](https://scriptingosx.com/2022/04/launching-scripts-3-from-applescripts/)
