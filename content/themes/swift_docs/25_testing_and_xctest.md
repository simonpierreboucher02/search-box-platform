"""# Swift
## 25. Testing and XCTest

La qualité logicielle est primordiale dans le développement d'applications robustes et maintenables. Dans l'écosystème Apple, les tests unitaires et d'intégration sont facilités par des frameworks dédiés, dont **XCTest** est le pilier historique. Plus récemment, avec l'évolution de Swift et l'ouverture vers de nouvelles plateformes, un nouveau framework, **Swift Testing**, a émergé, offrant une approche plus idiomatique et multiplateforme pour les tests. Ce document explore en détail ces deux frameworks, leurs philosophies, leurs fonctionnalités et leurs applications pratiques, en mettant l'accent sur les meilleures pratiques pour garantir la fiabilité du code Swift.

### Introduction aux Tests dans Swift

Les tests logiciels sont une composante essentielle du cycle de vie du développement. Ils permettent de vérifier que le code fonctionne comme prévu, de détecter les régressions lors des modifications et de documenter le comportement attendu des différentes parties du système. Swift, en tant que langage moderne, encourage fortement l'adoption de pratiques de test rigoureuses grâce à son typage fort et à ses outils intégrés.

L'objectif principal des tests est de fournir une assurance qualité. Un code bien testé est plus facile à maintenir, à faire évoluer et à refactoriser. Il réduit le risque d'erreurs en production et améliore la confiance des développeurs dans leur travail. Dans le contexte de Swift, les tests sont souvent écrits en utilisant des frameworks qui s'intègrent étroitement avec Xcode et le Swift Toolchain.

### XCTest : Le Framework de Test Historique d'Apple

**XCTest** est le framework de test par défaut fourni par Apple pour le développement sur ses plateformes (iOS, macOS, watchOS, tvOS). Il est intégré à Xcode et offre un ensemble complet d'outils pour écrire des tests unitaires, des tests d'intégration et même des tests d'interface utilisateur. XCTest est basé sur la classe `XCTestCase`, qui fournit les méthodes nécessaires pour définir des tests et effectuer des assertions [1].

#### Structure d'un Test XCTest

Un test XCTest typique est une méthode au sein d'une sous-classe de `XCTestCase`. Ces méthodes doivent commencer par le préfixe `test` et ne doivent prendre aucun argument ni retourner de valeur. Xcode détecte automatiquement ces méthodes et les exécute dans le cadre de la suite de tests.

```swift
import XCTest

final class CalculatorTests: XCTestCase {

    var calculator: Calculator! // Instance de l'objet à tester

    override func setUpWithError() throws {
        // Cette méthode est appelée avant chaque test method.
        // Utilisez-la pour initialiser l'état du test.
        calculator = Calculator()
    }

    override func tearDownWithError() throws {
        // Cette méthode est appelée après chaque test method.
        // Utilisez-la pour nettoyer l'état du test.
        calculator = nil
    }

    func testAddition() throws {
        // Teste la fonction d'addition.
        let result = try calculator.add(5, 3)
        XCTAssertEqual(result, 8, "L'addition de 5 et 3 devrait être 8")
    }

    func testSubtraction() throws {
        // Teste la fonction de soustraction.
        let result = try calculator.subtract(10, 4)
        XCTAssertEqual(result, 6, "La soustraction de 10 et 4 devrait être 6")
    }

    func testDivisionByZero() throws {
        // Teste la gestion de l'erreur de division par zéro.
        XCTAssertThrowsError(try calculator.divide(10, 0)) {
            error in
            XCTAssertEqual(error as? CalculatorError, CalculatorError.divisionByZero)
        }
    }

    func testPerformanceExample() throws {
        // Ceci est un exemple de test de performance.
        // Mesure le temps d'exécution d'un bloc de code.
        self.measure {
            // Put the code you want to measure the time of here.
            _ = (0..<1_000_000).reduce(0, +)
        }
    }
}

enum CalculatorError: Error, Equatable {
    case divisionByZero
}

struct Calculator {
    func add(_ a: Int, _ b: Int) -> Int {
        return a + b
    }

    func subtract(_ a: Int, _ b: Int) -> Int {
        return a - b
    }

    func multiply(_ a: Int, _ b: Int) -> Int {
        return a * b
    }

    func divide(_ a: Int, _ b: Int) throws -> Int {
        guard b != 0 else {
            throw CalculatorError.divisionByZero
        }
        return a / b
    }
}
```

Dans cet exemple, `CalculatorTests` est une suite de tests pour la structure `Calculator`. Les méthodes `setUpWithError()` et `tearDownWithError()` sont utilisées pour la configuration et le nettoyage de l'état avant et après chaque test, respectivement. Les assertions comme `XCTAssertEqual` et `XCTAssertThrowsError` sont utilisées pour vérifier les résultats attendus.

#### Assertions Courantes dans XCTest

XCTest fournit une riche collection de fonctions d'assertion pour vérifier différentes conditions. Voici quelques-unes des plus courantes :

| Assertion | Description | Exemple |
|---|---|---|
| `XCTAssertTrue(expression)` | Vérifie qu'une expression est vraie. | `XCTAssertTrue(user.isLoggedIn)` |
| `XCTAssertFalse(expression)` | Vérifie qu'une expression est fausse. | `XCTAssertFalse(user.isAdmin)` |
| `XCTAssertEqual(expression1, expression2)` | Vérifie que deux expressions sont égales. | `XCTAssertEqual(result, 10)` |
| `XCTAssertNotEqual(expression1, expression2)` | Vérifie que deux expressions ne sont pas égales. | `XCTAssertNotEqual(result, 0)` |
| `XCTAssertNil(expression)` | Vérifie qu'une expression est `nil`. | `XCTAssertNil(optionalValue)` |
| `XCTAssertNotNil(expression)` | Vérifie qu'une expression n'est pas `nil`. | `XCTAssertNotNil(optionalValue)` |
| `XCTAssertThrowsError(expression)` | Vérifie qu'une expression lève une erreur. | `XCTAssertThrowsError(try functionThatThrows())` |
| `XCTAssertNoThrow(expression)` | Vérifie qu'une expression ne lève pas d'erreur. | `XCTAssertNoThrow(functionThatDoesNotThrow())` |
| `XCTFail(message)` | Fait échouer le test immédiatement. | `XCTFail("Ce cas ne devrait jamais être atteint")` |

#### Tests Asynchrones avec XCTest

Les applications modernes impliquent souvent des opérations asynchrones (appels réseau, accès à la base de données, etc.). XCTest prend en charge les tests asynchrones via `XCTestExpectation`. Une attente est créée pour une condition spécifique, et le test attend que cette attente soit satisfaite dans un délai donné.

```swift
import XCTest

final class AsyncOperationTests: XCTestCase {

    func testDataFetch() throws {
        let expectation = XCTestExpectation(description: "Récupération des données depuis le réseau")

        NetworkService.shared.fetchData { data, error in
            XCTAssertNotNil(data, "Les données ne devraient pas être nil")
            XCTAssertNil(error, "Il ne devrait pas y avoir d'erreur")
            expectation.fulfill() // Indique que l'attente est satisfaite
        }

        wait(for: [expectation], timeout: 5.0) // Attend que l'attente soit satisfaite pendant 5 secondes
    }
}

// Simule un service réseau
class NetworkService {
    static let shared = NetworkService()

    func fetchData(completion: @escaping (Data?, Error?) -> Void) {
        DispatchQueue.global().asyncAfter(deadline: .now() + 1.0) {
            let sampleData = "Hello, Async!".data(using: .utf8)
            completion(sampleData, nil)
        }
    }
}
```

Avec l'introduction de `async/await` en Swift 5.5, XCTest a également évolué pour prendre en charge les tests de code asynchrone de manière plus idiomatique. Les méthodes de test peuvent être marquées comme `async` et utiliser `await`.

```swift
import XCTest

final class AsyncAwaitTests: XCTestCase {

    func testAsyncDataFetch() async throws {
        let data = try await AsyncNetworkService.shared.fetchData()
        XCTAssertNotNil(data, "Les données ne devraient pas être nil")
        let stringData = String(data: data, encoding: .utf8)
        XCTAssertEqual(stringData, "Hello, Async Await!")
    }
}

class AsyncNetworkService {
    static let shared = AsyncNetworkService()

    func fetchData() async throws -> Data {
        try await Task.sleep(nanoseconds: 1_000_000_000) // Simule un délai d'une seconde
        return "Hello, Async Await!".data(using: .utf8)!
    }
}
```

### Swift Testing : Le Nouveau Framework Multiplateforme

Introduit à la WWDC 2024, **Swift Testing** est un nouveau framework de test conçu pour être plus léger, plus rapide et plus idiomatique pour Swift. Il est multiplateforme dès le départ, ce qui signifie qu'il peut être utilisé non seulement sur les plateformes Apple, mais aussi sur Linux, Windows et WebAssembly. Swift Testing vise à remplacer XCTest à terme, en offrant une expérience de test plus moderne et plus flexible [2].

#### Caractéristiques Clés de Swift Testing

1.  **Syntaxe Légère et Intuitive** : Swift Testing utilise des fonctions globales et des macros pour définir des tests, ce qui rend le code de test plus concis et plus facile à lire.
2.  **Multiplateforme** : Conçu pour fonctionner sur toutes les plateformes où Swift est pris en charge.
3.  **Assertions Expressives** : Le framework propose des assertions puissantes et composables, souvent sous forme de macros, qui fournissent des diagnostics détaillés en cas d'échec.
4.  **Organisation Flexible** : Les tests peuvent être organisés en collections, ce qui permet une grande flexibilité dans la structuration des suites de tests.
5.  **Intégration avec Swift Concurrency** : Prise en charge native et transparente des fonctionnalités de concurrence de Swift (`async/await`, `Actors`).

#### Structure d'un Test Swift Testing

Contrairement à XCTest qui repose sur des classes héritant de `XCTestCase`, Swift Testing utilise des fonctions et des macros. Les tests sont définis à l'aide de la macro `@Test`.

```swift
import Testing

// Définition d'une collection de tests
@Suite("Tests de la Calculatrice")
struct CalculatorSwiftTests {

    var calculator: Calculator! // Instance de l'objet à tester

    init() {
        // La configuration peut être faite dans l'initialiseur de la suite de tests
        calculator = Calculator()
    }

    @Test("Addition de deux nombres")
    func testAddition() throws {
        let result = try calculator.add(5, 3)
        #expect(result == 8, "L'addition de 5 et 3 devrait être 8")
    }

    @Test("Soustraction de deux nombres")
    func testSubtraction() throws {
        let result = try calculator.subtract(10, 4)
        #expect(result == 6, "La soustraction de 10 et 4 devrait être 6")
    }

    @Test("Division par zéro lève une erreur")
    func testDivisionByZero() throws {
        #expect(throws: CalculatorError.divisionByZero) {
            try calculator.divide(10, 0)
        }
    }

    @Test("Test asynchrone avec Swift Concurrency")
    func testAsyncOperation() async throws {
        let data = try await AsyncNetworkService.shared.fetchData()
        let stringData = String(data: data, encoding: .utf8)
        #expect(stringData == "Hello, Async Await!")
    }
}
```

Dans cet exemple, la macro `@Suite` est utilisée pour regrouper les tests, et `@Test` marque les fonctions de test individuelles. L'assertion `#expect` est une macro qui fournit des diagnostics riches en cas d'échec. La configuration peut être gérée via l'initialiseur de la suite de tests ou des méthodes `setUp`/`tearDown` si nécessaire.

#### Assertions dans Swift Testing

Swift Testing introduit une nouvelle approche des assertions, principalement via la macro `#expect`. Cette macro est très flexible et peut être utilisée pour vérifier une grande variété de conditions. Elle est conçue pour fournir des messages d'erreur clairs et concis, souvent avec des informations contextuelles supplémentaires.

```swift
import Testing

struct AssertionExamples {
    @Test func basicAssertions() {
        let value = 42
        #expect(value == 42)
        #expect(value > 0)

        let optional: String? = "Hello"
        #expect(optional != nil)
        #expect(optional == "Hello")

        let array = [1, 2, 3]
        #expect(array.count == 3)
        #expect(array.contains(2))
    }

    @Test func throwingAssertions() throws {
        enum MyError: Error { case testError }

        func mightThrow(shouldThrow: Bool) throws -> Int {
            if shouldThrow { throw MyError.testError }
            return 1
        }

        #expect(throws: MyError.testError) {
            try mightThrow(shouldThrow: true)
        }
        #expect(noThrow: try mightThrow(shouldThrow: false))
    }

    @Test func customMessages() {
        let a = 5
        let b = 10
        #expect(a == b, "Les valeurs de a et b devraient être égales")
    }
}
```

La macro `#expect` peut également être utilisée avec des expressions booléennes complexes et des opérateurs de comparaison, offrant une grande expressivité.

### Comparaison entre XCTest et Swift Testing

Bien que les deux frameworks servent le même objectif de test, ils présentent des différences fondamentales dans leur conception et leur utilisation. Comprendre ces différences est crucial pour choisir le bon outil ou pour migrer des tests existants.

| Caractéristique | XCTest | Swift Testing |
|---|---|---|
| **Philosophie** | Orienté objet, basé sur l'héritage de `XCTestCase`. | Orienté fonctionnel, basé sur des macros et des fonctions globales. |
| **Intégration** | Fortement intégré à Xcode et aux plateformes Apple. | Multiplateforme (Apple, Linux, Windows, WASM), plus indépendant de l'IDE. |
| **Syntaxe** | Méthodes de classe préfixées par `test`, `setUp`, `tearDown`. | Fonctions marquées par `@Test`, suites par `@Suite`. |
| **Assertions** | Fonctions globales `XCTAssert...`. | Macro `#expect` polyvalente et expressive. |
| **Asynchronisme** | `XCTestExpectation` ou `async/await` dans les méthodes de test. | Prise en charge native et transparente de `async/await`. |
| **Performance** | Peut être plus lourd en raison de l'héritage et de l'intégration. | Conçu pour être plus léger et plus rapide. |
| **Découverte des tests** | Basée sur la réflexion et les conventions de nommage. | Basée sur les macros, potentiellement plus rapide et plus fiable. |
| **Extensibilité** | Peut être étendu avec des sous-classes et des protocoles. | Très extensible via des macros et des fonctions personnalisées. |

### Mocking et Stubbing

Pour les tests unitaires, il est souvent nécessaire d'isoler l'unité de code testée de ses dépendances externes (bases de données, services réseau, etc.). C'est là qu'interviennent les concepts de **mocking** et de **stubbing**.

*   **Stubs** : Des objets qui fournissent des réponses prédéfinies aux appels de méthodes. Ils sont utilisés pour contrôler le comportement des dépendances.
*   **Mocks** : Des objets qui, en plus de fournir des réponses, enregistrent les interactions avec eux. Ils sont utilisés pour vérifier que certaines méthodes ont été appelées avec les bons arguments.

En Swift, le mocking et le stubbing peuvent être réalisés de différentes manières, notamment en utilisant des protocoles et des classes concrètes pour les implémentations de test.

```swift
import XCTest

// Protocole définissant l'interface du service de données
protocol DataService {
    func fetchUser(id: String) async throws -> String
}

enum DataServiceError: Error { case userNotFound }

// Implémentation réelle du service de données
class RealDataService: DataService {
    func fetchUser(id: String) async throws -> String {
        // Simule un appel réseau
        try await Task.sleep(nanoseconds: 500_000_000)
        if id == "123" {
            return "Alice"
        } else {
            throw DataServiceError.userNotFound
        }
    }
}

// Implémentation de mock pour les tests
class MockDataService: DataService {
    var expectedUser: String? = nil
    var shouldThrowError: Bool = false
    var fetchUserCallCount = 0

    func fetchUser(id: String) async throws -> String {
        fetchUserCallCount += 1
        if shouldThrowError {
            throw DataServiceError.userNotFound
        }
        guard let user = expectedUser else {
            XCTFail("MockDataService n'a pas été configuré avec un utilisateur attendu")
            throw DataServiceError.userNotFound // Fallback
        }
        return user
    }
}

// ViewModel qui dépend de DataService
class UserViewModel {
    private let dataService: DataService
    var userName: String? = nil

    init(dataService: DataService) {
        self.dataService = dataService
    }

    func loadUser(id: String) async {
        do {
            self.userName = try await dataService.fetchUser(id: id)
        } catch {
            self.userName = "Error: \(error.localizedDescription)"
        }
    }
}

final class UserViewModelTests: XCTestCase {

    func testLoadUserSuccess() async throws {
        let mockService = MockDataService()
        mockService.expectedUser = "Bob"
        let viewModel = UserViewModel(dataService: mockService)

        await viewModel.loadUser(id: "456")

        XCTAssertEqual(viewModel.userName, "Bob")
        XCTAssertEqual(mockService.fetchUserCallCount, 1)
    }

    func testLoadUserFailure() async throws {
        let mockService = MockDataService()
        mockService.shouldThrowError = true
        let viewModel = UserViewModel(dataService: mockService)

        await viewModel.loadUser(id: "789")

        XCTAssertTrue(viewModel.userName?.starts(with: "Error:") == true)
        XCTAssertEqual(mockService.fetchUserCallCount, 1)
    }
}
```

Dans cet exemple, `MockDataService` implémente le protocole `DataService`, permettant de substituer le `RealDataService` lors des tests. Cela permet de tester `UserViewModel` en isolation, sans dépendre d'un service réseau réel.

### Bonnes Pratiques de Test

Pour maximiser l'efficacité des tests et maintenir une base de code saine, il est important de suivre certaines bonnes pratiques :

1.  **Tests Indépendants** : Chaque test doit être indépendant des autres. L'ordre d'exécution des tests ne doit pas affecter leur résultat.
2.  **Tests Rapides** : Les tests unitaires doivent s'exécuter rapidement pour permettre une boucle de feedback rapide. Les tests lents (intégration, UI) doivent être exécutés moins fréquemment.
3.  **Tests Fiables (Non-Flaky)** : Un test doit toujours produire le même résultat pour le même code. Évitez les dépendances à des facteurs externes non contrôlés (heure, réseau, etc.).
4.  **Tests Lisibles et Maintenables** : Le code de test doit être aussi clair et concis que le code de production. Utilisez des noms de méthodes de test descriptifs.
5.  **Couverture de Code** : Visez une couverture de code élevée, mais ne la considérez pas comme la seule métrique de qualité. Une couverture de 100% avec des tests de mauvaise qualité est moins utile qu'une couverture de 80% avec des tests robustes.
6.  **Test-Driven Development (TDD)** : Envisagez d'adopter le TDD, où les tests sont écrits avant le code de production. Cela aide à concevoir des API claires et à garantir que le code est testable.
7.  **Tests Paramétrés** : Pour tester une fonction avec plusieurs ensembles de données d'entrée, utilisez des tests paramétrés (disponibles dans Swift Testing via des collections de tests ou des boucles).

### Conclusion

Les tests sont une partie intégrante du développement Swift moderne. XCTest a longtemps été le standard de facto, offrant une intégration profonde avec Xcode et les plateformes Apple. Avec l'avènement de Swift Testing, la communauté Swift dispose désormais d'une alternative multiplateforme, plus légère et plus idiomatique, qui s'aligne mieux avec les paradigmes de Swift 6 et au-delà. Que ce soit avec XCTest ou Swift Testing, l'adoption de pratiques de test rigoureuses est essentielle pour construire des applications Swift de haute qualité, fiables et maintenables.

### References

[1] [Apple Developer Documentation - XCTest](https://developer.apple.com/documentation/xctest)
[2] [Swift.org - Introducing Swift Testing](https://www.swift.org/blog/introducing-swift-testing/)
"""
