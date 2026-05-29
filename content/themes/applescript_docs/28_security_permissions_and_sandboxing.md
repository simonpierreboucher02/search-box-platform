# AppleScript
## Security, Permissions, and Sandboxing

### Overview
Modern macOS security architectures enforce strict boundaries to protect user data, privacy, and system integrity [1] [2]. Because AppleScript's primary strength is interprocess communication (IPC) via Apple Events, it is a primary focus of macOS security controls [1] [2]. Since macOS Mojave, all inter-application events require explicit user authorization under the **Transparency, Consent, and Control (TCC)** framework [1]. Additionally, modern applications are restricted by **App Sandboxing**, which limits their ability to access the file system or control other processes [1] [2]. This document details the security frameworks governing AppleScript, TCC permission management, sandboxing constraints, and administrative deployment strategies.

### Core Concepts and Terminology
*   **TCC (Transparency, Consent, and Control)**: A macOS security subsystem that restricts application access to sensitive user data (contacts, calendar, photos) and hardware (camera, microphone), as well as inter-application scripting [1] [2].
*   **App Sandboxing**: A security standard that confines applications to a restricted container, preventing them from accessing system resources or sending Apple Events unless granted explicit entitlements [1] [2].
*   **PPPC (Privacy Preferences Policy Control)**: An enterprise configuration profile format used by Mobile Device Management (MDM) systems to pre-approve TCC permissions [1].
*   **Entitlements**: Specific permission keys embedded within a signed application's code signature that declare its required access capabilities (e.g., `com.apple.security.temporary-exception.apple-events`) [1].

### The TCC Permission Model
When a script or application attempts to send an Apple Event to another application for the first time, macOS intercepts the event and displays a permission prompt [1].

The table below details key TCC permission categories relevant to AppleScript [1] [2]:

| Permission Category | TCC Key | Description | Impact on AppleScript |
| :--- | :--- | :--- | :--- |
| **Automation** | `AppleEvents` | Controls inter-application scripting [1]. | Denying this returns error `-1743` (Not authorized) [1]. |
| **Accessibility** | `Accessibility` | Controls UI scripting and simulation [3]. | Required for System Events click/keystroke simulation [3]. |
| **Full Disk Access** | `SystemPolicyAllFiles` | Bypasses standard file access blocks [2]. | Required for scripts managing system files or backups. |
| **Files and Folders** | `SystemPolicyDocumentsFolder` etc. | Restricts access to Desktop, Documents, etc. [2]. | Required for scripts reading/writing in user directories. |

### Handling TCC Denials in Code
If a user denies a TCC prompt, subsequent events to that target will fail instantly without prompting the user again [1]. Your code must catch error `-1743` to fail gracefully [1].

```applescript
on getSafariURL()
    try
        tell application id "com.apple.Safari"
            set currentURL to URL of document 1
        end tell
        return currentURL
    on error errorMessage number -1743
        -- Handle TCC denial gracefully
        log "Security Error: " & errorMessage
        return "ERROR: Access to Safari is not authorized in System Settings."
    end try
end getSafariURL
```

### Resetting TCC Permissions via Terminal
During development and testing, you frequently need to reset TCC permissions to verify that authorization prompts appear correctly [1]. This is performed using the `tccutil` command-line utility [1].

```bash
# Reset all Automation permissions for the Terminal application
tccutil reset AppleEvents com.apple.Terminal

# Reset all Accessibility permissions system-wide
tccutil reset Accessibility

# Reset all TCC permissions for a specific custom applet bundle
tccutil reset All com.mycompany.myapplet
```

### Code Signing and Sandboxing Requirements
Standalone AppleScript applets (`.app` bundles) must be signed with a valid Apple Developer ID certificate to be deployed in enterprise environments [1]. 

#### Code Signing Command:
```bash
# Sign an applet bundle using a Developer ID Application certificate
codesign --force --deep --sign "Developer ID Application: My Company (TEAMID)" /path/to/MyApplet.app
```

#### Sandboxed Applets:
If an applet is sandboxed, it cannot send Apple Events to other applications unless it includes the Apple Event temporary exception entitlement in its code signature [1].
```xml
<!-- Entitlements.plist exception example -->
<key>com.apple.security.temporary-exception.apple-events</key>
<array>
    <string>com.apple.Finder</string>
    <string>com.apple.Safari</string>
</array>
```

### Common Mistakes
*   **Running Scripts as Root**: Attempting to run interactive AppleScripts from system-level launch daemons or installation scripts running as root [1]. Root processes do not have a graphical session and cannot display TCC prompts, causing the script to hang or fail instantly [1]. Always execute user-facing scripts in the user's GUI context [1].
*   **Swallowing Security Errors**: Failing to catch error `-1743`. This leads to cryptic crashes or non-responsive interfaces, leaving users unaware that they need to enable permissions in System Settings.
*   **Unsigned Applets in Enterprise**: Deploying unsigned `.app` bundles to managed Macs. Gatekeeper will block the execution of unsigned applets, forcing users to manually override security warnings in System Settings.

### References
1. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
2. [A. Briegel, "Explainer: Permissions, privacy and TCC," Eclectic Light, Nov. 2025.](https://eclecticlight.co/2025/11/08/explainer-permissions-privacy-and-tcc/)
3. [Apple Inc., "Mac Automation Scripting Guide: Automating the User Interface (Accessibility Permissions)," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/AutomatetheUserInterface.html)
