# Swift
## 23. Networking

Le développement d'applications modernes repose intrinsèquement sur la capacité à interagir avec des services distants via le réseau. Swift, avec son écosystème robuste et ses bibliothèques fondamentales, offre des outils puissants et sécurisés pour gérer les opérations réseau. Ce document explore les concepts clés, les meilleures pratiques et les API modernes pour la mise en réseau en Swift, en se concentrant sur `URLSession`, le protocole `Codable`, et l'intégration avec le modèle de concurrence structurée de Swift 6.

### Fondamentaux de la Mise en Réseau en Swift

La couche réseau de Swift est principalement gérée par le framework Foundation, qui fournit l'API `URLSession`. Introduite dans iOS 7 et macOS 10.9, `URLSession` est le successeur de `NSURLConnection` et offre une architecture flexible et performante pour télécharger du contenu via HTTP et d'autres protocoles. Elle prend en charge les requêtes asynchrones, la gestion des sessions, l'authentification, les téléchargements en arrière-plan et la gestion des caches.

#### `URL` et `URLRequest`

Au cœur de toute opération réseau se trouvent les types `URL` et `URLRequest`. `URL` représente une adresse de ressource uniforme, tandis que `URLRequest` encapsule tous les détails d'une requête HTTP, y compris l'URL, la méthode HTTP (GET, POST, PUT, DELETE, etc.), les en-têtes HTTP et le corps de la requête.

```swift
import Foundation

// Création d'une URL
guard let url = URL(string: "https://api.example.com/data") else {
    fatalError("URL invalide")
}

// Création d'une URLRequest pour une requête GET simple
var request = URLRequest(url: url)
request.httpMethod = "GET"
request.setValue("application/json", forHTTPHeaderField: "Accept")

print("URL de la requête: \(request.url?.absoluteString ?? "N/A")")
print("Méthode HTTP: \(request.httpMethod ?? "N/A")")
print("En-tête Accept: \(request.value(forHTTPHeaderField: "Accept") ?? "N/A")")
```

### `URLSession` : Le Cœur des Opérations Réseau

`URLSession` est l'API principale pour interagir avec les URL. Elle permet de créer des tâches pour récupérer des données, télécharger des fichiers et envoyer des données. Il existe trois types de sessions principales :

*   **`URLSession.shared`** : Une session singleton partagée, idéale pour les requêtes simples et rapides sans configuration personnalisée.
*   **`URLSession(configuration: .default)`** : Une session configurable qui utilise un disque persistant pour le cache et les cookies. Convient à la plupart des cas d'utilisation.
*   **`URLSession(configuration: .ephemeral)`** : Une session similaire à la session par défaut, mais qui ne stocke aucune donnée sur le disque (cache, cookies, informations d'identification) et est effacée à la fin de la session. Utile pour les sessions privées.
*   **`URLSession(configuration: .background)`** : Une session conçue pour les transferts en arrière-plan, permettant aux téléchargements et aux envois de se poursuivre même lorsque l'application est suspendue ou terminée.

#### Effectuer des Requêtes avec `async/await`

Avec Swift 6, les opérations réseau sont grandement simplifiées grâce à `async/await`, offrant une syntaxe plus propre et plus lisible pour gérer l'asynchronisme. La méthode `data(from:delegate:)` de `URLSession` est particulièrement utile pour récupérer des données.

```swift
import Foundation

struct Post: Codable, Identifiable {
    let userId: Int
    let id: Int
    let title: String
    let body: String
}

enum NetworkError: Error {
    case invalidURL
    case invalidResponse
    case decodingError(Error)
    case unknownError
}

class NetworkManager {
    static let shared = NetworkManager()

    private init() {}

    func fetchPosts() async throws -> [Post] {
        guard let url = URL(string: "https://jsonplaceholder.typicode.com/posts") else {
            throw NetworkError.invalidURL
        }

        do {
            let (data, response) = try await URLSession.shared.data(from: url)

            guard let httpResponse = response as? HTTPURLResponse, httpResponse.statusCode == 200 else {
                throw NetworkError.invalidResponse
            }

            let decoder = JSONDecoder()
            decoder.keyDecodingStrategy = .convertFromSnakeCase // Utile si les clés JSON sont en snake_case
            return try decoder.decode([Post].self, from: data)
        } catch {
            if let decodingError = error as? DecodingError {
                throw NetworkError.decodingError(decodingError)
            } else {
                throw NetworkError.unknownError
            }
        }
    }

    func createPost(title: String, body: String, userId: Int) async throws -> Post {
        guard let url = URL(string: "https://jsonplaceholder.typicode.com/posts") else {
            throw NetworkError.invalidURL
        }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")

        let newPost = Post(userId: userId, id: 0, title: title, body: body)
        let encoder = JSONEncoder()
        request.httpBody = try encoder.encode(newPost)

        do {
            let (data, response) = try await URLSession.shared.data(for: request)

            guard let httpResponse = response as? HTTPURLResponse, httpResponse.statusCode == 201 else {
                throw NetworkError.invalidResponse
            }

            let decoder = JSONDecoder()
            decoder.keyDecodingStrategy = .convertFromSnakeCase
            return try decoder.decode(Post.self, from: data)
        } catch {
            if let decodingError = error as? DecodingError {
                throw NetworkError.decodingError(decodingError)
            } else {
                throw NetworkError.unknownError
            }
        }
    }
}

// Exemple d'utilisation
Task {
    do {
        let posts = try await NetworkManager.shared.fetchPosts()
        print("\nPosts récupérés: \(posts.count)")
        if let firstPost = posts.first {
            print("Premier post: \(firstPost.title)")
        }

        let newPost = try await NetworkManager.shared.createPost(title: "Mon Nouveau Titre", body: "Contenu de mon nouveau post.", userId: 1)
        print("\nNouveau post créé: \(newPost.title) (ID: \(newPost.id))")

    } catch {
        print("Erreur réseau: \(error)")
    }
}
```

Ce code illustre comment utiliser `async/await` pour récupérer et créer des ressources. La gestion des erreurs est intégrée via `do-catch` et des types d'erreurs personnalisés, assurant une robustesse accrue. Les `URLSession` méthodes asynchrones sont conçues pour être utilisées avec le modèle de concurrence structurée de Swift, ce qui simplifie la gestion des tâches concurrentes et la propagation des erreurs [1].

### `Codable` : Sérialisation et Désérialisation des Données

Le protocole `Codable`, qui est un alias pour `Encodable` et `Decodable`, est une fonctionnalité puissante de Swift pour la sérialisation et la désérialisation des données vers et depuis des formats externes comme JSON ou Property List. Il élimine le besoin d'écrire manuellement le code de parsing, réduisant ainsi les erreurs et le code passe-partout.

#### `Encodable` et `Decodable`

*   **`Encodable`** : Permet à un type de se convertir en une représentation de données externe (par exemple, JSON).
*   **`Decodable`** : Permet à un type d'être créé à partir d'une représentation de données externe.

Lorsque vous conformez vos types (structs, classes, enums) à `Codable`, le compilateur génère automatiquement le code nécessaire pour la sérialisation et la désérialisation, à condition que toutes les propriétés stockées soient également `Codable`.

```swift
import Foundation

struct Product: Codable {
    let id: String
    let name: String
    let price: Double
    let description: String?
    let tags: [String]

    // Si les clés JSON ne correspondent pas aux noms de propriétés, ou si vous voulez inclure/exclure des propriétés
    enum CodingKeys: String, CodingKey {
        case id
        case name = "product_name"
        case price
        case description
        case tags
    }

    // Initialiseur personnalisé si nécessaire, par exemple pour gérer des valeurs par défaut
    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        self.id = try container.decode(String.self, forKey: .id)
        self.name = try container.decode(String.self, forKey: .name)
        self.price = try container.decode(Double.self, forKey: .price)
        self.description = try container.decodeIfPresent(String.self, forKey: .description)
        self.tags = try container.decode([String].self, forKey: .tags)
    }

    // Encodeur personnalisé si nécessaire
    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(name, forKey: .name)
        try container.encode(price, forKey: .price)
        try container.encodeIfPresent(description, forKey: .description)
        try container.encode(tags, forKey: .tags)
    }
}

// Exemple de données JSON
let jsonString = """
{
    "id": "PROD001",
    "product_name": "Smartphone X",
    "price": 999.99,
    "description": "Un smartphone de dernière génération avec des fonctionnalités avancées.",
    "tags": ["électronique", "mobile", "high-tech"]
}
"""

// Désérialisation (Decodable)
func decodeProduct(jsonString: String) throws -> Product {
    guard let jsonData = jsonString.data(using: .utf8) else {
        throw NetworkError.unknownError // Ou une erreur plus spécifique
    }
    let decoder = JSONDecoder()
    return try decoder.decode(Product.self, from: jsonData)
}

// Sérialisation (Encodable)
func encodeProduct(product: Product) throws -> Data {
    let encoder = JSONEncoder()
    encoder.outputFormatting = .prettyPrinted // Pour une sortie JSON lisible
    return try encoder.encode(product)
}

Task {
    do {
        let product = try decodeProduct(jsonString: jsonString)
        print("\nProduit décodé: \(product.name) (Prix: \(product.price))\n")

        let newProduct = Product(id: "PROD002", name: "Smartwatch Y", price: 249.99, description: nil, tags: ["wearable", "montre"])
        let encodedData = try encodeProduct(product: newProduct)
        if let encodedString = String(data: encodedData, encoding: .utf8) {
            print("Produit encodé:\n\(encodedString)")
        }
    } catch {
        print("Erreur de Codable: \(error)")
    }
}
```

#### Gestion des Clés Manquantes ou Types Dynamiques

Pour des scénarios plus complexes, comme la gestion de clés JSON qui peuvent être manquantes (`decodeIfPresent`) ou de types dynamiques, `Codable` permet une personnalisation via l'énumération `CodingKeys` et des initialiseurs/encodeurs personnalisés. Cela offre une grande flexibilité pour s'adapter à diverses structures de données JSON.

### Gestion des Erreurs Réseau

Une gestion robuste des erreurs est cruciale pour les applications réseau. Swift encourage l'utilisation du mécanisme `throws`/`catch` pour les erreurs récupérables. Les erreurs réseau peuvent inclure des problèmes de connectivité, des réponses serveur invalides, des erreurs de décodage, etc.

```swift
import Foundation

enum APIError: Error, LocalizedError {
    case invalidServerResponse
    case invalidData
    case networkUnavailable(Error)
    case decodingFailed(Error)
    case custom(String)

    var errorDescription: String? {
        switch self {
        case .invalidServerResponse: return "Réponse du serveur invalide."
        case .invalidData: return "Données reçues invalides."
        case .networkUnavailable(let error): return "Réseau indisponible: \(error.localizedDescription)"
        case .decodingFailed(let error): return "Échec du décodage des données: \(error.localizedDescription)"
        case .custom(let message): return message
        }
    }
}

class AdvancedNetworkService {
    func fetchData(from urlString: String) async throws -> Data {
        guard let url = URL(string: urlString) else {
            throw APIError.custom("URL mal formée: \(urlString)")
        }

        do {
            let (data, response) = try await URLSession.shared.data(from: url)

            guard let httpResponse = response as? HTTPURLResponse else {
                throw APIError.invalidServerResponse
            }

            guard (200...299).contains(httpResponse.statusCode) else {
                throw APIError.custom("Code de statut HTTP inattendu: \(httpResponse.statusCode)")
            }

            return data
        } catch let urlError as URLError {
            throw APIError.networkUnavailable(urlError)
        } catch {
            throw APIError.custom("Une erreur inattendue est survenue: \(error.localizedDescription)")
        }
    }

    func fetchAndDecode<T: Decodable>(from urlString: String, as type: T.Type) async throws -> T {
        let data = try await fetchData(from: urlString)
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase
        do {
            return try decoder.decode(type, from: data)
        } catch {
            throw APIError.decodingFailed(error)
        }
    }
}

// Exemple d'utilisation avec gestion d'erreurs
Task {
    let service = AdvancedNetworkService()
    do {
        let posts = try await service.fetchAndDecode(from: "https://jsonplaceholder.typicode.com/posts", as: [Post].self)
        print("\nNombre de posts récupérés: \(posts.count)")
    } catch let apiError as APIError {
        print("Erreur API: \(apiError.localizedDescription)")
    } catch {
        print("Erreur générique: \(error.localizedDescription)")
    }
}
```

### Sécurité Réseau

La sécurité est primordiale lors des communications réseau. Swift et Foundation intègrent des mécanismes pour garantir la confidentialité et l'intégrité des données.

#### App Transport Security (ATS)

ATS est une fonctionnalité de sécurité introduite dans iOS 9 et macOS 10.11 qui impose des exigences de sécurité pour toutes les connexions HTTP. Par défaut, ATS exige que les connexions utilisent HTTPS avec TLS 1.2 ou supérieur, des certificats valides et des chiffrements forts. Bien qu'il soit possible de désactiver ATS pour des domaines spécifiques ou globalement (ce qui est fortement déconseillé pour les applications de production), il est préférable de configurer les serveurs pour qu'ils respectent les exigences d'ATS [2].

#### SSL Pinning (Certificate Pinning)

Le SSL Pinning est une technique de sécurité avancée où l'application 
Le réseau en Swift est un domaine riche et en constante évolution. Grâce à `URLSession`, `Codable` et les puissantes fonctionnalités de concurrence de Swift 6 (`async/await`), les développeurs peuvent construire des applications réseau robustes, performantes et sécurisées. Une compréhension approfondie de ces outils et des meilleures pratiques est essentielle pour créer des expériences utilisateur fluides et fiables.

### References

[1] [Fetching URL Content with async-await](https://developer.apple.com/documentation/foundation/urlsession/fetching_url_content_with_async-await)
[2] [Preventing Insecure Network Connections](https://developer.apple.com/documentation/security/preventing_insecure_network_connections)
[3] [URLSessionConfiguration](https://developer.apple.com/documentation/foundation/urlsessionconfiguration)
[4] [URLSessionDelegate](https://developer.apple.com/documentation/foundation/urlsessiondelegate)
[5] [Handling Authentication Challenges](https://developer.apple.com/documentation/foundation/url_loading_system/handling_authentication_challenges)
[6] [WebSocket in Swift](https://developer.apple.com/documentation/foundation/urlsessionwebsockettask)
[7] [Swift Concurrency](https://docs.swift.org/swift-book/LanguageGuide/Concurrency.html)
[8] [Swift Evolution Proposals](https://github.com/apple/swift-evolution/blob/main/proposals)

(MitM) même si une autorité de certification compromise émet un certificat valide. Bien que `URLSession` ne fournisse pas de support direct pour le SSL Pinning, il peut être implémenté via les délégués de `URLSession` (`URLSessionDelegate` et `URLSessionTaskDelegate`) en interceptant les défis d'authentification [5].

### Configurations Avancées de `URLSession`

`URLSessionConfiguration` permet une personnalisation poussée du comportement de la session. Cela inclut la gestion du cache, des cookies, des délais d'attente, des politiques de connexion et des en-têtes HTTP par défaut [3].

```swift
import Foundation

class CustomSessionManager: NSObject, URLSessionDelegate, URLSessionTaskDelegate {
    lazy var session: URLSession = {
        let configuration = URLSessionConfiguration.default
        configuration.httpAdditionalHeaders = ["User-Agent": "SwiftNetworkingApp/1.0"]
        configuration.timeoutIntervalForRequest = 30.0
        configuration.urlCache = URLCache(memoryCapacity: 4 * 1024 * 1024, diskCapacity: 20 * 1024 * 1024, directory: "myCache")
        return URLSession(configuration: configuration, delegate: self, delegateQueue: nil)
    }()

    func urlSession(_ session: URLSession, didReceive challenge: URLAuthenticationChallenge, completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
        // Exemple simplifié de gestion de défi d'authentification
        // En production, une logique de validation de certificat plus robuste serait nécessaire pour le SSL Pinning.
        if challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust {
            if let serverTrust = challenge.protectionSpace.serverTrust {
                // Effectuer la validation du certificat ici
                // Par exemple, vérifier que le certificat correspond à un certificat épinglé connu
                print("Défi d'authentification du serveur reçu.")
                completionHandler(.performDefaultHandling, nil)
            } else {
                completionHandler(.cancelAuthenticationChallenge, nil)
            }
        } else {
            completionHandler(.performDefaultHandling, nil)
        }
    }

    // Autres méthodes de délégué si nécessaire
}

// Utilisation de la session personnalisée
Task {
    let manager = CustomSessionManager()
    guard let url = URL(string: "https://api.example.com/secure_data") else {
        fatalError("URL invalide")
    }
    do {
        let (data, response) = try await manager.session.data(from: url)
        if let httpResponse = response as? HTTPURLResponse {
            print("Statut HTTP pour session personnalisée: \(httpResponse.statusCode)")
        }
        // Traiter les données...
    } catch {
        print("Erreur avec session personnalisée: \(error)")
    }
}
```

Ce code montre comment configurer une `URLSession` avec des en-têtes personnalisés, un cache et un délégué pour gérer les défis d'authentification, ce qui est crucial pour des fonctionnalités comme le SSL Pinning.

### WebSockets pour la Communication en Temps Réel

Pour les applications nécessitant une communication bidirectionnelle en temps réel, `URLSession` prend en charge les WebSockets via `URLSessionWebSocketTask`. Cela permet une connexion persistante entre le client et le serveur, facilitant l'échange de messages instantanés [6].

```swift
import Foundation

enum WebSocketError: Error {
    case couldNotConnect
    case invalidMessage
}

class WebSocketManager: NSObject, URLSessionWebSocketDelegate {
    var webSocketTask: URLSessionWebSocketTask?
    let session: URLSession

    override init() {
        session = URLSession(configuration: .default, delegate: nil, delegateQueue: OperationQueue())
        super.init()
    }

    func connect(url: URL) {
        webSocketTask = session.webSocketTask(with: url)
        webSocketTask?.delegate = self
        webSocketTask?.resume()
        receiveMessage()
    }

    func disconnect() {
        webSocketTask?.cancel(with: .goingAway, reason: nil)
    }

    func sendMessage(message: String) async throws {
        guard let webSocketTask = webSocketTask else {
            throw WebSocketError.couldNotConnect
        }
        let message = URLSessionWebSocketTask.Message.string(message)
        try await webSocketTask.send(message)
    }

    private func receiveMessage() {
        webSocketTask?.receive { [weak self] result in
            switch result {
            case .failure(let error):
                print("Erreur de réception WebSocket: \(error)")
            case .success(let message):
                switch message {
                case .string(let text):
                    print("Message reçu: \(text)")
                case .data(let data):
                    print("Données binaires reçues: \(data)")
                @unknown default:
                    fatalError("Type de message WebSocket inconnu")
                }
                self?.receiveMessage() // Continuer à écouter les messages
            }
        }
    }

    // MARK: - URLSessionWebSocketDelegate
    func urlSession(_ session: URLSession, webSocketTask: URLSessionWebSocketTask, didOpenWithProtocol protocol: String?) {
        print("WebSocket connecté avec le protocole: \(protocol ?? "aucun")")
    }

    func urlSession(_ session: URLSession, webSocketTask: URLSessionWebSocketTask, didCloseWith closeCode: URLSessionWebSocketTask.CloseCode, reason: Data?) {
        print("WebSocket déconnecté avec le code: \(closeCode.rawValue), raison: \(reason.map { String(decoding: $0, as: UTF8.self) } ?? "")")
    }
}

// Exemple d'utilisation de WebSocket
Task {
    let wsManager = WebSocketManager()
    guard let wsURL = URL(string: "wss://echo.websocket.events") else {
        fatalError("URL WebSocket invalide")
    }
    wsManager.connect(url: wsURL)

    // Attendre un peu pour la connexion
    try await Task.sleep(nanoseconds: 1_000_000_000)

    do {
        try await wsManager.sendMessage(message: "Bonjour, WebSocket!")
        try await Task.sleep(nanoseconds: 2_000_000_000)
        wsManager.disconnect()
    } catch {
        print("Erreur lors de l'envoi du message WebSocket: \(error)")
    }
}
```

### Tests des Opérations Réseau

Tester le code réseau est essentiel. Cela implique souvent l'utilisation de mocks ou de stubs pour simuler les réponses du serveur, permettant de tester la logique de l'application sans dépendre d'une connexion réseau réelle. Des frameworks comme `URLProtocol` peuvent être utilisés pour intercepter et gérer les requêtes HTTP au niveau du système, facilitant les tests unitaires et d'intégration.

#### Utilisation de Bibliothèques Tierces

Bien que Swift et Foundation offrent des capacités réseau complètes, de nombreuses bibliothèques tierces existent pour simplifier davantage le développement réseau, telles que Alamofire, Moya, ou Vapor (pour le développement côté serveur). Ces bibliothèques peuvent fournir des abstractions de plus haut niveau, une gestion des requêtes plus facile et des fonctionnalités supplémentaires.

### Conclusion

Le réseau en Swift est un domaine riche et en constante évolution. Grâce à `URLSession`, `Codable` et les puissantes fonctionnalités de concurrence de Swift 6 (`async/await`, `Actors` [7]), les développeurs peuvent construire des applications réseau robustes, performantes et sécurisées. Une compréhension approfondie de ces outils et des meilleures pratiques est essentielle pour créer des expériences utilisateur fluides et fiables. L'évolution continue de Swift, notamment à travers les propositions Swift Evolution [8], garantit que le langage reste à la pointe des exigences modernes en matière de développement réseau.

### References

[1] [Fetching URL Content with async-await](https://developer.apple.com/documentation/foundation/urlsession/fetching_url_content_with_async-await)
[2] [Preventing Insecure Network Connections](https://developer.apple.com/documentation/security/preventing_insecure_network_connections)
[3] [URLSessionConfiguration](https://developer.apple.com/documentation/foundation/urlsessionconfiguration)
[4] [URLSessionDelegate](https://developer.apple.com/documentation/foundation/urlsessiondelegate)
[5] [Handling Authentication Challenges](https://developer.apple.com/documentation/foundation/url_loading_system/handling_authentication_challenges)
[6] [WebSocket in Swift](https://developer.apple.com/documentation/foundation/urlsessionwebsockettask)
[7] [Swift Concurrency](https://docs.swift.org/swift-book/LanguageGuide/Concurrency.html)
[8] [Swift Evolution Proposals](https://github.com/apple/swift-evolution/blob/main/proposals)
 (MitM) même si une autorité de certification compromise émet un certificat valide. Bien que `URLSession` ne fournisse pas de support direct pour le SSL Pinning, il peut être implémenté via les délégués de `URLSession` (`URLSessionDelegate` et `URLSessionTaskDelegate`) en interceptant les défis d'authentification [5].

### Configurations Avancées de `URLSession`

`URLSessionConfiguration` permet une personnalisation poussée du comportement de la session. Cela inclut la gestion du cache, des cookies, des délais d'attente, des politiques de connexion et des en-têtes HTTP par défaut [3].

```swift
import Foundation

class CustomSessionManager: NSObject, URLSessionDelegate, URLSessionTaskDelegate {
    lazy var session: URLSession = {
        let configuration = URLSessionConfiguration.default
        configuration.httpAdditionalHeaders = ["User-Agent": "SwiftNetworkingApp/1.0"]
        configuration.timeoutIntervalForRequest = 30.0
        configuration.urlCache = URLCache(memoryCapacity: 4 * 1024 * 1024, diskCapacity: 20 * 1024 * 1024, directory: "myCache")
        return URLSession(configuration: configuration, delegate: self, delegateQueue: nil)
    }()

    func urlSession(_ session: URLSession, didReceive challenge: URLAuthenticationChallenge, completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
        // Exemple simplifié de gestion de défi d'authentification
        // En production, une logique de validation de certificat plus robuste serait nécessaire pour le SSL Pinning.
        if challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust {
            if let serverTrust = challenge.protectionSpace.serverTrust {
                // Effectuer la validation du certificat ici
                // Par exemple, vérifier que le certificat correspond à un certificat épinglé connu
                print("Défi d'authentification du serveur reçu.")
                completionHandler(.performDefaultHandling, nil)
            } else {
                completionHandler(.cancelAuthenticationChallenge, nil)
            }
        } else {
            completionHandler(.performDefaultHandling, nil)
        }
    }

    // Autres méthodes de délégué si nécessaire
}

// Utilisation de la session personnalisée
Task {
    let manager = CustomSessionManager()
    guard let url = URL(string: "https://api.example.com/secure_data") else {
        fatalError("URL invalide")
    }
    do {
        let (data, response) = try await manager.session.data(from: url)
        if let httpResponse = response as? HTTPURLResponse {
            print("Statut HTTP pour session personnalisée: \(httpResponse.statusCode)")
        }
        // Traiter les données...
    } catch {
        print("Erreur avec session personnalisée: \(error)")
    }
}
```

Ce code montre comment configurer une `URLSession` avec des en-têtes personnalisés, un cache et un délégué pour gérer les défis d'authentification, ce qui est crucial pour des fonctionnalités comme le SSL Pinning.

### WebSockets pour la Communication en Temps Réel

Pour les applications nécessitant une communication bidirectionnelle en temps réel, `URLSession` prend en charge les WebSockets via `URLSessionWebSocketTask`. Cela permet une connexion persistante entre le client et le serveur, facilitant l'échange de messages instantanés [6].

```swift
import Foundation

enum WebSocketError: Error {
    case couldNotConnect
    case invalidMessage
}

class WebSocketManager: NSObject, URLSessionWebSocketDelegate {
    var webSocketTask: URLSessionWebSocketTask?
    let session: URLSession

    override init() {
        session = URLSession(configuration: .default, delegate: nil, delegateQueue: OperationQueue())
        super.init()
    }

    func connect(url: URL) {
        webSocketTask = session.webSocketTask(with: url)
        webSocketTask?.delegate = self
        webSocketTask?.resume()
        receiveMessage()
    }

    func disconnect() {
        webSocketTask?.cancel(with: .goingAway, reason: nil)
    }

    func sendMessage(message: String) async throws {
        guard let webSocketTask = webSocketTask else {
            throw WebSocketError.couldNotConnect
        }
        let message = URLSessionWebSocketTask.Message.string(message)
        try await webSocketTask.send(message)
    }

    private func receiveMessage() {
        webSocketTask?.receive { [weak self] result in
            switch result {
            case .failure(let error):
                print("Erreur de réception WebSocket: \(error)")
            case .success(let message):
                switch message {
                case .string(let text):
                    print("Message reçu: \(text)")
                case .data(let data):
                    print("Données binaires reçues: \(data)")
                @unknown default:
                    fatalError("Type de message WebSocket inconnu")
                }
                self?.receiveMessage() // Continuer à écouter les messages
            }
        }
    }

    // MARK: - URLSessionWebSocketDelegate
    func urlSession(_ session: URLSession, webSocketTask: URLSessionWebSocketTask, didOpenWithProtocol protocol: String?) {
        print("WebSocket connecté avec le protocole: \(protocol ?? "aucun")")
    }

    func urlSession(_ session: URLSession, webSocketTask: URLSessionWebSocketTask, didCloseWith closeCode: URLSessionWebSocketTask.CloseCode, reason: Data?) {
        print("WebSocket déconnecté avec le code: \(closeCode.rawValue), raison: \(reason.map { String(decoding: $0, as: UTF8.self) } ?? "")")
    }
}

// Exemple d'utilisation de WebSocket
Task {
    let wsManager = WebSocketManager()
    guard let wsURL = URL(string: "wss://echo.websocket.events") else {
        fatalError("URL WebSocket invalide")
    }
    wsManager.connect(url: wsURL)

    // Attendre un peu pour la connexion
    try await Task.sleep(nanoseconds: 1_000_000_000)

    do {
        try await wsManager.sendMessage(message: "Bonjour, WebSocket!")
        try await Task.sleep(nanoseconds: 2_000_000_000)
        wsManager.disconnect()
    } catch {
        print("Erreur lors de l'envoi du message WebSocket: \(error)")
    }
}
```

### Tests des Opérations Réseau

Tester le code réseau est essentiel. Cela implique souvent l'utilisation de mocks ou de stubs pour simuler les réponses du serveur, permettant de tester la logique de l'application sans dépendre d'une connexion réseau réelle. Des frameworks comme `URLProtocol` peuvent être utilisés pour intercepter et gérer les requêtes HTTP au niveau du système, facilitant les tests unitaires et d'intégration.

#### Utilisation de Bibliothèques Tierces

Bien que Swift et Foundation offrent des capacités réseau complètes, de nombreuses bibliothèques tierces existent pour simplifier davantage le développement réseau, telles que Alamofire, Moya, ou Vapor (pour le développement côté serveur). Ces bibliothèques peuvent fournir des abstractions de plus haut niveau, une gestion des requêtes plus facile et des fonctionnalités supplémentaires.

### Conclusion

Le réseau en Swift est un domaine riche et en constante évolution. Grâce à `URLSession`, `Codable` et les puissantes fonctionnalités de concurrence de Swift 6 (`async/await`, `Actors` [7]), les développeurs peuvent construire des applications réseau robustes, performantes et sécurisées. Une compréhension approfondie de ces outils et des meilleures pratiques est essentielle pour créer des expériences utilisateur fluides et fiables. L'évolution continue de Swift, notamment à travers les propositions Swift Evolution [8], garantit que le langage reste à la pointe des exigences modernes en matière de développement réseau.

### References

[1] [Fetching URL Content with async-await](https://developer.apple.com/documentation/foundation/urlsession/fetching_url_content_with_async-await)
[2] [Preventing Insecure Network Connections](https://developer.apple.com/documentation/security/preventing_insecure_network_connections)
[3] [URLSessionConfiguration](https://developer.apple.com/documentation/foundation/urlsessionconfiguration)
[4] [URLSessionDelegate](https://developer.apple.com/documentation/foundation/urlsessiondelegate)
[5] [Handling Authentication Challenges](https://developer.apple.com/documentation/foundation/url_loading_system/handling_authentication_challenges)
[6] [WebSocket in Swift](https://developer.apple.com/documentation/foundation/urlsessionwebsockettask)
[7] [Swift Concurrency](https://docs.swift.org/swift-book/LanguageGuide/Concurrency.html)
[8] [Swift Evolution Proposals](https://github.com/apple/swift-evolution/blob/main/proposals)
