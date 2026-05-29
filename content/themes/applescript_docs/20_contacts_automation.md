# AppleScript
## Contacts Automation

### Overview
**Contacts** is the native address book and contact management application on macOS. Automating Contacts with AppleScript enables developers to programmatically create, query, update, and organize contact cards and groups [1] [2]. This integration is highly valuable for importing employee directories, syncing local address books with corporate CRM databases, and automating bulk updates (such as updating area codes or email domains) [1]. Because contact cards contain highly sensitive personal identifiable information (PII), Contacts automation is strictly guarded by macOS TCC security, requiring explicit user permission [3].

### Core Concepts and Terminology
*   **Person**: Represents an individual contact card, containing properties like `first name`, `last name`, `organization`, and `job title` [1].
*   **Group**: A collection or category used to organize contacts (e.g., "Sales Team" or "Friends") [1].
*   **Contact Information Classes**: Specialized child classes that store multi-value contact fields, such as `emails`, `phones`, `addresses`, and `urls` [1].
*   **Label**: A tag associated with a contact field to define its context (e.g., "Home", "Work", or "Mobile") [1].

### Core Contacts Commands and Properties
Contacts' scripting dictionary defines a deeply nested object model for managing contact cards [1].

The table below details core Contacts classes and properties [1]:

| Class | Key Properties | Description | Example |
| :--- | :--- | :--- | :--- |
| `person` | `first name`, `last name`, `organization`, `note` | Represents an individual contact card [1]. | `first name of person 1` |
| `group` | `name`, `people` | Represents a collection of contact cards [1]. | `people of group "Marketing"` |
| `email` | `value`, `label` | Represents an email address associated with a person [1]. | `value of email 1 of targetPerson` |
| `phone` | `value`, `label` | Represents a phone number associated with a person [1]. | `value of phone 1 of targetPerson` |

### Programmatically Creating a Contact Card
Creating a new contact card requires instantiating a `person` object and appending child elements like `emails` and `phones` [1].

```applescript
on createNewContact(firstNameStr, lastNameString, companyName, emailAddress, phoneNumber)
    tell application id "com.apple.AddressBook"
        -- Create the base person card
        set newPerson to make new person with properties { ¬
            first name:firstNameStr, ¬
            last name:lastNameString, ¬
            organization:companyName ¬
        }
        
        tell newPerson
            -- Add email address with "Work" label
            make new email with properties { ¬
                label:"Work", ¬
                value:emailAddress ¬
            }
            
            -- Add phone number with "Work" label
            make new phone with properties { ¬
                label:"Work", ¬
                value:phoneNumber ¬
            }
        end tell
        
        -- Crucial: Save changes to write back to the database
        save
        log "Contact card created successfully."
    end tell
end createNewContact

-- Usage
createNewContact("John", "Doe", "Acme Corp", "john.doe@acme.com", "555-1234")
```

### Querying Contacts
You can query contacts to find specific cards matching search criteria, which is useful for generating mailing lists.

```applescript
on findContactsByCompany(companyName)
    set matchedContacts to {}
    tell application id "com.apple.AddressBook"
        -- Query using "whose" clause for fast lookup
        set matchingPeople to (every person whose organization is companyName)
        
        repeat with currentPerson in matchingPeople
            set fullName to (first name of currentPerson) & " " & (last name of currentPerson)
            copy fullName to end of matchedContacts
        end repeat
    end tell
    return matchedContacts
end findContactsByCompany
```

### Common Mistakes
*   **Forgetting to Save**: Creating or modifying contacts without executing the `save` command [1]. Changes made in AppleScript reside in a temporary memory buffer; if you do not call `save`, the modifications are discarded when the script terminates [1].
*   **Duplicate Card Creation**: Creating contact cards without checking if a card with the same name or email already exists. This leads to duplicate cards in the user's address book. Always perform a query first to verify existence.
*   **Ignoring Multi-Value Field References**: Attempting to set email or phone properties directly on the `person` class. Emails and phones are separate child classes; you must use the `make new` command to append them [1].

### References
1. [Apple Inc., "Contacts Scripting Dictionary," Contacts.app, macOS 15.0.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests (Contacts)," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
3. [Apple Inc., "Mac Automation Scripting Guide: How Mac Scripting Works (Security)," Apple Developer Archive, Jun. 2016.](https://developer.apple.com/library/archive/documentation/LanguagesUtilities/Conceptual/MacAutomationScriptingGuide/HowMacScriptingWorks.html)
