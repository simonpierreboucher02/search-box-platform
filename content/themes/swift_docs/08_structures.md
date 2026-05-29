"""# Swift
## 8. Structures

Les **structures** (structs) en Swift sont des types de données nommés qui encapsulent des valeurs associées dans un bloc cohérent. Elles sont l'un des blocs de construction fondamentaux de la programmation en Swift, aux côtés des classes et des énumérations. Les structures sont des **types valeur**, ce qui signifie que lorsqu'une instance de structure est passée ou assignée, une copie de cette instance est créée. Cette sémantique de valeur est une caractéristique clé de Swift, favorisant la prévisibilité et la sécurité du code [1].

### Déclaration et Propriétés

Une structure est déclarée à l'aide du mot-clé `struct`. Elle peut contenir des propriétés stockées, des propriétés calculées, des méthodes, des initialiseurs et des sous-scripts. Les propriétés stockées sont des constantes ou des variables qui stockent des valeurs dans le cadre d'une instance de la structure.

```swift
struct Point {
    var x: Double
    var y: Double
}

// Création d'une instance de Point
var p1 = Point(x: 10.0, y: 20.0)
print("P1: (\(p1.x), \(p1.y))") // Affiche: P1: (10.0, 20.0)

// Les structures sont des types valeur
var p2 = p1
p2.x = 30.0
print("P1 après modification de P2: (\(p1.x), \(p1.y))") // Affiche: P1: (10.0, 20.0) - p1 n'est pas affecté
print("P2: (\(p2.x), \(p2.y))") // Affiche: P2: (30.0, 20.0)
```

Dans l'exemple ci-dessus, `Point` est une structure avec deux propriétés stockées `x` et `y`. Lorsque `p2` est assigné à `p1`, une copie de `p1` est faite. Toute modification ultérieure de `p2` n'affecte pas `p1`.

### Initialisation

Swift fournit un **initialiseur membre par défaut** pour les structures si vous ne définissez aucun initialiseur personnalisé. Cet initialiseur prend un argument pour chaque propriété stockée de la structure. Vous pouvez également définir vos propres initialiseurs pour personnaliser le processus de création d'instances.

```swift
struct Rectangle {
    var width: Double
    var height: Double

    // Initialiseur membre par défaut est disponible si aucun initialiseur personnalisé n'est fourni.
    // Mais nous pouvons en définir un personnalisé si nécessaire.
    init(width: Double, height: Double) {
        self.width = width
        self.height = height
    }

    init(squareSide: Double) {
        self.width = squareSide
        self.height = squareSide
    }
}

let rect1 = Rectangle(width: 10.0, height: 5.0)
let square1 = Rectangle(squareSide: 7.0)
print("Rectangle 1: \(rect1.width)x\(rect1.height)") // Affiche: Rectangle 1: 10.0x5.0
print("Square 1: \(square1.width)x\(square1.height)") // Affiche: Square 1: 7.0x7.0
```

### Méthodes

Les structures peuvent définir des méthodes d'instance et des méthodes de type. Les méthodes d'instance sont des fonctions qui appartiennent à une instance particulière d'une structure. Elles peuvent accéder et modifier les propriétés de cette instance. Pour modifier les propriétés d'une structure à l'intérieur d'une méthode d'instance, la méthode doit être marquée avec le mot-clé `mutating`.

```swift
struct Circle {
    var radius: Double

    func area() -> Double {
        return Double.pi * radius * radius
    }

    mutating func scale(by factor: Double) {
        radius *= factor
    }
}

var myCircle = Circle(radius: 5.0)
print("Aire du cercle: \(myCircle.area())") // Affiche: Aire du cercle: 78.53981633974483

myCircle.scale(by: 2.0)
print("Nouveau rayon: \(myCircle.radius)") // Affiche: Nouveau rayon: 10.0
print("Nouvelle aire: \(myCircle.area())") // Affiche: Nouvelle aire: 314.1592653589793
```

### Sémantique de Valeur vs. Sémantique de Référence

La distinction entre les types valeur (structures, énumérations, tuples) et les types référence (classes, fonctions, closures) est fondamentale en Swift. Les structures, étant des types valeur, sont copiées lors de l'assignation ou du passage à une fonction. Cela garantit que chaque instance possède sa propre copie des données, évitant les effets secondaires inattendus dus à des modifications partagées.

| Caractéristique       | Structures (Types Valeur)                               | Classes (Types Référence)                                   |
| :-------------------- | :------------------------------------------------------ | :---------------------------------------------------------- |
| **Copie**             | Copie par valeur (crée une nouvelle instance)           | Copie par référence (partage la même instance)              |
| **Héritage**          | Non supporté                                            | Supporté                                                    |
| **Deinitializers**    | Non supporté                                            | Supporté (`deinit`)                                         |
| **Mutabilité**        | Les instances `let` sont immuables; `var` sont mutables | Les instances `let` sont immuables, mais leurs propriétés `var` sont mutables |
| **Utilisation typique** | Modèles de données simples, petites entités, objets immuables | Objets complexes, identité partagée, héritage requis        |

### Quand utiliser une Structure ?

Apple recommande d'utiliser des structures par défaut, et de n'utiliser des classes que lorsque les caractéristiques des classes (héritage, identité de référence) sont explicitement requises [2]. Voici quelques lignes directrices pour choisir entre une structure et une classe :

*   **Utilisez une structure lorsque :**
    *   La structure encapsule une petite quantité de données simples.
    *   Les données encapsulées seront copiées plutôt que référencées.
    *   Vous n'avez pas besoin d'hériter d'une autre source.
    *   Vous n'avez pas besoin de gérer la désallocation des ressources (`deinit`).
    *   Les instances de la structure sont souvent utilisées dans des collections et leur copie est peu coûteuse.

*   **Utilisez une classe lorsque :**
    *   Vous avez besoin d'héritage pour modéliser des relations de type.
    *   Vous avez besoin d'identité de référence (plusieurs références à la même instance).
    *   Vous avez besoin de gérer la désallocation des ressources avec un `deinit`.
    *   Vous interagissez avec du code Objective-C qui nécessite des objets de classe.

### Extensions

Les structures peuvent être étendues pour ajouter de nouvelles fonctionnalités. Les extensions peuvent ajouter des propriétés calculées, des méthodes d'instance et de type, des initialiseurs, des sous-scripts et des conformités à des protocoles. Cela permet d'organiser le code et d'ajouter des fonctionnalités à des types existants sans modifier leur définition originale.

```swift
extension Point {
    var magnitude: Double {
        return sqrt(x*x + y*y)
    }

    func distance(to otherPoint: Point) -> Double {
        let dx = x - otherPoint.x
        let dy = y - otherPoint.y
        return sqrt(dx*dx + dy*dy)
    }
}

let origin = Point(x: 0.0, y: 0.0)
let somePoint = Point(x: 3.0, y: 4.0)

print("Magnitude de somePoint: \(somePoint.magnitude)") // Affiche: Magnitude de somePoint: 5.0
print("Distance entre origin et somePoint: \(origin.distance(to: somePoint))") // Affiche: Distance entre origin et somePoint: 5.0
```

### Conformité aux Protocoles

Les structures peuvent adopter des protocoles, ce qui leur permet de fournir une implémentation pour les exigences définies par ces protocoles. C'est un aspect clé de la **Programmation Orientée Protocole (POP)** en Swift, qui favorise la composition plutôt que l'héritage.

```swift
protocol Describable {
    var description: String { get }
}

struct Book: Describable {
    let title: String
    let author: String
    let year: Int

    var description: String {
        return "\(title) par \(author) (\(year))"
    }
}

let myBook = Book(title: "Le Seigneur des Anneaux", author: "J.R.R. Tolkien", year: 1954)
print(myBook.description) // Affiche: Le Seigneur des Anneaux par J.R.R. Tolkien (1954)
```

### Conclusion

Les structures sont un élément essentiel de la conception de types en Swift, offrant une sémantique de valeur qui contribue à la sécurité et à la clarté du code. Leur utilisation est encouragée pour la modélisation de données simples et la composition de fonctionnalités via les protocoles et les extensions. Comprendre la différence entre les types valeur et les types référence est crucial pour écrire du code Swift efficace et idiomatique.

### References
[1] [Structures and Classes - The Swift Programming Language (Swift 6)](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/structuresandclasses/)
[2] [Choosing Between Structures and Classes - Apple Developer Documentation](https://developer.apple.com/documentation/swift/choosing_between_structures_and_classes)
"""
