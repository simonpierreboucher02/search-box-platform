# Swift
## 6. Functions and Closures

Les fonctions et les closures sont des blocs de code autonomes qui effectuent une tâche spécifique. Swift met l'accent sur la flexibilité et la puissance de ces constructions, les traitant comme des citoyens de première classe, ce qui permet des paradigmes de programmation fonctionnelle robustes. Ce chapitre explore en profondeur les signatures de fonctions, les étiquettes d'arguments, les différents types de closures (échappantes et non-échappantes), la capture de variables, les autoclosures, et leur rôle en tant que citoyens de première classe dans le langage Swift.

### 6.1. Fonctions : Définition et Appel

Les fonctions sont le pilier de l'organisation du code. Elles permettent de regrouper des instructions logiquement liées, d'améliorer la lisibilité et la réutilisabilité du code. En Swift, la syntaxe de définition d'une fonction est claire et expressive, incluant le nom de la fonction, ses paramètres et son type de retour.

#### 6.1.1. Syntaxe et Signatures de Fonctions

Une fonction en Swift est définie à l'aide du mot-clé `func`. Chaque fonction possède une **signature** unique, composée de son nom et des types de ses paramètres. Le type de retour est spécifié après une flèche (`->`).

```swift
func greet(person: String) -> String {
    return "Bonjour, \(person)!"
}

// Appel de la fonction
let greeting = greet(person: "Alice")
print(greeting) // Affiche "Bonjour, Alice!"
```

Dans cet exemple, `greet(person:)` est le nom complet de la fonction, où `person` est l'étiquette d'argument externe et interne. Le type de retour est `String`.

#### 6.1.2. Étiquettes d'Arguments et Noms de Paramètres

Swift permet de spécifier des **étiquettes d'arguments** externes pour améliorer la lisibilité des appels de fonction, tout en utilisant des **noms de paramètres** internes pour le corps de la fonction. Par défaut, les noms de paramètres sont utilisés comme étiquettes d'arguments. Il est possible de définir des étiquettes d'arguments différentes ou de les omettre.

```swift
// Fonction avec étiquettes d'arguments différentes
func sendMessage(to recipient: String, message content: String) {
    print("À \(recipient) : \(content)")
}

sendMessage(to: "Bob", message: "Rendez-vous à 14h.")

// Fonction avec étiquettes d'arguments omises (avec _)
func add(_ a: Int, _ b: Int) -> Int {
    return a + b
}

let sum = add(10, 20)
print(sum) // Affiche 30
```

L'utilisation d'étiquettes d'arguments claires est une pratique idiomatique en Swift, favorisant la clarté au point d'appel [1].

#### 6.1.3. Valeurs de Retour Multiples et Types Optionnels

Les fonctions peuvent retourner plusieurs valeurs en utilisant des **tuples**. Elles peuvent également retourner des types optionnels (`Optional`) pour indiquer l'absence d'une valeur.

```swift
func minMax(array: [Int]) -> (min: Int, max: Int)? {
    guard !array.isEmpty else { return nil }
    var currentMin = array[0]
    var currentMax = array[0]
    for value in array[1..<array.count] {
        if value < currentMin {
            currentMin = value
        } else if value > currentMax {
            currentMax = value
        }
    }
    return (currentMin, currentMax)
}

if let bounds = minMax(array: [8, -6, 2, 109, 3, 71]) {
    print("min est \(bounds.min) et max est \(bounds.max)") // Affiche "min est -6 et max est 109"
} else {
    print("Le tableau est vide.")
}
```

### 6.2. Closures : Blocs de Code Flexibles

Les closures sont des blocs de fonctionnalité autonomes qui peuvent être passés et utilisés dans votre code. Elles sont similaires aux fonctions, mais peuvent capturer et stocker des références à toutes les variables et constantes de leur contexte environnant. En Swift, les closures sont des citoyens de première classe, ce qui signifie qu'elles peuvent être assignées à des variables, passées comme arguments à des fonctions et retournées par des fonctions.

#### 6.2.1. Syntaxe des Closures

La syntaxe des closures en Swift est optimisée pour la concision. La forme la plus complète d'une closure ressemble à ceci :

```swift
{ (parameters) -> returnType in
    statements
}
```

Swift fournit plusieurs raccourcis pour les closures, rendant leur utilisation très flexible :

*   **Inférence de type** : Swift peut inférer les types des paramètres et du type de retour.
*   **Closures à un seul argument** : Le mot-clé `in` peut être omis si la closure n'a pas de corps.
*   **Noms de paramètres abrégés** : `$0`, `$1`, `$2`, etc., pour les paramètres.
*   **Closures finales** : Si une closure est le dernier argument d'une fonction, elle peut être écrite après les parenthèses de l'appel de fonction.

```swift
let names = ["Chris", "Alex", "Ewa", "Barry", "Daniella"]

// Closure complète
let sortedNames = names.sorted(by: { (s1: String, s2: String) -> Bool in
    return s1 > s2
})

// Inférence de type et noms de paramètres abrégés
let sortedNamesShort = names.sorted(by: { $0 > $1 })

// Closure finale
let sortedNamesTrailing = names.sorted { $0 > $1 }

print(sortedNames) // Affiche ["Ewa", "Daniella", "Chris", "Barry", "Alex"]
```

#### 6.2.2. Capture de Variables

Une caractéristique puissante des closures est leur capacité à **capturer** des variables et des constantes de leur contexte environnant. Cela signifie que la closure peut toujours accéder et modifier ces valeurs, même après que le contexte d'origine ait disparu.

```swift
func makeIncrementer(forIncrement amount: Int) -> () -> Int {
    var runningTotal = 0
    func incrementer() -> Int {
        runningTotal += amount
        return runningTotal
    }
    return incrementer
}

let incrementByTen = makeIncrementer(forIncrement: 10)
print(incrementByTen()) // Affiche 10
print(incrementByTen()) // Affiche 20

let incrementBySeven = makeIncrementer(forIncrement: 7)
print(incrementBySeven()) // Affiche 7
```

Dans cet exemple, `incrementer` est une closure imbriquée qui capture `runningTotal` et `amount` de son contexte. Chaque appel à `makeIncrementer` crée une nouvelle instance de `runningTotal` et `incrementer`, permettant à chaque incrémenteur de maintenir son propre état [2].

#### 6.2.3. Closures Échappantes (`@escaping`) vs Non-Échappantes

Une closure est dite **échappante** (`@escaping`) si elle peut être stockée dans une variable qui survit à la portée de la fonction à laquelle elle est passée, ou si elle est exécutée de manière asynchrone. Par défaut, les closures passées comme arguments à une fonction sont non-échappantes. Cela signifie qu'elles sont exécutées avant que la fonction ne retourne, et leur durée de vie est liée à celle de la fonction.

Le mot-clé `@escaping` est utilisé pour marquer explicitement une closure comme échappante. Cela a des implications importantes pour la gestion de la mémoire, car une closure échappante peut créer un cycle de référence fort si elle capture `self` sans précaution.

```swift
var completionHandlers: [() -> Void] = []

func someFunctionWithEscapingClosure(completionHandler: @escaping () -> Void) {
    completionHandlers.append(completionHandler)
}

func someFunctionWithNonescapingClosure(closure: () -> Void) {
    closure()
}

class SomeClass {
    var x = 10
    func doSomething() {
        someFunctionWithEscapingClosure { [weak self] in
            self?.x = 100
        }
        someFunctionWithNonescapingClosure { // Pas besoin de [weak self] ici
            x = 200
        }
    }
}

let instance = SomeClass()
instance.doSomething()
print(instance.x) // Affiche 200 (de la closure non-échappante)

completionHandlers.first?() // Exécute la closure échappante
print(instance.x) // Affiche 100 (de la closure échappante)
```

L'utilisation de `[weak self]` ou `[unowned self]` dans les listes de capture est cruciale pour éviter les cycles de référence forts avec les closures échappantes [3].

#### 6.2.4. Autoclosures (`@autoclosure`)

Une **autoclosure** est une closure qui est automatiquement créée autour d'une expression que vous passez comme argument à une fonction. Elle ne prend aucun argument et, lorsqu'elle est appelée, elle renvoie la valeur de l'expression qu'elle encapsule. L'attribut `@autoclosure` est utilisé pour marquer un paramètre de fonction comme une autoclosure.

Les autoclosures permettent de retarder l'évaluation d'une expression jusqu'à ce que la closure soit réellement appelée, ce qui peut être utile pour des opérations coûteuses ou pour implémenter des comportements de court-circuit.

```swift
func serve(customer customerProvider: @autoclosure () -> String) {
    print("Maintenant au service de \(customerProvider())")
}

serve(customer: "Alice") // L'expression "Alice" est automatiquement convertie en autoclosure

// Exemple plus complexe avec court-circuit
var customersInLine = ["Chris", "Alex", "Ewa", "Barry", "Daniella"]
func collectCustomerProvider(_ customerProvider: @autoclosure () -> String) -> String {
    return customerProvider()
}

let customer = collectCustomerProvider(customersInLine.remove(at: 0))
print("Le client collecté est \(customer).") // Affiche "Le client collecté est Chris."
print("\(customersInLine.count) clients restants.") // Affiche "4 clients restants."
```

Il est important de noter que les autoclosures peuvent rendre le code moins clair si elles sont utilisées de manière excessive, car il n'est pas évident qu'une expression est retardée. Elles sont souvent utilisées dans des API de haut niveau pour améliorer la lisibilité au point d'appel [4].

### 6.3. Closures comme Citoyens de Première Classe

En Swift, les closures sont des **citoyens de première classe**, ce qui signifie qu'elles peuvent être traitées comme n'importe quel autre type de données. Elles peuvent être :

*   **Assignées à des variables ou des constantes** : Comme démontré avec `sortedNames`.
*   **Passées comme arguments à des fonctions** : L'exemple `sorted(by:)` est un cas classique.
*   **Retournées par des fonctions** : L'exemple `makeIncrementer` illustre cela.
*   **Stockées dans des collections** : Comme `completionHandlers`.

Cette capacité permet des techniques de programmation fonctionnelle avancées, telles que le *currying*, la *composition de fonctions* et la création de *fonctions d'ordre supérieur*.

#### 6.3.1. Fonctions d'Ordre Supérieur

Les fonctions d'ordre supérieur sont des fonctions qui prennent une ou plusieurs fonctions (ou closures) comme arguments, ou qui retournent une fonction (ou closure). Des exemples courants en Swift incluent `map`, `filter`, et `reduce`.

```swift
let numbers = [1, 2, 3, 4, 5]

// map: Applique une transformation à chaque élément
let squaredNumbers = numbers.map { $0 * $0 }
print(squaredNumbers) // Affiche [1, 4, 9, 16, 25]

// filter: Sélectionne les éléments qui satisfont une condition
let evenNumbers = numbers.filter { $0 % 2 == 0 }
print(evenNumbers) // Affiche [2, 4]

// reduce: Combine tous les éléments en une seule valeur
let sumOfNumbers = numbers.reduce(0) { $0 + $1 }
print(sumOfNumbers) // Affiche 15
```

Ces fonctions sont extrêmement puissantes pour manipuler des collections de manière déclarative et concise, réduisant la nécessité de boucles explicites et améliorant la lisibilité du code [5].

### 6.4. Gestion des Erreurs dans les Fonctions et Closures

Les fonctions et les closures peuvent propager des erreurs en utilisant le mot-clé `throws`. Une fonction ou une closure qui peut lancer une erreur doit être marquée avec `throws` dans sa signature.

```swift
enum DataError: Error {
    case invalidData
    case networkError(String)
}

func fetchData(from url: String) throws -> String {
    guard url.hasPrefix("https://") else {
        throw DataError.invalidData
    }
    // Simuler une opération réseau
    if url == "https://badurl.com" {
        throw DataError.networkError("Impossible de se connecter au serveur.")
    }
    return "Données de \(url)"
}

// Appel d'une fonction qui lance une erreur
do {
    let data = try fetchData(from: "https://goodurl.com")
    print(data)
    let badData = try fetchData(from: "http://insecure.com")
    print(badData)
} catch DataError.invalidData {
    print("Erreur: URL invalide.")
} catch DataError.networkError(let message) {
    print("Erreur réseau: \(message)")
} catch {
    print("Une erreur inattendue est survenue: \(error)")
}
```

Les closures peuvent également être marquées avec `throws` et `rethrows` si elles sont passées comme arguments à une fonction qui peut lancer une erreur. Le mot-clé `rethrows` indique qu'une fonction ne lance une erreur que si l'une de ses closures d'argument lance une erreur [6].

### 6.5. Comparaison des Fonctions et Closures

Bien que les fonctions et les closures partagent de nombreuses similitudes, il existe des distinctions clés, notamment en termes de syntaxe et de contexte d'utilisation.

| Caractéristique         | Fonctions                                      | Closures                                                                |
| :---------------------- | :--------------------------------------------- | :---------------------------------------------------------------------- |
| **Définition**          | Nommées, définies avec `func`                  | Anonymes (généralement), définies avec `{}`                             |
| **Capture de Contexte** | Ne capturent pas de contexte par défaut        | Capturent les variables et constantes de leur contexte environnant      |
| **Syntaxe**             | Plus formelle, avec `func`, nom, paramètres, `->` | Plus concise, avec des raccourcis comme `$0`, `$1`, closures finales |
| **Utilisation Typique** | Blocs de code réutilisables, API publiques     | Passées comme arguments, callbacks, définitions de comportement en ligne |
| **`self` explicite**    | Non requis dans les méthodes d'instance        | Requis pour les closures échappantes capturant `self`                   |

### Références

1.  [Functions - The Swift Programming Language (Swift 6)](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/functions)
2.  [Closures - The Swift Programming Language (Swift 6)](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/closures)
3.  [Automatic Reference Counting - The Swift Programming Language (Swift 6)](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/automaticreferencecounting)
4.  [Autoclosures - The Swift Programming Language (Swift 6)](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/closures#Autoclosures)
5.  [Collection Operations - Apple Developer Documentation](https://developer.apple.com/documentation/swift/array#topics)
6.  [Error Handling - The Swift Programming Language (Swift 6)](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/errorhandling)
