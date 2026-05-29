# Swift
## 17. Concurrency Fundamentals

### Introduction à la Concurrence en Swift

La concurrence est un aspect fondamental du développement logiciel moderne, permettant aux applications de rester réactives et performantes en exécutant plusieurs tâches simultanément ou en apparence simultanément. Swift, avec l'introduction de son modèle de concurrence structurée à partir de Swift 5.5 et consolidé en Swift 6, offre une approche sécurisée et idiomatique pour gérer les opérations asynchrones et parallèles [1] [2]. Ce modèle vise à éliminer les problèmes courants liés à la concurrence, tels que les *data races*, les *deadlocks* et les *conditions de course*, en déplaçant la détection de ces erreurs du temps d'exécution vers le temps de compilation.

Historiquement, la gestion de la concurrence en Swift reposait sur des mécanismes hérités de Grand Central Dispatch (GCD) et des `OperationQueues`, qui, bien que puissants, pouvaient être complexes à utiliser et sujets aux erreurs. Le nouveau modèle de concurrence, centré sur les mots-clés `async` et `await`, les `Actors` et le protocole `Sendable`, simplifie considérablement l'écriture de code concurrent, le rendant plus lisible, maintenable et sûr [3]. Swift 6 met un accent particulier sur la *strict concurrency checking*, qui permet de détecter et de corriger les *data races* dès la compilation, améliorant ainsi la robustesse des applications [1].

### Concurrence Structurée (`async`/`await`)

La concurrence structurée est le pilier du nouveau modèle de concurrence de Swift. Elle impose une hiérarchie claire entre les tâches, où chaque tâche enfant est liée à une tâche parente. Cette structure garantit que la durée de vie des tâches est bien définie et que les ressources sont gérées de manière prévisible, notamment en ce qui concerne l'annulation et la propagation des erreurs [3].

#### Fonctions Asynchrones (`async`)

Une fonction asynchrone est une fonction qui peut suspendre son exécution à certains points (`await`) et la reprendre plus tard. Cela permet au système d'exploitation de libérer le thread actuel pour d'autres tâches, améliorant ainsi l'efficacité globale de l'application. Les fonctions asynchrones sont marquées avec le mot-clé `async` après leurs paramètres et avant le type de retour (si présent) [2].

```swift
func fetchUserData(id: String) async throws -> User {
    // Simule une opération réseau longue
    try await Task.sleep(for: .seconds(2))
    guard id == "123" else {
        throw UserError.notFound
    }
    return User(id: id, name: "John Doe")
}

enum UserError: Error {
    case notFound
}

struct User: Decodable {
    let id: String
    let name: String
}
```

#### Points de Suspension (`await`)

Le mot-clé `await` est utilisé pour marquer un point dans le code où l'exécution peut être suspendue en attendant la fin d'une opération asynchrone. C'est un indicateur explicite pour le compilateur et le développeur que le contrôle peut être cédé à d'autres tâches concurrentes. Chaque appel à une fonction `async` doit être précédé de `await` [2].

```swift
func displayUserProfile(userID: String) async {
    do {
        let user = try await fetchUserData(id: userID)
        print("User Name: \(user.name)")
    } catch UserError.notFound {
        print("User with ID \(userID) not found.")
    } catch {
        print("An unexpected error occurred: \(error)")
    }
}

// Appel de la fonction asynchrone depuis un contexte approprié (par exemple, une Task)
Task {
    await displayUserProfile(userID: "123")
    await displayUserProfile(userID: "456")
}
```

#### Tâches (`Task`)

Une `Task` est l'unité fondamentale de travail dans le modèle de concurrence structurée de Swift. Elle représente une unité de travail asynchrone qui peut être exécutée en parallèle avec d'autres tâches. Les tâches peuvent être créées explicitement ou implicitement (par exemple, via `async let`) [3].

```swift
func performMultipleTasks() async {
    async let user1 = fetchUserData(id: "1")
    async let user2 = fetchUserData(id: "2")

    do {
        let result1 = try await user1
        let result2 = try await user2
        print("Fetched user 1: \(result1.name) and user 2: \(result2.name)")
    } catch {
        print("Error fetching users: \(error)")
    }
}

Task {
    await performMultipleTasks()
}
```

#### Groupes de Tâches (`TaskGroup`)

Les `TaskGroup` permettent de créer dynamiquement un ensemble de tâches enfants et d'attendre leur achèvement. Ils sont particulièrement utiles lorsque le nombre de tâches à exécuter n'est pas connu à l'avance ou lorsque les tâches produisent des résultats de types différents. Les `TaskGroup` garantissent que toutes les tâches enfants sont terminées avant que le groupe ne se termine, renforçant ainsi la nature structurée de la concurrence [4].

```swift
func processImages(imageURLs: [URL]) async throws -> [ImageMetadata] {
    var metadata: [ImageMetadata] = []
    try await withTaskGroup(of: ImageMetadata.self) { group in
        for url in imageURLs {
            group.addTask {
                // Simule le traitement d'une image
                try await Task.sleep(for: .milliseconds(500))
                return ImageMetadata(url: url, size: 1024, format: "PNG")
            }
        }

        for try await result in group {
            metadata.append(result)
        }
    }
    return metadata
}

struct ImageMetadata {
    let url: URL
    let size: Int
    let format: String
}

// Exemple d'utilisation
Task {
    let urls = [URL(string: "https://example.com/img1.png")!, URL(string: "https://example.com/img2.png")!]
    do {
        let imageMetadata = try await processImages(imageURLs: urls)
        for meta in imageMetadata {
            print("Processed image: \(meta.url.lastPathComponent), size: \(meta.size)")
        }
    } catch {
        print("Error processing images: \(error)")
    }
}
```

#### Tâches Non Structurées (`Unstructured Tasks`)

Bien que la concurrence structurée soit préférée, Swift offre également la possibilité de créer des tâches non structurées. Celles-ci ne sont pas liées à une tâche parente et ont une durée de vie indépendante. Elles sont utiles pour des opérations en arrière-plan qui n'ont pas de relation directe avec le flux d'exécution actuel, mais leur utilisation doit être parcimonieuse en raison de la difficulté à gérer leur annulation et leurs erreurs [2].

```swift
func logBackgroundTask() {
    Task.detached {
        // Cette tâche s'exécute indépendamment du contexte appelant
        await Task.sleep(for: .seconds(5))
        print("Background task completed after 5 seconds.")
    }
}

// Appel de la fonction
logBackgroundTask()
print("Main thread continues immediately.")
```

### Acteurs (`Actors`)

Les `Actors` sont des types de référence qui protègent l'état mutable partagé contre les *data races*. Chaque acteur possède son propre isolat de concurrence, garantissant que son état interne n'est accessible que par une seule tâche à la fois. Cela élimine la nécessité de verrous ou de sémaphores manuels, simplifiant la programmation concurrente et rendant le code plus sûr [4].

#### Isolation des Données

Lorsqu'une tâche tente d'accéder à l'état d'un acteur, le compilateur s'assure que cet accès est effectué de manière sécurisée. Si l'accès provient de l'extérieur de l'acteur, il doit être marqué avec `await`, indiquant une potentielle suspension pendant que l'acteur traite d'autres messages. L'état interne de l'acteur est protégé par son exécuteur série, qui garantit l'exécution séquentielle des opérations sur cet état [4].

```swift
actor BankAccount {
    private var balance: Double

    init(initialBalance: Double) {
        self.balance = initialBalance
    }

    func deposit(amount: Double) {
        balance += amount
        print("Deposited \(amount). New balance: \(balance)")
    }

    func withdraw(amount: Double) throws {
        guard balance >= amount else {
            throw BankError.insufficientFunds
        }
        balance -= amount
        print("Withdrew \(amount). New balance: \(balance)")
    }

    func getBalance() -> Double {
        return balance
    }
}

enum BankError: Error {
    case insufficientFunds
}

// Exemple d'utilisation d'un acteur
Task {
    let account = BankAccount(initialBalance: 1000.0)

    await account.deposit(amount: 200.0)

    do {
        try await account.withdraw(amount: 1500.0)
    } catch BankError.insufficientFunds {
        print("Withdrawal failed: Insufficient funds.")
    } catch {
        print("An unexpected error occurred during withdrawal: \(error)")
    }

    let currentBalance = await account.getBalance()
    print("Final balance: \(currentBalance)")
}
```

#### Acteurs Globaux (`@MainActor`)

Swift fournit des acteurs globaux pour des cas d'utilisation spécifiques. Le plus notable est `@MainActor`, qui garantit que le code est exécuté sur le thread principal de l'application. Ceci est crucial pour les mises à jour de l'interface utilisateur, qui doivent toujours être effectuées sur le thread principal pour éviter les problèmes de synchronisation et les blocages [4].

```swift
@MainActor
class UIUpdater {
    func updateLabel(with text: String) {
        // Ce code s'exécute toujours sur le thread principal
        print("Updating UI label with: \(text)")
    }
}

func fetchDataAndDisplay() async {
    // Simule une opération asynchrone en arrière-plan
    let data = await Task.detached { () -> String in
        await Task.sleep(for: .seconds(1))
        return "Data fetched"
    }.value

    // Le code suivant sera exécuté sur le MainActor
    await UIUpdater().updateLabel(with: data)
}

Task {
    await fetchDataAndDisplay()
}
```

### Protocole `Sendable`

Le protocole `Sendable` est un aspect crucial du modèle de concurrence de Swift 6 pour garantir la sécurité des données. Un type conforme à `Sendable` peut être partagé en toute sécurité entre différents isolats de concurrence (par exemple, entre différentes tâches ou acteurs) sans risque de *data races* [4].

#### Types `Sendable`

Les types valeur (structures, énumérations) sont `Sendable` par défaut s'ils ne contiennent que des propriétés `Sendable`. Les types référence (classes, acteurs) nécessitent une attention particulière. Une classe peut être `Sendable` si elle est immuable ou si elle utilise des mécanismes de synchronisation internes appropriés. Les acteurs sont implicitement `Sendable` car ils gèrent leur propre isolation [4].

```swift
// Une structure est Sendable si toutes ses propriétés le sont
struct SafeData: Sendable {
    let value: Int
    let name: String
}

// Une classe peut être Sendable si elle est immuable ou synchronisée
final class ImmutableClass: Sendable {
    let id: String
    init(id: String) { self.id = id }
}

// Exemple de fonction acceptant un type Sendable
func processSendableData(data: SafeData) async {
    print("Processing safe data: \(data.value) - \(data.name)")
}

Task {
    let data = SafeData(value: 42, name: "Answer")
    await processSendableData(data: data)
}
```

#### Détection des *Data Races* à la Compilation

Swift 6, avec son mode de *strict concurrency checking*, renforce la détection des *data races* à la compilation. Le compilateur analyse le flux de données et les accès aux états mutables partagés pour s'assurer que toutes les règles d'isolation et de `Sendable` sont respectées. Si une violation est détectée, une erreur de compilation est générée, forçant le développeur à corriger le problème avant l'exécution [1].

Ce mécanisme est une avancée majeure par rapport aux approches précédentes, où les *data races* étaient souvent découvertes tardivement pendant les tests ou en production, rendant le débogage extrêmement difficile en raison de leur nature non déterministe.

### Comparaison des Modèles de Concurrence

Le tableau suivant compare les approches traditionnelles de la concurrence avec le modèle de concurrence structurée de Swift.

| Caractéristique             | Concurrence Traditionnelle (GCD, OperationQueue) | Concurrence Structurée Swift (async/await, Actors) |
| :-------------------------- | :----------------------------------------------- | :------------------------------------------------- |
| **Gestion des erreurs**     | Manuelle, complexe, sujette aux oublis           | Propagée via `throws`, gérée par la structure      |
| **Annulation des tâches**   | Manuelle, difficile à propager                   | Automatique et hiérarchique                        |
| **Protection des données**  | Verrous, sémaphores, queues sérielles (manuelle) | Acteurs (isolation automatique), `Sendable`        |
| **Détection des *data races*** | Temps d'exécution (difficile à déboguer)         | Temps de compilation (Swift 6 strict checking)     |
| **Lisibilité du code**      | Souvent complexe (pyramide de la mort)           | Linéaire, plus facile à suivre                     |
| **Complexité d'implémentation** | Élevée                                           | Réduite par le support du langage                  |

### Conclusion

Le modèle de concurrence de Swift 6 représente une évolution significative dans la manière dont les développeurs peuvent écrire du code asynchrone et parallèle. En fournissant des outils de haut niveau comme `async`/`await`, les `Actors`, les `TaskGroup` et le protocole `Sendable`, Swift offre un cadre robuste et sécurisé pour construire des applications réactives et performantes. La *strict concurrency checking* à la compilation est une garantie puissante contre les *data races*, permettant aux développeurs de se concentrer sur la logique métier plutôt que sur les subtilités de la synchronisation des threads. L'adoption de ce modèle est essentielle pour tout développeur Swift souhaitant écrire du code moderne, fiable et performant.

### References

[1] [Adopting strict concurrency in Swift 6 apps](https://developer.apple.com/documentation/swift/adoptingswift6)
[2] [Concurrency - Documentation | Swift.org](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/)
[3] [Structured concurrency - swift-evolution/proposals/0304-structured-concurrency.md](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0304-structured-concurrency.md)
[4] [Actor | Apple Developer Documentation](https://developer.apple.com/documentation/Swift/Actor)
