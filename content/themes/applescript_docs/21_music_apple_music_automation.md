# AppleScript
## Music (Apple Music) Automation

### Overview
The **Music** application (formerly iTunes) on macOS features a robust scripting dictionary, allowing developers to programmatically control media playback, query track metadata, manage playlists, and organize local music libraries [1] [2]. This capability is widely used for building custom menu bar controllers, generating playback statistics, and automating library organization [1]. Because media playback is highly interactive, Music automation requires managing playback states, volume controls, and track properties efficiently while ensuring scripts do not block the user interface [1] [2].

### Core Concepts and Terminology
*   **Track**: Represents an individual audio file or stream in the library, containing metadata like `name`, `artist`, `album`, and `rating` [1].
*   **Playlist**: A collection of tracks organized under a specific name (e.g., "Favorites" or custom user playlists) [1].
*   **Source**: Represents a library source, such as the local library, shared libraries, or external devices [1].
*   **Playback State**: The current state of the media player (e.g., `playing`, `paused`, `stopped`, `fast forwarding`, or `rewinding`) [1].

### Core Music Commands and Properties
Music's scripting dictionary exposes properties for managing playback and track metadata [1].

The table below details core Music classes and commands [1]:

| Class / Command | Key Properties / Parameters | Description | Example |
| :--- | :--- | :--- | :--- |
| `track` | `name`, `artist`, `album`, `duration` | Represents an audio file [1]. | `artist of current track` |
| `playlist` | `name`, `tracks` | Represents a collection of tracks [1]. | `tracks of playlist "Favorites"` |
| `play` | `item` | Starts media playback [1]. | `play playlist "Favorites"` |
| `pause` | N/A | Pauses active playback [1]. | `tell application "Music" to pause` |
| `next track` | N/A | Skips to the next track [1]. | `tell application "Music" to next track` |

### Querying the Currently Playing Track
Retrieving metadata for the currently playing track is a common automation task.

```applescript
on getCurrentTrackInfo()
    tell application id "com.apple.Music"
        if player state is playing then
            set currentTrack to current track
            set trackName to name of currentTrack
            set trackArtist to artist of currentTrack
            set trackAlbum to album of currentTrack
            return "Now Playing: " & trackName & " by " & trackArtist & " (Album: " & trackAlbum & ")"
        else
            return "Music is paused or stopped."
        end if
    end tell
end getCurrentTrackInfo
```

### Managing Playlists and Adding Tracks
You can programmatically create playlists and populate them with tracks from your library [1].

```applescript
on createCustomPlaylist(playlistName, artistSearchTerm)
    tell application id "com.apple.Music"
        -- Create a new playlist if it doesn't exist
        if not (exists user playlist playlistName) then
            make new user playlist with properties {name:playlistName}
        end if
        
        set targetPlaylist to user playlist playlistName
        
        -- Find tracks matching the search term
        set matchingTracks to (every track of library playlist 1 whose artist contains artistSearchTerm)
        
        repeat with currentTrack in matchingTracks
            -- Duplicate track reference into the target playlist
            duplicate currentTrack to targetPlaylist
        end repeat
        
        log "Playlist '" & playlistName & "' populated with " & (count of matchingTracks) & " tracks."
    end tell
end createCustomPlaylist
```

### Common Mistakes
*   **Querying `current track` when Stopped**: Attempting to query properties of `current track` when the Music player state is `stopped`. This throws a runtime execution error because no track is active. Always verify `player state` is not `stopped` before querying track metadata [1].
*   **Using Finder for Media Files**: Attempting to organize media files in the Music library folder using the Finder. This breaks the Music database. Always use the Music application's native commands (like `add` or `delete`) to manage library files [1].
*   **Blocking on Stream Buffering**: Assuming internet streams load instantly. When playing a stream, playback commands may block while the buffer loads. Always implement error trapping or handle buffering states gracefully.

### References
1. [Apple Inc., "Music Scripting Dictionary," Music.app, macOS 15.0.](https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html)
2. [A. Briegel, "Avoiding AppleScript Security and Privacy Requests (Music)," Scripting OS X, Sep. 2020.](https://scriptingosx.com/2020/09/avoiding-applescript-security-and-privacy-requests/)
