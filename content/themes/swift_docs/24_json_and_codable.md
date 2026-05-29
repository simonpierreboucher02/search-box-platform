# Swift
## 24. JSON and Codable

L'intégration de la sérialisation et de la désérialisation des données est une composante fondamentale du développement logiciel moderne, en particulier lors de la communication avec des API web ou de la persistance locale. Dans l'écosystème Swift, cette problématique est élégamment résolue par le protocole `Codable`, introduit dans Swift 4. Ce mécanisme offre une approche déclarative, sûre et performante pour convertir des types de données Swift en formats externes tels que JSON (JavaScript Object Notation) ou Property Lists, et inversement. Contrairement aux approches basées sur la réflexion dynamique utilisées dans d'autres langages, `Codable` s'appuie sur la génération de code à la compilation, garantissant ainsi une sécurité de type stricte et des performances optimales.

### Le Protocole Codable : Fondements et Architecture

Le terme `Codable` n'est en réalité qu'un alias de type (typealias) regroupant deux protocoles distincts : `Encodable` et `Decodable`. Cette ségrégation des interfaces respecte le principe de ségrégation des interfaces (Interface Segregation Principle) des principes SOLID, permettant aux développeurs de spécifier précisément si un type doit uniquement être sérialisé, désérialisé, ou les deux.

Lorsqu'une structure, une énumération ou une classe adopte le protocole `Codable`, le compilateur Swift génère automatiquement le code nécessaire pour satisfaire les exigences du protocole, à condition que toutes les propriétés stockées du type soient elles-mêmes conformes à `Codable`. Les types fondamentaux de la bibliothèque standard de Swift, tels que `String`, `Int`, `Double`, `Bool`, ainsi que les collections comme `Array` et `Dictionary`, sont intrinsèquement conformes à `Codable`.

| Protocole | Rôle Principal | Méthode Requise (Générée automatiquement si possible) |
|-----------|----------------|-------------------------------------------------------|
| `Encodable` | Convertir un type Swift en une représentation externe. | `func encode(to encoder: Encoder) throws` |
| `Decodable` | Instancier un type Swift à partir d'une représentation externe. | `init(from decoder: Decoder) throws` |
| `Codable` | Alias combinant `Encodable` et `Decodable`. | Les deux méthodes ci-dessus. |

### Sérialisation et Désérialisation Basiques

La conversion entre les instances Swift et le format JSON est orchestrée par les classes `JSONEncoder` et `JSONDecoder` du framework Foundation. Ces objets agissent comme des ponts entre le modèle objet fortement typé de Swift et la structure textuelle du JSON.

L'exemple suivant illustre la simplicité de la désérialisation d'un objet JSON en une structure Swift. L'utilisation de `JSONDecoder` nécessite la gestion des erreurs via le mécanisme `do-catch`, car le processus de décodage peut échouer si la structure du JSON ne correspond pas au modèle Swift attendu.

```swift
import Foundation

struct Utilisateur: Codable {
    let identifiant: UUID
    let nom: String
    let age: Int
    let estActif: Bool
}

let jsonString = """
{
    "identifiant": "123e4567-e89b-12d3-a456-426614174000",
    "nom": "Jean Dupont",
    "age": 34,
    "estActif": true
}
"""

guard let jsonData = jsonString.data(using: .utf8) else {
    fatalError("Échec de la conversion de la chaîne en Data.")
}

do {
    let decodeur = JSONDecoder()
    let utilisateur = try decodeur.decode(Utilisateur.self, from: jsonData)
    print("Utilisateur décodé : \(utilisateur.nom), Âge : \(utilisateur.age)")
} catch {
    print("Erreur lors du décodage : \(error.localizedDescription)")
}
```

### Personnalisation des Clés avec CodingKeys

Dans de nombreux scénarios du monde réel, les conventions de nommage des API (souvent en *snake_case*) diffèrent des conventions idiomatiques de Swift (*camelCase*). Pour réconcilier ces différences sans compromettre la clarté du code Swift, le protocole `Codable` utilise une énumération imbriquée nommée `CodingKeys` qui se conforme au protocole `CodingKey`.

Bien que `JSONDecoder` propose la stratégie `keyDecodingStrategy = .convertFromSnakeCase`, l'utilisation explicite de `CodingKeys` offre un contrôle granulaire et est indispensable lorsque les noms de clés diffèrent de manière imprévisible.

```swift
import Foundation

struct Produit: Codable {
    let idProduit: Int
    let nomComplet: String
    let prixUnitaire: Double
    
    enum CodingKeys: String, CodingKey {
        case idProduit = "product_id"
        case nomComplet = "full_name"
        case prixUnitaire = "price"
    }
}
```

### Stratégies de Décodage Avancées

Les API modernes renvoient fréquemment des données dans des formats variés, notamment pour les dates et les données binaires. `JSONDecoder` et `JSONEncoder` exposent des propriétés de stratégie pour gérer ces variations de manière élégante, évitant ainsi l'écriture de code de décodage personnalisé fastidieux.

#### Gestion des Dates

Le format ISO 8601 est le standard de facto pour la représentation des dates en JSON. Swift facilite grandement son traitement via la propriété `dateDecodingStrategy`.

```swift
import Foundation

struct Evenement: Codable {
    let titre: String
    let dateCreation: Date
}

let jsonEvenement = """
{
    "titre": "Conférence Swift",
    "dateCreation": "2026-05-29T10:00:00Z"
}
""".data(using: .utf8)!

let decodeur = JSONDecoder()
decodeur.dateDecodingStrategy = .iso8601

do {
    let evenement = try decodeur.decode(Evenement.self, from: jsonEvenement)
    print("Événement créé le : \(evenement.dateCreation)")
} catch {
    print("Erreur de décodage de la date : \(error)")
}
```

### Implémentation Personnalisée de Codable

Lorsque la structure du JSON diffère radicalement du modèle Swift, ou lorsqu'une logique de validation complexe est requise lors de l'instanciation, il devient nécessaire d'implémenter manuellement les méthodes `init(from:)` et `encode(to:)`. Cette approche permet de gérer des scénarios complexes tels que les types dynamiques, les valeurs par défaut pour les clés manquantes, ou l'aplatissement de structures JSON imbriquées.

L'exemple suivant démontre comment extraire des données d'une structure JSON imbriquée pour initialiser un modèle Swift plat, tout en fournissant une valeur par défaut robuste en cas d'absence d'une clé optionnelle.

```swift
import Foundation

struct ProfilUtilisateur: Codable {
    let nomUtilisateur: String
    let ville: String
    let score: Int
    
    enum CodingKeys: String, CodingKey {
        case nomUtilisateur = "username"
        case metadata
    }
    
    enum MetadataKeys: String, CodingKey {
        case ville = "city"
        case score
    }
    
    init(from decoder: Decoder) throws {
        let conteneurPrincipal = try decoder.container(keyedBy: CodingKeys.self)
        self.nomUtilisateur = try conteneurPrincipal.decode(String.self, forKey: .nomUtilisateur)
        
        let conteneurMetadata = try conteneurPrincipal.nestedContainer(keyedBy: MetadataKeys.self, forKey: .metadata)
        self.ville = try conteneurMetadata.decode(String.self, forKey: .ville)
        // Gestion d'une clé potentiellement manquante avec une valeur par défaut
        self.score = try conteneurMetadata.decodeIfPresent(Int.self, forKey: .score) ?? 0
    }
    
    func encode(to encoder: Encoder) throws {
        var conteneurPrincipal = encoder.container(keyedBy: CodingKeys.self)
        try conteneurPrincipal.encode(nomUtilisateur, forKey: .nomUtilisateur)
        
        var conteneurMetadata = conteneurPrincipal.nestedContainer(keyedBy: MetadataKeys.self, forKey: .metadata)
        try conteneurMetadata.encode(ville, forKey: .ville)
        try conteneurMetadata.encode(score, forKey: .score)
    }
}
```

### Intégration avec URLSession et Concurrence Structurée

Dans le contexte du développement d'applications modernes, le décodage JSON est indissociable des requêtes réseau. Avec l'avènement de la concurrence structurée dans Swift 5.5 et son raffinement dans Swift 6, l'intégration de `Codable` avec `URLSession` via `async/await` offre un paradigme de programmation asynchrone linéaire, lisible et exempt de conditions de course (data races).

L'utilisation de `URLSession.shared.data(from:)` combinée à `JSONDecoder` permet de construire des clients d'API robustes. La gestion des erreurs est centralisée grâce au mécanisme `throws`, éliminant le besoin de closures de complétion complexes et de types `Result` imbriqués.

```swift
import Foundation

/// Un client réseau moderne utilisant la concurrence structurée de Swift 6.
actor APIClient {
    private let decodeur: JSONDecoder
    
    init() {
        self.decodeur = JSONDecoder()
        self.decodeur.keyDecodingStrategy = .convertFromSnakeCase
    }
    
    /// Récupère et décode un utilisateur depuis une API distante.
    /// - Parameter url: L'URL de l'endpoint de l'API.
    /// - Returns: Une instance d'Utilisateur décodée.
    /// - Throws: Une erreur réseau ou de décodage.
    func fetchUtilisateur(depuis url: URL) async throws -> Utilisateur {
        let (data, response) = try await URLSession.shared.data(from: url)
        
        guard let httpResponse = response as? HTTPURLResponse,
              (200...299).contains(httpResponse.statusCode) else {
            throw URLError(.badServerResponse)
        }
        
        return try decodeur.decode(Utilisateur.self, from: data)
    }
}
```

### Gestion des Types Dynamiques et Polymorphisme

Un défi récurrent lors de la consommation d'API RESTful est la gestion de tableaux hétérogènes ou de champs dont le type peut varier (polymorphisme). Swift, étant un langage fortement typé, requiert des stratégies spécifiques pour modéliser ces structures. L'utilisation d'énumérations avec des valeurs associées (associated values) combinée à un décodage personnalisé est l'approche idiomatique pour résoudre ce problème.

```swift
import Foundation

enum ElementDynamique: Codable {
    case entier(Int)
    case chaine(String)
    
    init(from decoder: Decoder) throws {
        let conteneur = try decoder.singleValueContainer()
        
        if let valeurEntiere = try? conteneur.decode(Int.self) {
            self = .entier(valeurEntiere)
            return
        }
        
        if let valeurChaine = try? conteneur.decode(String.self) {
            self = .chaine(valeurChaine)
            return
        }
        
        throw DecodingError.typeMismatch(
            ElementDynamique.self,
            DecodingError.Context(codingPath: decoder.codingPath, debugDescription: "Type non supporté")
        )
    }
    
    func encode(to encoder: Encoder) throws {
        var conteneur = encoder.singleValueContainer()
        switch self {
        case .entier(let valeur):
            try conteneur.encode(valeur)
        case .chaine(let valeur):
            try conteneur.encode(valeur)
        }
    }
}
```

### Conclusion

Le protocole `Codable` représente une avancée majeure dans la gestion de la sérialisation en Swift. En tirant parti de la génération de code par le compilateur, il offre une solution à la fois performante et sûre, éliminant les erreurs courantes associées au parsing manuel de dictionnaires. Sa flexibilité, illustrée par les stratégies de décodage, la personnalisation des clés et la possibilité d'implémentations manuelles, en fait un outil indispensable pour la construction d'architectures logicielles robustes, particulièrement lorsqu'il est couplé aux fonctionnalités de concurrence modernes de Swift 6.

### References

- [1] Apple Developer Documentation. "Encoding and Decoding Custom Types". [https://developer.apple.com/documentation/foundation/archives_and_serialization/encoding_and_decoding_custom_types](https://developer.apple.com/documentation/foundation/archives_and_serialization/encoding_and_decoding_custom_types)
- [2] Swift.org. "Codable". [https://swift.org/blog/codable/](https://swift.org/blog/codable/)
- [3] Apple Developer Documentation. "JSONDecoder". [https://developer.apple.com/documentation/foundation/jsondecoder](https://developer.apple.com/documentation/foundation/jsondecoder)
- [4] Swift Evolution Proposal SE-0166. "Swift Archival & Serialization". [https://github.com/swiftlang/swift-evolution/blob/main/proposals/0166-swift-archival-serialization.md](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0166-swift-archival-serialization.md)
