# AppleScript
## Script Editor and Development Workflow

### Overview
**Script Editor** (located in `/Applications/Utilities/`) is the native integrated development environment (IDE) provided by Apple for writing, compiling, debugging, and packaging AppleScript and JavaScript for Automation (JJA) scripts [1]. While seemingly basic, Script Editor is a powerful utility designed specifically around the Open Scripting Architecture (OSA) [1] [2]. It handles syntax coloring, interactive compilation, Apple Event logging, and provides direct access to application scripting dictionaries [1] [2]. This document outlines the professional development workflow within Script Editor, compiling mechanisms, and the various distribution formats for AppleScript binaries.

### Core Concepts and Terminology
*   **Compilation**: The process of translating human-readable AppleScript text into executable bytecode [2]. If the script contains syntax errors or references unrecognized application terminology, compilation fails [1].
*   **Scripting Dictionary (SDEF)**: An XML-based file embedded within scriptable applications that defines the suites, classes, commands, and properties exposed to AppleScript [2].
*   **Event Log**: A real-time debugging console in Script Editor that displays the precise Apple Events sent by the script and the corresponding replies returned by target applications [1] [3].
*   **Applet**: A standalone macOS application bundle (`.app`) created by packaging an AppleScript, allowing users to run the script by double-clicking it or dragging files onto it [1] [3].
*   **Droplet**: A specialized applet designed to process files and folders dragged and dropped onto its icon in the Finder [1] [3].

### Development Workflow and Dictionary Inspection
Before writing automation code for an application, a developer must inspect the application's **Scripting Dictionary** to understand its supported terminology [1] [2].

#### How to Open a Dictionary:
1.  In Script Editor, choose **File > Open Dictionary...** (or press `Cmd+Shift+O`).
2.  Select the target application (e.g., Finder, Safari, Mail) from the list and click **Choose**.
3.  The dictionary window opens, displaying the supported classes, commands, and properties organized by "Suites."

#### The Event Log History:
The Event Log is the single most important tool for debugging AppleScript. To open it, click the **three-line icon** at the bottom of the Script Editor window (or press `Cmd+3`). When you run a script, this pane displays [1] [3]:
*   **Events**: The raw Apple Events sent to target applications.
*   **Replies**: The values returned by those applications.
*   **Result**: The final value returned by the script.

### Distribution and Packaging Formats
AppleScript scripts can be saved in several distinct formats depending on the target audience and deployment method [1] [3].

The table below outlines the primary file formats and their characteristics [1] [3]:

| File Extension | Format Name | Description | Editable? | Deployment Use Case |
| :--- | :--- | :--- | :--- | :--- |
| `.applescript` | Text Script | Plain text representation of the script. | Yes | Version control (Git), sharing code snippets. |
| `.scpt` | Compiled Script | Binary bytecode compiled for the OSA engine [2]. | Yes | Running via Script Menu, loading as a library [4]. |
| `.scptd` | Script Bundle | A package folder containing the compiled script and custom resources [3]. | Yes | Complex scripts requiring local assets (icons, shell scripts) [3]. |
| `.app` | Application (Applet) | Standalone macOS application bundle containing the script [3]. | Yes (unless run-only) | End-user distribution, drag-and-drop automation [3]. |

### Creating a Droplet (Drag-and-Drop Automation)
A **Droplet** is created by implementing the special `on open` handler in your script and saving the file as an **Application** [1] [3].

```applescript
on open droppedItems
    -- "droppedItems" is a list of aliases representing the files/folders dropped
    repeat with currentItem in droppedItems
        set itemPath to POSIX path of currentItem
        display dialog "You dropped: " & itemPath
    end repeat
end open

on run
    -- Executed if the user double-clicks the app instead of dropping files
    display dialog "Please drag and drop files onto this application icon to process them."
end run
```

### Common Mistakes
*   **Not Using Version Control Friendly Formats**: Attempting to commit binary `.scpt` files directly to Git. Git cannot track line-by-line changes in binary files. Always save a copy as a plain text `.applescript` file for version control tracking.
*   **Compiling on Different OS Versions**: Compiling a script on a newer version of macOS that references application dictionary terminology not present on older macOS versions, then attempting to deploy that binary to the older systems. This causes runtime terminology resolution failures.
*   **Distributing Editable Applets in Enterprise**: Distributing standard `.app` scripts to end-users in an enterprise environment, allowing users to open and modify the code. For production deployment, always save the application as **Run-Only** (which strips the source code and distributes only the compiled bytecode).

### Advanced Techniques: Embedding Shell Scripts in Script Bundles
A script bundle (`.scptd`) or applet (`.app`) is a package folder [3]. You can embed helper shell scripts directly inside the bundle's `Contents/Resources/` directory and call them securely at runtime without hardcoding external paths [3].

```applescript
-- Get the path to a shell script embedded inside this AppleScript's bundle resources
set helperScriptPath to POSIX path of (path to resource "helper.sh")

-- Execute the embedded shell script securely
set shellResult to do shell script quoted form of helperScriptPath
```

### References
1. [Apple Inc., "AppleScript Language Guide: Introduction (Script Editor)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
3. [A. Briegel, "Launching Scripts #3: Shell scripts from AppleScript (Script Bundles)," Scripting OS X, Apr. 2022.](https://scriptingosx.com/2022/04/launching-scripts-3-from-applescripts/)
4. [Apple Inc., "AppleScript Language Guide: Libraries using Load Script," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_load_script.html)
