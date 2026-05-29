# Swift
## 12. Generics

### Introduction aux Génériques
Les génériques sont l'une des fonctionnalités les plus puissantes de Swift, permettant d'écrire du code flexible et réutilisable qui fonctionne avec n'importe quel type, tout en conservant la sécurité de type de Swift. Ils permettent de définir des fonctions, des classes, des structures et des énumérations qui peuvent opérer sur des types de manière abstraite, sans sacrifier la clarté ou la performance. L'utilisation des génériques est fondamentale pour la programmation orientée protocole (POP) en Swift, car elle permet de créer des abstractions qui s'adaptent à divers contextes sans duplication de code [1].

La philosophie derrière les génériques en Swift est de fournir une solution élégante pour éviter la répétition de code tout en garantissant que le compilateur peut toujours vérifier la validité des types au moment de la compilation. Cela contraste avec d'autres langages qui pourraient utiliser des types `Any` ou `Object` pour atteindre une flexibilité similaire, mais au prix de la sécurité de type et de la performance à l'exécution.

### Fonctions Génériques
Une fonction générique peut fonctionner avec n'importe quel type. Lorsque vous écrivez une fonction générique, vous spécifiez un paramètre de type de remplacement au lieu d'un type réel. Ce paramètre de type peut ensuite être utilisé dans la signature de la fonction (types de paramètres et type de retour) et dans le corps de la fonction.

#### Syntaxe des Fonctions Génériques
La syntaxe pour déclarer une fonction générique implique l'utilisation de crochets angulaires (`< >`) pour déclarer les paramètres de type après le nom de la fonction.

```swift
func echangerDeuxValeurs<T>(_ a: inout T, _ b: inout T) {
    let temp = a
    a = b
    b = temp
}

var entierUn = 10
var entierDeux = 20
echangerDeuxValeurs(&entierUn, &entierDeux)
print("Entier Un: \(entierUn), Entier Deux: \(entierDeux)") // Entier Un: 20, Entier Deux: 10

var chaineUn = "Bonjour"
var chaineDeux = "Monde"
echangerDeuxValeurs(&chaineUn, &chaineDeux)
print("Chaîne Un: \(chaineUn), Chaîne Deux: \(chaineDeux)") // Chaîne Un: Monde, Chaîne Deux: Bonjour
```

Dans cet exemple, `T` est un **paramètre de type** qui sera remplacé par un type réel (comme `Int` ou `String`) au moment de l'appel de la fonction. Le compilateur Swift infère automatiquement le type de `T` en fonction des arguments passés à la fonction.

### Types Génériques
En plus des fonctions génériques, Swift permet de définir des types génériques (classes, structures et énumérations). Cela est particulièrement utile pour les collections comme les tableaux, les dictionnaires ou les piles, où la logique de la collection est la même quel que soit le type des éléments qu'elle contient.

#### Structures Génériques
Considérons une structure `Pile` (Stack) qui peut stocker des éléments de n'importe quel type.

```swift
struct Pile<Element> {
    private var elements: [Element] = []

    mutating func push(_ item: Element) {
        elements.append(item)
    }

    mutating func pop() -> Element? {
        return elements.popLast()
    }

    func peek() -> Element? {
        return elements.last
    }

    var isEmpty: Bool {
        return elements.isEmpty
    }

    var count: Int {
        return elements.count
    }
}

var pileEntiers = Pile<Int>()
pileEntiers.push(1)
pileEntiers.push(2)
print("Pile d'entiers: \(pileEntiers.pop() ?? 0)") // 2

var pileChaines = Pile<String>()
pileChaines.push("Pomme")
pileChaines.push("Banane")
print("Pile de chaînes: \(pileChaines.pop() ?? "")") // Banane
```

Ici, `Element` est le paramètre de type pour la structure `Pile`. Il représente le type des éléments que la pile stockera. Lorsque vous créez une instance de `Pile`, vous spécifiez le type concret pour `Element`.

### Contraintes de Type
Parfois, il est nécessaire de restreindre les types qui peuvent être utilisés avec une fonction ou un type générique. Les **contraintes de type** spécifient qu'un paramètre de type doit hériter d'une classe spécifique ou se conformer à un ou plusieurs protocoles. Cela permet d'accéder aux propriétés et méthodes de cette classe ou de ces protocoles à l'intérieur du corps de la fonction ou du type générique.

#### Syntaxe des Contraintes de Type
Les contraintes de type sont spécifiées après le nom du paramètre de type, séparées par un deux-points, de la même manière que la spécification d'un type pour un paramètre ou une propriété non générique.

```swift
func trouverIndex<T: Equatable>(de valeur: T, dans tableau: [T]) -> Int? {
    for (index, element) in tableau.enumerated() {
        if element == valeur {
            return index
        }
    }
    return nil
}

let nombres = [10, 20, 30, 40, 50]
if let index = trouverIndex(de: 30, dans: nombres) {
    print("L'index de 30 est \(index)") // L'index de 30 est 2
}

let mots = ["un", "deux", "trois"]
if let index = trouverIndex(de: "deux", dans: mots) {
    print("L'index de \"deux\" est \(index)") // L'index de "deux" est 1
}

// Cette ligne ne compilera pas car Person n'est pas Equatable
// struct Person { let name: String }
// let personnes = [Person(name: "Alice"), Person(name: "Bob")]
// trouverIndex(de: Person(name: "Alice"), dans: personnes)
```

Dans cet exemple, la contrainte `T: Equatable` signifie que `T` doit se conformer au protocole `Equatable`. Cela permet d'utiliser l'opérateur `==` pour comparer les éléments à l'intérieur de la fonction `trouverIndex`.

#### Clauses `where`
Les clauses `where` sont utilisées pour spécifier des contraintes de type plus complexes ou pour exprimer des relations entre les paramètres de type. Elles sont particulièrement utiles avec les types associés des protocoles.

```swift
protocol Conteneur {
    associatedtype Element
    mutating func ajouter(_ item: Element)
    var count: Int { get }
}

protocol Empilable: Conteneur {
    mutating func push(_ item: Element)
    mutating func pop() -> Element?
}

struct PileGenerique<T>: Empilable {
    typealias Element = T
    private var elements: [T] = []

    mutating func ajouter(_ item: T) {
        push(item)
    }

    mutating func push(_ item: T) {
        elements.append(item)
    }

    mutating func pop() -> T? {
        return elements.popLast()
    }

    var count: Int {
        return elements.count
    }
}

func tousLesElementsSontEgaux<C1: Conteneur, C2: Conteneur>(
    _ conteneur1: C1, _ conteneur2: C2
) -> Bool where C1.Element == C2.Element, C1.Element: Equatable {
    if conteneur1.count != conteneur2.count { return false }
    // Logique de comparaison des éléments (simplifiée pour l'exemple)
    // En réalité, il faudrait itérer et comparer chaque élément.
    return true // Placeholder
}

var pileA = PileGenerique<Int>()
pileA.push(1)
pileA.push(2)

var pileB = PileGenerique<Int>()
pileB.push(1)
pileB.push(2)

print("Les piles sont-elles égales (conceptuellement) ? \(tousLesElementsSontEgaux(pileA, pileB))") // true
```

La clause `where` dans `tousLesElementsSontEgaux` spécifie deux contraintes : `C1.Element == C2.Element` (les types d'éléments des deux conteneurs doivent être identiques) et `C1.Element: Equatable` (le type d'élément doit être comparable). Cela garantit que les éléments peuvent être comparés en toute sécurité.

### Types Associés (Associated Types)
Les types associés sont une partie intégrante des protocoles génériques en Swift. Ils permettent de définir un type générique comme faisant partie de la définition d'un protocole. Un protocole peut déclarer qu'un type associé doit être fourni par toute implémentation du protocole.

#### Déclaration et Utilisation
Le mot-clé `associatedtype` est utilisé pour déclarer un type associé dans un protocole.

```swift
protocol CollectionDeDonnees {
    associatedtype Item: Equatable // Le type Item doit être Equatable
    mutating func ajouter(_ item: Item)
    func obtenir(a index: Int) -> Item?
    var count: Int { get }
}

struct MonTableau<T: Equatable>: CollectionDeDonnees {
    typealias Item = T // Spécifie que Item est T
    private var elements: [T] = []

    mutating func ajouter(_ item: T) {
        elements.append(item)
    }

    func obtenir(a index: Int) -> T? {
        guard index >= 0 && index < elements.count else { return nil }
        return elements[index]
    }

    var count: Int {
        return elements.count
    }
}

var monTableau = MonTableau<String>()
monTableau.ajouter("Swift")
monTableau.ajouter("Generics")
print("Élément à l'index 1: \(monTableau.obtenir(a: 1) ?? "")") // Generics
```

Dans cet exemple, `CollectionDeDonnees` déclare un type associé `Item`. La structure `MonTableau` conforme à ce protocole et spécifie que son `Item` est `T`, le paramètre de type générique de `MonTableau`.

### Types Opaques (`some`)
Introduits avec Swift 5.1, les **types opaques** (`some`) permettent de cacher le type concret d'une valeur tout en garantissant que le type sous-jacent est unique et connu du compilateur. Ils sont particulièrement utiles pour retourner des types qui se conforment à un protocole sans exposer les détails d'implémentation, offrant ainsi une plus grande flexibilité et une meilleure encapsulation [2].

#### `some` pour les Types de Retour
Lorsque `some` est utilisé comme type de retour, il indique que la fonction retourne une valeur d'un type concret qui se conforme au protocole spécifié, mais le type exact n'est pas révélé à l'appelant. Le compilateur connaît le type exact et peut ainsi effectuer des optimisations.

```swift
protocol Forme {
    func dessiner() -> String
}

struct Carre: Forme {
    let taille: Int
    func dessiner() -> String {
        var resultat: [String] = []
        for _ in 0..<taille {
            resultat.append(String(repeating: "*", count: taille))
        }
        return resultat.joined(separator: "\n")
    }
}

struct Cercle: Forme {
    let rayon: Double
    func dessiner() -> String {
        return "(Cercle de rayon \(rayon))"
    }
}

func creerFormeAleatoire() -> some Forme {
    if Bool.random() {
        return Carre(taille: 5)
    } else {
        return Cercle(rayon: 3.0)
    }
}

let forme1 = creerFormeAleatoire()
print(forme1.dessiner())

let forme2 = creerFormeAleatoire()
print(forme2.dessiner())
```

Dans `creerFormeAleatoire() -> some Forme`, la fonction retourne soit un `Carre` soit un `Cercle`, mais l'appelant voit seulement `some Forme`. Le compilateur sait que c'est toujours le *même* type concret pour un appel donné, ce qui permet la sécurité de type et l'optimisation.

### Types Boxés (`any`) - Swift 6
Avec Swift 6, le mot-clé `any` est introduit pour clarifier l'utilisation des types existentiels (protocoles utilisés comme types). Avant Swift 6, l'utilisation d'un protocole comme type (par exemple, `let maForme: Forme`) créait implicitement un type existentiel. Swift 6 rend cette intention explicite avec `any`, ce qui aide à distinguer les types opaques (`some`) des types existentiels (`any`) et à mieux comprendre les implications de performance [3].

#### `any` pour les Types Existentiels
Un type existentiel (`any Protocole`) permet de stocker des valeurs de *différents* types concrets qui se conforment au même protocole. Contrairement à `some`, le compilateur ne connaît pas le type concret sous-jacent au moment de la compilation, ce qui peut entraîner une surcharge dynamique et une allocation de mémoire supplémentaire (boxing).

```swift
protocol Vehicule {
    func demarrer()
}

struct Voiture: Vehicule {
    func demarrer() {
        print("La voiture démarre.")
    }
}

struct Moto: Vehicule {
    func demarrer() {
        print("La moto démarre.")
    }
}

// Utilisation de 'any' pour un type existentiel
let vehicules: [any Vehicule] = [Voiture(), Moto()]

for vehicule in vehicules {
    vehicule.demarrer()
}

// Exemple de fonction retournant un type existentiel
func obtenirVehiculeAleatoire() -> any Vehicule {
    if Bool.random() {
        return Voiture()
    } else {
        return Moto()
    }
}

let monVehicule = obtenirVehiculeAleatoire()
monVehicule.demarrer()
```

Le tableau `vehicules` peut contenir des instances de `Voiture` et de `Moto` simultanément, car `any Vehicule` est un conteneur qui peut 
stocker n'importe quel type conforme à `Vehicule`. La fonction `obtenirVehiculeAleatoire()` retourne également un type existentiel, ce qui signifie que le type concret retourné peut varier à chaque appel.

La distinction entre `some` et `any` est cruciale pour la performance et la clarté du code. `some` est utilisé lorsque le type concret est unique et connu du compilateur (bien que caché à l'appelant), tandis que `any` est utilisé lorsque le type concret peut varier et nécessite une allocation dynamique.

### Contraintes de Génériques Avancées et Clauses `where`
Les clauses `where` peuvent être utilisées de manière plus avancée pour définir des contraintes complexes sur les types génériques, notamment en combinaison avec les types associés des protocoles. Elles permettent d'exprimer des relations d'égalité entre les types associés ou de spécifier des protocoles supplémentaires auxquels les types associés doivent se conformer.

#### Exemples de Clauses `where` Complexes
```swift
protocol SourceDeDonnees {
    associatedtype Element
    func obtenirProchain() -> Element?
}

protocol ProcesseurDeDonnees {
    associatedtype Input
    associatedtype Output
    func traiter(_ input: Input) -> Output
}

// Une fonction qui prend une source de données et un processeur de données
// et s'assure que le type d'élément de la source correspond au type d'entrée du processeur.
func traiterFluxDeDonnees<S: SourceDeDonnees, P: ProcesseurDeDonnees>(
    source: S, processeur: P
) -> P.Output? where S.Element == P.Input {
    if let data = source.obtenirProchain() {
        return processeur.traiter(data)
    }
    return nil
}

struct GenerateurEntiers: SourceDeDonnees {
    typealias Element = Int
    private var currentValue = 0
    mutating func obtenirProchain() -> Int? {
        currentValue += 1
        return currentValue <= 5 ? currentValue : nil
    }
}

struct Doubleur: ProcesseurDeDonnees {
    typealias Input = Int
    typealias Output = Int
    func traiter(_ input: Int) -> Int {
        return input * 2
    }
}

var generateur = GenerateurEntiers()
let doubleur = Doubleur()

while let resultat = traiterFluxDeDonnees(source: &generateur, processeur: doubleur) {
    print("Résultat du traitement: \(resultat)")
}
// Output:
// Résultat du traitement: 2
// Résultat du traitement: 4
// Résultat du traitement: 6
// Résultat du traitement: 8
// Résultat du traitement: 10
```

Dans cet exemple, la clause `where S.Element == P.Input` garantit que le type d'élément produit par la `SourceDeDonnees` est compatible avec le type d'entrée attendu par le `ProcesseurDeDonnees`. Cela permet au compilateur de vérifier la sécurité de type à la compilation pour des interactions complexes entre protocoles génériques.

### Protocoles avec Types Associés (PATs) et leurs Implications
Les protocoles avec types associés (PATs) sont un pilier de la programmation générique en Swift. Ils permettent de définir des exigences sur les types qui composent un protocole, sans spécifier ces types à l'avance. Cependant, l'utilisation de PATs a des implications importantes, notamment en ce qui concerne leur utilisation comme types concrets.

#### Problèmes avec les PATs comme Types Concrets
Avant l'introduction de `some` et `any`, il était difficile d'utiliser directement un protocole avec un type associé comme type d'une variable ou d'un paramètre de fonction, car le compilateur ne pouvait pas connaître la taille ou la disposition en mémoire du type concret sous-jacent. Cela conduisait à des erreurs de compilation comme "Protocol 'MyProtocol' can only be used as a generic constraint because it has Self or associated type requirements" [4].

Les types opaques (`some`) et les types existentiels (`any`) résolvent ce problème en fournissant des mécanismes pour gérer ces situations de manière sûre et performante.

### Génériques et Programmation Orientée Protocole (POP)
Les génériques sont intrinsèquement liés à la Programmation Orientée Protocole (POP) en Swift. POP encourage la conception de code autour de protocoles plutôt que de hiérarchies de classes. Les génériques permettent d'écrire des fonctions et des types qui opèrent sur n'importe quel type conforme à un protocole donné, rendant le code plus flexible et réutilisable.

#### Avantages de la Combinaison Génériques + POP
*   **Réutilisabilité du code** : Écrire une seule implémentation qui fonctionne pour plusieurs types.
*   **Sécurité de type** : Le compilateur garantit que seuls les types appropriés sont utilisés.
*   **Flexibilité** : Facilite l'extension du code sans modifier les implémentations existantes.
*   **Performance** : Le compilateur peut souvent optimiser le code générique pour qu'il soit aussi rapide que le code non générique.

### Erreurs Courantes et Bonnes Pratiques

#### Erreurs Courantes
*   **Oublier les contraintes de type** : Tenter d'utiliser des méthodes ou des propriétés sur un paramètre de type générique sans avoir spécifié la contrainte de protocole ou de classe nécessaire.
*   **Utilisation incorrecte de `some` et `any`** : Confondre les types opaques et existentiels, ce qui peut entraîner des problèmes de performance ou des erreurs de compilation.
*   **Surcharge excessive de génériques** : Créer des abstractions génériques trop complexes qui rendent le code difficile à lire et à maintenir.

#### Bonnes Pratiques
*   **Commencer simple** : N'introduisez les génériques que lorsque vous identifiez un besoin clair de réutilisabilité ou d'abstraction.
*   **Utiliser des noms descriptifs** : Donnez des noms clairs à vos paramètres de type générique (par exemple, `Element`, `Key`, `Value`, `T`, `U`, `V`).
*   **Préférer les protocoles aux classes pour les contraintes** : Cela favorise la flexibilité et la composition.
*   **Utiliser `some` pour les types de retour lorsque le type concret est unique** : Cela améliore la clarté et permet au compilateur d'optimiser.
*   **Utiliser `any` pour les collections hétérogènes ou lorsque le type concret doit varier** : Soyez conscient des implications de performance.
*   **Tester rigoureusement le code générique** : Assurez-vous que vos fonctions et types génériques fonctionnent correctement avec une variété de types concrets.

### Conclusion
Les génériques en Swift sont un outil indispensable pour écrire du code robuste, flexible et réutilisable. En combinant les génériques avec la programmation orientée protocole, Swift permet aux développeurs de créer des abstractions puissantes qui maintiennent la sécurité de type et offrent d'excellentes performances. La compréhension des contraintes de type, des types associés, ainsi que des nuances entre `some` et `any` (en particulier avec Swift 6) est essentielle pour maîtriser cette facette avancée du langage.

### References
[1] [Generics - The Swift Programming Language (Swift.org)](https://docs.swift.org/swift-book/LanguageGuide/Generics.html)
[2] [Opaque Types - The Swift Programming Language (Swift.org)](https://docs.swift.org/swift-book/LanguageGuide/OpaqueTypes.html)
[3] [SE-0335: Introduce existential `any` (Swift Evolution)](https://github.com/apple/swift-evolution/blob/main/proposals/0335-introduce-existential-any.md)
[4] [Protocols with Associated Types - The Swift Programming Language (Swift.org)](https://docs.swift.org/swift-book/LanguageGuide/Generics.html#ID547)
