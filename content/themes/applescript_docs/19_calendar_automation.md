# AppleScript
## Calendar Automation

### Overview
**Calendar** is the native calendar and scheduling application on macOS. Automating the Calendar application with AppleScript enables developers to programmatically create events, schedule meetings, query agendas, and set reminders [1] [2]. This integration is highly valuable for scheduling batch jobs, syncing local calendars with external databases, and setting up automated maintenance windows [1]. Because scheduling involves personal and time-sensitive data, Calendar automation requires strict compliance with macOS TCC permissions, and scripts must handle timezone conversions and date math robustly [3].

### Core Concepts and Terminology
*   **Calendar**: A collection or container that holds events (e.g., "Work", "Home", or custom calendars) [1].
*   **Event**: An individual entry in a calendar, containing properties like `summary`, `start date`, `end date`, `location`, and `description` [1].
*   **Alarms**: Reminders associated with an event, which can trigger system notifications, sounds, or open files [1].
*   **Date Math**: The manipulation of AppleScript `date` objects (e.g., adding seconds or days to a timestamp) [4].

### Core Calendar Commands and Properties
Calendar's scripting dictionary exposes a structured, hierarchical model for scheduling [1].

The table below details core Calendar classes and properties [1]:

| Class | Key Properties | Description | Example |
| :--- | :--- | :--- | :--- |
| `calendar` | `name`, `id`, `writable` | Represents a calendar container [1]. | `set targetCal to calendar "Work"` |
| `event` | `summary`, `start date`, `end date`, `location` | Represents an individual appointment [1]. | `set eventSummary to summary of event 1` |
| `display alarm` | `trigger interval` | Represents a popup notification reminder [1]. | `make new display alarm with properties {trigger interval:-15}` |

### Programmatically Creating an Event
Creating a new event requires generating valid AppleScript `date` objects for the start and end times [4].

```applescript
on createCalendarEvent(calendarName, eventTitle, eventLocation, startTimestamp, durationMinutes)
    tell application id "com.apple.iCal"
        -- Verify calendar exists
        if not (exists calendar calendarName) then
            error "Calendar '" & calendarName & "' does not exist." number -2753
        end if
        
        set targetCalendar to calendar calendarName
        
        -- Date math: start date is current date, end date is start date + duration
        set eventStart to startTimestamp
        set eventEnd to eventStart + (durationMinutes * minutes)
        
        -- Create the event
        tell targetCalendar
            set newEvent to make new event with properties { ¬
                summary:eventTitle, ¬
                location:eventLocation, ¬
                start date:eventStart, ¬
                end date:eventEnd ¬
            }
            
            -- Add a 15-minute display alarm reminder
            tell newEvent
                make new display alarm with properties {trigger interval:-15}
            end tell
        end tell
        
        log "Event created successfully."
    end tell
end createCalendarEvent

-- Usage Example: Create an event starting 1 hour from now
set startTime to (current date) + (1 * hours)
createCalendarEvent("Work", "Server Maintenance", "Server Room", startTime, 60)
```

### Querying the Agenda
You can query calendars to retrieve events within a specific time window, which is useful for generating daily summaries.

```applescript
on getDailyAgenda(calendarName)
    set todayStart to (current date)
    -- Set to midnight today
    set hours of todayStart to 0
    set minutes of todayStart to 0
    set seconds of todayStart to 0
    
    set todayEnd to todayStart + (24 * hours)
    set agendaList to {}
    
    tell application id "com.apple.iCal"
        set targetCal to calendar calendarName
        -- Fetch events starting within today's boundaries
        set todaysEvents to (every event of targetCal whose (start date ≥ todayStart and start date < todayEnd))
        
        repeat with currentEvent in todaysEvents
            set eventSummary to summary of currentEvent
            set startTime to start date of currentEvent
            copy (eventSummary & " at " & (startTime as text)) to end of agendaList
        end repeat
    end tell
    
    return agendaList
end getDailyAgenda
```

### Common Mistakes
*   **Timezone Mismatches**: Assuming AppleScript dates automatically handle timezone conversions. AppleScript dates are evaluated in the local system timezone [4]. If your script interacts with external systems using UTC, you must manually adjust the dates.
*   **Mismatched Date Formats**: Attempting to pass raw date strings (e.g., `"2026-05-29 10:00:00"`) directly to Calendar. Calendar requires native AppleScript `date` objects [4]. Always convert strings using `date "string"` before passing them.
*   **Ignoring Read-Only Calendars**: Attempting to create events in read-only subscription calendars (like holiday or weather calendars). This throws a runtime execution error. Always verify the `writable` property of the target calendar is `true` before writing [1].

### References
1. [Apple Inc., "Calendar Scripting Dictionary," Calendar.app, macOS 15.0.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests (Calendar)," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
3. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works (Security)," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
4. [Apple Inc., "AppleScript Language Guide: Class Reference (Date)," Apple Developer Archive, Jan. 2016.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/reference/ASLR_classes.html)
