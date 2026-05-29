# Java
## Input/Output and File Systems

### Overview
La manipulation des flux d'entrée/sortie (E/S) et l'interaction avec le système de fichiers sont des opérations fondamentales pour la majorité des applications d'entreprise. Java propose deux API majeures pour gérer ces opérations : l'API **I/O classique** (synchrone et bloquante, introduite dans Java 1.0) et l'API **NIO.2** (Non-blocking / New I/O, introduite dans Java 7). NIO.2 a modernisé la gestion des fichiers en offrant une abstraction complète du système de fichiers via l'interface `Path`, ainsi que des performances accrues grâce à des opérations d'E/S asynchrones et non bloquantes. Ce document présente l'architecture de ces deux API, compare leurs performances et détaille les meilleures pratiques pour manipuler les fichiers de manière sécurisée et performante [1].

### Core Concepts and Terminology
*   **Flux (Stream) :** Séquence ordonnée de données transitant d'une source vers une destination. On distingue les flux d'octets (`InputStream`/`OutputStream`) des flux de caractères (`Reader`/`Writer`) [2].
*   **Buffer (Tampon) :** Zone mémoire temporaire utilisée pour stocker des données lors des transferts d'E/S, réduisant ainsi le nombre d'appels système physiques coûteux [3].
*   **Path :** Abstraction représentant l'emplacement d'un fichier ou d'un répertoire sur le disque dur, indépendante du système d'exploitation sous-jacent (introduite dans NIO.2) [4].
*   **Channel (Canal) :** Connexion ouverte vers une ressource capable d'effectuer des opérations d'E/S (comme un fichier ou une socket), permettant des lectures/écritures bidirectionnelles et asynchrones [3].

### Architectural Comparison: Classic I/O vs NIO.2
Le tableau suivant permet de choisir l'API la plus adaptée en fonction des besoins de traitement de données.

| Caractéristique | Classic I/O (`java.io`) | NIO.2 (`java.nio.file`) |
| :--- | :--- | :--- |
| **Modèle d'exécution** | Synchrone et bloquant (un thread par flux) | Non bloquant, asynchrone, basé sur des événements |
| **Unité de traitement** | Flux de données orienté octets ou caractères | Buffers et canaux (orienté blocs de données) |
| **Représentation Fichier** | Classe `java.io.File` (limités en fonctionnalités) | Interface `java.nio.file.Path` (complet, métadonnées) |
| **Gestion des erreurs** | Codes de retour d'erreur ou exceptions simples | Exceptions précises, typées et riches |
| **Performance (Gros volumes)** | Moyenne (surcoût d'appels système) | Maximale (utilise les transferts directs de l'OS) |
| **Surveillance de répertoires** | Non supportée nativement (nécessite du polling) | Supportée nativement via l'API `WatchService` [4] |

### JVM Behavior: NIO Channels and Direct Buffers
L'API NIO offre des performances exceptionnelles en réduisant le nombre de copies de données entre l'espace mémoire de l'application (le Tas de la JVM) et l'espace mémoire du système d'exploitation (Kernel Space) :
*   **Direct Byte Buffers :** En utilisant `ByteBuffer.allocateDirect(int)`, la JVM alloue de la mémoire physique en dehors du tas Java (Off-Heap). Cela permet au système d'exploitation d'effectuer des opérations d'E/S directement depuis/vers cette zone mémoire via des instructions d'accès direct à la mémoire (DMA), sans que la JVM ait besoin de copier les données sur le tas Java. Cela élimine également toute interférence avec le Garbage Collector [3].
*   **Zero-Copy (Transfert Direct) :** L'utilisation de méthodes comme `FileChannel.transferTo()` permet de transférer des données directement d'un canal de fichier vers un autre canal (comme une socket réseau) entièrement au niveau du noyau du système d'exploitation, sans jamais charger les données dans l'espace utilisateur de l'application. Cela réduit drastiquement l'utilisation du CPU et de la bande passante mémoire [3].

### Key Language Features: NIO.2 File Operations

#### Lecture d'un Fichier avec NIO.2 et l'API Streams
NIO.2 s'intègre parfaitement avec l'API Streams pour lire et traiter de grands fichiers de manière paresseuse sans charger l'intégralité du fichier en mémoire [4].
```java
Path chemin = Paths.get("/home/ubuntu/java-docs/01_introduction_and_fundamentals.md");

// Utilisation du try-with-resources pour fermer le flux de fichier après usage
try (Stream<String> lignes = Files.lines(chemin, StandardCharsets.UTF_8)) {
    lignes.filter(ligne -> ligne.startsWith("#"))
          .forEach(System.out::println); // Affiche uniquement les titres
} catch (IOException e) {
    logger.error("Erreur de lecture du fichier", e);
}
```

#### Écriture Sécurisée de Fichiers
```java
Path destination = Paths.get("/home/ubuntu/java-docs/sortie.txt");
List<String> contenu = List.of("Ligne 1", "Ligne 2");

try {
    // Écriture atomique avec écrasement si le fichier existe
    Files.write(destination, contenu, StandardCharsets.UTF_8, 
                StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
} catch (IOException e) {
    logger.error("Erreur d'écriture", e);
}
```

### Common Mistakes
*   **Ne pas fermer les flux d'E/S (Fuites de descripteurs de fichiers) :** Chaque flux ouvert consomme un descripteur de fichier (*file descriptor*) au niveau du système d'exploitation. Si ces flux ne sont pas fermés, le système d'exploitation finira par refuser l'ouverture de nouveaux fichiers ou de connexions réseau (erreur "Too many open files"). Toujours utiliser le `try-with-resources` [1].
*   **Utiliser la classe obsolète java.io.File :** Utiliser `java.io.File` pour manipuler les chemins ou supprimer des fichiers. Cette classe ne gère pas correctement les liens symboliques, ne lève pas d'exceptions précises en cas d'échec (elle renvoie simplement un booléen `false`), et ses opérations de listage de répertoires sont bloquantes et non scalables. Utiliser systématiquement `java.nio.file.Files` et `Path` [4].
*   **Charger l'intégralité d'un gros fichier en mémoire :** Utiliser `Files.readAllLines()` ou `Files.readAllBytes()` sur des fichiers de plusieurs gigaoctets. Cela provoquera inévitablement une `OutOfMemoryError` en production. Pour les gros fichiers, toujours utiliser des flux de lecture ligne par ligne (`Files.lines()`) ou des buffers NIO.

### Advanced Techniques: Monitoring Directory Changes with WatchService
NIO.2 fournit l'API `WatchService` qui permet d'écouter en temps réel les événements du système de fichiers (création, modification, suppression de fichiers) sans avoir à implémenter une boucle de scrutation active (*polling*) coûteuse en ressources [4].
```java
WatchService observateur = FileSystems.getDefault().newWatchService();
Path repertoire = Paths.get("/home/ubuntu/java-docs");

// Enregistrement de l'observateur pour les événements de création de fichiers
repertoire.register(observateur, StandardWatchEventKinds.ENTRY_CREATE);

while (true) {
    WatchKey cle = observateur.take(); // Bloquant jusqu'à ce qu'un événement survienne
    for (WatchEvent<?> evenement : cle.pollEvents()) {
        System.out.println("Nouveau fichier détecté : " + evenement.context());
    }
    if (!cle.reset()) break; // Réinitialisation de la clé indispensable
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Utiliser systématiquement des flux tamponnés (`BufferedInputStream`/`BufferedReader`) si l'on utilise l'API classique I/O pour réduire le nombre d'accès physiques au disque.
*   **Sécurité :** Lors de la manipulation de fichiers téléversés par des utilisateurs, être extrêmement vigilant face aux attaques de type **Path Traversal** (traversée de répertoires). Valider systématiquement que le chemin de destination réside bien à l'intérieur du répertoire racine autorisé en utilisant la méthode `Path.normalize()` et `Path.startsWith()`.
```java
// Validation de sécurité contre le Path Traversal
Path repSecurise = Paths.get("/home/ubuntu/uploads").toAbsolutePath().normalize();
Path fichierCible = repSecurise.resolve(nomFichierUtilisateur).toAbsolutePath().normalize();

if (!fichierCible.startsWith(repSecurise)) {
    throw new SecurityException("Tentative d'accès non autorisée en dehors du répertoire !");
}
```

### Production Recommendations
*   Bannir définitivement l'usage de la classe `java.io.File` au profit de l'API NIO.2 (`Path` et `Files`).
*   Configurer des limites strictes de descripteurs de fichiers au niveau du système d'exploitation hébergeant la JVM en production (commande `ulimit -n` sous Linux).

### References
*   [1] [The Java Language Specification: Input/Output](https://docs.oracle.com/javase/specs/jls/se21/html/jls-1.html)
*   [2] [Oracle Java Tutorials: Basic I/O](https://docs.oracle.com/javase/tutorial/essential/io/index.html)
*   [3] [Java API Documentation: java.nio Package](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/package-summary.html)
*   [4] [Oracle Java Tutorials: File I/O (Featuring NIO.2)](https://docs.oracle.com/javase/tutorial/essential/io/fileio.html)
