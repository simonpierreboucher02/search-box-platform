'''# Swift
## 10. Protocols

Les **protocoles** en Swift sont des contrats qui définissent un plan de méthodes, de propriétés et d'autres exigences fonctionnelles. Ils sont au cœur de la **Programmation Orientée Protocole (POP)**, un paradigme de conception privilégié en Swift qui met l'accent sur la composition plutôt que sur l'héritage. Les protocoles permettent d'atteindre une grande flexibilité et réutilisabilité du code en définissant des interfaces claires et en découplant les implémentations concrètes. Ils sont essentiels pour la conception d'architectures modulaires et testables, et jouent un rôle fondamental dans le système de types de Swift [1].

### Définition et Adoption des Protocoles

Un protocole est défini en utilisant le mot-clé `protocol`. Il peut spécifier des propriétés d'instance ou de type, des méthodes d'instance ou de type, des mutateurs, des initialisateurs et des sous-scripts. Les types (classes, structures, énumérations) adoptent un protocole en déclarant leur conformité et en fournissant une implémentation pour toutes les exigences définies par ce protocole.

```swift
protocol Identifiable {
    var id: String { get }
    func identify() -> String
}

struct User: Identifiable {
    let id: String
    let name: String

    func identify() -> String {
        return "User ID: \(id), Name: \(name)"
    }
}

class Product: Identifiable {
    var id: String
    var title: String

    init(id: String, title: String) {
        self.id = id
        self.title = title
    }

    func identify() -> String {
        return "Product ID: \(id), Title: \(title)"
    }
}

let user = User(id: "u123", name: "Alice")
print(user.identify()) // Affiche "User ID: u123, Name: Alice"

let product = Product(id: "p456", title: "Swift Book")
print(product.identify()) // Affiche "Product ID: p456, Title: Swift Book"
'''

#### Exigences de Propriétés

Les protocoles peuvent exiger que les types conformes fournissent des propriétés d'instance ou de type avec un nom et un type particulier. Ils spécifient également si une propriété doit être lisible (`{ get }`) ou lisible et modifiable (`{ get set }`).

```swift
protocol Titled {
    var title: String { get set }
    static var defaultTitle: String { get }
}

struct Article: Titled {
    var title: String
    static var defaultTitle: String = "Untitled Article"
}

var article = Article(title: "Introduction to Protocols")
print(article.title) // Affiche "Introduction to Protocols"
article.title = "Advanced Protocols"
print(article.title) // Affiche "Advanced Protocols"
print(Article.defaultTitle) // Affiche "Untitled Article"
'''

#### Exigences de Méthodes

Les protocoles peuvent exiger des méthodes d'instance ou de type. Pour les méthodes d'instance qui modifient l'instance du type conforme, le mot-clé `mutating` doit être utilisé dans la définition du protocole. Cela permet aux structures et énumérations (types valeur) de modifier leurs propriétés dans l'implémentation de la méthode.

```swift
protocol Resettable {
    mutating func reset()
}

struct Counter: Resettable {
    var count: Int = 0

    mutating func reset() {
        count = 0
    }
}

class Settings: Resettable {
    var values: [String: Any] = [:]

    func reset() {
        values = [:]
    }
}

var counter = Counter()
counter.count = 5
print(counter.count) // Affiche 5
counter.reset()
print(counter.count) // Affiche 0

let settings = Settings()
settings.values["theme"] = "dark"
print(settings.values) // Affiche ["theme": "dark"]
settings.reset()
print(settings.values) // Affiche [:]
'''

### Programmation Orientée Protocole (POP)

La POP est un paradigme de programmation qui privilégie l'utilisation de protocoles et d'extensions pour structurer le code, par opposition à l'héritage de classes. Swift encourage fortement la POP, car elle offre plusieurs avantages, notamment une plus grande flexibilité, une meilleure testabilité et la capacité de composer des comportements à partir de petits blocs fonctionnels [2].

| Caractéristique | Programmation Orientée Objet (POO) | Programmation Orientée Protocole (POP) |
|-----------------|------------------------------------|----------------------------------------|
| **Héritage**    | Basé sur l'héritage de classes     | Basé sur la conformité aux protocoles   |
| **Composition** | Moins de composition, plus d'héritage | Forte composition via protocoles       |
| **Flexibilité** | Rigide, héritage unique            | Flexible, conformité multiple          |
| **Types**       | Classes (types référence)          | Structures, Énumérations, Classes (types valeur et référence) |
| **Réutilisabilité** | Via l'héritage de classes         | Via les extensions de protocoles       |

#### Extensions de Protocoles

Les extensions de protocoles permettent de fournir des implémentations par défaut pour les exigences d'un protocole, ou d'ajouter de nouvelles fonctionnalités aux types qui adoptent un protocole. Cela réduit la duplication de code et permet de définir des comportements par défaut qui peuvent être personnalisés par les types conformes.

```swift
protocol Printable {
    func printDescription()
}

extension Printable {
    func printDescription() {
        print("This is a printable item.")
    }
}

struct Book: Printable {
    let title: String
    // Utilise l'implémentation par défaut de printDescription()
}

struct Report: Printable {
    let subject: String

    func printDescription() {
        print("Report on: \(subject)") // Surcharge l'implémentation par défaut
    }
}

let book = Book(title: "The Swift Programming Language")
book.printDescription() // Affiche "This is a printable item."

let report = Report(subject: "Q3 Financials")
report.printDescription() // Affiche "Report on: Q3 Financials"
'''

### Protocoles avec Types Associés (PATs)

Les **Protocoles avec Types Associés (PATs)**, introduits avec le mot-clé `associatedtype`, permettent de définir des exigences de protocole qui dépendent d'un type générique. Cela est particulièrement utile pour créer des protocoles qui agissent comme des conteneurs ou des collections, où le type des éléments contenus n'est pas connu à l'avance.

```swift
protocol Container {
    associatedtype Item
    mutating func append(_ item: Item)
    var count: Int { get }
    subscript(i: Int) -> Item { get }
}

struct IntStack: Container {
    // Typealias pour Item est implicitement Int
    var items: [Int] = []
    mutating func append(_ item: Int) {
        self.items.append(item)
    }
    var count: Int {
        return items.count
    }
    subscript(i: Int) -> Int {
        return items[i]
    }
}

struct StringQueue: Container {
    typealias Item = String // Spécification explicite du type associé
    var elements: [String] = []
    mutating func append(_ item: String) {
        self.elements.append(item)
    }
    var count: Int {
        return elements.count
    }
    subscript(i: Int) -> String {
        return elements[i]
    }
}

var stack = IntStack()
stack.append(10)
stack.append(20)
print(stack.count) // Affiche 2
print(stack[0]) // Affiche 10

var queue = StringQueue()
queue.append("First")
queue.append("Second")
print(queue.count) // Affiche 2
print(queue[1]) // Affiche "Second"
'''

### Types Opaques (`some`)

Introduits en Swift 5.1, les **types opaques** avec le mot-clé `some` permettent de retourner un type qui se conforme à un protocole sans révéler le type concret sous-jacent. Cela est particulièrement utile pour les fonctions qui retournent des types conformes à un protocole mais dont l'implémentation interne peut changer. `some` garantit que la fonction retourne toujours le *même* type concret, même si ce type n'est pas exposé publiquement [3].

```swift
protocol Shape {
    func draw() -> String
}

struct Rectangle: Shape {
    var width: Double
    var height: Double
    func draw() -> String {
        return "Drawing a rectangle of \(width)x\(height)"
    }
}

struct Circle: Shape {
    var radius: Double
    func draw() -> String {
        return "Drawing a circle with radius \(radius)"
    }
}

func makeShape(isRound: Bool) -> some Shape {
    if isRound {
        return Circle(radius: 5.0)
    } else {
        return Rectangle(width: 10.0, height: 4.0)
    }
}

let myShape = makeShape(isRound: true)
print(myShape.draw()) // Affiche "Drawing a circle with radius 5.0"

// Erreur de compilation si on essaie de retourner des types différents
// func makeConflictingShape(isRound: Bool) -> some Shape {
//     if isRound {
//         return Circle(radius: 5.0)
//     } else {
//         return "Not a shape" // Erreur: type de retour non conforme
//     }
// }
'''

### Types Boxés (`any`)

Avec Swift 5.6 et l'évolution du modèle de concurrence, le mot-clé `any` a été introduit pour clarifier l'utilisation des **types boxés** (existential types). Un type `any Protocol` représente une valeur de *n'importe quel* type qui se conforme à `Protocol`. Contrairement à `some`, `any` permet de stocker des valeurs de types concrets *différents* à différents moments, mais cela implique un coût de performance dû à l'allocation dynamique et au déréférencement [4].

```swift
protocol Vehicle {
    func startEngine()
}

struct Car: Vehicle {
    func startEngine() {
        print("Car engine started.")
    }
}

struct Bicycle: Vehicle {
    func startEngine() {
        print("Bicycle has no engine.")
    }
}

var vehicles: [any Vehicle] = []
vehicles.append(Car())
vehicles.append(Bicycle())

for vehicle in vehicles {
    vehicle.startEngine()
}
// Affiche:
// Car engine started.
// Bicycle has no engine.

func processVehicle(_ vehicle: any Vehicle) {
    vehicle.startEngine()
}

processVehicle(Car())
processVehicle(Bicycle())
'''

| Caractéristique | `some Protocol` (Type Opaque) | `any Protocol` (Type Boxé / Existentiel) |
|-----------------|-------------------------------|------------------------------------------|
| **Usage**       | Type de retour de fonction    | Type de paramètre, variable, collection  |
| **Type concret**| Unique et déterminé à la compilation | Peut varier à l'exécution                |
| **Performance** | Optimisé, pas de surcharge    | Coût de performance (boxing)             |
| **Garantie**    | Le même type concret est toujours retourné | N'importe quel type conforme peut être contenu |

### Contraintes de Génériques et Clauses `where`

Les protocoles sont souvent utilisés en conjonction avec les génériques pour définir des contraintes sur les types génériques. Cela permet de s'assurer que les types utilisés avec une fonction ou une structure générique se conforment à des exigences spécifiques. Les clauses `where` sont utilisées pour ajouter des contraintes supplémentaires aux types génériques ou aux types associés des protocoles.

```swift
protocol EquatableContainer: Container where Item: Equatable {
    func contains(_ item: Item) -> Bool
}

extension EquatableContainer {
    func contains(_ item: Item) -> Bool {
        for i in 0..<count {
            if self[i] == item {
                return true
            }
        }
        return false
    }
}

struct EquatableStack<T: Equatable>: EquatableContainer {
    typealias Item = T
    var items: [T] = []

    mutating func append(_ item: T) {
        self.items.append(item)
    }

    var count: Int {
        return items.count
    }

    subscript(i: Int) -> T {
        return items[i]
    }
}

var eqStack = EquatableStack<Int>()
eqStack.append(1)
eqStack.append(2)
print(eqStack.contains(1)) // Affiche true
print(eqStack.contains(3)) // Affiche false

func findAndRemove<C: EquatableContainer>(item: C.Item, in container: inout C) where C.Item: Equatable {
    // Logique de recherche et suppression
    print("Attempting to find and remove \(item) from container.")
}

findAndRemove(item: 1, in: &eqStack)
'''

### Conclusion

Les protocoles sont une pierre angulaire de la conception en Swift, offrant un mécanisme puissant pour définir des interfaces, encourager la composition et construire des architectures flexibles et maintenables. La Programmation Orientée Protocole, combinée aux extensions de protocoles, aux types associés, aux types opaques (`some`) et aux types boxés (`any`), fournit un ensemble d'outils robustes pour créer du code Swift idiomatique, performant et évolutif. La compréhension approfondie de ces concepts est essentielle pour tout développeur Swift souhaitant maîtriser le langage et ses meilleures pratiques.

### References
[1] [Protocols - The Swift Programming Language (Swift.org)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/protocols/)
[2] [Protocol-Oriented Programming in Swift - Apple Developer Documentation](https://developer.apple.com/videos/play/wwdc2015/408/)
[3] [SE-0244: Opaque Result Types - Swift Evolution](https://github.com/apple/swift-evolution/blob/main/proposals/0244-opaque-result-types.md)
[4] [SE-0335: Introduce existential `any` - Swift Evolution](https://github.com/apple/swift-evolution/blob/main/proposals/0335-introduce-existential-any.md)
'''
