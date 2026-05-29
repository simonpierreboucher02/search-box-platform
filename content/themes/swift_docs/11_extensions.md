# Swift
## 11. Extensions

Les **Extensions** en Swift sont une fonctionnalité puissante qui permet d'ajouter de nouvelles fonctionnalités à une classe, une structure, une énumération ou un protocole existant, même si vous n'avez pas accès au code source original. Cette capacité est fondamentale pour la programmation orientée protocole (POP) et pour maintenir un code propre et modulaire. Les extensions peuvent ajouter des propriétés de calcul d'instance et de type, des méthodes d'instance et de type, des initialiseurs, des sous-scripts, des types imbriqués et conformer un type à un protocole [1]. Elles ne peuvent pas remplacer les fonctionnalités existantes ni stocker de nouvelles propriétés.

### Principes Fondamentaux des Extensions

Les extensions sont déclarées à l'aide du mot-clé `extension`. Elles permettent d'étendre des types existants sans modifier leur définition originale, ce qui est particulièrement utile pour les types du framework (comme `String`, `Int`, `Array`) ou les types de bibliothèques tierces. Cette approche favorise la séparation des préoccupations et améliore la lisibilité du code en regroupant les fonctionnalités connexes.

#### Syntaxe de Base

La syntaxe pour déclarer une extension est simple :

```swift
extension SomeType {
    // nouvelle fonctionnalité à ajouter à SomeType
}
```

Par exemple, pour ajouter une méthode à `Double` :

```swift
extension Double {
    var km: Double { return self * 1_000.0 }
    var m: Double { return self }
    var cm: Double { return self / 100.0 }
    var mm: Double { return self / 1_000.0 }
    var ft: Double { return self / 3.28084 }
}

let oneInch = 25.4.mm
print("Un pouce fait \(oneInch) mètres")
// Affiche "Un pouce fait 0.0254 mètres"

let threeFeet = 3.ft
print("Trois pieds font \(threeFeet) mètres")
// Affiche "Trois pieds font 0.9143999999999999 mètres"
```

### Fonctionnalités Ajoutées par les Extensions

Les extensions peuvent enrichir les types de plusieurs manières.

#### 1. Propriétés Calculées

Les extensions peuvent ajouter des propriétés calculées d'instance et de type. Elles ne peuvent pas ajouter de propriétés stockées, ni observer des propriétés existantes (`didSet`, `willSet`).

```swift
extension Int {
    var isEven: Bool { return self % 2 == 0 }
    var isOdd: Bool { return self % 2 != 0 }
}

let number = 4
print("\(number) est pair : \(number.isEven)") // Affiche "4 est pair : true"

// Exemple avec une propriété de type calculée
extension String {
    static var empty: String { return "" }
}

print("Chaîne vide : \(String.empty)") // Affiche "Chaîne vide : "
```

#### 2. Méthodes d'Instance et de Type

Les extensions peuvent ajouter de nouvelles méthodes d'instance et de type aux types existants.

```swift
extension String {
    func contains(_ substring: String) -> Bool {
        return self.range(of: substring) != nil
    }

    mutating func append(contentsOf newString: String) {
        self += newString
    }

    static func localizedString(key: String) -> String {
        // Implémentation pour la localisation
        return "Localized \(key)"
    }
}

var greeting = "Hello, world!"
print(greeting.contains("world")) // Affiche "true"
greeting.append(contentsOf: " How are you?")
print(greeting) // Affiche "Hello, world! How are you?"

print(String.localizedString(key: "welcome_message")) // Affiche "Localized welcome_message"
```

#### 3. Initialiseurs

Les extensions peuvent ajouter de nouveaux initialiseurs de commodité aux classes, mais pas de nouveaux initialiseurs désignés ou de désinitialiseurs. Pour les structures et les énumérations, les extensions peuvent ajouter de nouveaux initialiseurs désignés.

```swift
struct Point {
    var x = 0.0, y = 0.0
}

extension Point {
    init(x: Double) {
        self.init(x: x, y: 0.0)
    }
}

let p = Point(x: 10.0) // Utilise l'initialiseur de l'extension
print("Point : (\(p.x), \(p.y))") // Affiche "Point : (10.0, 0.0)"

class MyClass {
    var value: Int
    init(value: Int) {
        self.value = value
    }
}

extension MyClass {
    convenience init(stringValue: String) {
        if let intValue = Int(stringValue) {
            self.init(value: intValue)
        } else {
            self.init(value: 0) // Valeur par défaut en cas d'échec
        }
    }
}

let obj1 = MyClass(stringValue: "123")
print("MyClass value: \(obj1.value)") // Affiche "MyClass value: 123"

let obj2 = MyClass(stringValue: "abc")
print("MyClass value: \(obj2.value)") // Affiche "MyClass value: 0"
```

#### 4. Sous-scripts

Les extensions peuvent ajouter de nouveaux sous-scripts aux types existants.

```swift
extension String {
    subscript(i: Int) -> Character {
        return self[index(startIndex, offsetBy: i)]
    }

    subscript(range: Range<Int>) -> String {
        let start = index(startIndex, offsetBy: range.lowerBound)
        let end = index(startIndex, offsetBy: range.upperBound)
        return String(self[start..<end])
    }
}

let myString = "Hello Swift"
print(myString[0]) // Affiche "H"
print(myString[0..<5]) // Affiche "Hello"
```

#### 5. Types Imbriqués

Les extensions peuvent ajouter de nouveaux types imbriqués aux classes, structures et énumérations existantes.

```swift
extension Int {
    enum Kind {
        case negative, zero, positive
    }

    var kind: Kind {
        switch self {
        case 0: return .zero
        case let x where x > 0: return .positive
        default: return .negative
        }
    }
}

print(10.kind) // Affiche "positive"
print((-5).kind) // Affiche "negative"
print(0.kind) // Affiche "zero"
```

### Conformité aux Protocoles

Une des utilisations les plus puissantes des extensions est de permettre à un type existant de se conformer à un ou plusieurs protocoles. Cela est essentiel pour la programmation orientée protocole.

```swift
protocol TextRepresentable {
    var textualDescription: String { get }
}

struct Person {
    let name: String
    let age: Int
}

extension Person: TextRepresentable {
    var textualDescription: String {
        return "Nom: \(name), Âge: \(age)"
    }
}

let john = Person(name: "John Doe", age: 30)
print(john.textualDescription) // Affiche "Nom: John Doe, Âge: 30"

// Exemple avec un type du framework
extension Array: TextRepresentable where Element: TextRepresentable {
    var textualDescription: String {
        let itemsAsText = self.map { $0.textualDescription }
        return "[\(itemsAsText.joined(separator: ", "))]"
    }
}

let people = [Person(name: "Alice", age: 25), Person(name: "Bob", age: 35)]
print(people.textualDescription)
// Affiche "[Nom: Alice, Âge: 25, Nom: Bob, Âge: 35]"
```

Le tableau suivant résume les capacités des extensions :

| Fonctionnalité                | Classes | Structures | Énumérations | Protocoles |
|-------------------------------|---------|------------|--------------|------------|
| Propriétés calculées          | Oui     | Oui        | Oui          | Oui        |
| Méthodes d'instance et de type| Oui     | Oui        | Oui          | Oui        |
| Initialiseurs de commodité    | Oui     | N/A        | N/A          | N/A        |
| Initialiseurs désignés        | Non     | Oui        | Oui          | N/A        |
| Sous-scripts                  | Oui     | Oui        | Oui          | Oui        |
| Types imbriqués               | Oui     | Oui        | Oui          | Oui        |
| Conformité aux protocoles     | Oui     | Oui        | Oui          | N/A        |
| Ajout de propriétés stockées  | Non     | Non        | Non          | Non        |
| Remplacement de fonctionnalités| Non     | Non        | Non          | Non        |

### Extensions et Programmation Orientée Protocole (POP)

Les extensions jouent un rôle crucial dans la Programmation Orientée Protocole (POP) en Swift. Elles permettent de fournir des implémentations par défaut pour les exigences des protocoles, ce qui réduit la duplication de code et encourage la réutilisation. Cela signifie qu'un type qui adopte un protocole peut obtenir des implémentations de méthodes ou de propriétés sans avoir à les écrire lui-même, à moins qu'il ne souhaite fournir sa propre implémentation personnalisée.

```swift
protocol Identifiable {
    var id: String { get }
    func generateIdentifier() -> String
}

extension Identifiable {
    // Implémentation par défaut pour generateIdentifier
    func generateIdentifier() -> String {
        return UUID().uuidString
    }
}

struct User: Identifiable {
    let id: String
    let name: String

    init(name: String) {
        self.name = name
        self.id = generateIdentifier() // Utilise l'implémentation par défaut
    }
}

let user = User(name: "Jane Doe")
print("User ID: \(user.id)")

// Un autre type peut fournir sa propre implémentation
struct Product: Identifiable {
    let id: String
    let sku: String

    init(sku: String) {
        self.sku = sku
        self.id = "product-\(sku)" // Implémentation personnalisée
    }

    func generateIdentifier() -> String {
        return "custom-product-id-\(sku)"
    }
}

let product = Product(sku: "XYZ789")
print("Product ID: \(product.id)")
print("Generated Product ID: \(product.generateIdentifier())")
```

### Considérations et Bonnes Pratiques

*   **Clarté et Organisation** : Utilisez les extensions pour organiser votre code en regroupant les fonctionnalités connexes. Par exemple, toutes les méthodes liées à la gestion de la persistance d'une structure peuvent être placées dans une extension dédiée.
*   **Éviter le "Massive Extension"** : Bien que puissantes, les extensions ne doivent pas être utilisées pour ajouter un nombre excessif de fonctionnalités à un type, ce qui pourrait rendre le type difficile à comprendre et à maintenir. Privilégiez des extensions ciblées.
*   **Lisibilité** : Les extensions peuvent améliorer la lisibilité en séparant les préoccupations. Par exemple, une extension pour la conformité à un protocole, une autre pour les méthodes utilitaires, etc.
*   **Pas de Propriétés Stockées** : Rappelez-vous que les extensions ne peuvent pas ajouter de propriétés stockées. Si vous avez besoin de stocker des données supplémentaires, vous devrez modifier la définition originale du type ou utiliser des techniques comme l'association d'objets (`objc_setAssociatedObject`) pour les classes `NSObject` (non recommandé pour les types Swift natifs).
*   **Initialiseurs de Commodité** : Pour les classes, les extensions ne peuvent ajouter que des initialiseurs de commodité. Un initialiseur de commodité doit toujours appeler un initialiseur désigné du même type.

### Références

[1] [Extensions - The Swift Programming Language (Swift 5.7)](https://docs.swift.org/swift-book/LanguageGuide/Extensions.html)
[2] [Swift Evolution Proposal SE-0290: UnsafeBufferPointer and UnsafeMutableBufferPointer initializers](https://github.com/apple/swift-evolution/blob/main/proposals/0290-unsafe-buffer-pointer-initializers.md)
[3] [Swift.org - Official Website](https://swift.org)
[4] [Apple Developer Documentation](https://developer.apple.com/documentation/)
