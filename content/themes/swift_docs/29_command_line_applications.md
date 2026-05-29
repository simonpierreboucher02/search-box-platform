"""# Swift
## 29. Command-Line Applications

Les applications en ligne de commande (CLI) sont des outils fondamentaux pour l'automatisation, la gestion de systèmes et le développement logiciel. Swift, traditionnellement associé au développement d'applications graphiques pour les plateformes Apple, a considérablement évolué pour devenir un langage robuste et performant pour la création d'outils CLI. Cette section explore les aspects clés du développement d'applications en ligne de commande avec Swift, en mettant l'accent sur les meilleures pratiques, l'interopérabilité et l'utilisation de bibliothèques dédiées.

### Principes Fondamentaux des Applications CLI en Swift

Le développement d'une application CLI en Swift commence par un simple fichier exécutable. Contrairement aux applications graphiques qui nécessitent des frameworks complexes comme SwiftUI ou UIKit, une application CLI Swift se contente d'un point d'entrée unique, généralement un fichier `main.swift` ou un fichier source dans un module exécutable.

#### Structure de Projet

Un projet CLI Swift est typiquement géré via le Swift Package Manager (SPM) [1]. SPM fournit une structure standardisée pour organiser le code source, gérer les dépendances et construire des exécutables. Un fichier `Package.swift` définit les cibles, les produits et les dépendances du projet.

```swift
// swift-tools-version:6.0
import PackageDescription

let package = Package(
    name: "MyCLIApp",
    products: [
        .executable(name: "mycliapp", targets: ["MyCLIApp"])
    ],
    dependencies: [
        .package(url: "https://github.com/apple/swift-argument-parser", from: "1.3.0")
    ],
    targets: [
        .executableTarget(
            name: "MyCLIApp",
            dependencies: [
                .product(name: "ArgumentParser", package: "swift-argument-parser")
            ]
        ),
        .testTarget(
            name: "MyCLIAppTests",
            dependencies: ["MyCLIApp"]
        )
    ]
)
```

Ce `Package.swift` définit un produit exécutable nommé `mycliapp` et une dépendance envers `swift-argument-parser`, une bibliothèque essentielle pour la gestion des arguments de ligne de commande.

#### Point d'Entrée

Le point d'entrée d'une application CLI est le fichier `main.swift` ou, si le module est un exécutable, le fichier source qui contient la fonction `main` implicite. Pour les applications utilisant `ArgumentParser`, la structure est encore plus simplifiée.

```swift
// Sources/MyCLIApp/main.swift
import ArgumentParser

@main
struct MyCLIApp: ParsableCommand {
    static let configuration = CommandConfiguration(
        abstract: "A sample command-line tool."
    )

    @Argument(help: "The name to greet.")
    var name: String

    @Flag(help: "Say hello in uppercase.")
    var uppercase: Bool

    mutating func run() throws {
        let greeting = "Hello, \(name)"
        if uppercase {
            print(greeting.uppercased())
        } else {
            print(greeting)
        }
    }
}
```

Dans cet exemple, `@main` indique que `MyCLIApp` est le point d'entrée de l'application. La conformité au protocole `ParsableCommand` de `ArgumentParser` permet de définir facilement des arguments et des options.

### Gestion des Arguments et Options

La gestion des arguments de ligne de commande est cruciale pour la flexibilité des outils CLI. Swift Argument Parser [2] est la solution recommandée par Apple pour cette tâche. Elle offre une API déclarative et puissante pour définir des sous-commandes, des arguments, des options et des drapeaux.

#### Types d'Arguments

| Type          | Description                                                                 | Annotation `ArgumentParser` |
|---------------|-----------------------------------------------------------------------------|-----------------------------|
| **Argument**  | Valeur positionnelle requise.                                               | `@Argument`                 |
| **Option**    | Valeur nommée, précédée d'un `--` ou `-`. Peut être optionnelle.             | `@Option`                   |
| **Flag**      | Option booléenne sans valeur. Présence ou absence détermine l'état.          | `@Flag`                     |
| **Subcommand**| Commande imbriquée avec son propre ensemble d'arguments et d'options.       | `struct MySubcommand: ParsableCommand` |

#### Exemple Avancé avec Sous-Commandes

```swift
import ArgumentParser

@main
struct GitTool: ParsableCommand {
    static let configuration = CommandConfiguration(
        abstract: "A Swift-based Git utility.",
        subcommands: [Commit.self, Push.self, Status.self]
    )

    init() {}
}

struct Commit: ParsableCommand {
    static let configuration = CommandConfiguration(abstract: "Record changes to the repository.")

    @Option(name: .shortAndLong, help: "Use the given commit message.")
    var message: String

    @Flag(help: "Automatically stage files that have been modified and deleted.")
    var all: Bool = false

    func run() throws {
        print("Committing with message: \"\(message)\" (all: \(all))")
        // Logic to perform git commit
    }
}

struct Push: ParsableCommand {
    static let configuration = CommandConfiguration(abstract: "Update remote refs along with associated objects.")

    @Argument(help: "The remote repository to push to.")
    var remote: String

    @Argument(help: "The branch to push.")
    var branch: String

    func run() throws {
        print("Pushing \(branch) to \(remote)")
        // Logic to perform git push
    }
}

struct Status: ParsableCommand {
    static let configuration = CommandConfiguration(abstract: "Show the working tree status.")

    @Flag(help: "Show verbose output.")
    var verbose: Bool = false

    func run() throws {
        print("Showing status (verbose: \(verbose))")
        // Logic to perform git status
    }
}
```

Cet exemple démontre comment structurer une application CLI avec plusieurs sous-commandes (`commit`, `push`, `status`), chacune ayant ses propres arguments et options. `ArgumentParser` gère automatiquement l'analyse syntaxique, la validation et la génération d'aide.

### Entrée/Sortie Standard et Gestion des Erreurs

Les applications CLI interagissent principalement via l'entrée standard (stdin), la sortie standard (stdout) et la sortie d'erreur standard (stderr). Swift offre des mécanismes simples pour gérer ces flux.

#### Lecture et Écriture

```swift
import Foundation

func processInput() {
    print("Entrez votre nom: ", terminator: "")
    if let name = readLine() {
        print("Bonjour, \(name)!")
    } else {
        fputs("Erreur: Impossible de lire l'entrée.\n", stderr)
        exit(1)
    }
}

// Exemple d'utilisation
// processInput()
```

`readLine()` est utilisé pour lire une ligne de stdin. `print()` écrit sur stdout. Pour écrire sur stderr, `fputs` de la bibliothèque C standard (via `Foundation`) est couramment utilisé, suivi d'un `exit(1)` pour indiquer un échec.

#### Gestion des Erreurs Robuste

La gestion des erreurs est essentielle pour les outils CLI. Swift encourage l'utilisation du modèle `throws`/`do-catch` pour les erreurs récupérables et `Result` pour les opérations asynchrones ou les fonctions qui peuvent échouer.

```swift
enum CLIError: Error, CustomStringConvertible {
    case invalidArgument(String)
    case fileNotFound(String)
    case permissionDenied

    var description: String {
        switch self {
        case .invalidArgument(let arg): return "Argument invalide: \(arg)"
        case .fileNotFound(let path): return "Fichier introuvable: \(path)"
        case .permissionDenied: return "Permission refusée."
        }
    }
}

func performTask(filePath: String) throws -> String {
    guard FileManager.default.fileExists(atPath: filePath) else {
        throw CLIError.fileNotFound(filePath)
    }
    // Simulate a task that might fail
    if filePath.contains("secret") {
        throw CLIError.permissionDenied
    }
    return "Contenu du fichier simulé pour \(filePath)"
}

// Utilisation dans une application CLI
struct FileProcessor: ParsableCommand {
    @Argument var path: String

    func run() throws {
        do {
            let content = try performTask(filePath: path)
            print(content)
        } catch let error as CLIError {
            fputs("Erreur: \(error.description)\n", stderr)
            exit(1)
        } catch {
            fputs("Erreur inattendue: \(error.localizedDescription)\n", stderr)
            exit(1)
        }
    }
}

// Pour exécuter:
// FileProcessor.main()
```

L'utilisation d'un type d'erreur personnalisé (`CLIError`) qui se conforme à `CustomStringConvertible` permet des messages d'erreur clairs et informatifs. Le bloc `do-catch` gère les erreurs spécifiques et génériques, assurant une sortie d'erreur appropriée et un code de sortie non nul en cas d'échec.

### Interopérabilité et Exécution de Commandes Externes

Les applications CLI Swift peuvent interagir avec le système d'exploitation et exécuter des commandes externes, ce qui est essentiel pour des outils qui s'intègrent dans des workflows existants.

#### Exécution de Processus Externes

La classe `Process` de `Foundation` permet d'exécuter des commandes externes et de capturer leur sortie.

```swift
import Foundation

enum ProcessError: Error {
    case failedToLaunch
    case nonZeroExitCode(Int32, String)
}

func executeCommand(command: String, arguments: [String]) throws -> String {
    let process = Process()
    process.executableURL = URL(fileURLWithPath: command)
    process.arguments = arguments

    let pipe = Pipe()
    process.standardOutput = pipe
    process.standardError = pipe // Capture stderr as well

    try process.run()
    process.waitUntilExit()

    let data = pipe.fileHandleForReading.readDataToEndOfFile()
    guard let output = String(data: data, encoding: .utf8) else {
        throw ProcessError.failedToLaunch
    }

    if process.terminationStatus != 0 {
        throw ProcessError.nonZeroExitCode(process.terminationStatus, output.trimmingCharacters(in: .whitespacesAndNewlines))
    }

    return output.trimmingCharacters(in: .whitespacesAndNewlines)
}

// Exemple: Exécuter 'ls -l'
// do {
//     let output = try executeCommand(command: "/bin/ls", arguments: ["-l"])
//     print("ls -l output:\n\(output)")
// } catch {
//     fputs("Erreur lors de l'exécution de la commande: \(error.localizedDescription)\n", stderr)
//     exit(1)
// }

// Exemple: Exécuter une commande qui échoue
// do {
//     let output = try executeCommand(command: "/bin/false", arguments: [])
//     print("Output: \(output)")
// } catch let error as ProcessError {
//     switch error {
//     case .failedToLaunch: print("Failed to launch process.")
//     case .nonZeroExitCode(let code, let output): print("Command failed with exit code \(code): \(output)")
//     }
// } catch {
//     print("Unexpected error: \(error)")
// }
```

Cette fonction `executeCommand` encapsule l'exécution d'un processus externe, la capture de sa sortie standard et d'erreur, et la gestion des codes de sortie non nuls. C'est une approche robuste pour interagir avec des outils système ou d'autres exécutables.

### Bonnes Pratiques et Considérations

Le développement d'applications CLI efficaces et maintenables en Swift implique plusieurs bonnes pratiques.

*   **Conception Modulaire**: Utilisez le Swift Package Manager pour organiser votre code en modules logiques. Cela améliore la réutilisabilité et la testabilité.
*   **Tests Unitaires**: Écrivez des tests unitaires exhaustifs pour la logique métier de votre application. SPM facilite l'intégration de XCTest ou du nouveau framework Swift Testing [3].
*   **Documentation et Aide**: `ArgumentParser` génère automatiquement une aide détaillée pour votre outil. Assurez-vous que les descriptions des arguments et des options sont claires et concises.
*   **Codes de Sortie**: Respectez les conventions des codes de sortie Unix: `0` pour le succès, et un nombre non nul (généralement `1`) pour un échec. Utilisez `exit(0)` ou `exit(1)` explicitement.
*   **Performance**: Swift est un langage compilé et performant. Pour les tâches intensives, optimisez votre code en utilisant des structures de données appropriées et en évitant les opérations coûteuses en boucle.
*   **Cross-Platform**: Swift est multiplateforme. Testez votre application sur différentes plateformes (Linux, macOS, Windows) si elle est destinée à être utilisée dans des environnements variés.
*   **Gestion des Dépendances**: Utilisez SPM pour gérer toutes les dépendances externes. Évitez d'inclure des bibliothèques inutiles pour maintenir la taille de votre exécutable et la complexité du projet à un minimum.

### Conclusion

Swift est un excellent choix pour le développement d'applications en ligne de commande, offrant une combinaison de sécurité de type, de performances élevées et d'une syntaxe expressive. Avec des outils comme Swift Argument Parser et le Swift Package Manager, il est possible de créer des outils CLI sophistiqués, robustes et faciles à utiliser qui s'intègrent parfaitement dans n'importe quel environnement de développement ou de production.

### References
[1] [Swift Package Manager](https://swift.org/package-manager/)
[2] [Swift Argument Parser](https://github.com/apple/swift-argument-parser)
[3] [Introducing Swift Testing](https://www.swift.org/blog/introducing-swift-testing/)
"""
