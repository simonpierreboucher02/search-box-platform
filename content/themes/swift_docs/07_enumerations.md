# Swift
## 7. Enumerations

Les énumérations (enums) en Swift sont des types de données puissants qui permettent de définir un groupe de valeurs connexes de manière sûre et expressive. Contrairement à d'autres langages comme le C, les énumérations Swift sont des types de première classe, offrant une flexibilité et des fonctionnalités bien plus étendues, telles que des propriétés calculées, des méthodes d'instance, des initialiseurs, des extensions et la conformité aux protocoles [1].

### 7.1. Syntaxe des Énumérations

Une énumération est introduite avec le mot-clé `enum`, et sa définition est placée entre accolades. Chaque valeur possible au sein de l'énumération est appelée un *cas d'énumération* et est introduite par le mot-clé `case` [1].

```swift
enum CompassPoint {
    case north
    case south
    case east
    case west
}
```

Les cas multiples peuvent être déclarés sur une seule ligne, séparés par des virgules:

```swift
enum Planet {
    case mercury, venus, earth, mars, jupiter, saturn, uranus, neptune
}
```

Les noms des types d'énumération en Swift commencent par une lettre majuscule, suivant les conventions de nommage des types. Il est recommandé d'utiliser des noms singuliers pour les types d'énumération pour une meilleure lisibilité [1].

```swift
var directionToHead = CompassPoint.west
directionToHead = .east // L'inférence de type permet une syntaxe plus courte
```

### 7.2. Correspondance des Valeurs d'Énumération avec `switch`

Les valeurs d'énumération sont souvent utilisées avec les instructions `switch` pour gérer chaque cas de manière exhaustive. Swift exige que les instructions `switch` soient exhaustives, garantissant que tous les cas possibles de l'énumération sont traités, évitant ainsi les omissions accidentelles [1].

```swift
let somePlanet = Planet.earth
switch somePlanet {
case .earth:
    print("Principalement inoffensif")
default:
    print("Pas un endroit sûr pour les humains")
}
```

Si un cas n'est pas explicitement géré, un cas `default` peut être utilisé pour couvrir toutes les autres possibilités [1].

### 7.3. Itération sur les Cas d'Énumération

Pour les énumérations où il est utile d'avoir une collection de tous leurs cas, le protocole `CaseIterable` peut être adopté. Swift expose alors une collection de tous les cas via la propriété statique `allCases` [1].

```swift
enum Beverage: CaseIterable {
    case coffee, tea, juice
}

let numberOfChoices = Beverage.allCases.count
print("\(numberOfChoices) boissons disponibles") // Affiche "3 boissons disponibles"

for beverage in Beverage.allCases {
    print(beverage)
}
// coffee
// tea
// juice
```

### 7.4. Valeurs Associées

Les énumérations Swift peuvent stocker des *valeurs associées* de n'importe quel type avec chaque cas. Ces valeurs peuvent être différentes pour chaque cas et sont définies lors de la création d'une instance de l'énumération. Cela permet de modéliser des données plus complexes et dynamiques [1].

```swift
enum Barcode {
    case upc(Int, Int, Int, Int)
    case qrCode(String)
}

var productBarcode = Barcode.upc(8, 85909, 51226, 3)
productBarcode = .qrCode("ABCDEFGHIJKLMNOP")

switch productBarcode {
case .upc(let numberSystem, let manufacturer, let product, let check):
    print("UPC: \(numberSystem), \(manufacturer), \(product), \(check).")
case .qrCode(let productCode):
    print("Code QR: \(productCode).")
}
// Affiche "Code QR: ABCDEFGHIJKLMNOP."
```

Pour extraire les valeurs associées, on utilise `let` ou `var` dans l'instruction `switch`. Une syntaxe plus courte est possible si toutes les valeurs associées sont extraites comme constantes ou variables [1].

```swift
switch productBarcode {
case let .upc(numberSystem, manufacturer, product, check):
    print("UPC : \(numberSystem), \(manufacturer), \(product), \(check).")
case let .qrCode(productCode):
    print("Code QR: \(productCode).")
}
// Affiche "Code QR: ABCDEFGHIJKLMNOP."
```

Il est également possible d'utiliser une instruction `if case` pour faire correspondre un seul cas d'énumération et extraire sa valeur associée [1].

```swift
if case .qrCode(let productCode) = productBarcode {
    print("Code QR: \(productCode).")
}
```

### 7.5. Valeurs Brutes (Raw Values)

En plus des valeurs associées, les cas d'énumération peuvent être pré-remplis avec des *valeurs brutes* de même type. Ces valeurs sont définies lors de la déclaration de l'énumération et sont constantes pour chaque cas. Les valeurs brutes peuvent être des chaînes de caractères, des caractères, ou des types numériques entiers ou à virgule flottante [1].

```swift
enum ASCIIControlCharacter: Character {
    case tab = "\t"
    case lineFeed = "\n"
    case carriageReturn = "\r"
}
```

#### 7.5.1. Valeurs Brutes Implicitement Assignées

Pour les énumérations avec des valeurs brutes de type entier ou chaîne de caractères, Swift peut assigner des valeurs implicitement. Pour les entiers, la valeur implicite de chaque cas est incrémentée de un par rapport au cas précédent, en commençant par 0 si aucune valeur n'est spécifiée pour le premier cas. Pour les chaînes de caractères, la valeur implicite est le nom du cas lui-même [1].

```swift
enum Planet: Int {
    case mercury = 1, venus, earth, mars, jupiter, saturn, uranus, neptune
}
// Planet.venus aura une valeur brute de 2, Planet.earth de 3, etc.

enum CompassPoint: String {
    case north, south, east, west
}
// CompassPoint.north aura une valeur brute de "north", CompassPoint.south de "south", etc.
```

#### 7.5.2. Initialisation à partir d'une Valeur Brute

Les énumérations avec des valeurs brutes fournissent un initialiseur failable `init?(rawValue:)` qui permet de créer une instance de l'énumération à partir de sa valeur brute correspondante. Si la valeur brute ne correspond à aucun cas, l'initialiseur retourne `nil` [1].

```swift
if let earth = Planet(rawValue: 3) {
    print("La Terre est la \(earth.rawValue)ème planète du soleil.")
} else {
    print("Aucune planète trouvée pour la valeur brute 3.")
}
// Affiche "La Terre est la 3ème planète du soleil."
```

### 7.6. Énumérations Récursives

Une énumération récursive est une énumération qui a une instance d'elle-même comme valeur associée pour un ou plusieurs de ses cas. Pour indiquer qu'un cas d'énumération est récursif, on utilise le mot-clé `indirect` avant le cas, ou avant l'énumération entière si tous les cas sont récursifs [1].

```swift
indirect enum ArithmeticExpression {
    case number(Int)
    case addition(ArithmeticExpression, ArithmeticExpression)
    case multiplication(ArithmeticExpression, ArithmeticExpression)
}

let five = ArithmeticExpression.number(5)
let four = ArithmeticExpression.number(4)
let sum = ArithmeticExpression.addition(five, four)
let product = ArithmeticExpression.multiplication(sum, ArithmeticExpression.number(2))

func evaluate(_ expression: ArithmeticExpression) -> Int {
    switch expression {
    case let .number(value):
        return value
    case let .addition(left, right):
        return evaluate(left) + evaluate(right)
    case let .multiplication(left, right):
        return evaluate(left) * evaluate(right)
    }
}

print(evaluate(product)) // Affiche "18"
```

### 7.7. Fonctions et Propriétés Calculées dans les Énumérations

Les énumérations en Swift peuvent inclure des propriétés calculées et des méthodes d'instance, leur permettant de fournir des informations supplémentaires ou des fonctionnalités liées à leurs valeurs. Cela permet de garder le comportement proche des données qu'il représente [1, 2].

```swift
enum FileType {
    case jpg, png, pdf

    var fileExtension: String {
        switch self {
        case .jpg: return ".jpg"
        case .png: return ".png"
        case .pdf: return ".pdf"
        }
    }

    func describe() -> String {
        "Le type de fichier est \(fileExtension)"
    }
}

let imageType = FileType.png
print(imageType.fileExtension) // Affiche ".png"
print(imageType.describe())    // Affiche "Le type de fichier est .png"
```

### 7.8. Énumérations et Protocoles

Les énumérations peuvent se conformer à des protocoles, ce qui leur permet de partager des comportements ou de s'intégrer à des systèmes existants. L'utilisation d'extensions pour ajouter la conformité aux protocoles aide à organiser le code [1, 2].

```swift
enum Device: String, CaseIterable, CustomStringConvertible {
    case iPhone, iPad, mac

    var description: String { rawValue }
}

for device in Device.allCases {
    print(device.description)
}
// iPhone
// iPad
// mac
```

### 7.9. Énumérations Génériques

Les énumérations génériques permettent de définir des types flexibles qui peuvent s'adapter à n'importe quel type de données, augmentant ainsi la réutilisabilité et la sécurité des types. Un exemple courant est le type `Result` [2].

```swift
enum Result<Value, ErrorType: Error> {
    case success(Value)
    case failure(ErrorType)
}

enum NetworkError: Error {
    case badURL
    case serverError(code: Int)
}

func fetchData() -> Result<String, NetworkError> {
    // Simulation d'une opération réseau
    let success = true
    if success {
        return .success("Données récupérées avec succès!")
    } else {
        return .failure(.serverError(code: 500))
    }
}

let dataResult = fetchData()
switch dataResult {
case .success(let data):
    print(data)
case .failure(let error):
    print("Erreur: \(error)")
}
// Affiche "Données récupérées avec succès!" (ou l'erreur appropriée)
```

### 7.10. Énumérations Non-Exhaustives (Swift 6)

Avec Swift 6, les énumérations publiques dans les bibliothèques non-résilientes peuvent être marquées comme `@nonexhaustive`. Cela permet aux développeurs de bibliothèques d'ajouter de nouveaux cas à une énumération dans une future version sans introduire de rupture de source pour les clients qui utilisent des instructions `switch` exhaustives. Les clients devront utiliser un cas `@unknown default` pour gérer les cas futurs inconnus [3].

```swift
// Module A
@nonexhaustive
public enum PizzaFlavor {
    case hawaiian
    case pepperoni
    case cheese
}

// Module B (client)
func orderPizza(flavor: PizzaFlavor) {
    switch flavor {
    case .hawaiian:
        print("Pizza Hawaïenne commandée.")
    case .pepperoni:
        print("Pizza Pepperoni commandée.")
    case .cheese:
        print("Pizza Fromage commandée.")
    @unknown default:
        print("Nouvelle saveur de pizza inconnue: \(flavor).")
    }
}
```

Ce mécanisme assure la compatibilité future et la résilience des API [3].

### 7.11. Macros d'Énumération (Swift 6)

Swift 6 introduit les macros, un outil de métaprogrammation qui permet de réduire le code répétitif (boilerplate). Les macros peuvent générer automatiquement des fonctionnalités courantes pour les énumérations, comme une propriété de description pour chaque cas [2].

```swift
// Exemple hypothétique d'utilisation de macro (la syntaxe peut évoluer)
// @EnumDescription
enum Status {
    case success
    case error(code: Int)
}

// La macro générerait automatiquement une propriété 'description'
// let currentStatus = Status.error(code: 500)
// print(currentStatus.description) // Sortie attendue: "error (500)"
```

### Références

1. [Enumerations - Documentation | Swift.org](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/enumerations/)
2. [Swift Enums: Write Better, Safer, and Cleaner Code | Bugfender Blog](https://bugfender.com/blog/swift-enums/)
3. [Nonexhaustive enums - Swift Evolution Proposal SE-0487](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0487-extensible-enums.md)
