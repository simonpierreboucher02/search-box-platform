# AppleScript
## Enterprise Automation and Production Workflows

### Overview
In enterprise macOS environments, AppleScript serves as a vital tool for system administrators and DevOps engineers, enabling the automation of administrative tasks, system management, batch processing, and cross-application workflows [1] [2]. While individual scripts are useful, enterprise-grade automation requires packaging scripts securely, deploying them via Mobile Device Management (MDM) systems, managing execution contexts (root vs. user space), and integrating with system-level scheduling frameworks like **Launch Daemons** and **Launch Agents** [1] [2]. This document details professional practices for deploying and managing AppleScript in production enterprise environments.

### Core Concepts and Terminology
*   **Launch Daemon**: A system-level background service managed by `launchd` that runs as the root user before any user logs in [2].
*   **Launch Agent**: A user-level background service managed by `launchd` that runs in the context of the currently logged-in user [2].
*   **Execution Context**: The security and environment space in which a process runs (specifically, root space vs. user GUI space) [1].
*   **MDM (Mobile Device Management)**: Enterprise management systems (like Jamf Pro or Kandji) used to deploy scripts and configuration profiles to macOS devices [1].
*   **PPPC Profile**: A Privacy Preferences Policy Control configuration profile used to pre-approve TCC permissions for enterprise scripts [1].

### Execution Contexts: Root vs. User Space
One of the most common failures in enterprise scripting is executing user-facing scripts in the wrong security context [1].

The table below contrasts the execution contexts of Launch Daemons and Launch Agents [1] [2]:

| Context Attribute | Launch Daemon (Root Context) | Launch Agent (User Context) |
| :--- | :--- | :--- |
| **Execution User** | `root` (highest system privileges) [2]. | Currently logged-in GUI user [2]. |
| **GUI Access** | None (cannot display windows or dialogs) [1]. | Full access to user GUI and applications [1]. |
| **TCC Permissions** | Bypasses many file system blocks but cannot send Apple Events to GUI apps [1]. | Subject to user TCC approvals and prompts [1]. |
| **Primary Use Case** | System maintenance, security updates, background backups [2]. | User notifications, application automation, syncing files [2]. |

#### Running as the Current Console User:
If a system-level script (running as root) needs to execute an AppleScript that interacts with a user application (like Finder or Safari), it must be run in the user's context using `launchctl` or `osascript` with the correct user ID [1].

```bash
# Bash command executed by root to run osascript in the current user's context
current_user=$(scutil <<< "show State:/Users/ConsoleUser" | awk '/Name :/ { print $3 }')
user_id=$(id -u "$current_user")

# Execute osascript inside the user's launchd bootstrap namespace
launchctl asuser "$user_id" sudo -u "$current_user" osascript -e 'tell application "Finder" to display dialog "Hello from IT!"'
```

### Scheduling Scripts with Launch Agents
To schedule an AppleScript to run periodically or watch a directory in the user context, deploy a custom **Launch Agent** plist file to `/Library/LaunchAgents/` [2].

```xml
<!-- Plist definition for /Library/LaunchAgents/com.company.runscript.plist -->
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.company.runscript</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/bin/osascript</string>
        <string>/Library/Application Support/Company/my_script.scpt</string>
    </array>
    <key>StartInterval</key>
    <integer>3600</integer> <!-- Run every hour (3600 seconds) -->
    <key>RunAtLoad</key>
    <true/>
</dict>
</plist>
```

### Deploying PPPC Profiles for AppleScript
To prevent users from seeing TCC authorization prompts when enterprise scripts send Apple Events, administrators must deploy a PPPC configuration profile via their MDM [1].

The profile must define [1]:
1.  **Source Identifier**: The bundle ID or path of the script runner (e.g., `com.apple.Terminal` or your signed applet bundle).
2.  **Source Code Requirement**: The designated requirement string verifying the source's code signature.
3.  **Target Identifier**: The bundle ID of the application being controlled (e.g., `com.apple.Finder`).
4.  **Allowed**: Set to `true` to pre-approve the interaction.

### Best Practices for Enterprise Deployment
1.  **Code Sign All Applets**: Always sign your compiled `.app` bundles with an Apple Developer ID certificate. Unsigned applets will trigger Gatekeeper warnings and fail on modern macOS [1].
2.  **Package Scripts in `/Library/Application Support/`**: Store your production scripts in a secure, read-only directory (like `/Library/Application Support/YourCompany/`) to prevent users from modifying the code.
3.  **Implement Comprehensive Logging**: Direct all script outputs and errors to a local log file (e.g., `/var/log/company_automation.log`) using standard shell redirection, making it easy to troubleshoot deployment failures.

### Common Mistakes
*   **Deploying Unsigned Applets**: Deploying raw `.app` bundles to managed devices without code signing, causing Gatekeeper to block execution.
*   **Assuming Active User Session**: Writing scripts that target user applications (like Safari) without verifying that a user is actually logged in. If run at the login window, the script will crash.
*   **Failing to Pre-Authorize Apple Events**: Running scripts that trigger inter-application events without deploying a corresponding PPPC profile, resulting in failed executions and error `-1743` [1].

### References
1. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
2. [A. Briegel, "Launching Scripts #3: Shell scripts from AppleScript," Scripting OS X, Apr. 2022.](https://scriptingosx.com/2022/04/launching-scripts-3-from-applescripts/)
