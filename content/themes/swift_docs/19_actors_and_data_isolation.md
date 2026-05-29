情緒Swift
## 19. Actors and Data Isolation

Les **acteurs** en Swift représentent une avancée significative dans la gestion de la concurrence, offrant un modèle de programmation sûr et structuré pour éviter les problèmes courants tels que les *data races* et les *deadlocks*. Introduits avec Swift 5.5 et affinés dans les versions ultérieures, notamment Swift 6, les acteurs s'inscrivent dans le cadre du modèle de **concurrence structurée** de Swift, visant à rendre la programmation concurrente plus accessible et moins sujette aux erreurs [1]. Leur objectif principal est de garantir l'**isolation des données**, ce qui signifie que l'état mutable d'un acteur ne peut être accédé que par le code de cet acteur, éliminant ainsi la nécessité de verrous manuels ou d'autres mécanismes de synchronisation complexes.

### Principes Fondamentaux des Acteurs

Un acteur est un type de référence qui encapsule son état mutable et fournit des méthodes pour interagir avec cet état. Contrairement aux classes traditionnelles, les acteurs garantissent que l'accès à leur état interne est sérialisé. Cela signifie que même si plusieurs tâches tentent d'appeler des méthodes sur un acteur simultanément, l'acteur traitera ces appels un par un, évitant ainsi les accès concurrents non sécurisés. Cette sérialisation est gérée automatiquement par le système d'exécution de Swift, simplifiant considérablement le développement concurrent.

L'isolation des données est le pilier de la sécurité des acteurs. Tout état mutable déclaré à l'intérieur d'un acteur est automatiquement protégé. Les propriétés et méthodes d'un acteur sont accessibles de manière asynchrone depuis l'extérieur de l'acteur, ce qui est indiqué par le mot-clé `await`. Lorsque vous appelez une méthode sur un acteur depuis un contexte différent, le compilateur Swift s'assure que l'appel est `await`é, signalant ainsi un point de suspension potentiel où d'autres tâches peuvent s'exécuter.

### Le Protocole `Sendable`

Pour maintenir l'isolation des données et prévenir les *data races* lors du passage de données entre acteurs ou entre tâches concurrentes, Swift introduit le protocole `Sendable`. Une valeur de type `Sendable` est garantie d'être sûre à partager entre des contextes concurrents. Cela inclut les types valeur (structs, enums) qui ne contiennent que des propriétés `Sendable`, ainsi que certains types de référence immuables ou protégés. Le compilateur Swift applique strictement le protocole `Sendable` : si vous tentez de passer un type non `Sendable` à travers une limite de concurrence (par exemple, en l'envoyant à un acteur), le compilateur émettra une erreur [2].

| Type de Données | `Sendable` par Défaut | Explication |
|---|---|---|
| `struct` (avec propriétés `Sendable`) | Oui | Les types valeur sont copiés, donc sûrs à partager. |
| `enum` (avec valeurs associées `Sendable`) | Oui | Similaire aux `struct`s, les `enum`s sont des types valeur. |
| `class` | Non | Les classes sont des types référence mutables, nécessitent une protection explicite. |
| `Actor` | Oui | Les acteurs gèrent leur propre isolation, donc ils sont `Sendable`. |
| Fonctions/Closures | Oui (si non-capturantes ou capturant des types `Sendable`) | Dépend de ce qu'elles capturent. |

Pour les types de référence qui ne sont pas `Sendable` par défaut (comme les classes), vous pouvez les rendre `Sendable` en les marquant avec `@Sendable` si vous pouvez garantir leur sécurité de manière externe (par exemple, en les rendant immuables après initialisation ou en utilisant des mécanismes de synchronisation internes). Cependant, l'approche préférée est d'utiliser des types valeur ou des acteurs pour l'état mutable partagé.

### Déclaration et Utilisation des Acteurs

Un acteur est déclaré en utilisant le mot-clé `actor`. Voici un exemple simple d'un acteur gérant un compteur :

```swift
import Foundation

actor Counter {
    private var value: Int = 0

    func increment() -> Int {
        value += 1
        print("Counter incremented to: \(value)")
        return value
    }

    func getValue() -> Int {
        return value
    }

    func reset() {
        value = 0
        print("Counter reset.")
    }
}

// Utilisation de l'acteur
@main
struct MyApp {
    static func main() async {
        let counter = Counter()

        // Les appels aux méthodes de l'acteur doivent être awaités
        await counter.increment()
        await counter.increment()

        let currentValue = await counter.getValue()
        print("Current value: \(currentValue)")

        await counter.reset()
        let resetValue = await counter.getValue()
        print("Value after reset: \(resetValue)")

        // Exemple de concurrence avec l'acteur
        await withTaskGroup(of: Void.self) { group in
            for _ in 0..<5 {
                group.addTask {
                    await counter.increment()
                }
            }
        }
        let finalValue = await counter.getValue()
        print("Final value after concurrent increments: \(finalValue)")
    }
}
```

Dans cet exemple, `value` est une propriété mutable de l'acteur `Counter`. Les méthodes `increment()`, `getValue()` et `reset()` accèdent et modifient cette propriété. Lorsque ces méthodes sont appelées depuis l'extérieur de l'acteur, elles doivent être précédées de `await`, car l'acteur sérialise l'accès à son état. Le `withTaskGroup` démontre comment plusieurs tâches peuvent interagir avec le même acteur en toute sécurité, sans risque de *data races*.

### Acteurs Globaux (`@MainActor`)

Swift fournit également des **acteurs globaux**, qui sont des acteurs singleton accessibles de n'importe où dans le programme. Le plus important d'entre eux est le `@MainActor`, qui représente le *thread* principal de l'application. Toutes les mises à jour de l'interface utilisateur doivent être effectuées sur le *thread* principal. En marquant une fonction, une propriété ou une classe entière avec `@MainActor`, vous garantissez que son exécution ou son accès se fera sur le *thread* principal, éliminant ainsi les problèmes de synchronisation avec l'UI [3].

```swift
import SwiftUI

@MainActor
class ViewModel: ObservableObject {
    @Published var message: String = "Initial Message"

    func updateMessage(newMessage: String) {
        // Cette méthode s'exécute automatiquement sur le MainActor
        self.message = newMessage
        print("Message updated on MainActor: \(newMessage)")
    }

    func fetchData() async {
        // Simule une opération réseau asynchrone
        await Task.sleep(for: .seconds(1))
        let data = "Data fetched!"

        // L'appel à updateMessage est sûr car il est déjà sur le MainActor
        updateMessage(newMessage: data)
    }
}

struct ContentView: View {
    @StateObject private var viewModel = ViewModel()

    var body: some View {
        VStack {
            Text(viewModel.message)
                .padding()
            Button("Fetch Data") {
                Task {
                    await viewModel.fetchData()
                }
            }
        }
    }
}
```

Dans cet exemple, `ViewModel` est marqué avec `@MainActor`, ce qui signifie que toutes ses propriétés et méthodes s'exécuteront sur le *thread* principal. La méthode `updateMessage` modifie une propriété `@Published`, ce qui est une opération d'UI. Grâce à `@MainActor`, nous n'avons pas besoin de blocs `DispatchQueue.main.async` explicites, car le compilateur s'en charge pour nous.

### Isolation des Données et Détection des *Data Races* à la Compilation

L'un des avantages les plus puissants des acteurs est la capacité du compilateur Swift à détecter les *data races* potentielles au moment de la compilation. Le compilateur analyse les flux de données et les accès aux propriétés mutables des acteurs. Si une tentative d'accès non sécurisé à l'état d'un acteur est détectée (par exemple, un accès direct sans `await` depuis l'extérieur de l'acteur), le compilateur émettra une erreur, forçant le développeur à corriger le problème avant l'exécution. Cette détection précoce réduit considérablement la probabilité de bugs de concurrence difficiles à déboguer en production.

Le concept de **réentrancy** est également crucial avec les acteurs. Lorsqu'une méthode d'acteur `await`e une autre opération (par exemple, un appel à une autre méthode d'acteur ou une fonction asynchrone), l'acteur peut temporairement suspendre son exécution et permettre à d'autres messages d'être traités. Cela signifie que l'état de l'acteur peut changer entre le moment où une méthode `await`e et le moment où elle reprend. Les développeurs doivent en être conscients et concevoir leurs acteurs de manière à ce que leur état soit cohérent à travers ces points de suspension.

### Comparaison avec d'Autres Modèles de Concurrence

Les acteurs offrent une alternative plus sûre et plus idiomatique aux mécanismes de concurrence traditionnels comme les verrous, les sémaphores ou les files d'attente de dispatch. Le tableau suivant met en évidence les différences clés :

| Caractéristique | Acteurs Swift | Verrous/Sémaphores | Files d'Attente de Dispatch |
|---|---|---|---|
| **Isolation des Données** | Automatique (par sérialisation) | Manuelle (nécessite une gestion explicite) | Manuelle (nécessite une gestion explicite) |
| **Prévention des *Data Races*** | Détection à la compilation | Dépend de l'implémentation correcte | Dépend de l'implémentation correcte |
| **Complexité** | Faible (modèle intégré) | Élevée (facile aux erreurs) | Moyenne (nécessite une bonne compréhension) |
| **Lisibilité du Code** | Élevée (intentions claires) | Faible (code de synchronisation entremêlé) | Moyenne (blocs de dispatch) |
| **Performance** | Optimisée par le runtime Swift | Peut introduire des contentions | Bonne, mais peut nécessiter des barrières |
| **Réentrancy** | Gérée par le système (`await`) | Non gérée, risque de *deadlocks* | Non gérée, risque de *deadlocks* |

### Bonnes Pratiques et Considérations

*   **Granularité des Acteurs** : Concevez des acteurs avec une granularité appropriée. Un acteur ne devrait pas gérer trop de responsabilités, car cela pourrait entraîner des goulots d'étranglement. Inversement, trop d'acteurs pour des tâches triviales peuvent augmenter la surcharge.
*   **Minimiser l'État Mutable** : Bien que les acteurs protègent l'état mutable, il est toujours une bonne pratique de minimiser la quantité d'état mutable et de privilégier les types valeur immuables lorsque cela est possible.
*   **Éviter les *Deadlocks*** : Bien que les acteurs réduisent les *data races*, les *deadlocks* peuvent toujours se produire si deux acteurs tentent d'appeler des méthodes l'un sur l'autre de manière circulaire. Soyez conscient des dépendances entre acteurs.
*   **Tests** : Testez rigoureusement le comportement concurrent de vos acteurs, en utilisant des outils comme XCTest et le nouveau framework Swift Testing pour simuler des scénarios de concurrence.
*   **Interopérabilité** : Soyez prudent lorsque vous interagissez avec du code non-Swift ou des API plus anciennes qui ne sont pas conscientes des acteurs. Assurez-vous que les données passées entre ces contextes sont `Sendable` ou correctement synchronisées.

### Conclusion

Les acteurs et l'isolation des données sont des concepts fondamentaux du modèle de concurrence moderne de Swift. En fournissant un mécanisme sûr et structuré pour gérer l'état mutable partagé, les acteurs permettent aux développeurs de construire des applications concurrentes plus robustes et plus faciles à maintenir. L'intégration du protocole `Sendable` et la détection des *data races* à la compilation renforcent encore la sécurité, faisant de Swift un langage de choix pour le développement d'applications performantes et fiables dans des environnements concurrents.

### References

[1] [Swift Concurrency: Behind the Scenes - WWDC21](https://developer.apple.com/videos/play/wwdc2021/10254/)
[2] [SE-0302: Sendable and @Sendable closures](https://github.com/apple/swift-evolution/blob/main/proposals/0302-concurrent-value-and-actor-isolation.md)
[3] [SE-0338: Clarify the execution of nonisolated methods on actors](https://github.com/apple/swift-evolution/blob/main/proposals/0338-clarify-execution-of-nonisolated-methods-on-actors.md)
