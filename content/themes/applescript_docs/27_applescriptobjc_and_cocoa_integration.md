# AppleScript
## AppleScriptObjC and Cocoa Integration

### Overview
**AppleScriptObjC** (ASOC) is a powerful bridge framework on macOS that enables direct, bidirectional communication between AppleScript and the Objective-C runtime [1] [2]. Introduced in OS X 10.6, AppleScriptObjC allows developers to call Cocoa methods, instantiate classes from frameworks like Foundation and AppKit, and build rich, native graphical user interfaces directly within AppleScript [1] [2]. This integration elevates AppleScript from a basic scripting language to a robust application development tool, capable of performing advanced system operations, handling complex data structures, and executing high-performance API calls [1] [2].

### Core Concepts and Terminology
*   **Objective-C Bridge**: The underlying runtime mechanism that translates AppleScript data types and command calls into Objective-C messages and vice-versa [1] [2].
*   **Foundation Framework**: The core Cocoa framework containing fundamental data structures (e.g., `NSString`, `NSArray`, `NSDictionary`, `NSDate`) [1].
*   **AppKit Framework**: The Cocoa framework containing user interface elements (e.g., `NSAlert`, `NSOpenPanel`, `NSWindow`) [1].
*   **Selector**: The Objective-C term for a method name, which is mapped to labeled parameters in AppleScriptObjC [1].
*   **Coercion**: The automatic or manual conversion of types across the bridge (e.g., converting an AppleScript `list` to a Cocoa `NSArray`) [1].

### Initializing AppleScriptObjC
To use AppleScriptObjC commands, you must explicitly import the required frameworks and load the bridge at the very top of your script [1] [2].

```applescript
use AppleScript version "2.4" -- Required for ASOC
use scripting additions
use framework "Foundation" -- Import Foundation classes
use framework "AppKit" -- Import AppKit UI classes
```

### Calling Cocoa Methods
Objective-C methods are called using a specialized colon-based syntax that maps to AppleScript's labeled parameters [1].

The table below contrasts standard Objective-C method calls with their AppleScriptObjC representations [1]:

| Objective-C Syntax | AppleScriptObjC Syntax | Description |
| :--- | :--- | :--- |
| `[NSString stringWithString:@"Hello"]` | `current application's NSString's stringWithString:"Hello"` | Instantiates a Cocoa string [1]. |
| `[array addObject:item]` | `targetArray's addObject:item` | Appends an item to a mutable array [1]. |
| `[date dateByAddingTimeInterval:60]` | `targetDate's dateByAddingTimeInterval:60` | Performs precise date math [1]. |
| `[alert runModal]` | `targetAlert's runModal()` | Displays a modal window [1]. |

### Practical Example: High-Performance Text Writing
Writing large files using native AppleScript can be slow. Leveraging Cocoa's `NSString` class across the bridge is significantly faster and more memory-efficient [1].

```applescript
use AppleScript version "2.4"
use scripting additions
use framework "Foundation"

on writeTextToFile(theText, targetPOSIXPath)
    -- Convert standard AppleScript string to Cocoa NSString
    set cocoaString to current application's NSString's stringWithString:theText
    
    -- Expand tilde paths and resolve absolute path
    set nsPath to current application's NSString's stringWithString:targetPOSIXPath
    set expandedPath to nsPath's stringByExpandingTildeInPath()
    
    -- Write to file using UTF-8 encoding
    set writeResult to cocoaString's writeToFile:expandedPath ¬
        atomically:true ¬
        encoding:(current application's NSUTF8StringEncoding) ¬
        |error|:(missing value) -- Pipe "error" because it is a reserved word
        
    return writeResult as boolean
end writeTextToFile

-- Usage
writeTextToFile("Hello from AppleScriptObjC!", "~/Desktop/asoc_output.txt")
```

### Practical Example: Displaying a Cocoa Alert
Using AppKit's `NSAlert` class allows you to create highly customized alerts that exceed the 3-button limit of standard standards additions [1].

```applescript
use AppleScript version "2.4"
use scripting additions
use framework "AppKit"

on displayCocoaAlert(titleStr, bodyStr, buttonList)
    -- NSAlert must run on the main thread
    if not (current application's NSThread's isMainThread()) then
        error "NSAlert must be executed on the main thread." number -2700
    end if
    
    set alert to current application's NSAlert's alloc()'s init()
    tell alert
        its setMessageText:titleStr
        its setInformativeText:bodyStr
        
        -- Add custom buttons
        repeat with btnName in buttonList
            its addButtonWithTitle:btnName
        end repeat
    end tell
    
    -- Display modal sheet and capture clicked button index
    set modalResult to alert's runModal()
    -- Objective-C returns button codes starting at 1000 (1000 for first button, 1001 for second, etc.)
    set clickedIndex to (modalResult as integer) - 1000 + 1
    return item clickedIndex of buttonList
end displayCocoaAlert
```

### Common Mistakes
*   **Threading Violations**: Attempting to execute AppKit UI elements (like `NSAlert` or `NSOpenPanel`) on background threads. AppKit commands *must* run on the main thread [1]. Running them on a background thread will crash the host application.
*   **Reserved Word Collisions**: Attempting to call Cocoa methods that share names with AppleScript reserved keywords (such as `error`, `character`, or `id`). To bypass this, wrap the method name in vertical pipes (e.g., `|error|`) [1].
*   **Forgetting `current application`**: Attempting to reference Cocoa classes (like `NSString` or `NSArray`) directly without prefixing them with `current application's` [1]. This causes compilation failures because the compiler cannot resolve the class name.

### References
1. [Apple Inc., "AppleScript: Application Development (AppleScriptObjC)," Apple Developer Archive, Jan. 2016.](https://www.macosxautomation.com/applescript/develop/index.html)
2. [Apple Inc., "Objective-C Bridge," JavaScript for Automation Release Notes, OS X v10.10.](https://developer.apple.com/library/archive/releasenotes/InterapplicationCommunication/RN-JavaScriptForAutomation/Articles/OSX10-10.html)
