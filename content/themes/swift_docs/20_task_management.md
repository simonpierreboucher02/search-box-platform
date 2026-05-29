"""# Swift
## 20. Task Management

La gestion des tâches en Swift, particulièrement avec l'introduction du modèle de concurrence structurée dans Swift 5.5 et son évolution vers Swift 6, représente une avancée majeure pour le développement d'applications concurrentes et réactives. Ce modèle vise à simplifier la programmation asynchrone en offrant des outils plus sûrs et plus expressifs que les approches traditionnelles basées sur les threads ou les GCD (Grand Central Dispatch) queues. La pierre angulaire de cette approche est le concept de `Task`, qui encapsule une unité de travail asynchrone et permet une gestion hiérarchique et une annulation coopérative.

### Fondements de la Concurrence Structurée

La concurrence structurée en Swift est conçue pour résoudre les problèmes courants associés à la programmation concurrente non structurée, tels que les fuites de ressources, les conditions de course (race conditions) et la difficulté de débogage. Elle impose une hiérarchie claire des tâches, où chaque tâche est créée dans un contexte parent et est responsable de la gestion de ses tâches enfants. Cette structure garantit que toutes les tâches enfants sont terminées avant que la tâche parente ne se termine, facilitant ainsi la gestion du cycle de vie et l'annulation.

#### Le rôle de `Task`

Une `Task` en Swift représente une unité de travail asynchrone qui peut être exécutée en parallèle avec d'autres tâches. Elle est le bloc de construction fondamental du modèle de concurrence structurée. Chaque `Task` possède un contexte d'exécution et peut être annulée. L'annulation est coopérative, ce qui signifie que le code à l'intérieur de la tâche doit vérifier explicitement si une annulation a été demandée et y réagir de manière appropriée [1].

```swift
import Foundation

func performAsyncTask() async {
    print("Démarrage de la tâche asynchrone.")
    do {
        try await Task.sleep(for: .seconds(2)) // Simule un travail asynchrone
        try Task.checkCancellation()
        print("Tâche asynchrone terminée avec succès.")
    } catch is CancellationError {
        print("La tâche asynchrone a été annulée.")
    } catch {
        print("Une erreur inattendue est survenue : \(error)")
    }
}

func demonstrateTaskCreation() {
    let task = Task {
        await performAsyncTask()
    }

    // Pour démontrer l'annulation, nous pouvons annuler la tâche après un court délai.
    // Note: L'annulation est coopérative, le code dans la tâche doit la gérer.
    Task {
        try await Task.sleep(for: .milliseconds(500))
        task.cancel()
        print("Tâche principale a demandé l'annulation.")
    }

    // Dans un scénario réel, vous attendriez la fin de la tâche ou géreriez son résultat.
    // Pour cet exemple, nous laissons la tâche s'exécuter en arrière-plan.
}

demonstrateTaskCreation()

// Garde le programme en vie assez longtemps pour que les tâches asynchrones s'exécutent
RunLoop.current.run(until: Date(timeIntervalSinceNow: 3))
```

Dans cet exemple, une `Task` est créée pour exécuter `performAsyncTask`. Une autre tâche est utilisée pour annuler la première tâche après un court délai. La fonction `performAsyncTask` utilise `Task.checkCancellation()` pour détecter l'annulation et y réagir.

### Hiérarchie des Tâches et `TaskGroup`

Le modèle de concurrence structurée encourage la création de hiérarchies de tâches. Une `Task` peut lancer d'autres tâches, qui deviennent ses tâches enfants. `TaskGroup` est un outil puissant pour gérer un ensemble de tâches enfants dynamiques, permettant de les lancer, d'attendre leurs résultats et de gérer leur annulation collectivement [2].

```swift
import Foundation

enum DataProcessingError: Error {
    case invalidInput
    case processingFailed
}

func processDataPart(id: Int) async throws -> String {
    print("Traitement de la partie \(id) des données...")
    try await Task.sleep(for: .milliseconds(Int.random(in: 500...1500)))
    if id == 3 {
        throw DataProcessingError.processingFailed // Simule une erreur
    }
    try Task.checkCancellation()
    return "Résultat de la partie \(id)"
}

func processAllDataConcurrently() async {
    print("Démarrage du traitement concurrent de toutes les données.")
    do {
        let results = try await withTaskGroup(of: String.self) { group -> [String] in
            for i in 1...5 {
                group.addTask {
                    return try await processDataPart(id: i)
                }
            }

            var collectedResults: [String] = []
            for await result in group {
                collectedResults.append(result)
            }
            return collectedResults
        }
        print("Tous les résultats collectés : \(results)")
    } catch is CancellationError {
        print("Le traitement des données a été annulé.")
    } catch DataProcessingError.processingFailed {
        print("Une partie du traitement a échoué.")
    } catch {
        print("Une erreur inattendue est survenue lors du traitement : \(error)")
    }
    print("Fin du traitement concurrent de toutes les données.")
}

// Lancement de la fonction principale
Task {
    await processAllDataConcurrently()
}

// Garde le programme en vie
RunLoop.current.run(until: Date(timeIntervalSinceNow: 5))
```

Dans cet exemple, `withTaskGroup` est utilisé pour créer un groupe de tâches. Plusieurs tâches enfants sont ajoutées au groupe, chacune traitant une partie des données. Le groupe attend ensuite que toutes les tâches enfants se terminent et collecte leurs résultats. Si une tâche échoue ou si le groupe est annulé, cela est géré de manière appropriée.

### Tâches Non Structurées (`Detached Tasks`)

Bien que la concurrence structurée soit la méthode préférée, il existe des scénarios où une tâche n'a pas de parent logique ou doit survivre à son contexte de création. Pour ces cas, Swift propose les tâches non structurées, ou `detached tasks`. Celles-ci sont créées sans relation parent-enfant et ont leur propre cycle de vie indépendant [3].

| Caractéristique       | `Task` (Structurée)                                 | `Task.detached` (Non Structurée)                               |
| :-------------------- | :-------------------------------------------------- | :------------------------------------------------------------- |
| **Parenté**           | A un parent, hérite du contexte d'exécution.        | Pas de parent, contexte d'exécution indépendant.              |
| **Annulation**        | Hérite de l'annulation du parent, coopérative.      | Indépendante de l'annulation du parent, coopérative.         |
| **Cycle de vie**      | Lié au cycle de vie du parent.                      | Indépendant, peut survivre au contexte de création.            |
| **Utilisation typique** | Opérations liées à une portée spécifique (ex: UI). | Tâches de fond, opérations de longue durée sans parent direct. |

```swift
import Foundation

func performDetachedTask() async {
    print("Démarrage de la tâche détachée.")
    do {
        try await Task.sleep(for: .seconds(3))
        try Task.checkCancellation()
        print("Tâche détachée terminée avec succès.")
    } catch is CancellationError {
        print("La tâche détachée a été annulée.")
    } catch {
        print("Une erreur inattendue est survenue dans la tâche détachée : \(error)")
    }
}

func demonstrateDetachedTask() {
    let detachedTask = Task.detached {
        await performDetachedTask()
    }

    print("Tâche principale continue après avoir lancé la tâche détachée.")

    // L'annulation d'une tâche détachée doit être gérée explicitement si nécessaire.
    // detachedTask.cancel()
}

demonstrateDetachedTask()

// Garde le programme en vie
RunLoop.current.run(until: Date(timeIntervalSinceNow: 4))
```

Les tâches détachées doivent être utilisées avec prudence, car elles peuvent rendre le suivi des ressources et l'annulation plus complexes. Elles sont appropriées pour des opérations véritablement indépendantes du flux d'exécution principal.

### Annulation des Tâches

L'annulation est un aspect crucial de la gestion des tâches. Swift fournit un mécanisme d'annulation coopératif, ce qui signifie que les tâches doivent vérifier leur état d'annulation et y réagir. Une tâche peut être annulée par son parent, par un `TaskGroup`, ou explicitement en appelant `cancel()` sur l'instance de la tâche [4].

Les points clés de l'annulation sont :

*   **Vérification explicite** : Utilisez `Task.checkCancellation()` pour lancer une `CancellationError` si la tâche a été annulée, ou `Task.isCancelled` pour vérifier l'état sans lancer d'erreur.
*   **Propagation** : L'annulation se propage des tâches parentes aux tâches enfants dans une hiérarchie structurée.
*   **Nettoyage** : Lors de l'annulation, il est essentiel de libérer toutes les ressources acquises par la tâche pour éviter les fuites.

```swift
import Foundation

func longRunningOperation() async throws -> String {
    for i in 1...10 {
        try Task.checkCancellation() // Vérifie l'annulation à chaque itération
        print("Opération en cours, étape \(i)...")
        try await Task.sleep(for: .milliseconds(500))
    }
    return "Opération longue terminée."
}

func demonstrateCancellation() {
    let task = Task {
        do {
            let result = try await longRunningOperation()
            print(result)
        } catch is CancellationError {
            print("Opération longue annulée.")
        } catch {
            print("Erreur inattendue : \(error)")
        }
    }

    Task {
        try await Task.sleep(for: .seconds(2))
        task.cancel()
        print("Demande d'annulation envoyée.")
    }
}

demonstrateCancellation()

// Garde le programme en vie
RunLoop.current.run(until: Date(timeIntervalSinceNow: 6))
```

### `TaskLocal` pour le Contexte Spécifique à la Tâche

`TaskLocal` est une fonctionnalité avancée qui permet de stocker des valeurs spécifiques à une tâche et à ses enfants. Cela est utile pour propager des informations contextuelles (comme un identifiant de transaction, des préférences utilisateur ou des drapeaux de débogage) à travers une hiérarchie de tâches sans avoir à les passer explicitement comme arguments à chaque fonction asynchrone [5].

```swift
import Foundation

enum UserContext {
    @TaskLocal static var userID: String? = nil
}

func logActivity(message: String) async {
    let currentUserID = UserContext.userID ?? "Inconnu"
    print("[" + currentUserID + "] " + message)
}

func performSubTask() async {
    await logActivity(message: "Exécution de la sous-tâche.")
}

func performMainTask(forUserID userID: String) async {
    await UserContext.$userID.withValue(userID) {
        await logActivity(message: "Démarrage de la tâche principale.")
        await performSubTask()
        await logActivity(message: "Fin de la tâche principale.")
    }
}

Task {
    await performMainTask(forUserID: "user_123")
    await performMainTask(forUserID: "user_456")
    // Une tâche sans userID défini explicitement
    await logActivity(message: "Tâche sans contexte utilisateur spécifique.")
}

// Garde le programme en vie
RunLoop.current.run(until: Date(timeIntervalSinceNow: 2))
```

Dans cet exemple, `UserContext.userID` est un `TaskLocal`. Lorsque `performMainTask` est appelée, elle définit `userID` pour elle-même et toutes ses sous-tâches. `logActivity` peut alors accéder à ce `userID` sans qu'il soit passé explicitement.

### Bonnes Pratiques et Pièges Courants

*   **Privilégier la concurrence structurée** : Utilisez `Task` et `TaskGroup` autant que possible pour bénéficier de la gestion automatique du cycle de vie et de l'annulation.
*   **Gérer l'annulation** : Intégrez toujours des points de vérification d'annulation dans les opérations de longue durée.
*   **Éviter les cycles de référence forts** : Soyez conscient des captures de `self` dans les closures asynchrones, surtout dans les classes, et utilisez `weak self` ou `unowned self` si nécessaire pour éviter les fuites de mémoire.
*   **Comprendre les acteurs (`Actors`)** : Pour la protection des états mutables partagés, les acteurs sont le mécanisme privilégié dans Swift 6. Ils garantissent l'isolation des données et préviennent les conditions de course [6].
*   **Tester la concurrence** : Les tests unitaires et d'intégration pour le code concurrent sont essentiels. Utilisez les outils de test de Swift pour valider le comportement de vos tâches.

### Conclusion

La gestion des tâches en Swift, avec son modèle de concurrence structurée, offre une approche moderne et sûre pour écrire du code asynchrone. En comprenant les concepts de `Task`, `TaskGroup`, l'annulation coopérative et `TaskLocal`, les développeurs peuvent créer des applications plus robustes, réactives et faciles à maintenir. L'évolution continue de Swift dans ce domaine, notamment avec Swift 6, renforce son positionnement comme un langage de choix pour le développement concurrent.

### References
[1] [Tasks and Task Groups - Swift.org](https://www.swift.org/concurrency/)
[2] [Structured Concurrency - Apple Developer Documentation](https://developer.apple.com/documentation/swift/structuredconcurrency)
[3] [Task.detached(priority:operation:) - Apple Developer Documentation](https://developer.apple.com/documentation/swift/task/detached(priority:operation:))
[4] [Cancellation in Swift Concurrency - Swift.org](https://www.swift.org/blog/swift-concurrency-cancellation/)
[5] [TaskLocal - Swift.org](https://www.swift.org/documentation/task-locals/)
[6] [Actors - Swift.org](https://www.swift.org/concurrency/)
"""
