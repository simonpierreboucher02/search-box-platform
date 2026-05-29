# Swift
## 27. Performance Optimization

L'optimisation des performances est un aspect crucial du développement logiciel, particulièrement dans des langages comme Swift qui visent à offrir à la fois sécurité et rapidité. Swift est conçu pour être performant dès le départ, grâce à son typage fort, son modèle de mémoire prévisible (ARC) et un compilateur sophistiqué basé sur LLVM. Cependant, pour atteindre des performances optimales, les développeurs doivent comprendre et appliquer des techniques d'optimisation spécifiques, en tirant parti des capacités du compilateur et des idiomes du langage.

Cette section explore les stratégies et les outils disponibles pour optimiser les applications Swift, en se concentrant sur des concepts clés tels que l'optimisation du module entier (WMO), la dévirtualisation et l'inlining. Nous examinerons également comment le code Swift est transformé par le compilateur pour maximiser l'efficacité, et comment les développeurs peuvent écrire du code qui facilite ces optimisations.

### Comprendre les Bases de l'Optimisation en Swift

Swift, en tant que langage compilé, bénéficie grandement des optimisations effectuées par son compilateur. Le processus de compilation transforme le code source en une représentation intermédiaire (SIL - Swift Intermediate Language), puis en code machine optimisé. Les objectifs principaux de l'optimisation sont de réduire le temps d'exécution, la consommation de mémoire et la taille du binaire.

Le compilateur Swift offre différents niveaux d'optimisation, généralement contrôlés par les paramètres de build dans Xcode ou via des drapeaux de compilation. Les niveaux courants incluent `-Onone` (pas d'optimisation, pour le débogage), `-O` (optimisations standard) et `-Osize` (optimisations pour la taille du binaire). Pour les builds de production, `-O` est le plus souvent utilisé, activant un ensemble d'optimisations agressives.

#### Profilage des Performances

Avant d'optimiser, il est essentiel de **profiler** l'application pour identifier les goulots d'étranglement. Des outils comme Instruments d'Apple sont indispensables pour cette tâche. Instruments permet de visualiser l'utilisation du CPU, de la mémoire, les appels système, et d'identifier les sections de code qui consomment le plus de ressources. Sans un profilage précis, les efforts d'optimisation peuvent être mal dirigés et inefficaces.

### Optimisation du Module Entier (Whole Module Optimization - WMO)

L'**Optimisation du Module Entier (WMO)** est une technique d'optimisation du compilateur qui permet d'analyser et d'optimiser l'ensemble du code source d'un module (par exemple, une cible d'application ou une bibliothèque) en une seule passe. Traditionnellement, les compilateurs traitent chaque fichier source indépendamment. Avec WMO, le compilateur a une vue globale de toutes les déclarations et utilisations au sein du module, ce qui lui permet d'effectuer des optimisations plus agressives et plus efficaces.

Lorsque WMO est activé, le compilateur peut prendre des décisions d'optimisation qui traversent les frontières des fichiers. Cela inclut des améliorations significatives pour l'inlining, la dévirtualisation et l'élimination du code mort. Le résultat est souvent un binaire plus rapide et parfois plus petit.

Pour activer WMO dans Xcode, vous pouvez définir le paramètre "Compilation Mode" sur "Whole Module" sous "Build Settings" pour votre cible. Par défaut, il est souvent réglé sur "Incremental" pour les builds de débogage afin d'accélérer les temps de compilation, mais "Whole Module" est recommandé pour les builds de publication.

| Mode de Compilation | Description | Avantages | Inconvénients |
| :----------------- | :---------- | :-------- | :------------ |
| **Incremental** | Compile les fichiers individuellement. | Temps de compilation plus rapides pour les changements mineurs. | Moins d'opportunités d'optimisation inter-fichiers. |
| **Whole Module** | Compile tous les fichiers du module en une seule unité. | Optimisations plus agressives et performances accrues. | Temps de compilation plus longs pour les changements mineurs. |

### Dévirtualisation

La **dévirtualisation** est une optimisation du compilateur qui convertit les appels de méthodes dynamiques (virtuels) en appels statiques (directs). Dans les langages orientés objet comme Swift, les méthodes peuvent être polymorphiques, ce qui signifie que l'implémentation exacte d'une méthode appelée sur une instance peut dépendre du type réel de l'instance à l'exécution. Cela nécessite une recherche dans une table de méthodes virtuelles (vtable), ce qui introduit une surcharge.

Swift utilise la dévirtualisation pour éliminer cette surcharge lorsque le compilateur peut déterminer statiquement le type exact de l'instance et donc la méthode à appeler. Cela est particulièrement efficace avec les types valeur (structs, enums) qui n'ont pas de sémantique de dispatch dynamique par défaut, et avec les classes lorsque le compilateur peut prouver qu'une méthode n'est pas overrideable ou que le type de l'instance est connu.

Les mots-clés `final` et `private` jouent un rôle important dans la dévirtualisation. Marquer une classe ou une méthode comme `final` indique au compilateur qu'elle ne peut pas être sous-classée ou overrideée, permettant ainsi des appels directs. De même, les méthodes `private` ne peuvent être appelées qu'au sein de leur portée de déclaration, ce qui facilite la dévirtualisation.

```swift
// Exemple de dévirtualisation

class BaseClass {
    func performAction() {
        print("Action from BaseClass")
    }
}

final class FinalClass: BaseClass {
    // Cette méthode peut être dévirtualisée car la classe est finale
    override func performAction() {
        print("Action from FinalClass")
    }
}

class NonFinalClass: BaseClass {
    // Cette méthode est virtuelle et ne peut pas être dévirtualisée facilement
    override func performAction() {
        print("Action from NonFinalClass")
    }
}

func executeAction(instance: BaseClass) {
    instance.performAction() // Appel virtuel potentiel
}

let finalInstance = FinalClass()
let nonFinalInstance = NonFinalClass()

executeAction(instance: finalInstance) // Le compilateur peut dévirtualiser cet appel si WMO est activé et le contexte le permet
executeAction(instance: nonFinalInstance) // Probablement un appel virtuel

// Méthodes privées sont souvent dévirtualisées
class MyPrivateClass {
    private func internalOperation() {
        print("Internal operation")
    }

    func publicOperation() {
        internalOperation() // Cet appel sera probablement dévirtualisé
    }
}

let myPrivateInstance = MyPrivateClass()
myPrivateInstance.publicOperation()
```

Dans l'exemple ci-dessus, l'appel à `performAction()` sur `finalInstance` a une plus grande chance d'être dévirtualisé que sur `nonFinalInstance`, surtout si le compilateur peut voir l'ensemble du module et déterminer qu'il n'y a pas d'autres sous-classes ou overrides pertinents. Les méthodes `private` sont des candidates idéales pour la dévirtualisation.

### Inlining (Intégration de Fonctions)

L'**inlining** est une optimisation du compilateur où le corps d'une fonction est inséré directement au point d'appel, plutôt que de générer un appel de fonction séparé. Cela élimine la surcharge associée aux appels de fonction (sauvegarde des registres, poussée d'arguments sur la pile, saut, etc.), ce qui peut améliorer considérablement les performances pour les petites fonctions fréquemment appelées.

Le compilateur Swift décide automatiquement quelles fonctions inliner en fonction de divers facteurs, tels que la taille de la fonction, la fréquence d'appel et le niveau d'optimisation. Les fonctions génériques et les closures sont souvent de bons candidats pour l'inlining, car le compilateur peut spécialiser leur code pour des types ou des contextes spécifiques.

Les attributs `@[inline]` et `@[noinline]` peuvent être utilisés pour donner des indices au compilateur, bien qu'il soit généralement préférable de laisser le compilateur prendre ces décisions. `@[inline]` suggère au compilateur d'inliner une fonction, tandis que `@[noinline]` lui demande de ne pas le faire. L'utilisation abusive de `@[inline]` peut en fait dégrader les performances en augmentant la taille du code et en réduisant l'efficacité du cache d'instructions.

```swift
// Exemple d'inlining

@inline(__always) func add(_ a: Int, _ b: Int) -> Int {
    return a + b
}

func calculateSum(numbers: [Int]) -> Int {
    var sum = 0
    for number in numbers {
        sum = add(sum, number) // Le compilateur peut inliner la fonction add ici
    }
    return sum
}

let numbers = Array(1...1000)
let total = calculateSum(numbers: numbers)
print("Total: \(total)")

// Un autre exemple avec une closure
func applyOperation(value: Int, operation: (Int) -> Int) -> Int {
    return operation(value)
}

let result = applyOperation(value: 10) { x in
    return x * 2 // Cette closure est un bon candidat pour l'inlining
}
print("Result: \(result)")
```

Dans l'exemple `add`, l'attribut `@[inline(__always)]` est une directive forte pour le compilateur d'inliner la fonction. Pour la closure dans `applyOperation`, le compilateur peut souvent inliner la logique de la closure directement au point d'appel, évitant ainsi la surcharge d'un appel de fonction.

### Autres Considérations d'Optimisation

Au-delà des optimisations du compilateur, les développeurs peuvent adopter des pratiques de codage qui favorisent de meilleures performances :

*   **Utilisation des types valeur (Structs et Enums)** : Les types valeur sont stockés sur la pile (ou directement dans le contexte d'un objet), ce qui réduit la pression sur le tas et les coûts de gestion de la mémoire (ARC). Ils évitent également le dispatch dynamique, favorisant la dévirtualisation.
*   **Minimiser les allocations sur le tas** : Chaque allocation sur le tas (pour les instances de classe, les closures capturant des références, etc.) a un coût. Réduire le nombre d'allocations et de désallocations peut améliorer les performances.
*   **Éviter les copies inutiles** : Les types valeur sont copiés lors de l'affectation ou du passage en argument. Pour les grandes structures, cela peut être coûteux. Utiliser `inout` pour les paramètres ou des types référence lorsque les copies sont excessives peut être bénéfique.
*   **Optimisation des boucles** : Les boucles sont souvent des points chauds de performance. Minimiser le travail à l'intérieur des boucles, éviter les appels de fonction coûteux et utiliser des algorithmes efficaces sont essentiels.
*   **Utilisation de la concurrence** : Pour les tâches intensives en CPU, l'utilisation de l'API de concurrence de Swift (Async/Await, Actors) peut distribuer le travail sur plusieurs cœurs, améliorant ainsi la réactivité et le débit de l'application.
*   **Lazy Initialization** : Initialiser des propriétés coûteuses uniquement lorsqu'elles sont nécessaires peut économiser des ressources, surtout si ces propriétés ne sont pas toujours utilisées.

### Références

1.  [The Swift Programming Language - Performance](https://docs.swift.org/swift-book/LanguageGuide/Performance.html)
2.  [Swift.org - Optimizing Swift Performance](https://swift.org/blog/optimizing-swift-performance/)
3.  [Swift Evolution Proposal SE-0117: Allow distinguishing between public and internal declarations](https://github.com/apple/swift-evolution/blob/main/proposals/0117-public-internal.md) (Relatif à la dévirtualisation et à la visibilité)
4.  [WWDC 2016 - Understanding Swift Performance](https://developer.apple.com/videos/play/wwdc2016/416/)
5.  [WWDC 2018 - High Performance Swift](https://developer.apple.com/videos/play/wwdc2018/407/)
