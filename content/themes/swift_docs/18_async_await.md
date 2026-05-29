# Swift
## 18. Async/Await

### Introduction à la Concurrence Asynchrone avec Async/Await

L'avènement de `async/await` en Swift 5.5 a marqué une évolution majeure dans la gestion de la **concurrence** et de l'**asynchronisme**, offrant une approche plus sûre, plus lisible et plus performante que les méthodes traditionnelles basées sur les callbacks ou les `Grand Central Dispatch (GCD)` [1]. Cette nouvelle syntaxe, inspirée par des langages comme C# et JavaScript, permet aux développeurs d'écrire du code asynchrone qui ressemble et se comporte comme du code synchrone, réduisant ainsi la complexité et les risques d'erreurs, notamment les *callback hells* et les *race conditions*.

Historiquement, la gestion des opérations asynchrones en Swift impliquait souvent des closures imbriquées, rendant le code difficile à lire, à maintenir et à déboguer. Le modèle `async/await` de Swift, intégré au **modèle de concurrence structurée** (Structured Concurrency) [2], vise à résoudre ces problèmes en fournissant des outils de haut niveau pour organiser le travail concurrent. Il permet de suspendre l'exécution d'une fonction (`async`) et de reprendre son exécution une fois qu'une opération asynchrone est terminée (`await`), le tout sans bloquer le thread appelant.

### Principes Fondamentaux de Async/Await

Le système `async/await` repose sur deux mots-clés principaux :

*   **`async`** : Ce mot-clé est utilisé pour marquer une fonction ou une méthode comme étant asynchrone. Une fonction `async` peut suspendre son exécution et la reprendre ultérieurement. Elle peut contenir des appels à d'autres fonctions `async` et utiliser le mot-clé `await`.
*   **`await`** : Ce mot-clé est utilisé pour appeler une fonction `async` et attendre son résultat. Lorsque `await` est rencontré, l'exécution de la fonction appelante est suspendue jusqu'à ce que la fonction `async` appelée ait terminé son travail et renvoyé une valeur. Pendant cette suspension, le thread sous-jacent est libéré pour effectuer d'autres tâches, évitant ainsi le blocage.

Ce mécanisme est fondamental pour la réactivité des applications, en particulier celles qui effectuent des opérations réseau, des accès à la base de données ou des traitements de données lourds. Plutôt que de bloquer l'interface utilisateur, `async/await` permet de décharger ces tâches sur d'autres threads ou de les exécuter de manière concurrente, garantissant une expérience utilisateur fluide.

#### Fonctions Asynchrones

Une fonction asynchrone est déclarée en ajoutant `async` après ses paramètres et avant son type de retour. Si la fonction peut également lever des erreurs, `async` précède `throws`.

```swift
func fetchData(from url: URL) async throws -> Data {
    let (data, response) = try await URLSession.shared.data(from: url)
    guard let httpResponse = response as? HTTPURLResponse, httpResponse.statusCode == 200 else {
        throw NetworkError.invalidServerResponse
    }
    return data
}

enum NetworkError: Error {
    case invalidServerResponse
    case decodingFailed
}
```

Dans cet exemple, `fetchData` est une fonction asynchrone qui peut lever des erreurs. Elle utilise `await` pour appeler la méthode `data(from:)` de `URLSession`, qui est elle-même asynchrone. L'exécution de `fetchData` sera suspendue à la ligne `try await` jusqu'à ce que les données soient récupérées.

#### Appeler des Fonctions Asynchrones avec `await`

Le mot-clé `await` ne peut être utilisé que dans le corps d'une fonction `async` ou dans un contexte de `Task` [3]. Cela garantit que le compilateur peut gérer correctement les points de suspension et de reprise.

```swift
func processUserData() async {
    let url = URL(string: "https://api.example.com/users")!
    do {
        let userData = try await fetchData(from: url)
        // Process userData
        print("Données utilisateur récupérées : \(userData.count) octets")
    } catch {
        print("Erreur lors de la récupération des données : \(error)")
    }
}

// Pour appeler une fonction async depuis un contexte synchrone (par exemple, dans une application SwiftUI ou UIKit)
// Il faut encapsuler l'appel dans une Task.
Task {
    await processUserData()
}
```

Le bloc `Task { ... }` crée un nouveau contexte asynchrone dans lequel `processUserData()` peut être appelée. C'est le point d'entrée pour le code asynchrone depuis un contexte synchrone.

### Gestion des Erreurs Asynchrones

Le modèle `async/await` s'intègre parfaitement avec le système de gestion des erreurs de Swift (`throws`/`do-catch`). Une fonction `async` peut également être `throws`, ce qui signifie qu'elle peut propager des erreurs. L'utilisation de `try await` est alors nécessaire pour appeler de telles fonctions.

```swift
func fetchAndDecodeUser<T: Decodable>(from url: URL, as type: T.Type) async throws -> T {
    let data = try await fetchData(from: url) // fetchData est async throws
    do {
        let decodedObject = try JSONDecoder().decode(T.self, from: data)
        return decodedObject
    } catch {
        throw NetworkError.decodingFailed
    }
}

struct User: Decodable, CustomStringConvertible {
    let id: Int
    let name: String
    var description: String { "ID: \(id), Nom: \(name)" }
}

Task {
    let userURL = URL(string: "https://api.example.com/user/1")!
    do {
        let user = try await fetchAndDecodeUser(from: userURL, as: User.self)
        print("Utilisateur décodé : \(user)")
    } catch {
        print("Erreur fatale : \(error)")
    }
}
```

Cet exemple montre comment `fetchAndDecodeUser` gère à la fois les erreurs de réseau (`fetchData`) et les erreurs de décodage (`JSONDecoder`).

### Concurrence Structurée et `Task`

Le modèle `async/await` est une pierre angulaire de la **concurrence structurée** de Swift. La concurrence structurée garantit que toutes les tâches enfants sont correctement gérées et que les ressources sont libérées de manière prévisible. Le concept central est la `Task` [3].

Une `Task` représente une unité de travail asynchrone. Elle peut être créée explicitement pour exécuter du code asynchrone ou implicitement par le système lors de l'appel de fonctions `async`.

#### Création de Tâches

Il existe plusieurs façons de créer des tâches :

*   **`Task { ... }`** : Crée une tâche non structurée qui peut être exécutée en arrière-plan. C'est utile pour lancer des opérations asynchrones depuis un contexte synchrone.
*   **`Task.detached { ... }`** : Crée une tâche qui n'est pas liée à la tâche parente. Elle n'hérite pas de la priorité ou du contexte d'acteur de la tâche appelante. À utiliser avec prudence.
*   **`async let`** : Permet de lancer plusieurs opérations asynchrones en parallèle et d'attendre leurs résultats individuellement. C'est une forme de concurrence structurée légère.

```swift
// Exemple avec async let pour des opérations parallèles
func fetchMultipleData() async throws -> (Data, Data) {
    let url1 = URL(string: "https://api.example.com/data1")!
    let url2 = URL(string: "https://api.example.com/data2")!

    async let data1 = fetchData(from: url1)
    async let data2 = fetchData(from: url2)

    let result1 = try await data1
    let result2 = try await data2

    return (result1, result2)
}

Task {
    do {
        let (d1, d2) = try await fetchMultipleData()
        print("Données 1 : \(d1.count) octets, Données 2 : \(d2.count) octets")
    } catch {
        print("Erreur lors de la récupération multiple : \(error)")
    }
}
```

Dans cet exemple, `fetchData(from: url1)` et `fetchData(from: url2)` sont lancées presque simultanément. L'exécution de `fetchMultipleData` attendra que les deux opérations soient terminées avant de retourner.

#### Annulation de Tâches

Les tâches en Swift sont annulables. Une tâche peut vérifier si elle a été annulée et réagir en conséquence. Le système de concurrence structurée propage automatiquement les annulations aux tâches enfants.

```swift
func performLongRunningOperation() async throws -> String {
    for i in 1...10 {
        try Task.checkCancellation()
        print("Opération en cours... étape \(i)")
        try await Task.sleep(for: .seconds(1))
    }
    return "Opération terminée !"
}

let task = Task {
    do {
        let result = try await performLongRunningOperation()
        print(result)
    } catch is CancellationError {
        print("Opération annulée.")
    } catch {
        print("Erreur : \(error)")
    }
}

// Annuler la tâche après 3 secondes
Task {
    try await Task.sleep(for: .seconds(3))
    task.cancel()
}
```

`Task.checkCancellation()` lève une `CancellationError` si la tâche a été annulée, permettant au code de réagir proprement. `Task.sleep(for:)` est une fonction asynchrone qui suspend l'exécution pendant une durée spécifiée, sans bloquer le thread.

### `TaskGroup` pour une Concurrence Structurée Avancée

Pour des scénarios de concurrence plus complexes où le nombre de tâches n'est pas connu à l'avance ou où une gestion plus fine des erreurs et des résultats est nécessaire, Swift fournit les `TaskGroup` [4]. Un `TaskGroup` permet de créer dynamiquement des tâches enfants et de les gérer collectivement.

```swift
func fetchUserDataConcurrently(userIDs: [Int]) async throws -> [User] {
    var users: [User] = []
    try await withThrowingTaskGroup(of: User.self) { group in
        for id in userIDs {
            group.addTask {
                let url = URL(string: "https://api.example.com/user/\(id)")!
                return try await fetchAndDecodeUser(from: url, as: User.self)
            }
        }

        for try await user in group {
            users.append(user)
        }
    }
    return users
}

Task {
    let ids = [1, 2, 3, 4, 5]
    do {
        let fetchedUsers = try await fetchUserDataConcurrently(userIDs: ids)
        print("Utilisateurs récupérés :")
        fetchedUsers.forEach { print("- \($0.name)") }
    } catch {
        print("Erreur lors de la récupération des utilisateurs : \(error)")
    }
}
```

`withThrowingTaskGroup` crée un groupe de tâches qui peut propager des erreurs. Chaque appel à `group.addTask` lance une nouvelle tâche enfant. Le `for try await user in group` itère sur les résultats des tâches enfants au fur et à mesure qu'elles se terminent, gérant les erreurs de manière agrégée.

### `MainActor` et Isolation des Données

Un aspect crucial de la concurrence en Swift est l'**isolation des données** pour prévenir les *data races*. Swift introduit les **acteurs** (`Actors`) pour garantir que l'accès aux données mutables est synchronisé [5]. Le `MainActor` est un acteur global spécial qui représente le thread principal de l'application, où toutes les mises à jour de l'interface utilisateur doivent avoir lieu.

Pour exécuter du code sur le `MainActor`, vous pouvez utiliser l'attribut `@MainActor` sur une fonction ou une propriété, ou appeler `await MainActor.run { ... }`.

```swift
@MainActor
class UIUpdater {
    var message: String = "Initial Message"

    func updateMessage(newMessage: String) {
        self.message = newMessage
        print("Message mis à jour sur le MainActor : \(message)")
    }
}

func fetchAndDisplayMessage(updater: UIUpdater) async throws {
    let url = URL(string: "https://api.example.com/message")!
    let messageData = try await fetchData(from: url)
    let fetchedMessage = String(data: messageData, encoding: .utf8) ?? ""

    // Assure que la mise à jour de l'UI se fait sur le MainActor
    await updater.updateMessage(newMessage: fetchedMessage)
}

Task {
    let updater = UIUpdater()
    do {
        try await fetchAndDisplayMessage(updater: updater)
    } catch {
        print("Erreur lors de la récupération et de l'affichage du message : \(error)")
    }
}
```

Dans cet exemple, `updateMessage` est marquée avec `@MainActor`, garantissant que son exécution se fera sur le thread principal. L'appel `await updater.updateMessage(...)` depuis une tâche asynchrone transfère l'exécution au `MainActor` avant d'exécuter la méthode.

### `Sendable` et Sécurité de la Concurrence

Pour garantir la sécurité des données partagées entre les tâches et les acteurs, Swift introduit le protocole `Sendable` [6]. Un type conforme à `Sendable` peut être passé en toute sécurité entre des domaines de concurrence (par exemple, entre différentes tâches ou acteurs) sans risque de *data races*.

Les types valeur (structs, enums) sont généralement `Sendable` par défaut si leurs membres le sont. Les types référence (classes) nécessitent une attention particulière. Une classe peut être `Sendable` si elle est immuable ou si son accès est synchronisé (par exemple, via un acteur).

```swift
struct Configuration: Sendable {
    let apiKey: String
    let timeout: TimeInterval
}

class Logger: @unchecked Sendable {
    private var messages: [String] = []
    private let queue = DispatchQueue(label: "com.example.logger.queue")

    func log(_ message: String) {
        queue.sync {
            messages.append(message)
            print("Log : \(message)")
        }
    }

    func getMessages() async -> [String] {
        await queue.sync { messages }
    }
}

// Exemple d'utilisation avec Sendable
func processConfiguration(config: Configuration) async {
    print("Traitement de la configuration avec API Key : \(config.apiKey)")
    // Simuler une opération asynchrone
    try? await Task.sleep(for: .milliseconds(500))
}

Task {
    let myConfig = Configuration(apiKey: "abc-123", timeout: 30.0)
    await processConfiguration(config: myConfig)

    let logger = Logger()
    logger.log("Démarrage de l'application")
    await logger.log("Opération asynchrone terminée") // Note: log est synchrone, mais on peut l'appeler depuis async
}
```

Le protocole `Sendable` est essentiel pour que le compilateur puisse détecter les problèmes de sécurité de la concurrence à la compilation, plutôt qu'à l'exécution.

### Conclusion

Le modèle `async/await` de Swift, couplé à la concurrence structurée, aux acteurs et au protocole `Sendable`, représente une avancée significative pour le développement d'applications concurrentes robustes et maintenables. Il simplifie grandement l'écriture de code asynchrone, réduit les erreurs courantes et améliore la lisibilité. En adoptant ces nouvelles primitives, les développeurs Swift peuvent construire des applications plus réactives, plus performantes et plus sûres.

### References

[1] [Concurrency in Swift](https://docs.swift.org/swift-book/LanguageGuide/Concurrency.html)
[2] [Swift Evolution Proposal SE-0304: Structured Concurrency](https://github.com/apple/swift-evolution/blob/main/proposals/0304-structured-concurrency.md)
[3] [Swift Evolution Proposal SE-0300: Continuations for interfacing with Objective-C and C APIs](https://github.com/apple/swift-evolution/blob/main/proposals/0300-continuation-passing-style.md)
[4] [Swift Evolution Proposal SE-0304: Structured Concurrency (TaskGroup section)](https://github.com/apple/swift-evolution/blob/main/proposals/0304-structured-concurrency.md#task-groups)
[5] [Swift Evolution Proposal SE-0306: Actors](https://github.com/apple/swift-evolution/blob/main/proposals/0306-actors.md)
[6] [Swift Evolution Proposal SE-0302: Sendable and @Sendable closures](https://github.com/apple/swift-evolution/blob/main/proposals/0302-concurrent-value-and-actor-isolation.md)
