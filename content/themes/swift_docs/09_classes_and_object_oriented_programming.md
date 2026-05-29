"""# Swift
## 9. Classes and Object-Oriented Programming

Les **classes** en Swift sont des types de référence fondamentaux qui permettent de définir des structures complexes de données et de comportements, servant de pierre angulaire à la **programmation orientée objet (POO)**. Contrairement aux structures (structs) qui sont des types valeur, les classes supportent l'héritage, le polymorphisme, et la gestion des références, offrant ainsi une flexibilité et une puissance accrues pour la modélisation de systèmes complexes et la réutilisation de code [1].

### Principes Fondamentaux des Classes

Une classe encapsule des propriétés (constantes ou variables) et des méthodes (fonctions) pour définir un modèle d'objet. Chaque instance d'une classe est un objet unique stocké en mémoire, et les références à cet objet peuvent être partagées à travers le programme. Cela contraste fortement avec les structures, où chaque copie est indépendante.

#### Déclaration et Instanciation

La déclaration d'une classe se fait avec le mot-clé `class`. L'instanciation d'une classe crée un nouvel objet en mémoire.

```swift
class Person {
    var name: String
    var age: Int

    init(name: String, age: Int) {
        self.name = name
        self.age = age
    }

    func sayHello() {
        print("Bonjour, je m'appelle \(name) et j'ai \(age) ans.")
    }
}

// Instanciation d'une classe
let john = Person(name: "John Doe", age: 30)
john.sayHello() // Output: Bonjour, je m'appelle John Doe et j'ai 30 ans.

// Les classes sont des types de référence
let jane = john // jane et john référencent le même objet en mémoire
jane.name = "Jane Doe"

print(john.name) // Output: Jane Doe
```

Dans cet exemple, `john` et `jane` pointent vers la même instance de `Person`. Modifier `jane.name` affecte également `john.name`, illustrant la sémantique de référence.

#### Types Valeur vs Types Référence

La distinction entre types valeur (structures, énumérations) et types référence (classes) est cruciale en Swift. Les types valeur sont copiés lors de l'assignation ou du passage en paramètre, tandis que les types référence partagent la même instance.

| Caractéristique       | Struct (Type Valeur)          | Class (Type Référence)        |
|-----------------------|-------------------------------|-------------------------------|
| Copie                 | Copie complète des données    | Copie de la référence         |
| Stockage              | Pile (Stack) ou tas (Heap)    | Tas (Heap)                    |
| Héritage              | Non supporté                  | Supporté                      |
| Deinitializers        | Non supporté                  | Supporté                      |
| Identité              | Basée sur le contenu          | Basée sur l'adresse mémoire   |
| Mutabilité            | `let` rend l'instance immuable | `let` rend la référence immuable, l'instance peut être mutée |

### Initialisation et Désinitialisation

Les classes nécessitent des **initialiseurs** (`init`) pour garantir que toutes leurs propriétés stockées sont définies à une valeur initiale avant qu'une instance ne soit utilisée. Swift impose des règles strictes pour l'initialisation afin d'assurer la sécurité de la mémoire.

#### Initialiseurs Désignés et de Commodité

*   **Initialiseurs désignés** (`designated initializers`) : Ce sont les initialiseurs principaux d'une classe. Ils initialisent toutes les propriétés introduites par leur classe et appellent un initialiseur désigné de leur superclasse pour continuer le processus d'initialisation.
*   **Initialiseurs de commodité** (`convenience initializers`) : Ce sont des initialiseurs secondaires qui doivent appeler un initialiseur désigné de la même classe. Ils sont souvent utilisés pour des cas d'usage spécifiques ou pour simplifier l'initialisation.

```swift
class Vehicle {
    var numberOfWheels: Int
    var manufacturer: String

    init(numberOfWheels: Int, manufacturer: String) {
        self.numberOfWheels = numberOfWheels
        self.manufacturer = manufacturer
    }

    convenience init(manufacturer: String) {
        self.init(numberOfWheels: 4, manufacturer: manufacturer) // Appelle un initialiseur désigné de la même classe
    }
}

class Car: Vehicle {
    var model: String

    init(model: String, manufacturer: String) {
        self.model = model
        super.init(numberOfWheels: 4, manufacturer: manufacturer) // Appelle un initialiseur désigné de la superclasse
    }

    convenience init(model: String) {
        self.init(model: model, manufacturer: "Unknown")
    }
}

let myCar = Car(model: "Model S", manufacturer: "Tesla")
let defaultCar = Car(model: "Civic")

print("\(myCar.manufacturer) \(myCar.model) a \(myCar.numberOfWheels) roues.")
// Output: Tesla Model S a 4 roues.
print("\(defaultCar.manufacturer) \(defaultCar.model) a \(defaultCar.Wheels) roues.")
// Output: Unknown Civic a 4 roues.
```

#### Initialiseurs Failable et Requis

*   **Initialiseurs failable** (`failable initializers`) : Peuvent échouer l'initialisation en retournant `nil`. Ils sont utiles lorsque les conditions d'initialisation ne sont pas toujours remplies (par exemple, un ID invalide).
*   **Initialiseurs requis** (`required initializers`) : Indiquent que chaque sous-classe doit implémenter cet initialiseur. Ils sont marqués avec le mot-clé `required`.

```swift
class Item {
    let name: String

    init?(name: String) { // Initialiseur failable
        if name.isEmpty {
            return nil
        }
        self.name = name
    }
}

let validItem = Item(name: "Pomme") // Item?
let invalidItem = Item(name: "")    // nil

class Service {
    required init() { // Initialiseur requis
        print("Service initialisé.")
    }
}

class SpecificService: Service {
    // Doit implémenter l'initialiseur requis
    required init() {
        super.init()
        print("SpecificService initialisé.")
    }
}

let service = SpecificService()
// Output: Service initialisé.
// Output: SpecificService initialisé.
```

#### Désinitialiseurs (`deinit`)

Un **désinitialiseur** est appelé juste avant qu'une instance de classe ne soit désallouée de la mémoire. Il est utilisé pour effectuer des opérations de nettoyage spécifiques, comme la libération de ressources externes. Les structures n'ont pas de désinitialiseurs car elles sont des types valeur et leur durée de vie est gérée différemment [2].

```swift
class FileManager {
    let filename: String

    init(filename: String) {
        self.filename = filename
        print("Fichier \(filename) ouvert.")
    }

    deinit {
        print("Fichier \(filename) fermé et ressources libérées.")
    }
}

var file: FileManager? = FileManager(filename: "data.txt")
file = nil // L'instance est désallouée, deinit est appelé
// Output: Fichier data.txt ouvert.
// Output: Fichier data.txt fermé et ressources libérées.
```

### Héritage et Polymorphisme

L'**héritage** est un mécanisme clé de la POO qui permet à une classe (sous-classe ou classe dérivée) d'acquérir les propriétés et les méthodes d'une autre classe (superclasse ou classe de base). Cela favorise la réutilisation du code et la création d'une hiérarchie de types. Le **polymorphisme** permet de traiter des objets de différentes classes de manière uniforme via une interface commune [3].

#### Héritage de Classe

Une sous-classe peut hériter d'une seule superclasse. Swift ne supporte pas l'héritage multiple de classes, mais ce concept est souvent remplacé par l'utilisation de protocoles.

```swift
class Animal {
    func makeSound() {
        print("L'animal fait un son.")
    }
}

class Dog: Animal {
    override func makeSound() { // Surcharge de la méthode de la superclasse
        print("Woof!")
    }

    func fetch() {
        print("Le chien rapporte la balle.")
    }
}

class Cat: Animal {
    override func makeSound() {
        print("Meow!")
    }
}

let myDog = Dog()
myDog.makeSound() // Output: Woof!
myDog.fetch()

let myCat = Cat()
myCat.makeSound() // Output: Meow!
```

#### Surcharge et Substitution (`override`)

Les sous-classes peuvent **surcharger** (override) les implémentations de méthodes, propriétés ou sous-scripts de leur superclasse pour fournir une implémentation spécifique. Le mot-clé `override` est obligatoire pour indiquer une intention de surcharge et éviter les erreurs [4].

```swift
class Shape {
    var area: Double = 0.0

    func calculateArea() {
        print("Calcul de la surface d'une forme générique.")
    }
}

class Circle: Shape {
    var radius: Double

    init(radius: Double) {
        self.radius = radius
        super.init()
    }

    override func calculateArea() {
        area = .pi * radius * radius
        print("La surface du cercle est de \(area).")
    }
}

let genericShape = Shape()
genericShape.calculateArea()

let circle = Circle(radius: 5.0)
circle.calculateArea() // Output: La surface du cercle est de 78.53981633974483.
```

#### Polymorphisme

Le polymorphisme permet de traiter des objets de sous-classes comme des objets de leur superclasse. Cela est particulièrement utile pour écrire du code générique qui peut fonctionner avec différents types concrets.

```swift
func describeAnimal(animal: Animal) {
    animal.makeSound()
}

describeAnimal(animal: Dog()) // Output: Woof!
describeAnimal(animal: Cat()) // Output: Meow!

let animals: [Animal] = [Dog(), Cat(), Animal()]
for animal in animals {
    animal.makeSound()
}
// Output:
// Woof!
// Meow!
// L'animal fait un son.
```

### Contrôle d'Accès

Swift offre un système de contrôle d'accès granulaire pour restreindre la visibilité et l'accessibilité des entités (classes, propriétés, méthodes, initialiseurs) au sein de votre code. Cela aide à encapsuler l'implémentation interne et à exposer uniquement l'interface publique nécessaire [5].

| Niveau d'Accès | Description                                                                                                                              |
|----------------|------------------------------------------------------------------------------------------------------------------------------------------|
| `open`         | Accessible et surchargeable en dehors du module définissant. Principalement pour les frameworks.                                          |
| `public`       | Accessible en dehors du module définissant, mais non surchargeable en dehors.                                                            |
| `internal`     | (Par défaut) Accessible uniquement au sein du module définissant.                                                                        |
| `fileprivate`  | Accessible uniquement au sein du fichier source définissant.                                                                             |
| `private`      | Accessible uniquement au sein de l'entité définissant (classe, structure, énumération).                                                  |

```swift
public class PublicClass {
    public var publicProperty = "Accessible partout"
    internal var internalProperty = "Accessible dans le module"
    fileprivate var fileprivateProperty = "Accessible dans le fichier"
    private var privateProperty = "Accessible dans la classe"

    public func publicMethod() {
        print(publicProperty)
        print(internalProperty)
        print(fileprivateProperty)
        print(privateProperty)
    }
}

internal class InternalClass {
    // ...
}

fileprivate class FilePrivateClass {
    // ...
}

private class PrivateClass {
    // ...
}

let myPublicClass = PublicClass()
myPublicClass.publicMethod()
// myPublicClass.internalProperty // Erreur si accédé depuis un autre module
```

### Extensions

Les **extensions** permettent d'ajouter de nouvelles fonctionnalités à une classe, une structure, une énumération ou un protocole existant, même si vous n'avez pas accès au code source original. Cela inclut l'ajout de propriétés calculées, de méthodes, d'initialiseurs, de sous-scripts et la conformité à des protocoles [6].

```swift
extension Person {
    var fullName: String { // Propriété calculée
        return "M. \(name)"
    }

    func introduce() {
        print("Bonjour, je suis \(fullName).")
    }
}

let alice = Person(name: "Alice", age: 25)
alice.introduce() // Output: Bonjour, je suis M. Alice.

extension Int {
    func squared() -> Int {
        return self * self
    }
}

print(5.squared()) // Output: 25
```

### Protocoles et Classes

Les classes peuvent adopter des protocoles, tout comme les structures et les énumérations. Cela permet de définir un contrat de comportement que la classe doit respecter, favorisant ainsi la programmation orientée protocole (POP) même avec des types de référence.

```swift
protocol Greetable {
    func greet()
}

class Employee: Person, Greetable {
    var employeeId: String

    init(name: String, age: Int, employeeId: String) {
        self.employeeId = employeeId
        super.init(name: name, age: age)
    }

    func greet() {
        print("Bonjour, je suis l'employé \(name) (ID: \(employeeId)).")
    }
}

let bob = Employee(name: "Bob", age: 40, employeeId: "EMP001")
bob.greet() // Output: Bonjour, je suis l'employé Bob (ID: EMP001).

let greetable: Greetable = bob
greetable.greet() // Output: Bonjour, je suis l'employé Bob (ID: EMP001).
```

### Gestion de la Mémoire et ARC

Swift utilise le **Comptage Automatique des Références (ARC)** pour gérer la mémoire des instances de classe. ARC libère automatiquement la mémoire des instances de classe lorsqu'elles ne sont plus référencées. Cependant, des **cycles de référence forts** peuvent survenir et empêcher la désallocation d'objets, entraînant des fuites de mémoire [7].

#### Cycles de Référence Forts

Un cycle de référence fort se produit lorsque deux instances de classe ou plus se réfèrent mutuellement avec des références fortes, créant une boucle où aucune des instances ne peut être désallouée par ARC.

```swift
class Apartment {
    let unit: String
    weak var tenant: Person? // Référence faible pour éviter le cycle

    init(unit: String) {
        self.unit = unit
        print("Appartement \(unit) initialisé.")
    }

    deinit {
        print("Appartement \(unit) désalloué.")
    }
}

class Tenant {
    let name: String
    var apartment: Apartment? // Référence forte

    init(name: String) {
        self.name = name
        print("Locataire \(name) initialisé.")
    }

    deinit {
        print("Locataire \(name) désalloué.")
    }
}

var john: Tenant? = Tenant(name: "John")
var unit4A: Apartment? = Apartment(unit: "4A")

john!.apartment = unit4A
// unit4A!.tenant = john // Si cette ligne était une référence forte, il y aurait un cycle

john = nil // Locataire John désalloué.
unit4A = nil // Appartement 4A désalloué.
```

Pour résoudre les cycles de référence forts, Swift propose deux types de références : **références faibles (`weak`)** et **références non possédées (`unowned`)**.

*   **`weak`** : Utilisée lorsque la référence peut devenir `nil`. L'instance référencée est désallouée si elle n'a plus de références fortes. La référence faible est automatiquement mise à `nil` lorsque l'instance est désallouée.
*   **`unowned`** : Utilisée lorsque la référence ne deviendra jamais `nil` une fois qu'elle est initialisée. Si vous tentez d'accéder à une référence non possédée après que l'instance qu'elle référence a été désallouée, une erreur d'exécution se produira.

Le choix entre `weak` et `unowned` dépend de la relation entre les objets. Si la relation est optionnelle ou peut être `nil` à un moment donné, utilisez `weak`. Si la relation est toujours présente et que l'objet référencé a la même durée de vie ou une durée de vie plus longue, utilisez `unowned`.

#### Listes de Capture dans les Closures

Les closures peuvent également créer des cycles de référence forts si elles capturent des instances de classe avec des références fortes. Les **listes de capture** (`capture lists`) permettent de spécifier comment les variables sont capturées par une closure, en utilisant `weak` ou `unowned` pour briser les cycles [8].

```swift
class HTMLElement {
    let name: String
    let text: String?

    lazy var asHTML: () -> String = {
        [weak self] in // Capture faible de self
        guard let self = self else { return "" }
        return "<\(self.name)>\(self.text ?? "")</\(self.name)>"
    }

    init(name: String, text: String? = nil) {
        self.name = name
        self.text = text
    }

    deinit {
        print("\(name) est désalloué.")
    }
}

var paragraph: HTMLElement? = HTMLElement(name: "p", text: "Bonjour le monde")
print(paragraph!.asHTML())
paragraph = nil // p est désalloué.
```

Dans cet exemple, `[weak self]` assure que `self` est capturé faiblement, évitant ainsi un cycle de référence entre l'instance `HTMLElement` et la closure `asHTML`.

### Conclusion

Les classes en Swift sont des outils puissants pour la programmation orientée objet, offrant l'héritage, le polymorphisme et la sémantique de référence. Comprendre leur fonctionnement, en particulier l'initialisation, la désinitialisation et la gestion de la mémoire avec ARC, est essentiel pour écrire du code Swift robuste, performant et sans fuites de mémoire. L'utilisation judicieuse des références faibles et non possédées, ainsi que des listes de capture, est cruciale pour prévenir les cycles de référence forts et garantir une gestion efficace des ressources.

### References
[1] [Classes and Structures - The Swift Programming Language (Swift 5.10)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/classesandstructures/)
[2] [Deinitialization - The Swift Programming Language (Swift 5.10)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/deinitialization/)
[3] [Inheritance - The Swift Programming Language (Swift 5.10)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/inheritance/)
[4] [Overriding - The Swift Programming Language (Swift 5.10)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/inheritance/#Overriding)
[5] [Access Control - The Swift Programming Language (Swift 5.10)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/accesscontrol/)
[6] [Extensions - The Swift Programming Language (Swift 5.10)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/extensions/)
[7] [Automatic Reference Counting - The Swift Programming Language (Swift 5.10)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/automaticreferencecounting/)
[8] [Resolving Strong Reference Cycles for Closures - The Swift Programming Language (Swift 5.10)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/automaticreferencecounting/#Resolving-Strong-Reference-Cycles-for-Closures)
"""
