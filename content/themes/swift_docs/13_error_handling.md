# Swift
## 13. Error Handling

La gestion des erreurs est un aspect fondamental de la conception de logiciels robustes et fiables. Swift, avec sa philosophie axée sur la sécurité et la clarté, offre un modèle de gestion des erreurs puissant et expressif qui permet aux développeurs de gérer les conditions d'échec de manière contrôlée et prévisible [1]. Contrairement aux exceptions qui peuvent se propager de manière incontrôlée dans d'autres langages, le système de gestion des erreurs de Swift est conçu pour être explicite et pour encourager la gestion proactive des erreurs au point d'appel.

### Le Protocole `Error`

Au cœur du système de gestion des erreurs de Swift se trouve le protocole `Error`. Toute énumération, structure ou classe qui se conforme à ce protocole peut être utilisée pour représenter une erreur. Les énumérations sont particulièrement bien adaptées pour modéliser les erreurs, car elles permettent de définir un ensemble fini de cas d'erreur spécifiques, potentiellement avec des valeurs associées pour fournir un contexte supplémentaire.

```swift
enum NetworkError: Error {
    case badURL
    case requestFailed(statusCode: Int)
    case invalidResponse
    case decodingFailed(Error)
    case unknown
}

enum FileSystemError: Error {
    case fileNotFound(path: String)
    case permissionDenied
    case diskFull
}
```

Dans cet exemple, `NetworkError` et `FileSystemError` sont des énumérations qui se conforment au protocole `Error`, ce qui les rend utilisables dans le mécanisme de gestion des erreurs de Swift.

### Déclaration des Fonctions Susceptibles de Lever des Erreurs (`throws`)

Une fonction, une méthode ou un initialiseur qui peut lever une erreur doit être marqué avec le mot-clé `throws` dans sa signature. Cela indique clairement aux appelants que la fonction peut échouer et qu'ils doivent gérer cette éventualité.

```swift
func fetchData(from urlString: String) throws -> Data {
    guard let url = URL(string: urlString) else {
        throw NetworkError.badURL
    }

    // Simulation d'une requête réseau
    if urlString.contains("invalid") {
        throw NetworkError.requestFailed(statusCode: 404)
    }

    // Simulation d'une réponse réussie
    return Data("Some network data".utf8)
}
```

### Gestion des Erreurs avec `do-catch`

Pour gérer les erreurs levées par une fonction `throws`, on utilise un bloc `do-catch`. Le code susceptible de lever une erreur est placé dans le bloc `do`, et les erreurs sont capturées et gérées dans un ou plusieurs blocs `catch`.

```swift
func processData() {
    do {
        let data = try fetchData(from: "https://example.com/data")
        print("Données récupérées : \(String(data: data, encoding: .utf8) ?? "N/A")")
    } catch NetworkError.badURL {
        print("Erreur: L'URL est mal formée.")
    } catch NetworkError.requestFailed(let statusCode) {
        print("Erreur réseau: La requête a échoué avec le code \(statusCode).")
    } catch NetworkError.decodingFailed(let error) {
        print("Erreur de décodage: \(error.localizedDescription)")
    } catch {
        print("Une erreur inconnue est survenue: \(error.localizedDescription)")
    }
}

processData()

// Exemple avec une URL invalide
func processInvalidData() {
    do {
        _ = try fetchData(from: "invalid-url")
    } catch NetworkError.badURL {
        print("Erreur: L'URL est mal formée (test invalide).")
    } catch {
        print("Autre erreur: \(error.localizedDescription)")
    }
}

processInvalidData()
```

Chaque bloc `catch` peut spécifier un type d'erreur à intercepter. Si aucun type n'est spécifié, il intercepte toutes les erreurs non gérées précédemment. L'ordre des blocs `catch` est important, car les erreurs sont traitées séquentiellement.

### Propagation des Erreurs (`rethrows`)

Le mot-clé `rethrows` est utilisé pour les fonctions qui prennent une closure comme argument et qui ne lèvent une erreur que si la closure elle-même lève une erreur. Cela permet de propager l'erreur de la closure sans que la fonction englobante n'ait à déclarer `throws` si elle ne lève pas d'erreurs par elle-même.

```swift
func execute<T>(operation: () throws -> T) rethrows -> T {
    return try operation()
}

func performRiskyOperation() throws -> String {
    print("Opération risquée en cours...")
    throw NetworkError.requestFailed(statusCode: 500)
}

do {
    let result = try execute(operation: performRiskyOperation)
    print("Résultat: \(result)")
} catch NetworkError.requestFailed(let statusCode) {
    print("Erreur propagée: La requête a échoué avec le code \(statusCode).")
} catch {
    print("Erreur inattendue: \(error.localizedDescription)")
}
```

### Les Opérateurs `try`, `try?`, `try!`

Swift fournit trois opérateurs pour appeler des fonctions `throws`, chacun avec un comportement différent pour la gestion des erreurs.

| Opérateur | Description | Comportement en cas d'erreur |
| :-------- | :---------- | :----------------------------- |
| `try`     | Appelle une fonction `throws` dans un contexte `do-catch` ou une autre fonction `throws`. | L'erreur est propagée et doit être gérée par le bloc `catch` ou la fonction appelante. |
| `try?`    | Appelle une fonction `throws` et convertit le résultat en un optionnel. | Si une erreur est levée, la fonction retourne `nil`. Aucune erreur n'est propagée. |
| `try!`    | Appelle une fonction `throws` et force le déballage du résultat. | Si une erreur est levée, l'application plante (crash). À utiliser avec une extrême prudence lorsque l'on est absolument certain qu'aucune erreur ne se produira. |

Exemples d'utilisation:

```swift
// Utilisation de try?
let optionalData = try? fetchData(from: "https://example.com/safe-data")
if let data = optionalData {
    print("Données optionnelles récupérées: \(String(data: data, encoding: .utf8) ?? "N/A")")
} else {
    print("Échec de la récupération des données optionnelles.")
}

let failedOptionalData = try? fetchData(from: "https://example.com/invalid")
if failedOptionalData == nil {
    print("Échec attendu de la récupération des données optionnelles.")
}

// Utilisation de try! (à éviter en production sauf cas très spécifiques)
// let dangerousData = try! fetchData(from: "https://example.com/guaranteed-data")
// print("Données dangereuses récupérées: \(String(data: dangerousData, encoding: .utf8) ?? "N/A")")

// Cet appel ferait planter l'application si décommenté:
// let crashData = try! fetchData(from: "https://example.com/invalid")
```

### Le Type `Result`

Le type `Result` est une énumération générique qui représente soit une valeur de succès, soit une valeur d'échec. Il est souvent utilisé dans les API asynchrones ou lorsque la gestion des erreurs via `do-catch` n'est pas souhaitable ou possible (par exemple, dans les closures qui ne peuvent pas `throw`).

```swift
enum Result<Success, Failure: Error> {
    case success(Success)
    case failure(Failure)
}

func fetchUserData(completion: @escaping (Result<Data, NetworkError>) -> Void) {
    let urlString = "https://example.com/user"
    guard let url = URL(string: urlString) else {
        completion(.failure(.badURL))
        return
    }

    // Simulation d'une opération asynchrone
    DispatchQueue.global().asyncAfter(deadline: .now() + 1) {
        if urlString.contains("error") {
            completion(.failure(.requestFailed(statusCode: 500)))
        } else {
            completion(.success(Data("User data".utf8)))
        }
    }
}

fetchUserData { result in
    switch result {
    case .success(let data):
        print("Données utilisateur récupérées: \(String(data: data, encoding: .utf8) ?? "N/A")")
    case .failure(let error):
        print("Erreur lors de la récupération des données utilisateur: \(error.localizedDescription)")
    }
}
```

Le type `Result` offre une alternative explicite et typée pour gérer les succès et les échecs, particulièrement utile dans les contextes où les erreurs ne sont pas propagées immédiatement mais passées via des callbacks ou des futures/promises.

### L'Instruction `defer`

L'instruction `defer` est utilisée pour exécuter un bloc de code juste avant que le contrôle ne quitte la portée actuelle. Cela est particulièrement utile pour le nettoyage des ressources, qu'une erreur soit levée ou non. Les blocs `defer` sont exécutés dans l'ordre inverse de leur déclaration.

```swift
func processFile(path: String) throws {
    print("Ouverture du fichier à \(path)")
    // Simuler l'ouverture d'un fichier
    let fileDescriptor = 123 // Représente une ressource ouverte

    defer {
        print("Fermeture du fichier avec le descripteur \(fileDescriptor)")
        // Logique de fermeture du fichier ici
    }

    guard path.hasSuffix(".txt") else {
        throw FileSystemError.permissionDenied // Simule une erreur
    }

    print("Traitement du fichier...")
    // Simuler une autre erreur
    if path.contains("full") {
        throw FileSystemError.diskFull
    }

    print("Fichier traité avec succès.")
}

do {
    try processFile(path: "/path/to/document.txt")
} catch FileSystemError.permissionDenied {
    print("Erreur: Permission refusée pour le fichier.")
} catch FileSystemError.diskFull {
    print("Erreur: Disque plein.")
} catch {
    print("Erreur inattendue: \(error.localizedDescription)")
}

do {
    try processFile(path: "/path/to/full_disk.txt")
} catch FileSystemError.permissionDenied {
    print("Erreur: Permission refusée pour le fichier.")
} catch FileSystemError.diskFull {
    print("Erreur: Disque plein.")
} catch {
    print("Erreur inattendue: \(error.localizedDescription)")
}

do {
    try processFile(path: "/path/to/image.jpg") // Provoquera une erreur de permission
} catch FileSystemError.permissionDenied {
    print("Erreur: Permission refusée pour le fichier (test jpg).")
} catch {
    print("Erreur inattendue: \(error.localizedDescription)")
}
```

L'instruction `defer` garantit que le code de nettoyage est toujours exécuté, quel que soit le chemin d'exécution de la fonction, y compris en cas de levée d'erreur.

### Erreurs Typées (Typed Throws) - Swift 6

Avec Swift 6, le concept d'erreurs typées (`typed throws`) a été introduit pour améliorer encore la sécurité et la prévisibilité de la gestion des erreurs [2]. Auparavant, une fonction `throws` pouvait lever n'importe quel type conforme au protocole `Error`. Avec les erreurs typées, il est possible de spécifier le type exact d'erreur qu'une fonction peut lever, ce qui permet au compilateur de vérifier de manière plus stricte la gestion des erreurs.

```swift
// Exemple conceptuel de typed throws (la syntaxe exacte peut varier avec l'évolution de Swift 6)
// func parseJSON(data: Data) throws NetworkError -> JSON {
//     // ... logique de parsing ...
//     throw NetworkError.decodingFailed(someError)
// }

// do {
//     let json = try parseJSON(data: someData)
// } catch NetworkError.decodingFailed(let error) {
//     print("Erreur de décodage spécifique: \(error)")
// } catch {
//     // Ce bloc ne serait pas nécessaire si toutes les erreurs sont de type NetworkError
//     print("Erreur inattendue: \(error)")
// }
```

Bien que la syntaxe exacte et l'adoption complète des erreurs typées soient encore en évolution avec Swift 6, l'objectif est de rendre la gestion des erreurs encore plus explicite et de réduire la probabilité d'erreurs non gérées en production. Cela permet une meilleure analyse statique et une plus grande confiance dans le code qui gère les erreurs.

### Conclusion

Le système de gestion des erreurs de Swift est une pierre angulaire de sa conception axée sur la sécurité. En exigeant une déclaration explicite des fonctions `throws` et en fournissant des mécanismes comme `do-catch`, `try` (et ses variantes), `rethrows`, `Result` et `defer`, Swift encourage les développeurs à écrire du code robuste qui anticipe et gère les conditions d'échec. L'introduction des erreurs typées dans Swift 6 renforce encore cette approche, offrant une granularité et une sécurité accrues dans la spécification et la gestion des erreurs.

### References
[1] [Error Handling - The Swift Programming Language (Swift.org)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/errorhandling/)
[2] [SE-0413: Typed throws (Swift Evolution)](https://github.com/apple/swift-evolution/blob/main/proposals/0413-typed-throws.md)
