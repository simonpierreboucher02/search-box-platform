# AppleScript
## Mail Automation

### Overview
**Mail** is the default email client on macOS. Automating the Mail application with AppleScript allows enterprise administrators and power users to programmatically compose, send, parse, and organize emails [1] [2]. This integration is highly valuable for generating automated reports, processing incoming support tickets, and routing attachments [1]. However, because email contains highly sensitive personal and corporate data, Mail automation is strictly guarded by macOS security frameworks, requiring explicit user permission under TCC and sandboxing rules [3].

### Core Concepts and Terminology
*   **Message**: Represents an individual email message, containing properties like `subject`, `content`, `sender`, and `date received` [1].
*   **Mailbox**: A container or folder that stores messages (e.g., "Inbox", "Sent", or custom folders) [1].
*   **Account**: An email account configured within Mail (e.g., iCloud, IMAP, or Exchange) [1].
*   **Outgoing Message**: A message currently being composed that has not yet been sent [1].
*   **Attachment**: A file system object embedded within an email message [1].

### Core Mail Commands and Properties
Mail's scripting dictionary defines a robust object model for message creation and navigation [1].

The table below details core Mail classes and properties [1]:

| Class | Key Properties | Description | Example |
| :--- | :--- | :--- | :--- |
| `mailbox` | `name`, `messages`, `unread count` | Represents an email folder [1]. | `unread count of mailbox "Inbox"` |
| `message` | `subject`, `sender`, `content`, `read status` | Represents an individual email [1]. | `subject of message 1 of mailbox "Inbox"` |
| `outgoing message` | `subject`, `content`, `visible` | Represents an email being drafted [1]. | `set subject of outgoingMsg to "Report"` |
| `attachment` | `file path`, `name` | Represents a file attached to an email [1]. | `file path of attachment 1 of currentMsg` |

### Composing and Sending an Email
Programmatically creating and sending an email is a standard administrative workflow.

```applescript
on sendAutomatedEmail(recipientEmail, emailSubject, emailBody, attachmentPOSIXPath)
    tell application id "com.apple.mail"
        -- Create the draft message
        set newMail to make new outgoing message with properties { ¬
            subject:emailSubject, ¬
            content:emailBody & return & return, ¬
            visible:true ¬
        }
        
        tell newMail
            -- Add recipient
            make new to recipient with properties {address:recipientEmail}
            
            -- Optionally add attachment
            if attachmentPOSIXPath is not "" then
                set attachmentAlias to POSIX file attachmentPOSIXPath as alias
                make new attachment with properties {file name:attachmentAlias} at after the last paragraph
            end if
            
            -- Send the message
            send
        end tell
    end tell
end sendAutomatedEmail
```

### Parsing Incoming Emails (Rule Integration)
You can attach AppleScripts directly to **Mail Rules** to process incoming emails automatically as they arrive.

```applescript
-- Special handler invoked automatically by Mail Rules
using terms from application "Mail"
    on perform mail action with messages selectedMessages for rule theRule
        repeat with currentMsg in selectedMessages
            set msgSubject to subject of currentMsg
            set msgContent to content of currentMsg
            
            -- Log the incoming message
            log "Processing message: " & msgSubject
            
            -- Custom processing logic (e.g., trigger shell script or database entry)
            if msgSubject contains "ALERT" then
                -- Trigger system notification
                display notification "Alert received: " & msgSubject with title "Mail Rule"
            end if
        end repeat
    end perform mail action with messages
end using terms from
```

### Common Mistakes
*   **Attempting to Send Silently on Non-Configured Systems**: Executing a script that calls `send` on a machine where no email accounts are configured. This causes the script to hang or fail with a silent Apple Event error. Always wrap Mail operations in a `try` block to handle transport failures gracefully.
*   **Hardcoding Attachment Paths**: Passing a POSIX path string directly to the `attachment` class. Mail requires a proper AppleScript `alias` or file reference for attachments [1].
*   **Ignoring TCC Permission Prompts**: Attempting to run a background Mail rule script that sends emails without pre-authorizing the Mail application or the script runner under macOS TCC [3]. If blocked, the script fails silently with error `-1743` [3].

### References
1. [Apple Inc., "Mail Scripting Dictionary," Mail.app, macOS 15.0.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests (Mail)," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
3. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works (Security)," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
