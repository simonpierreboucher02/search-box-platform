# Swift
## 14. Optionals and Optional Chaining


Les **optionnels** sont une caractéristique fondamentale et distinctive de Swift, conçue pour gérer l'absence de valeur de manière explicite et sécurisée [1]. Contrairement à d'autres langages où l'absence de valeur peut être représentée par un pointeur nul (`null` en Java/C#, `None` en Python, `nil` en Objective-C) et entraîner des erreurs d'exécution inattendues (les fameux *null pointer exceptions* ou *segmentation faults*), Swift force le développeur à reconnaître et à gérer explicitement les cas où une variable pourrait ne pas contenir de valeur.

Cette approche contribue à la **sécurité du type** (type safety) et à la **sécurité de la mémoire** (memory safety) de Swift, en déplaçant la détection de ces erreurs potentielles du temps d'exécution vers le temps de compilation. Un optionnel peut être dans l'un des deux états suivants : soit il contient une valeur d'un type donné, soit il ne contient aucune valeur (représenté par `nil`).

### Déclaration des Optionnels

Un optionnel est déclaré en ajoutant un point d'interrogation (`?`) après le type de la variable. Cela indique que la variable peut contenir une valeur du type spécifié ou `nil`.

```swift
var serverResponseCode: Int? = 404 // serverResponseCode contient une valeur Int de 404
var anotherResponseCode: Int?    // anotherResponseCode est automatiquement nil

print("Code de réponse du serveur: \(serverResponseCode ?? 0)") // Utilisation de l'opérateur de coalescence nil
// Affiche: Code de réponse du serveur: 404

anotherResponseCode = 200
print("Autre code de réponse: \(anotherResponseCode ?? 0)")
// Affiche: Autre code de réponse: 200
```

Dans l'exemple ci-dessus, `serverResponseCode` est déclaré comme un `Int?`, ce qui signifie qu'il peut contenir un entier ou être `nil`. L'opérateur de coalescence `??` est utilisé ici pour fournir une valeur par défaut (`0`) si `serverResponseCode` est `nil`.

### Déballage des Optionnels (Optional Unwrapping)

Avant d'utiliser la valeur contenue dans un optionnel, il est impératif de la 
déballer. Swift offre plusieurs méthodes pour déballer les optionnels de manière sécurisée ou explicite.

#### Déballage Conditionnel avec `if let`

La méthode `if let` est la plus courante et la plus sûre pour déballer un optionnel. Elle permet d'exécuter un bloc de code uniquement si l'optionnel contient une valeur, et de rendre cette valeur disponible sous forme de constante ou de variable non-optionnelle à l'intérieur du bloc.

```swift
var optionalName: String? = "Alice"

if let name = optionalName {
    print("Le nom est \(name).") // Exécuté si optionalName n'est pas nil
} else {
    print("Le nom est nil.") // Exécuté si optionalName est nil
}

optionalName = nil

if let name = optionalName {
    print("Le nom est \(name).")
} else {
    print("Le nom est nil.")
}
// Affiche:
// Le nom est Alice.
// Le nom est nil.
```

Il est également possible de déballer plusieurs optionnels dans une seule instruction `if let`, ou de combiner des conditions booléennes supplémentaires [1].

```swift
var optionalAge: Int? = 30
var optionalCity: String? = "Paris"

if let age = optionalAge, let city = optionalCity, age >= 18 {
    print("\(name) a \(age) ans et vit à \(city).") // 'name' est toujours 'Alice' de l'exemple précédent
} else {
    print("Informations incomplètes ou âge insuffisant.")
}
// Affiche: Alice a 30 ans et vit à Paris.
```

#### Sortie Précoce avec `guard let`

L'instruction `guard let` est utilisée pour garantir qu'une condition est vraie avant de continuer l'exécution du code dans la portée actuelle. Si la condition est fausse (c'est-à-dire si l'optionnel est `nil`), le bloc `else` est exécuté, et il doit transférer le contrôle hors de la portée actuelle (par exemple, avec `return`, `break`, `continue` ou `throw`). Cela rend le code plus lisible en évitant l'imbrication profonde et en gérant les conditions d'échec au début d'une fonction ou d'une boucle [1].

```swift
func greet(person: [String: String]) {
    guard let name = person["name"] else {
        print("Impossible de saluer la personne sans nom.")
        return
    }

    guard let location = person["location"] else {
        print("Bonjour \(name)!")
        return
    }

    print("Bonjour \(name) de \(location)!")
}

greet(person: ["name": "Jean", "location": "Lyon"])
// Affiche: Bonjour Jean de Lyon!
greet(person: ["name": "Marie"])
// Affiche: Bonjour Marie!
greet(person: ["location": "Marseille"])
// Affiche: Impossible de saluer la personne sans nom.
```

#### Opérateur de Coalescence Nil (`??`)

L'opérateur de coalescence nil (`a ?? b`) déballe un optionnel `a` s'il contient une valeur, ou retourne une valeur par défaut `b` si `a` est `nil`. L'expression `b` n'est évaluée que si `a` est `nil`, ce qui est une forme d'évaluation paresseuse [1].

```swift
let defaultColorName = "rouge"
var userDefinedColorName: String? // nil par défaut

var colorNameToUse = userDefinedColorName ?? defaultColorName
print("La couleur à utiliser est \(colorNameToUse).")
// Affiche: La couleur à utiliser est rouge.

userDefinedColorName = "vert"
colorNameToUse = userDefinedColorName ?? defaultColorName
print("La couleur à utiliser est \(colorNameToUse).")
// Affiche: La couleur à utiliser est vert.
```

#### Déballage Forcé (`!`)

Le déballage forcé est effectué en plaçant un point d'exclamation (`!`) après le nom de la variable optionnelle. Cette opération déballe la valeur de l'optionnel et la rend disponible. Cependant, si l'optionnel est `nil` au moment du déballage forcé, une erreur d'exécution se produira, provoquant le crash de l'application. Par conséquent, le déballage forcé doit être utilisé avec une extrême prudence et uniquement lorsque vous êtes absolument certain que l'optionnel contient une valeur [1].

```swift
let myString: String? = "Bonjour"
let unwrappedString: String = myString! // Déballage forcé
print(unwrappedString)
// Affiche: Bonjour

var anotherString: String? = nil
// let crashString: String = anotherString! // Provoquera une erreur d'exécution: Fatal error: Unexpectedly found nil while unwrapping an Optional value
```

### Chaînage Optionnel (Optional Chaining)

Le **chaînage optionnel** est un processus permettant d'interroger et d'appeler des propriétés, des méthodes et des indices sur un optionnel qui pourrait être `nil`. Si l'optionnel contient une valeur, l'appel de la propriété, de la méthode ou de l'indice réussit ; si l'optionnel est `nil`, l'appel échoue gracieusement et retourne `nil`. Plusieurs requêtes peuvent être chaînées ensemble, et toute la chaîne échoue gracieusement si un maillon de la chaîne est `nil` [1].

Le résultat d'un appel de chaînage optionnel est toujours une valeur optionnelle, même si la propriété, la méthode ou l'indice que vous interrogez retourne normalement une valeur non-optionnelle. Cela permet de vérifier si l'appel de chaînage optionnel a réussi ou non.

#### Accès aux Propriétés via le Chaînage Optionnel

Considérons les classes suivantes pour illustrer le chaînage optionnel:

```swift
class Person {
    var residence: Residence?
}

class Residence {
    var address: Address?
    var numberOfRooms = 1
}

class Address {
    var buildingName: String?
    var buildingNumber: String?
    var street: String?

    func buildingIdentifier() -> String? {
        if let buildingNumber = buildingNumber, let street = street {
            return "\(buildingNumber) \(street)"
        } else if let buildingName = buildingName {
            return buildingName
        } else {
            return nil
        }
    }
}
```

Si nous avons une instance de `Person` et que nous voulons accéder au `street` de son `address` (qui est une propriété de `residence`, elle-même une propriété de `Person`), nous pouvons utiliser le chaînage optionnel:

```swift
let john = Person()

// Tentative d'accès à la rue via le chaînage optionnel
if let street = john.residence?.address?.street {
    print("La rue de John est \(street).")
} else {
    print("Impossible de récupérer la rue de John.")
}
// Affiche: Impossible de récupérer la rue de John. (car residence est nil)

john.residence = Residence()
john.residence?.address = Address()
john.residence?.address?.street = "Rue de la Paix"

if let street = john.residence?.address?.street {
    print("La rue de John est \(street).")
} else {
    print("Impossible de récupérer la rue de John.")
}
// Affiche: La rue de John est Rue de la Paix.
```

Dans cet exemple, chaque point d'interrogation (`?`) après `residence` et `address` indique un point de chaînage optionnel. Si l'un des maillons de la chaîne est `nil`, toute l'expression retourne `nil`, et le bloc `else` de l'instruction `if let` est exécuté.

#### Appel de Méthodes via le Chaînage Optionnel

Le chaînage optionnel peut également être utilisé pour appeler des méthodes. Si la méthode retourne `Void`, le chaînage optionnel la fera retourner `Void?`.

```swift
class ResidenceWithMethod {
    var numberOfRooms = 1
    func printNumberOfRooms() {
        print("Le nombre de pièces est \(numberOfRooms).")
    }
}

class PersonWithResidenceMethod {
    var residence: ResidenceWithMethod?
}

let jane = PersonWithResidenceMethod()

// Appel de méthode via le chaînage optionnel
if jane.residence?.printNumberOfRooms() != nil {
    print("Il a été possible d'imprimer le nombre de pièces.")
} else {
    print("Il n'a pas été possible d'imprimer le nombre de pièces.")
}
// Affiche: Il n'a pas été possible d'imprimer le nombre de pièces. (car residence est nil)

jane.residence = ResidenceWithMethod()

if jane.residence?.printNumberOfRooms() != nil {
    print("Il a été possible d'imprimer le nombre de pièces.")
} else {
    print("Il n'a pas été possible d'imprimer le nombre de pièces.")
}
// Affiche:
// Le nombre de pièces est 1.
// Il a été possible d'imprimer le nombre de pièces.
```

#### Accès aux Indices via le Chaînage Optionnel

Vous pouvez utiliser le chaînage optionnel pour accéder aux indices, par exemple pour des tableaux ou des dictionnaires contenus dans des optionnels. Le point d'interrogation du chaînage optionnel est placé *avant* les crochets de l'indice [1].

```swift
class Apartment {
    var rooms: [String] = ["Salon", "Cuisine", "Chambre"]
    subscript(i: Int) -> String {
        return rooms[i]
    }
}

class Tenant {
    var apartment: Apartment?
}

let mark = Tenant()

// Accès à un indice via le chaînage optionnel
if let firstRoom = mark.apartment?[0] {
    print("La première pièce est \(firstRoom).")
} else {
    print("Impossible de récupérer la première pièce.")
}
// Affiche: Impossible de récupérer la première pièce. (car apartment est nil)

mark.apartment = Apartment()

if let firstRoom = mark.apartment?[0] {
    print("La première pièce est \(firstRoom).")
} else {
    print("Impossible de récupérer la première pièce.")
}
// Affiche: La première pièce est Salon.
```

### Conclusion

Les optionnels et le chaînage optionnel sont des piliers de la philosophie de conception de Swift, axée sur la sécurité et la clarté du code. En forçant les développeurs à gérer explicitement l'absence de valeur, Swift élimine une source majeure de bugs courants dans d'autres langages. L'utilisation judicieuse de `if let`, `guard let`, de l'opérateur de coalescence nil et du chaînage optionnel permet d'écrire du code robuste, lisible et prévisible, qui gère élégamment les situations où les données peuvent être manquantes. Ces mécanismes, combinés à la rigueur du système de types de Swift, contribuent à faire de Swift un langage puissant et sûr pour le développement d'applications modernes.

### References
[1] [Optional Chaining - Documentation | Swift.org](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/optionalchaining)
