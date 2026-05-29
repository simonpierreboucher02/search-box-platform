# AppleScript
## Safari Automation

### Overview
**Safari** is the native web browser on macOS. Automating Safari with AppleScript enables developers to programmatically open URLs, manipulate tabs and windows, extract web content, and execute custom JavaScript directly within the context of a loaded webpage [1] [2]. This integration is highly valuable for web scraping, automated testing, and local workflow orchestration [1]. However, because Safari handles sensitive user data, modern macOS security frameworks enforce strict permissions on browser automation, requiring explicit user consent to execute JavaScript via AppleScript [1] [3].

### Core Concepts and Terminology
*   **Document**: Represents a webpage loaded within a tab [1].
*   **Tab**: An individual browsing tab contained within a window [1].
*   **Window**: A standard graphical window containing one or more tabs [1].
*   **Do JavaScript**: A powerful Safari-specific AppleScript command that executes a string of JavaScript code within a specified tab and returns the result [1].

### Fundamental Safari Commands
Safari's scripting dictionary exposes classes and properties for window and tab manipulation [1].

The table below details core Safari automation properties and commands [1]:

| Class / Command | Key Properties / Parameters | Description | Example |
| :--- | :--- | :--- | :--- |
| `window` | `current tab`, `tabs` | Manages browser windows [1]. | `tell window 1 to set current tab to tab 2` |
| `tab` | `URL`, `name`, `text` | Represents an individual tab [1]. | `set tabURL to URL of tab 1 of window 1` |
| `do JavaScript` | `in tab`, `in document` | Executes JavaScript within the webpage [1]. | `do JavaScript "document.title" in tab 1` |

### Opening URLs and Managing Tabs
Creating a new tab and loading a specific URL is a common automation task.

```applescript
on openURLInNewTab(targetURL)
    tell application id "com.apple.Safari"
        -- Ensure Safari is active
        activate
        
        if (count of windows) is 0 then
            -- Create a new window if none exist
            make new document with properties {URL:targetURL}
        else
            -- Create a new tab in the front window
            tell window 1
                set newTab to make new tab with properties {URL:targetURL}
                set current tab to newTab
            end tell
        end if
    end tell
end openURLInNewTab

-- Usage
openURLInNewTab("https://www.apple.com")
```

### Executing JavaScript for Web Scraping
The `do JavaScript` command allows you to query the Document Object Model (DOM) of the active page to extract data dynamically [1].

```applescript
on getActivePageTitle()
    tell application id "com.apple.Safari"
        if (count of windows) > 0 then
            set activeTab to current tab of window 1
            -- Execute JavaScript to fetch the document title
            set pageTitle to do JavaScript "document.title" in activeTab
            return pageTitle
        else
            return "No windows open"
        end if
    end tell
end getActivePageTitle
```

### Common Mistakes
*   **Assuming Page is Loaded**: Executing JavaScript immediately after setting a tab's URL. Webpages take time to load over the network. Attempting to access the DOM before the page has loaded will result in empty returns or execution errors. Always implement a loading delay or loop.
    ```applescript
    -- Safe loading loop
    tell application id "com.apple.Safari"
        set URL of tab 1 of window 1 to "https://www.apple.com"
        -- Loop until the document stops loading
        repeat while document 1 of window 1 is loading
            delay 0.5
        end repeat
    end tell
    ```
*   **Forgetting JavaScript Security Setting**: Attempting to run `do JavaScript` without enabling the setting in Safari. By default, JavaScript execution via AppleScript is disabled for security [3].
    *   *To Enable*: Open Safari, go to **Settings > Advanced**, check **Show features for web developers**, then in the **Developer** menu in the menu bar, check **Allow JavaScript from Apple Events** [3]. Failure to do so throws error `-10004` [3].

### Advanced Techniques: Extracting Table Data
You can execute complex, multi-line JavaScript blocks to extract structured data (such as table rows) and return them as an AppleScript list.

```applescript
on extractTableData()
    set jsCode to "
        var rows = document.querySelectorAll('table tr');
        var data = [];
        for (var i = 0; i < rows.length; i++) {
            var cols = rows[i].querySelectorAll('td, th');
            var rowData = [];
            for (var j = 0; cols && j < cols.length; j++) {
                rowData.push(cols[j].innerText.trim());
            }
            data.push(rowData.join('|'));
        }
        data.join('\\n');
    "
    tell application id "com.apple.Safari"
        set rawData to do JavaScript jsCode in current tab of window 1
    end tell
    return rawData
end extractTableData
```

### References
1. [Apple Inc., "Safari Scripting Dictionary," Safari.app, macOS 15.0.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests (Safari)," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
3. [Apple Inc., "Mac Automation Scripting Guide: Automating the User Interface (Safari Settings)," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/AutomatetheUserInterface.html)
