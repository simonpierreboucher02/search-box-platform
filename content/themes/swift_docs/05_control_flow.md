"""# Swift
## 5. Control Flow

Le contrôle de flux est un aspect fondamental de tout langage de programmation, permettant de dicter l'ordre d'exécution des instructions en fonction de conditions spécifiques ou de l'itération sur des collections. Swift, avec sa philosophie de sécurité et de clarté, offre un ensemble riche et expressif de structures de contrôle de flux, allant des boucles et des instructions conditionnelles aux mécanismes avancés de *pattern matching* et de gestion des optionnels. Ces constructions sont conçues pour rendre le code plus lisible, plus sûr et moins sujet aux erreurs logiques, en particulier lorsqu'il s'agit de valeurs potentiellement absentes.

### Instructions Conditionnelles : `if`, `else if`, `else`

Les instructions `if`, `else if` et `else` sont les blocs de construction de base pour l'exécution conditionnelle du code. Swift exige que les conditions soient des expressions booléennes explicites, ce qui élimine les conversions implicites et réduit les erreurs courantes. L'absence de parenthèses autour de la condition et la présence obligatoire d'accolades pour le corps du bloc renforcent la clarté syntaxique.

```swift
// Exemple 1: Utilisation basique de if-else
let temperature = 25

if temperature > 30 {
    print("Il fait très chaud.")
} else if temperature > 20 {
    print("Il fait agréablement chaud.")
} else if temperature > 10 {
    print("Il fait frais.")
} else {
    print("Il fait froid.")
}
// Sortie: Il fait agréablement chaud.
```

#### `if let` et `guard let` pour la Gestion des Optionnels

Swift introduit les types optionnels (`Optional<Wrapped>` ou `Wrapped?`) pour gérer l'absence de valeur de manière explicite. Pour déballer ces optionnels en toute sécurité, `if let` et `guard let` sont des constructions essentielles. Elles permettent de vérifier si un optionnel contient une valeur et, si c'est le cas, de la lier à une constante ou une variable temporaire.

##### `if let`

`if let` est utilisé pour exécuter un bloc de code uniquement si un optionnel contient une valeur. La constante ou variable déballée n'est disponible que dans le bloc `if`.

```swift
// Exemple 2: Utilisation de if let
var userName: String? = "Alice"
var userAge: Int? = nil

if let name = userName {
    print("Bienvenue, \(name).")
} else {
    print("Nom d'utilisateur non disponible.")
}
// Sortie: Bienvenue, Alice.

if let age = userAge {
    print("Votre âge est de \(age).")
} else {
    print("Âge non spécifié.")
}
// Sortie: Âge non spécifié.

// Déballage multiple avec if let
if let name = userName, let age = userAge {
    print("\(name) a \(age) ans.")
} else {
    print("Informations complètes non disponibles.")
}
// Sortie: Informations complètes non disponibles.
```

##### `guard let`

`guard let` est conçu pour les sorties anticipées. Il garantit qu'une condition est vraie pour que le code continue son exécution. Si la condition est fausse, le bloc `else` doit transférer le contrôle hors de la portée actuelle (par exemple, avec `return`, `throw`, `break`, ou `continue`). La constante ou variable déballée est disponible pour le reste de la portée où `guard let` est utilisé, ce qui est souvent plus concis pour les vérifications préalables.

```swift
// Exemple 3: Utilisation de guard let
func greetUser(name: String?, age: Int?) {
    guard let unwrappedName = name else {
        print("Erreur: Nom d'utilisateur manquant.")
        return
    }
    guard let unwrappedAge = age else {
        print("Erreur: Âge de l'utilisateur manquant.")
        return
    }
    print("Bonjour, \(unwrappedName)! Vous avez \(unwrappedAge) ans.")
}

greetUser(name: "Bob", age: 30)
// Sortie: Bonjour, Bob! Vous avez 30 ans.
greetUser(name: nil, age: 25)
// Sortie: Erreur: Nom d'utilisateur manquant.
```

| Caractéristique | `if let` | `guard let` |
|-----------------|----------|-------------|
| Portée de la variable déballée | Dans le bloc `if` uniquement | Dans le reste de la portée après `guard` |
| Objectif principal | Exécuter du code si une valeur est présente | Garantir qu'une condition est vraie pour continuer |
| Gestion de l'échec | Bloc `else` optionnel | Bloc `else` obligatoire pour sortir de la portée |

### Boucles : `for-in`, `while`, `repeat-while`

Swift propose des boucles pour exécuter des blocs de code de manière répétée.

#### `for-in`

La boucle `for-in` est utilisée pour itérer sur des séquences, comme les tableaux, les dictionnaires, les plages de nombres ou les chaînes de caractères.

```swift
// Exemple 4: Itération sur une plage de nombres
for i in 1...5 {
    print("Compteur: \(i)")
}
// Sortie:
// Compteur: 1
// Compteur: 2
// Compteur: 3
// Compteur: 4
// Compteur: 5

// Exemple 5: Itération sur un tableau
let fruits = ["Pomme", "Banane", "Cerise"]
for fruit in fruits {
    print("J'aime les \(fruit).")
}
// Sortie:
// J'aime les Pomme.
// J'aime les Banane.
// J'aime les Cerise.

// Exemple 6: Itération sur un dictionnaire
let scores = ["Alice": 95, "Bob": 88, "Charlie": 92]
for (name, score) in scores {
    print("\(name) a obtenu \(score) points.")
}
// Sortie:
// Alice a obtenu 95 points.
// Bob a obtenu 88 points.
// Charlie a obtenu 92 points.
```

#### `while`

La boucle `while` exécute un bloc de code tant qu'une condition est vraie. La condition est évaluée avant chaque itération.

```swift
// Exemple 7: Utilisation de while
var countdown = 3
while countdown > 0 {
    print("Décompte: \(countdown)")
    countdown -= 1
}
print("Décollage!")
// Sortie:
// Décompte: 3
// Décompte: 2
// Décompte: 1
// Décollage!
```

#### `repeat-while`

La boucle `repeat-while` est similaire à `while`, mais elle garantit que le bloc de code est exécuté au moins une fois avant que la condition ne soit évaluée.

```swift
// Exemple 8: Utilisation de repeat-while
var i = 0
repeat {
    print("Exécution au moins une fois. i = \(i)")
    i += 1
} while i < 0
// Sortie: Exécution au moins une fois. i = 0
```

### `switch` et Pattern Matching

L'instruction `switch` de Swift est particulièrement puissante, offrant des capacités de *pattern matching* étendues qui vont bien au-delà des simples comparaisons d'égalité. Elle est exhaustive par défaut, ce qui signifie que tous les cas possibles doivent être couverts, ou qu'un cas `default` doit être fourni. Cette exhaustivité est une caractéristique de sécurité clé de Swift, évitant les erreurs de logique dues à des cas non traités [1].

```swift
// Exemple 9: Utilisation basique de switch
let grade = "B"

switch grade {
case "A":
    print("Excellent!")
case "B":
    print("Très bien.")
case "C":
    print("Bien.")
default:
    print("À améliorer.")
}
// Sortie: Très bien.
```

#### Pattern Matching Avancé

Le *pattern matching* avec `switch` permet de décomposer des valeurs complexes, de vérifier des plages, des types, et d'utiliser des clauses `where` pour des conditions supplémentaires.

##### Valeurs et Plages

```swift
// Exemple 10: Pattern matching avec des plages et des valeurs
let score = 85

switch score {
case 90...100:
    print("A+")
case 80..<90:
    print("B+")
case 70..<80:
    print("C+")
default:
    print("Échec")
}
// Sortie: B+
```

##### Tuples

Le *pattern matching* peut être utilisé avec des tuples pour décomposer leurs éléments.

```swift
// Exemple 11: Pattern matching avec des tuples
let somePoint = (1, 1)

switch somePoint {
case (0, 0):
    print("Est à l'origine")
case (_, 0):
    print("Est sur l'axe des X")
case (0, _):
    print("Est sur l'axe des Y")
case (-2...2, -2...2):
    print("Est à l'intérieur du carré 4x4")
default:
    print("Est en dehors du carré 4x4")
}
// Sortie: Est à l'intérieur du carré 4x4
```

##### `value binding` et `where` clauses

Vous pouvez lier les valeurs des patterns à des constantes ou variables temporaires et ajouter des conditions supplémentaires avec `where`.

```swift
// Exemple 12: Value binding et where clauses
let anotherPoint = (2, 0)

switch anotherPoint {
case (let x, 0):
    print("Sur l'axe des X, avec x = \(x)")
case (0, let y):
    print("Sur l'axe des Y, avec y = \(y)")
case let (x, y) where x == y:
    print("Sur la ligne x == y à (\(x), \(y))")
case let (x, y):
    print("Quelque part ailleurs à (\(x), \(y))")
}
// Sortie: Sur l'axe des X, avec x = 2
```

##### Enumérations avec Valeurs Associées

Le *pattern matching* est particulièrement utile avec les énumérations qui ont des valeurs associées, permettant de décomposer ces valeurs directement.

```swift
// Exemple 13: Pattern matching avec des énumérations et valeurs associées
enum Barcode {
    case upc(Int, Int, Int, Int)
    case qrCode(String)
}

let productBarcode = Barcode.upc(8, 85909, 51226, 3)

switch productBarcode {
case .upc(let numberSystem, let manufacturer, let product, let check):
    print("UPC: \(numberSystem), \(manufacturer), \(product), \(check).")
case .qrCode(let productCode):
    print("QR code: \(productCode).")
}
// Sortie: UPC: 8, 85909, 51226, 3.

// On peut aussi utiliser des raccourcis pour le binding
switch productBarcode {
case let .upc(numberSystem, manufacturer, product, check):
    print("UPC (raccourci): \(numberSystem), \(manufacturer), \(product), \(check).")
case let .qrCode(productCode):
    print("QR code (raccourci): \(productCode).")
}
// Sortie: UPC (raccourci): 8, 85909, 51226, 3.
```

### `optional chaining` et `nil-coalescing`

Ces opérateurs fournissent des moyens concis et sûrs de travailler avec des optionnels.

#### `optional chaining` (`?.`)

L'*optional chaining* permet d'appeler des propriétés, des méthodes et des sous-scripts sur un optionnel qui pourrait être `nil`. Si l'optionnel contient une valeur, l'appel réussit ; sinon, il échoue silencieusement et retourne `nil`. Le résultat d'une chaîne optionnelle est toujours un optionnel.

```swift
// Exemple 14: Optional chaining
class Person {
    var residence: Residence?
}

class Residence {
    var numberOfRooms = 1
}

let john = Person()

if let roomCount = john.residence?.numberOfRooms {
    print("La résidence de John a \(roomCount) pièce(s).")
} else {
    print("Impossible de récupérer le nombre de pièces.")
}
// Sortie: Impossible de récupérer le nombre de pièces.

john.residence = Residence()
if let roomCount = john.residence?.numberOfRooms {
    print("La résidence de John a \(roomCount) pièce(s).")
} else {
    print("Impossible de récupérer le nombre de pièces.")
}
// Sortie: La résidence de John a 1 pièce(s).
```

#### `nil-coalescing` (`??`)

L'opérateur de *nil-coalescing* (`a ?? b`) déballe un optionnel `a` s'il contient une valeur, ou retourne une valeur par défaut `b` si `a` est `nil`. Le type de `b` doit correspondre au type de la valeur contenue dans `a`.

```swift
// Exemple 15: Nil-coalescing
let defaultColorName = "rouge"
var userDefinedColorName: String? // nil par défaut

var colorToUse = userDefinedColorName ?? defaultColorName
print("La couleur à utiliser est \(colorToUse).")
// Sortie: La couleur à utiliser est rouge.

userDefinedColorName = "vert"
colorToUse = userDefinedColorName ?? defaultColorName
print("La couleur à utiliser est \(colorToUse).")
// Sortie: La couleur à utiliser est vert.
```

### `deconstruction de types` (via Pattern Matching)

La déconstruction de types, bien que non un opérateur distinct, est une capacité intrinsèque du *pattern matching* en Swift, notamment avec les instructions `switch` et les boucles `for-in`. Elle permet d'extraire les valeurs des types composites (tuples, énumérations avec valeurs associées, structures) directement dans des constantes ou variables. Ceci est particulièrement puissant pour travailler avec des structures de données complexes de manière concise et lisible.

```swift
// Exemple 16: Déconstruction de tuples dans une boucle for-in
let coordinates = [(0, 0), (1, 2), (3, 0), (0, 4)]

for (x, y) in coordinates {
    if x == 0 && y == 0 {
        print("Origine")
    } else if x == 0 {
        print("Sur l'axe Y à y=\(y)")
    } else if y == 0 {
        print("Sur l'axe X à x=\(x)")
    } else {
        print("Point (\(x), \(y))")
    }
}
// Sortie:
// Origine
// Point (1, 2)
// Sur l'axe X à x=3
// Sur l'axe Y à y=4

// Exemple 17: Déconstruction de types avec switch et enumérations
enum NetworkRequest {
    case success(statusCode: Int, data: Data)
    case failure(statusCode: Int, error: Error)
    case loading
}

struct CustomError: Error, CustomStringConvertible {
    let message: String
    var description: String { message }
}

let requestStatus: NetworkRequest = .failure(statusCode: 404, error: CustomError(message: "Not Found"))

switch requestStatus {
case .success(let code, let data):
    print("Requête réussie avec le code \(code) et \(data.count) octets de données.")
case .failure(let code, let error):
    print("Requête échouée avec le code \(code) et l'erreur: \(error.localizedDescription).")
case .loading:
    print("Chargement en cours...")
}
// Sortie: Requête échouée avec le code 404 et l'erreur: Not Found.
```

### Instructions de Transfert de Contrôle : `continue`, `break`, `fallthrough`, `return`, `throw`

Ces instructions modifient le flux d'exécution normal d'une boucle, d'une instruction `switch` ou d'une fonction.

#### `continue`

`continue` arrête l'itération actuelle d'une boucle et passe à la prochaine itération.

```swift
// Exemple 18: Utilisation de continue
for i in 1...5 {
    if i == 3 {
        continue // Saute l'itération quand i est 3
    }
    print("Numéro: \(i)")
}
// Sortie:
// Numéro: 1
// Numéro: 2
// Numéro: 4
// Numéro: 5
```

#### `break`

`break` termine immédiatement l'exécution d'une boucle ou d'une instruction `switch` et transfère le contrôle à l'instruction suivant la boucle ou le `switch`.

```swift
// Exemple 19: Utilisation de break
for i in 1...5 {
    if i == 3 {
        break // Termine la boucle quand i est 3
    }
    print("Numéro: \(i)")
}
// Sortie:
// Numéro: 1
// Numéro: 2
```

#### `fallthrough`

Dans une instruction `switch`, Swift n'exécute pas le cas suivant après qu'un cas correspondant ait terminé son exécution. Le mot-clé `fallthrough` permet de se comporter comme dans d'autres langages, où l'exécution 
continue dans le cas suivant. Il est rarement utilisé et doit être manié avec précaution.

```swift
// Exemple 20: Utilisation de fallthrough
let integerToDescribe = 5
var description = "Le nombre \(integerToDescribe) est"

switch integerToDescribe {
case 2, 3, 5, 7, 11, 13, 17, 19:
    description += " un nombre premier, et aussi"
    fallthrough
default:
    description += " un entier."
}
print(description)
// Sortie: Le nombre 5 est un nombre premier, et aussi un entier.
```

#### `return`

`return` termine l'exécution d'une fonction ou d'une méthode et renvoie une valeur (si la fonction en spécifie une) à l'appelant.

```swift
// Exemple 21: Utilisation de return dans une fonction
func multiply(a: Int, b: Int) -> Int {
    return a * b
}

let result = multiply(a: 4, b: 5)
print("Le résultat de la multiplication est: \(result)")
// Sortie: Le résultat de la multiplication est: 20
```

#### `throw`

`throw` est utilisé pour signaler une erreur dans une fonction qui est marquée comme pouvant lancer des erreurs (`throws`). Le contrôle est transféré à la première instruction `catch` dans la portée appelante.

```swift
// Exemple 22: Utilisation de throw pour la gestion des erreurs
enum VendingMachineError: Error {
    case invalidSelection
    case insufficientFunds(coinsNeeded: Int)
    case outOfStock
}

func canVend(item: String, coins: Int) throws {
    if item == "chips" && coins < 10 {
        throw VendingMachineError.insufficientFunds(coinsNeeded: 10 - coins)
    } else if item == "soda" && coins < 15 {
        throw VendingMachineError.insufficientFunds(coinsNeeded: 15 - coins)
    }
    // ... autres logiques de vérification
    print("\(item) peut être distribué.")
}

do {
    try canVend(item: "chips", coins: 5)
} catch VendingMachineError.insufficientFunds(let coinsNeeded) {
    print("Fonds insuffisants. Veuillez insérer \(coinsNeeded) pièces supplémentaires.")
} catch {
    print("Une erreur inattendue est survenue: \(error).")
}
// Sortie: Fonds insuffisants. Veuillez insérer 5 pièces supplémentaires.
```

### `defer`

L'instruction `defer` est utilisée pour exécuter un bloc de code juste avant que le contrôle ne quitte la portée actuelle. Cela est particulièrement utile pour le nettoyage des ressources, comme la fermeture de fichiers ou la libération de verrous, garantissant que ces opérations sont effectuées quelle que soit la manière dont la portée est quittée (par `return`, `throw`, ou la fin normale de la portée) [2].

```swift
// Exemple 23: Utilisation de defer
func processFile(filename: String) {
    print("Ouverture du fichier \(filename).")
    // Simuler l'ouverture d'un fichier
    let file = "file_handle_for_\(filename)"

    defer {
        print("Fermeture du fichier \(filename).")
        // Logique de fermeture du fichier
    }

    if filename.isEmpty {
        print("Nom de fichier vide, traitement annulé.")
        return
    }

    print("Traitement du fichier \(filename).")
    // Simuler le traitement du fichier
}

processFile(filename: "document.txt")
// Sortie:
// Ouverture du fichier document.txt.
// Traitement du fichier document.txt.
// Fermeture du fichier document.txt.

processFile(filename: "")
// Sortie:
// Ouverture du fichier .
// Nom de fichier vide, traitement annulé.
// Fermeture du fichier .
```

### Conclusion

Les mécanismes de contrôle de flux de Swift sont conçus pour offrir une grande expressivité et une sécurité accrue. L'utilisation judicieuse de `if let`, `guard let`, du *pattern matching* avec `switch`, et des opérateurs `optional chaining` et `nil-coalescing` permet de gérer les optionnels de manière élégante et d'éviter les erreurs courantes liées aux valeurs `nil`. Les boucles `for-in`, `while` et `repeat-while` fournissent des outils flexibles pour l'itération, tandis que les instructions de transfert de contrôle comme `continue`, `break`, `return`, `throw` et `defer` permettent de gérer finement le déroulement du programme. En maîtrisant ces concepts, les développeurs Swift peuvent écrire du code robuste, clair et performant.

### References
[1] [The Swift Programming Language (Swift 6) - Control Flow](https://docs.swift.org/swift-book/documentation/theswiftprogramminglanguage/controlflow/)
[2] [Swift Evolution Proposal SE-0021: Naming `defer` and `guard`](https://github.com/apple/swift-evolution/blob/main/proposals/0021-defer-and-guard.md)
"""))
