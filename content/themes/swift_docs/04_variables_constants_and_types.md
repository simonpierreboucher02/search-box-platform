# Swift
## 4. Variables, Constants, and Types

### Introduction aux Variables, Constantes et Types

Swift, le langage de programmation développé par Apple, est conçu avec la sécurité, la performance et la modernité à l'esprit. Au cœur de sa philosophie se trouve un système de types robuste et une gestion claire de la mutabilité via les variables et les constantes. Cette section explore en profondeur ces concepts fondamentaux, essentiels pour écrire du code Swift idiomatique et fiable.

Le typage statique de Swift, combiné à une puissante inférence de type, permet aux développeurs d'écrire du code concis sans sacrifier la sécurité. La distinction explicite entre les **constantes** (`let`) et les **variables** (`var`) encourage la création de code plus prévisible et plus facile à maintenir, en garantissant que les valeurs qui ne sont pas censées changer ne le fassent pas accidentellement [1]. De plus, la gestion des types en Swift, notamment la différence entre les types valeur et les types référence, est cruciale pour comprendre le comportement des données et optimiser les performances.

### Constantes et Variables

En Swift, les constantes et les variables sont utilisées pour stocker des valeurs. La principale différence réside dans leur mutabilité : une **constante** est une valeur qui, une fois définie, ne peut plus être modifiée, tandis qu'une **variable** peut être modifiée après sa déclaration. Cette distinction est fondamentale pour la sécurité et la clarté du code en Swift.

#### Déclaration de Constantes (`let`)

Les constantes sont déclarées à l'aide du mot-clé `let`. Elles sont préférables aux variables chaque fois qu'une valeur ne doit pas changer. Cela permet au compilateur Swift d'effectuer des optimisations et aide à prévenir les erreurs logiques en garantissant l'immuabilité des données.

```swift
// Déclaration d'une constante pour le nombre maximal de tentatives de connexion
let maximumLoginAttempts = 3
print("Nombre maximal de tentatives de connexion : \(maximumLoginAttempts)")

// Tentative de modification d'une constante (provoquera une erreur de compilation)
// maximumLoginAttempts = 5 // Erreur de compilation: 'let' constant 'maximumLoginAttempts' cannot be reassigned

// Une constante peut être initialisée plus tard, à condition qu'elle le soit une seule fois
let appName: String
let environment = "production"

if environment == "development" {
    appName = "MyApp-Dev"
} else {
    appName = "MyApp-Prod"
}

print("Nom de l'application : \(appName)")
```

Dans l'exemple ci-dessus, `maximumLoginAttempts` est une constante car le nombre maximal de tentatives ne devrait pas changer au cours de l'exécution du programme. `appName` est également une constante, mais son initialisation est conditionnelle, garantissant qu'elle reçoit une valeur unique avant d'être utilisée.

#### Déclaration de Variables (`var`)

Les variables sont déclarées à l'aide du mot-clé `var`. Elles sont utilisées pour les valeurs qui sont susceptibles de changer au cours de la vie du programme.

```swift
// Déclaration d'une variable pour le nombre actuel de tentatives de connexion
var currentLoginAttempt = 0
print("Tentatives de connexion actuelles : \(currentLoginAttempt)")

// Modification de la valeur de la variable
currentLoginAttempt = 1
print("Nouvelles tentatives de connexion : \(currentLoginAttempt)")

// Une variable peut changer de valeur, mais pas de type
// currentLoginAttempt = "one" // Erreur de compilation: Cannot assign value of type 'String' to type 'Int'
```

L'exemple montre comment `currentLoginAttempt` peut être incrémenté, reflétant son rôle de compteur mutable. Il est important de noter qu'une variable ne peut pas changer de type après sa déclaration initiale, même si sa valeur peut être modifiée.

#### Noms de Constantes et Variables

Les noms de constantes et de variables en Swift peuvent contenir presque tous les caractères, y compris les caractères Unicode. Cependant, ils ne peuvent pas contenir d'espaces, de symboles mathématiques, de flèches, de scalaires Unicode à usage privé, ni de caractères de ligne et de boîte. Ils ne peuvent pas non plus commencer par un chiffre, bien que les chiffres puissent être inclus ailleurs dans le nom [1].

```swift
let π = 3.14159
let 你好世界 = "Hello World"
var 🐶🐮 = "DogCow"

print("Pi : \(π)")
print("Message : \(你好世界)")
print("Animal : \(🐶🐮)")
```

Il est recommandé d'utiliser des noms clairs et descriptifs pour améliorer la lisibilité du code.

### Types en Swift

Swift est un langage fortement typé et sûr. Cela signifie que chaque variable et constante doit avoir un type défini, et Swift s'assure que vous utilisez les types de manière cohérente. Cette **sécurité des types** aide à prévenir les erreurs en phase de compilation plutôt qu'en phase d'exécution [1].

#### Inférence de Type

Bien que Swift soit fortement typé, il n'est pas toujours nécessaire de spécifier explicitement le type de chaque constante ou variable. Swift utilise l'**inférence de type** pour déterminer automatiquement le type approprié en fonction de la valeur que vous lui assignez. Cela rend le code plus concis tout en conservant la sécurité des types [1].

```swift
// Inférence de type : Swift déduit que 'welcomeMessage' est de type String
var welcomeMessage = "Bonjour, Swift!"

// Inférence de type : Swift déduit que 'temperature' est de type Double
let temperature = 25.5

// Inférence de type : Swift déduit que 'isEnabled' est de type Bool
var isEnabled = true

print("Message : \(welcomeMessage), Température : \(temperature), Activé : \(isEnabled)")
```

#### Annotations de Type

Dans certains cas, ou pour des raisons de clarté, vous pouvez souhaiter spécifier explicitement le type d'une constante ou d'une variable à l'aide d'une **annotation de type**. Cela se fait en plaçant deux points (`:`) après le nom de la constante ou de la variable, suivi du nom du type.

```swift
// Annotation de type explicite pour une variable de type String
var explicitMessage: String = "Ceci est un message explicite."

// Annotation de type sans initialisation immédiate
var userScore: Int
userScore = 100

// Déclaration de plusieurs variables du même type sur une seule ligne
var red, green, blue: Double
red = 1.0; green = 0.5; blue = 0.2
print("Couleur RGB : (\(red), \(green), \(blue))")
```

Les annotations de type sont particulièrement utiles lorsque vous déclarez une constante ou une variable sans lui donner de valeur initiale, ou lorsque l'inférence de type pourrait être ambiguë.

#### Types Valeur vs. Types Référence

Une distinction cruciale en Swift est celle entre les **types valeur** et les **types référence**. Cette différence affecte la manière dont les données sont stockées et copiées [2].

*   **Types Valeur** : Une instance d'un type valeur, lorsqu'elle est assignée à une variable ou passée à une fonction, est **copiée**. Chaque variable ou constante détient sa propre copie des données. Les `struct` (structures), `enum` (énumérations) et `tuple` (tuples) sont des types valeur en Swift. Les collections standard comme `Array`, `Dictionary` et `Set` sont également des types valeur [2].

*   **Types Référence** : Une instance d'un type référence, lorsqu'elle est assignée ou passée, n'est **pas copiée**. Au lieu de cela, une référence (un pointeur) vers la même instance est utilisée. Plusieurs variables ou constantes peuvent ainsi faire référence à la même instance de données. Les `class` (classes) et `actor` (acteurs) sont des types référence en Swift [2].

Le tableau suivant résume les principales différences :

| Caractéristique       | Types Valeur (ex: `struct`, `enum`, `tuple`) | Types Référence (ex: `class`, `actor`) |
| :-------------------- | :------------------------------------------- | :------------------------------------- |
| **Comportement de copie** | Copie des données (indépendantes)            | Copie de la référence (partagées)      |
| **Stockage**          | Pile (Stack) pour les petites instances, ou intégré dans d'autres types | Tas (Heap)                             |
| **Mutabilité**        | Chaque copie est indépendante                 | Les modifications affectent toutes les références |
| **Héritage**          | Non supporté                                 | Supporté                               |
| **Désinitialisation** | Non applicable                               | `deinit` pour libérer les ressources   |

##### Exemple de Types Valeur

```swift
struct Point {
    var x: Int
    var y: Int
}

var p1 = Point(x: 10, y: 20)
var p2 = p1 // p2 est une COPIE de p1

p2.x = 30

print("p1: (\(p1.x), \(p1.y))") // Output: p1: (10, 20)
print("p2: (\(p2.x), \(p2.y))") // Output: p2: (30, 20)
```

Dans cet exemple, `p1` et `p2` sont des instances distinctes de la structure `Point`. La modification de `p2.x` n'affecte pas `p1.x` car `p2` a reçu une copie des valeurs de `p1`.

##### Exemple de Types Référence

```swift
class Person {
    var name: String
    init(name: String) {
        self.name = name
    }
}

var person1 = Person(name: "Alice")
var person2 = person1 // person2 est une RÉFÉRENCE à la MÊME instance que person1

person2.name = "Bob"

print("Personne 1 : \(person1.name)") // Output: Personne 1 : Bob
print("Personne 2 : \(person2.name)") // Output: Personne 2 : Bob
```

Ici, `person1` et `person2` font référence à la même instance de la classe `Person`. Par conséquent, la modification de `person2.name` affecte également `person1.name`.

Le choix entre un type valeur et un type référence est une décision de conception importante en Swift. En général, il est recommandé de privilégier les structures (`struct`) (types valeur) par défaut, et de n'utiliser les classes (`class`) (types référence) que lorsque les caractéristiques des types référence (héritage, identité partagée) sont explicitement nécessaires [2].

#### Tuples

Les **tuples** en Swift permettent de regrouper plusieurs valeurs en une seule valeur composée. Les valeurs au sein d'un tuple peuvent être de n'importe quel type et n'ont pas besoin d'être du même type. Les tuples sont particulièrement utiles pour retourner plusieurs valeurs d'une fonction [1].

```swift
// Un tuple simple pour représenter un code d'état HTTP
let http404Error = (404, "Not Found")
print("Code d'erreur HTTP : \(http404Error.0), Description : \(http404Error.1)")

// Décomposition d'un tuple en constantes individuelles
let (statusCode, statusMessage) = http404Error
print("Statut : \(statusCode), Message : \(statusMessage)")

// Ignorer des parties du tuple lors de la décomposition
let (justTheStatusCode, _) = http404Error
print("Juste le code : \(justTheStatusCode)")

// Tuples avec des noms d'éléments
let http200Status = (code: 200, description: "OK")
print("Code : \(http200Status.code), Description : \(http200Status.description)")

// Fonction retournant un tuple
func getUserInfo() -> (name: String, age: Int, city: String) {
    return ("Alice", 30, "New York")
}

let userInfo = getUserInfo()
print("Utilisateur : \(userInfo.name), Âge : \(userInfo.age), Ville : \(userInfo.city)")
```

Les tuples sont légers et flexibles, mais ne sont pas destinés à la création de structures de données complexes. Pour des structures plus élaborées, il est préférable d'utiliser des structures (`struct`) ou des classes (`class`) [1].

#### Sécurité des Types (Type Safety)

La sécurité des types est une caractéristique fondamentale de Swift qui garantit que le code est exempt d'erreurs de type. Le compilateur Swift vérifie les types lors de la compilation et signale toute incompatibilité. Cela signifie qu'un `String` ne peut pas être utilisé là où un `Int` est attendu, évitant ainsi de nombreuses erreurs courantes [1].

```swift
var myString: String = "Hello"
// myString = 123 // Erreur de compilation: Cannot assign value of type 'Int' to type 'String'

func processNumber(number: Int) {
    print("Le nombre est : \(number)")
}

// processNumber(number: "five") // Erreur de compilation: Cannot convert value of type 'String' to expected argument type 'Int'
processNumber(number: 5)
```

Cette rigueur du système de types contribue à la robustesse et à la fiabilité des applications Swift.

### Conclusion

La compréhension des variables, des constantes et du système de types de Swift est essentielle pour tout développeur. L'utilisation judicieuse de `let` et `var` pour gérer la mutabilité, la confiance dans l'inférence de type pour un code concis, et une appréciation des types valeur et référence pour une gestion efficace de la mémoire et du comportement des données, sont des piliers de la programmation Swift. Ces concepts, combinés à la sécurité des types inhérente au langage, permettent de construire des applications robustes, performantes et faciles à maintenir.

### References
[1] [The Basics - Documentation | Swift.org](https://docs.swift.org/swift-book/LanguageGuide/TheBasics.html)
[2] [Value And Reference Types In Swift](https://swift.org/documentation/articles/value-and-reference-types.html)
