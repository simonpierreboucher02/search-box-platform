"""# Swift
## 3. Swift Syntax and Language Basics

La syntaxe de Swift est conçue pour être claire, concise et expressive, facilitant la lecture et la maintenance du code. Elle intègre des concepts modernes de programmation tout en garantissant la sécurité et la performance. Ce chapitre explore les fondements de la syntaxe de Swift, y compris les variables, les constantes, les types de données, les opérateurs et les structures de contrôle de base.

### 3.1 Les Fondamentaux de la Syntaxe Swift

Swift adopte une approche moderne de la syntaxe, en se concentrant sur la lisibilité et la sécurité. Contrairement à d'autres langages, Swift ne nécessite pas de points-virgules pour terminer les instructions, bien qu'ils puissent être utilisés pour séparer plusieurs instructions sur une seule ligne. Les accolades `{}` sont utilisées pour délimiter les blocs de code, tels que les fonctions, les boucles et les conditions.

#### 3.1.1 Commentaires

Les commentaires sont essentiels pour documenter le code et améliorer sa compréhension. Swift prend en charge deux types de commentaires :

*   **Commentaires sur une seule ligne** : Commencent par deux barres obliques `//`.
*   **Commentaires sur plusieurs lignes** : Commencent par `/*` et se terminent par `*/`. Ils peuvent être imbriqués.

```swift
// Ceci est un commentaire sur une seule ligne

/* Ceci est un
   commentaire sur
   plusieurs lignes */

/* Vous pouvez même /* imbriquer */ des commentaires sur plusieurs lignes */
```

#### 3.1.2 Points-virgules

Swift n'exige pas de points-virgules à la fin de chaque instruction. Cependant, ils sont nécessaires si vous souhaitez écrire plusieurs instructions sur une seule ligne [1].

```swift
let name = "Alice"
print(name) // Pas de point-virgule nécessaire

let age = 30; print(age) // Point-virgule nécessaire pour deux instructions sur une ligne
```

### 3.2 Variables et Constantes

Swift met l'accent sur la **sécurité des types** et la **mutabilité**. Les variables et les constantes sont déclarées avec des mots-clés spécifiques, et leur type est souvent inféré par le compilateur.

#### 3.2.1 Déclaration de Constantes avec `let`

Les constantes sont déclarées avec le mot-clé `let`. Une fois qu'une valeur est assignée à une constante, elle ne peut plus être modifiée. L'utilisation de `let` est préférée chaque fois que la valeur ne doit pas changer, ce qui améliore la sécurité et les performances du code [2].

```swift
let maximumNumberOfLoginAttempts = 10
// maximumNumberOfLoginAttempts = 11 // Ceci provoquerait une erreur de compilation

let welcomeMessage: String = "Bonjour"
// Le type String est explicitement annoté, mais il peut être inféré
```

#### 3.2.2 Déclaration de Variables avec `var`

Les variables sont déclarées avec le mot-clé `var`. Leur valeur peut être modifiée après l'initialisation.

```swift
var currentLoginAttempt = 0
currentLoginAttempt = 1 // La valeur peut être modifiée

var friendlyWelcome = "Hello!"
friendlyWelcome = "Bonjour!"
```

#### 3.2.3 Inférence de Type

Swift est un langage à **typage statique**, mais il utilise l'**inférence de type** pour déterminer automatiquement le type d'une variable ou d'une constante en fonction de la valeur que vous lui assignez. Cela réduit la verbosité du code tout en conservant la sécurité des types [3].

```swift
let meaningOfLife = 42 // Inférence de type: Int
let pi = 3.14159 // Inférence de type: Double
let anotherPi: Double = 3 + 0.14159 // Inférence de type: Double, même avec annotation explicite
```

#### 3.2.4 Annotation de Type

Bien que l'inférence de type soit puissante, vous pouvez spécifier explicitement le type d'une variable ou d'une constante en utilisant une **annotation de type** après le nom de la variable, suivie d'un deux-points et du nom du type.

```swift
var welcomeMessage: String
welcomeMessage = "Hello"

var red, green, blue: Double // Déclaration de plusieurs variables du même type
```

### 3.3 Types de Données Fondamentaux

Swift fournit une gamme de types de données fondamentaux pour gérer différents types d'informations.

#### 3.3.1 Entiers

Swift propose des entiers signés et non signés de différentes tailles (8, 16, 32, 64 bits). `Int` est le type d'entier par défaut et a la même taille que le mot natif de la plateforme (32 bits sur les systèmes 32 bits, 64 bits sur les systèmes 64 bits). `UInt` est le type d'entier non signé par défaut.

```swift
let anInteger: Int = 100
let aLargeInteger: Int64 = 1_000_000_000_000 // Utilisation de _ pour la lisibilité
let aPositiveInteger: UInt = 50
```

#### 3.3.2 Nombres à Virgule Flottante

Swift propose deux types de nombres à virgule flottante :

*   `Double` : Représente un nombre à virgule flottante de 64 bits. C'est le type par défaut pour les valeurs décimales.
*   `Float` : Représente un nombre à virgule flottante de 32 bits.

```swift
let piValue = 3.14159 // Inférence de type: Double
let anotherDouble: Double = 3.0
let someFloat: Float = 3.14 // Doit être explicitement annoté ou casté
```

#### 3.3.3 Booléens

Les booléens sont utilisés pour représenter des valeurs de vérité (`true` ou `false`).

```swift
let orangesAreOrange = true
let turnipsAreDelicious = false

if orangesAreOrange {
    print("Les oranges sont oranges.")
}
```

#### 3.3.4 Chaînes de Caractères (Strings)

Les chaînes de caractères sont des collections de caractères. Swift `String` est un type valeur et offre une riche API pour la manipulation de texte.

```swift
let someString = "Ceci est une chaîne de caractères."
let multilineString = """
Ceci est une chaîne
sur plusieurs lignes.
"""

let name = "Alice"
let greeting = "Bonjour, \(name)!" // Interpolation de chaîne
```

#### 3.3.5 Caractères (Characters)

Un `Character` représente un seul caractère Unicode.

```swift
let exclamationMark: Character = "!"
let dog: Character = "🐶"
```

### 3.4 Tuples

Les **tuples** sont des types composés qui vous permettent de regrouper plusieurs valeurs en une seule valeur. Les valeurs à l'intérieur d'un tuple peuvent être de n'importe quel type et n'ont pas besoin d'être du même type. Les tuples sont particulièrement utiles pour retourner plusieurs valeurs d'une fonction [4].

```swift
let http404Error = (404, "Not Found")
// http404Error est de type (Int, String) et contient les valeurs 404 et "Not Found"

let (statusCode, statusMessage) = http404Error
print("Le code d'état est \(statusCode)") // Affiche "Le code d'état est 404"
print("Le message d'état est \(statusMessage)") // Affiche "Le message d'état est Not Found"

// Vous pouvez accéder aux éléments d'un tuple par leur indice
print("Le code d'état est \(http404Error.0)")

// Vous pouvez nommer les éléments d'un tuple pour une meilleure lisibilité
let http200Success = (statusCode: 200, description: "OK")
print("Le code d'état est \(http200Success.statusCode)")
```

### 3.5 Optionnels (Optionals)

Les **optionnels** sont l'une des caractéristiques les plus puissantes de Swift pour gérer l'absence de valeur. Un optionnel est un type qui peut soit contenir une valeur, soit ne pas en contenir du tout (représenté par `nil`). Cela permet à Swift de garantir la **sécurité des types** en forçant le développeur à gérer explicitement les cas où une valeur pourrait être absente, évitant ainsi les erreurs d'exécution courantes comme les pointeurs nuls [5].

#### 3.5.1 Déclaration d'Optionnels

Vous déclarez un optionnel en plaçant un point d'interrogation `?` après le type de la variable ou de la constante.

```swift
var surveyAnswer: String? // surveyAnswer est un String optionnel, initialisé à nil par défaut
print(surveyAnswer) // Affiche "nil"

surveyAnswer = "42"
print(surveyAnswer) // Affiche "Optional("42")"
```

#### 3.5.2 Déballage d'Optionnels (Unwrapping)

Pour accéder à la valeur à l'intérieur d'un optionnel, vous devez le "déballer". Swift propose plusieurs méthodes pour déballer les optionnels en toute sécurité.

##### 3.5.2.1 Déballage Forcé (Forced Unwrapping)

Le déballage forcé utilise un point d'exclamation `!` après le nom de l'optionnel. Il doit être utilisé avec prudence, car si l'optionnel est `nil`, cela provoquera une erreur d'exécution (crash).

```swift
let possibleNumber = "123"
let convertedNumber = Int(possibleNumber) // convertedNumber est de type Int?

if convertedNumber != nil {
    print("convertedNumber contient une valeur entière de \(convertedNumber!)")
} else {
    print("convertedNumber ne contient pas de valeur entière.")
}
```

##### 3.5.2.2 Liaison Optionnelle (Optional Binding) avec `if let` et `guard let`

La liaison optionnelle est la méthode préférée pour déballer les optionnels en toute sécurité. Elle utilise `if let` ou `guard let` pour vérifier si un optionnel contient une valeur et, si c'est le cas, rend cette valeur disponible en tant que constante ou variable temporaire.

**`if let`**

```swift
if let actualNumber = Int(possibleNumber) {
    print("La chaîne \"\(possibleNumber)\" a une valeur entière de \(actualNumber)")
} else {
    print("La chaîne \"\(possibleNumber)\" n'a pas pu être convertie en entier")
}

// Vous pouvez lier plusieurs optionnels dans une seule instruction if let
var firstOptional: Int? = 10
var secondOptional: String? = "Hello"

if let first = firstOptional, let second = secondOptional {
    print("Les deux optionnels ont des valeurs: \(first) et \(second)")
}
```

**`guard let`**

`guard let` est utilisé pour s'assurer qu'une condition est remplie avant de continuer l'exécution du code. Si la condition n'est pas remplie, le bloc `else` est exécuté, et il doit transférer le contrôle hors de la portée actuelle (par exemple, avec `return`, `break`, `continue` ou `throw`). `guard let` est souvent utilisé pour des sorties anticipées et améliore la lisibilité du code en évitant l'imbrication profonde.

```swift
func greet(person: [String: String]) {
    guard let name = person["name"] else {
        return
    }

    print("Bonjour \(name)!")

    guard let location = person["location"] else {
        print("J'espère que le temps est bon là où vous êtes.")
        return
    }

    print("J'espère que le temps est bon à \(location).")
}

greet(person: ["name": "Jane"])
// Affiche "Bonjour Jane!"
// Affiche "J'espère que le temps est bon là où vous êtes."

greet(person: ["name": "John", "location": "Cupertino"])
// Affiche "Bonjour John!"
// Affiche "J'espère que le temps est bon à Cupertino."
```

##### 3.5.2.3 Enchaînement Optionnel (Optional Chaining)

L'**enchaînement optionnel** est un processus d'appel de propriétés, de méthodes et de sous-scripts sur un optionnel qui pourrait être `nil`. Si l'optionnel contient une valeur, l'appel réussit ; sinon, il échoue silencieusement et retourne `nil`. Le résultat d'un enchaînement optionnel est toujours un optionnel.

```swift
class Person {
    var residence: Residence?
}

class Residence {
    var numberOfRooms = 1
}

let john = Person()
// let roomCount = john.residence.numberOfRooms // Ceci provoquerait une erreur de compilation car residence est optionnel

if let roomCount = john.residence?.numberOfRooms {
    print("La résidence de John a \(roomCount) pièce(s).")
} else {
    print("John n'a pas de résidence.")
}

john.residence = Residence()
if let roomCount = john.residence?.numberOfRooms {
    print("La résidence de John a \(roomCount) pièce(s).")
} else {
    print("John n'a pas de résidence.")
}
```

##### 3.5.2.4 Opérateur de Coalescence de Nil (Nil-Coalescing Operator)

L'**opérateur de coalescence de nil** `(a ?? b)` déballe un optionnel `a` s'il contient une valeur, ou retourne une valeur par défaut `b` si `a` est `nil`. L'expression `a` doit être de type optionnel. L'expression `b` doit correspondre au type stocké à l'intérieur de `a`.

```swift
let defaultColorName = "rouge"
var userDefinedColorName: String? // nil par défaut

var colorNameToUse = userDefinedColorName ?? defaultColorName
print(colorNameToUse) // Affiche "rouge"

userDefinedColorName = "vert"
colorNameToUse = userDefinedColorName ?? defaultColorName
print(colorNameToUse) // Affiche "vert"
```

#### 3.5.3 Optionnels Implicitement Déballés (Implicitly Unwrapped Optionals)

Un **optionnel implicitement déballé** est un optionnel qui peut être utilisé comme une valeur non optionnelle sans avoir besoin d'être déballé à chaque fois qu'il est accédé. Il est déclaré avec un point d'exclamation `!` au lieu d'un point d'interrogation `?`. Ils sont utiles lorsque vous savez qu'un optionnel aura toujours une valeur après sa première initialisation, mais qu'il pourrait être `nil` pendant une courte période (par exemple, lors de l'initialisation d'une propriété `IBOutlet` dans UIKit). Cependant, leur utilisation doit être limitée car ils peuvent entraîner des erreurs d'exécution si la valeur est `nil` au moment de l'accès [6].

```swift
let myString: String! = "Ceci est un optionnel implicitement déballé."
let newString: String = myString // Pas besoin de déballer explicitement
print(newString)

var anotherString: String! // nil par défaut
// let badAccess: String = anotherString // Ceci provoquerait une erreur d'exécution si décommenté
```

### 3.6 Opérateurs

Swift prend en charge la plupart des opérateurs standard de C et Objective-C et améliore plusieurs d'entre eux pour éliminer les erreurs de codage courantes. Il introduit également de nouveaux opérateurs pour gérer les optionnels et les plages de valeurs.

#### 3.6.1 Opérateurs d'Affectation

L'opérateur d'affectation `a = b` initialise ou met à jour la valeur de `a` avec la valeur de `b`.

```swift
let b = 10
var a = 5
a = b // a est maintenant 10
```

#### 3.6.2 Opérateurs Arithmétiques

Swift prend en charge les quatre opérateurs arithmétiques standard pour tous les types numériques :

*   Addition (`+`)
*   Soustraction (`-`)
*   Multiplication (`*`)
*   Division (`/`)

```swift
print(1 + 2) // 3
print(5 - 3) // 2
print(2 * 3) // 6
print(10.0 / 2.5) // 4.0
```

L'opérateur de reste (`%`) est également disponible pour les entiers.

```swift
print(9 % 4) // 1
```

#### 3.6.3 Opérateurs de Comparaison

Swift prend en charge les opérateurs de comparaison standard :

*   Égal à (`==`)
*   Différent de (`!=`)
*   Supérieur à (`>`)
*   Inférieur à (`<`)
*   Supérieur ou égal à (`>=`)
*   Inférieur ou égal à (`<=`)

```swift
print(1 == 1) // true
print(2 != 1) // true
print(2 > 1) // true
print(1 < 2) // true
print(1 >= 1) // true
print(2 <= 1) // false
```

#### 3.6.4 Opérateurs Logiques

Swift prend en charge les trois opérateurs logiques standard basés sur le C pour combiner ou inverser des valeurs booléennes :

*   Opérateur logique ET (`&&`)
*   Opérateur logique OU (`||`)
*   Opérateur logique NON (`!`)

```swift
let enteredDoorCode = true
let passedRetinaScan = false
let hasDoorKey = false
let knowsOverridePassword = true

if enteredDoorCode && passedRetinaScan {
    print("Bienvenue!")
} else {
    print("ACCÈS REFUSÉ")
}
// Affiche "ACCÈS REFUSÉ"

if hasDoorKey || knowsOverridePassword {
    print("Bienvenue!")
} else {
    print("ACCÈS REFUSÉ")
}
// Affiche "Bienvenue!"

if !enteredDoorCode {
    print("Veuillez entrer le code de la porte.")
}
// Affiche "Veuillez entrer le code de la porte."
```

#### 3.6.5 Opérateurs de Plage

Swift inclut des opérateurs de plage pour exprimer des séquences de valeurs de manière concise.

*   **Opérateur de plage fermée** (`a...b`) : Inclut les valeurs de `a` à `b`, `a` et `b` étant inclus.
*   **Opérateur de plage à moitié ouverte** (`a..<b`) : Inclut les valeurs de `a` jusqu'à `b`, mais n'inclut pas `b`.

```swift
for index in 1...5 {
    print("\(index) fois 5 est \(index * 5)")
}
// Affiche:
// 1 fois 5 est 5
// 2 fois 5 est 10
// 3 fois 5 est 15
// 4 fois 5 est 20
// 5 fois 5 est 25

let names = ["Anna", "Alex", "Brian", "Jack"]
for i in 0..<names.count {
    print("Personne \(i + 1) est \(names[i])")
}
// Affiche:
// Personne 1 est Anna
// Personne 2 est Alex
// Personne 3 est Brian
// Personne 4 est Jack
```

### 3.7 Contrôle de Flux

Le contrôle de flux permet de diriger l'exécution du code en fonction de certaines conditions ou de répéter des blocs de code. Swift offre des structures de contrôle de flux puissantes et expressives.

#### 3.7.1 Instructions Conditionnelles (`if`, `else if`, `else`)

Les instructions `if` exécutent un bloc de code si une condition est vraie. `else if` et `else` permettent de gérer des conditions alternatives.

```swift
let temperatureInFahrenheit = 72
if temperatureInFahrenheit <= 32 {
    print("Il fait très froid. Pensez à mettre une écharpe.")
} else if temperatureInFahrenheit >= 86 {
    print("Il fait vraiment chaud. N'oubliez pas la crème solaire.")
} else {
    print("Il ne fait ni froid ni chaud. Le temps est agréable.")
}
// Affiche "Il ne fait ni froid ni chaud. Le temps est agréable."
```

#### 3.7.2 Instructions de Commutation (`switch`)

L'instruction `switch` de Swift est beaucoup plus puissante que celle de nombreux autres langages. Elle prend en charge la **correspondance de motifs (pattern matching)** et doit être **exhaustive**, ce qui signifie que tous les cas possibles doivent être gérés. Si tous les cas ne sont pas gérés, vous pouvez utiliser le mot-clé `default`.

```swift
let someCharacter: Character = "z"
switch someCharacter {
case "a":
    print("Le premier caractère de l'alphabet")
case "z":
    print("Le dernier caractère de l'alphabet")
default:
    print("Un autre caractère")
}
// Affiche "Le dernier caractère de l'alphabet"

// Correspondance de plusieurs valeurs
let anotherCharacter: Character = "c"
switch anotherCharacter {
case "a", "e", "i", "o", "u":
    print("Une voyelle")
default:
    print("Une consonne")
}
// Affiche "Une consonne"

// Correspondance de plages de valeurs
let approximateCount = 62
let naturalCount: String
switch approximateCount {
case 0:
    naturalCount = "aucun"
case 1..<5:
    naturalCount = "quelques-uns"
case 5..<12:
    naturalCount = "plusieurs"
case 12..<100:
    naturalCount = "des dizaines"
case 100..<1000:
    naturalCount = "des centaines"
default:
    naturalCount = "beaucoup"
}
print("Il y a \(naturalCount) de choses.")
// Affiche "Il y a des dizaines de choses."

// Tuples dans les instructions switch
let somePoint = (1, 1)
switch somePoint {
case (0, 0):
    print("(\(somePoint.0), \(somePoint.1)) est à l'origine")
case (_, 0):
    print("(\(somePoint.0), \(somePoint.1)) est sur l'axe des x")
case (0, _):
    print("(\(somePoint.0), \(somePoint.1)) est sur l'axe des y")
case (-2...2, -2...2):
    print("(\(somePoint.0), \(somePoint.1)) est à l'intérieur du carré 4x4")
default:
    print("(\(somePoint.0), \(somePoint.1)) est en dehors du carré 4x4")
}
// Affiche "(1, 1) est à l'intérieur du carré 4x4"

// Liaison de valeur (Value Bindings)
let anotherPoint = (2, 0)
switch anotherPoint {
case (let x, 0):
    print("sur l'axe des x avec une valeur de \(x)")
case (0, let y):
    print("sur l'axe des y avec une valeur de \(y)")
case let (x, y):
    print("quelque part ailleurs à (\(x), \(y))")
}
// Affiche "sur l'axe des x avec une valeur de 2"

// Clauses where
let yetAnotherPoint = (1, -1)
switch yetAnotherPoint {
case let (x, y) where x == y:
    print("(\(x), \(y)) est sur la ligne x == y")
case let (x, y) where x == -y:
    print("(\(x), \(y)) est sur la ligne x == -y")
case let (x, y):
    print("(\(x), \(y)) est juste un point arbitraire")
}
// Affiche "(1, -1) est sur la ligne x == -y"
```

#### 3.7.3 Boucles (`for-in`, `while`, `repeat-while`)

Swift propose plusieurs types de boucles pour répéter des blocs de code.

##### 3.7.3.1 Boucles `for-in`

Les boucles `for-in` sont utilisées pour itérer sur des séquences, telles que des plages de nombres, des éléments d'un tableau ou des caractères d'une chaîne.

```swift
for index in 1...5 {
    print("\(index)")
}
// Affiche 1, 2, 3, 4, 5

let names = ["Anna", "Alex", "Brian", "Jack"]
for name in names {
    print("Bonjour, \(name)!")
}
// Affiche "Bonjour, Anna!", "Bonjour, Alex!", etc.

for (index, name) in names.enumerated() {
    print("Personne \(index + 1): \(name)")
}
```

##### 3.7.3.2 Boucles `while`

Une boucle `while` exécute un bloc de code tant qu'une condition est vraie.

```swift
var countdown = 3
while countdown > 0 {
    print("\(countdown)...")
    countdown -= 1
}
print("Décollage!")
// Affiche:
// 3...
// 2...
// 1...
// Décollage!
```

##### 3.7.3.3 Boucles `repeat-while`

Une boucle `repeat-while` exécute d'abord un bloc de code, puis évalue la condition. Le bloc de code est garanti d'être exécuté au moins une fois.

```swift
var i = 0
repeat {
    print("La valeur de i est \(i)")
    i += 1
} while i < 3
// Affiche:
// La valeur de i est 0
// La valeur de i est 1
// La valeur de i est 2
```

### 3.8 Type Safety et Inférence de Type

Swift est un langage **sûr en termes de types (type-safe)**. Cela signifie que le langage vous aide à être clair sur les types de valeurs avec lesquels votre code peut fonctionner. Si une partie de votre code attend une `String`, vous ne pouvez pas lui passer un `Int` par erreur. Cela aide à prévenir les erreurs pendant la compilation plutôt qu'à l'exécution [7].

L'**inférence de type** permet au compilateur Swift de déduire le type d'une expression particulière en examinant les valeurs que vous fournissez. Cela permet d'écrire du code plus concis sans compromettre la sécurité des types.

```swift
let meaningOfLife = 42 // Inférence de type: Int
let pi = 3.14159 // Inférence de type: Double
let fullName = "John Doe" // Inférence de type: String

// let incompatibleValue: Int = "Hello" // Erreur de compilation: Cannot convert value of type 'String' to expected type 'Int'
```

### 3.9 Mutabilité et Immutabilité

Swift encourage l'utilisation de constantes (`let`) chaque fois que possible, favorisant l'**immutabilité**. Cela rend le code plus prévisible, plus facile à raisonner et peut même permettre des optimisations de performance par le compilateur. Les valeurs déclarées avec `var` sont **mutables** et peuvent être modifiées.

| Caractéristique | `let` (Constante) | `var` (Variable) |
|-----------------|-------------------|------------------|
| Mutabilité      | Immutable         | Mutable          |
| Re-assignation  | Non autorisée     | Autorisée        |
| Sécurité        | Plus sûre         | Moins sûre       |
| Performance     | Potentiellement meilleure | Standard         |

```swift
let immutableArray = [1, 2, 3]
// immutableArray.append(4) // Erreur de compilation: Cannot use mutating member on immutable value

var mutableArray = [1, 2, 3]
mutableArray.append(4) // OK
print(mutableArray) // Affiche "[1, 2, 3, 4]"
```

### 3.10 Conclusion

Ce chapitre a couvert les bases essentielles de la syntaxe de Swift, des déclarations de variables et de constantes aux types de données fondamentaux, en passant par les tuples, les optionnels et les structures de contrôle de flux. La compréhension de ces concepts est cruciale pour écrire du code Swift efficace, sûr et idiomatique. L'accent mis par Swift sur la sécurité des types, l'inférence de type et la gestion explicite des valeurs absentes (`nil`) distingue le langage et contribue à la création d'applications robustes et fiables.

### References
[1] [The Basics - Swift.org](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/thebasics)
[2] [Constants and Variables - Apple Developer Documentation](https://developer.apple.com/documentation/swift/constants_and_variables)
[3] [Type Safety and Type Inference - Swift.org](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/typesafetyandtypeinference)
[4] [Tuples - Swift.org](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/tuples)
[5] [Optionals - Swift.org](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/optionals)
[6] [Implicitly Unwrapped Optionals - Swift.org](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/implicitlyunwrappedoptionals)
[7] [The Swift Programming Language (Swift 5.7) - Type Safety and Type Inference](https://docs.swift.org/swift-book/LanguageGuide/TheBasics.html#ID310)
"""
