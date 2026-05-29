# Swift
## 22. File System and Persistence

### Introduction / Fundamentals
La gestion du système de fichiers et la persistance des données sont des piliers fondamentaux du développement d'applications modernes. En Swift, ces opérations s'inscrivent dans la philosophie globale du langage : sécurité, rapidité et expressivité. Historiquement, les développeurs s'appuyaient fortement sur les API C ou Objective-C, mais avec l'évolution de Swift (de Swift 1 à Swift 6), des interfaces plus idiomatiques, robustes et sûres ont émergé. Le modèle de compilation de Swift, reposant sur LLVM et le Swift Intermediate Language (SIL), garantit que les opérations d'entrée/sortie (I/O) sont optimisées, minimisant ainsi l'impact sur les performances globales de l'application.

### Environnement
L'écosystème Swift offre une intégration transparente pour la gestion des fichiers à travers diverses plateformes (macOS, iOS, Linux, Windows, WASM). Les outils tels que Xcode, la Swift Toolchain, le REPL et LLDB facilitent le développement et le débogage des opérations de persistance. L'utilisation de SDK statiques permet également de garantir que les dépendances liées au système de fichiers sont correctement gérées et isolées.

### Persistance / Fichiers / Réseau / JSON

#### FileManager
La classe `FileManager` est l'interface principale pour interagir avec le système de fichiers. Elle permet de localiser, créer, copier, déplacer et supprimer des fichiers et des répertoires. En Swift, l'utilisation de `URL` est privilégiée par rapport à `String` pour représenter les chemins de fichiers, car elle offre une représentation interne plus efficace et sécurisée.

| Répertoire | Description | Sauvegarde iCloud |
| :--- | :--- | :--- |
| `Documents` | Pour les données générées par l'utilisateur. | Oui |
| `Application Support` | Pour les fichiers de configuration et les données internes de l'application. | Oui |
| `Caches` | Pour les données temporaires qui peuvent être recréées. | Non |
| `Temporary` | Pour les fichiers à très courte durée de vie. | Non |

```swift
import Foundation

func saveTextToFile(text: String, filename: String) throws {
    let fileManager = FileManager.default
    let urls = fileManager.urls(for: .documentDirectory, in: .userDomainMask)
    
    guard let documentDirectory = urls.first else {
        throw NSError(domain: "FileSystemError", code: 1, userInfo: [NSLocalizedDescriptionKey: "Document directory not found"])
    }
    
    let fileURL = documentDirectory.appendingPathComponent(filename)
    
    do {
        try text.write(to: fileURL, atomically: true, encoding: .utf8)
        print("File saved successfully at \(fileURL.path)")
    } catch {
        print("Error saving file: \(error.localizedDescription)")
        throw error
    }
}
```

#### UserDefaults
`UserDefaults` fournit une interface simple pour stocker de petites quantités de données (comme les préférences de l'utilisateur) qui persistent entre les lancements de l'application. Il est important de ne pas utiliser `UserDefaults` pour stocker des données sensibles ou de grandes quantités de données.

```swift
import Foundation

func saveUserPreference(key: String, value: Bool) {
    let defaults = UserDefaults.standard
    defaults.set(value, forKey: key)
}

func getUserPreference(key: String) -> Bool {
    let defaults = UserDefaults.standard
    return defaults.bool(forKey: key)
}
```

#### Codable et JSON
Le protocole `Codable` (qui combine `Encodable` et `Decodable`) simplifie grandement la sérialisation et la désérialisation des données, notamment au format JSON. Cela est particulièrement utile pour la persistance locale ou la communication réseau.

```swift
import Foundation

struct UserProfile: Codable {
    let username: String
    let age: Int
    let isActive: Bool
}

func saveUserProfile(profile: UserProfile, filename: String) throws {
    let encoder = JSONEncoder()
    encoder.outputFormatting = .prettyPrinted
    
    let data = try encoder.encode(profile)
    
    let fileManager = FileManager.default
    let urls = fileManager.urls(for: .documentDirectory, in: .userDomainMask)
    
    guard let documentDirectory = urls.first else {
        throw NSError(domain: "FileSystemError", code: 1, userInfo: [NSLocalizedDescriptionKey: "Document directory not found"])
    }
    
    let fileURL = documentDirectory.appendingPathComponent(filename)
    try data.write(to: fileURL, options: .atomic)
}
```

### Gestion des erreurs
La gestion des erreurs en Swift, via `throws`, `do-catch`, et le type `Result`, est cruciale lors des opérations de système de fichiers, car ces opérations sont intrinsèquement sujettes à l'échec (fichier introuvable, permissions insuffisantes, espace disque plein). Swift 6 introduit les "typed throws", permettant de spécifier le type exact d'erreur qu'une fonction peut lancer, améliorant ainsi la sécurité et la clarté du code.

### Concurrence (Async/Await)
Les opérations de système de fichiers peuvent être bloquantes. L'utilisation du modèle de concurrence structurée de Swift (async/await, Tasks, Actors) permet d'effectuer ces opérations en arrière-plan sans bloquer le thread principal, garantissant ainsi une interface utilisateur réactive.

```swift
import Foundation

func loadDataAsync(from url: URL) async throws -> Data {
    let (data, _) = try await URLSession.shared.data(from: url)
    return data
}
```

### References
- [1] [Apple Developer Documentation: FileManager](https://developer.apple.com/documentation/Foundation/FileManager)
- [2] [Apple Developer Documentation: UserDefaults](https://developer.apple.com/documentation/foundation/userdefaults)
- [3] [Apple Developer Documentation: Using the file system effectively](https://developer.apple.com/documentation/foundation/using-the-file-system-effectively)
