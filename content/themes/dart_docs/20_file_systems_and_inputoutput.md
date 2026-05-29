# Dart
## File Systems and Input/Output

L'interaction avec le système de fichiers et la gestion des entrées/sorties (I/O) sont des composants fondamentaux pour toute application nécessitant la persistance des données, la communication réseau ou l'interaction avec le système d'exploitation. En Dart, ces capacités sont principalement fournies par la bibliothèque `dart:io`, qui offre une API riche, asynchrone par défaut, pour manipuler les fichiers, les répertoires, les sockets et les serveurs HTTP. Ce document explore en profondeur les mécanismes de gestion des systèmes de fichiers et des entrées/sorties en Dart, en mettant l'accent sur les concepts clés, les comportements à l'exécution, les bonnes pratiques et les considérations de performance.

### Aperçu général et introduction historique/conceptuelle

Historiquement, les opérations d'entrée/sortie dans de nombreux langages de programmation étaient synchrones et bloquantes, ce qui entraînait des problèmes de performance, en particulier dans les applications serveur ou les interfaces utilisateur, où le blocage du thread principal (ou de l'Isolate en Dart) provoquait des gels de l'application. Dart a été conçu dès le départ avec une forte orientation vers l'asynchronisme. La bibliothèque `dart:io` reflète cette philosophie en proposant des API basées sur les `Future` et les `Stream` pour presque toutes les opérations d'I/O.

Il est crucial de noter que la bibliothèque `dart:io` n'est disponible que pour les applications Dart s'exécutant sur la machine virtuelle Dart (Dart VM), telles que les applications en ligne de commande, les serveurs et les applications Flutter non-web [1]. Les applications web compilées en JavaScript ou WebAssembly ne peuvent pas utiliser `dart:io` directement en raison des restrictions de sécurité des navigateurs (sandbox), bien que des packages comme `universal_io` puissent offrir une abstraction multiplateforme.

### Concepts clés et définitions académiques

La gestion des I/O en Dart repose sur plusieurs abstractions fondamentales :

| Concept | Définition |
| :--- | :--- |
| **`FileSystemEntity`** | La classe de base abstraite pour tous les objets du système de fichiers, tels que `File`, `Directory` et `Link`. Elle fournit des méthodes communes pour vérifier l'existence, obtenir des métadonnées (stat) et manipuler les chemins. |
| **`File`** | Représente une référence à un fichier sur le système de fichiers. Permet de lire, écrire, créer et supprimer des fichiers. |
| **`Directory`** | Représente un répertoire (dossier). Permet de lister le contenu, créer et supprimer des répertoires. |
| **`Link`** | Représente un lien symbolique sur le système de fichiers. |
| **`IOSink`** | Une interface pour écrire des données de manière asynchrone vers une destination, comme un fichier ou un socket. |
| **`Stream`** | Utilisé pour lire des données de manière asynchrone, par morceaux (chunks), ce qui est essentiel pour traiter de gros fichiers sans saturer la mémoire. |
| **`RandomAccessFile`** | Permet un accès non séquentiel (lecture/écriture à des positions spécifiques) au contenu d'un fichier. |

### Terminologie technique précise

*   **Opération bloquante (Synchronous I/O) :** Une opération qui suspend l'exécution du thread courant jusqu'à ce que l'opération d'I/O soit terminée. En Dart, ces méthodes sont généralement suffixées par `Sync` (ex: `readAsStringSync`).
*   **Opération non bloquante (Asynchronous I/O) :** Une opération qui initie une requête d'I/O et retourne immédiatement un `Future` ou un `Stream`, permettant au thread de continuer à exécuter d'autres tâches.
*   **Descripteur de fichier (File Descriptor) :** Un identifiant abstrait utilisé par le système d'exploitation pour accéder à un fichier ou à une autre ressource d'I/O.
*   **Tampon (Buffer) :** Une zone de mémoire temporaire utilisée pour stocker des données pendant leur transfert entre deux emplacements (ex: de la mémoire vers le disque).

### Comportement à l'exécution (Runtime behavior) et cycle de vie

Lorsqu'une opération d'I/O asynchrone est invoquée en Dart, la Dart VM délègue la tâche au système d'exploitation sous-jacent (via des mécanismes comme `epoll` sur Linux, `kqueue` sur macOS, ou `IOCP` sur Windows). L'Isolate Dart n'est pas bloqué. Une fois l'opération terminée par l'OS, un événement est placé dans la boucle d'événements (Event Loop) de l'Isolate. Lorsque cet événement est traité, le `Future` associé est complété (avec une valeur ou une erreur), ou des données sont émises sur le `Stream`.

Le cycle de vie typique d'une opération de fichier asynchrone est le suivant :
1.  Création de l'objet `File` (ne touche pas encore le disque).
2.  Invocation d'une méthode asynchrone (ex: `readAsString()`).
3.  La Dart VM initie la lecture via l'OS et retourne un `Future`.
4.  L'OS lit les données depuis le disque.
5.  L'OS notifie la Dart VM de la complétion.
6.  La Dart VM place un événement dans l'Event Loop.
7.  L'Event Loop exécute le callback (ou résout le `await`), fournissant les données à l'application.

### Comportement vis-à-vis du système de types (Type system behavior)

Les opérations d'I/O en Dart sont fortement typées. La lecture de fichiers peut retourner des `String` (pour le texte) ou des `Uint8List` (pour les données binaires).

*   `readAsString()` retourne un `Future<String>`.
*   `readAsBytes()` retourne un `Future<Uint8List>`.
*   `openRead()` retourne un `Stream<List<int>>` (généralement des `Uint8List` en pratique).

Le système de types garantit que vous traitez correctement les données binaires par rapport au texte encodé (généralement UTF-8 par défaut).

### Fonctionnalités linguistiques détaillées avec exemples de code réels et complexes

#### Lecture et écriture de fichiers (Asynchrone)

L'approche recommandée pour manipuler des fichiers est d'utiliser les méthodes asynchrones avec `async` et `await`.

```dart
import 'dart:io';
import 'dart:convert';

Future<void> processConfiguration() async {
  final configFile = File('config.json');

  // Vérification de l'existence
  if (!await configFile.exists()) {
    print('Fichier de configuration introuvable. Création par défaut.');
    // Écriture asynchrone
    await configFile.writeAsString('{"theme": "dark", "version": 1}');
  }

  try {
    // Lecture asynchrone complète
    final contents = await configFile.readAsString();
    final data = jsonDecode(contents);
    print('Thème actuel : ${data['theme']}');
  } on FileSystemException catch (e) {
    print('Erreur du système de fichiers : ${e.message}');
  } catch (e) {
    print('Erreur inattendue : $e');
  }
}
```

#### Traitement de gros fichiers avec les Streams

Pour les fichiers volumineux, charger tout le contenu en mémoire avec `readAsString()` peut provoquer une exception `OutOfMemoryError`. Il est impératif d'utiliser des `Stream` via `openRead()`.

```dart
import 'dart:io';
import 'dart:convert';

Future<void> processLargeLogFile(String filePath) async {
  final file = File(filePath);
  
  if (!await file.exists()) {
    throw Exception('Fichier log introuvable');
  }

  // openRead() retourne un Stream<List<int>>
  final Stream<List<int>> inputStream = file.openRead();

  // Transformation du flux d'octets en flux de lignes de texte
  final Stream<String> lines = inputStream
      .transform(utf8.decoder)
      .transform(const LineSplitter());

  int errorCount = 0;

  try {
    // Itération asynchrone sur le flux
    await for (final line in lines) {
      if (line.contains('[ERROR]')) {
        errorCount++;
        // Traitement spécifique de la ligne d'erreur
      }
    }
    print('Analyse terminée. $errorCount erreurs trouvées.');
  } catch (e) {
    print('Erreur lors de la lecture du flux : $e');
  }
}
```

#### Manipulation de répertoires

La classe `Directory` permet de créer, lister et supprimer des dossiers.

```dart
import 'dart:io';

Future<void> cleanTempDirectory() async {
  final tempDir = Directory('/tmp/myapp_cache');

  if (await tempDir.exists()) {
    // list() retourne un Stream<FileSystemEntity>
    await for (final entity in tempDir.list(recursive: false, followLinks: false)) {
      if (entity is File) {
        final stat = await entity.stat();
        // Supprimer les fichiers vieux de plus de 7 jours
        if (DateTime.now().difference(stat.modified).inDays > 7) {
          await entity.delete();
          print('Fichier supprimé : ${entity.path}');
        }
      }
    }
  } else {
    // Création du répertoire (et des parents si nécessaire)
    await tempDir.create(recursive: true);
    print('Répertoire temporaire créé.');
  }
}
```

### Workflows courants et cas d'usage réels

1.  **Mise en cache locale :** Télécharger des images ou des données JSON depuis le réseau et les sauvegarder sur le système de fichiers local à l'aide de `File.writeAsBytes()` pour une utilisation hors ligne.
2.  **Journalisation (Logging) :** Écrire des événements d'application dans un fichier journal en utilisant un `IOSink` obtenu via `File.openWrite(mode: FileMode.append)`.
3.  **Traitement de données en masse :** Lire des fichiers CSV volumineux ligne par ligne à l'aide de `Stream` et `LineSplitter`, transformer les données, et les écrire dans une base de données ou un autre fichier.
4.  **Serveurs HTTP légers :** Utiliser `HttpServer.bind()` pour créer des serveurs web ou des API RESTful directement en Dart.

### Bonnes pratiques de conception (Best practices)

*   **Privilégier l'asynchronisme :** Utilisez toujours les méthodes asynchrones (retournant des `Future` ou `Stream`) pour les opérations d'I/O, en particulier dans les applications avec interface utilisateur (Flutter) ou les serveurs gérant de multiples requêtes.
*   **Gérer les ressources :** Assurez-vous de toujours fermer les `IOSink`, les `RandomAccessFile` et les abonnements aux `Stream` pour éviter les fuites de descripteurs de fichiers et de mémoire. L'utilisation de blocs `try...finally` est recommandée.
*   **Utiliser les chemins de manière sécurisée :** Utilisez le package `path` (ex: `path.join()`) pour construire des chemins de fichiers de manière indépendante de la plateforme, plutôt que de concaténer des chaînes avec des barres obliques (`/` ou `\`).
*   **Gérer les exceptions :** Enveloppez les opérations d'I/O dans des blocs `try...catch` et gérez spécifiquement `FileSystemException` pour traiter les erreurs telles que "fichier non trouvé" ou "permission refusée".

### Erreurs courantes à éviter (Common mistakes) avec des exemples "Bad vs Good"

#### Erreur 1 : Utilisation de méthodes synchrones dans le thread principal

L'utilisation de méthodes `*Sync` bloque l'Isolate, ce qui peut figer l'interface utilisateur dans Flutter ou bloquer le traitement d'autres requêtes sur un serveur.

**Bad:**
```dart
void loadConfig() {
  final file = File('config.json');
  // BLOQUANT : L'application gèle si le disque est lent
  final data = file.readAsStringSync(); 
  print(data);
}
```

**Good:**
```dart
Future<void> loadConfig() async {
  final file = File('config.json');
  // NON BLOQUANT : L'Isolate peut faire autre chose en attendant
  final data = await file.readAsString(); 
  print(data);
}
```

#### Erreur 2 : Oublier de fermer un IOSink

Ne pas fermer un `IOSink` peut entraîner la perte de données (si le tampon n'est pas vidé) et des fuites de ressources.

**Bad:**
```dart
void writeLog(String message) {
  final file = File('app.log');
  final sink = file.openWrite(mode: FileMode.append);
  sink.writeln(message);
  // ERREUR : Le sink n'est jamais fermé.
}
```

**Good:**
```dart
Future<void> writeLog(String message) async {
  final file = File('app.log');
  final sink = file.openWrite(mode: FileMode.append);
  try {
    sink.writeln(message);
    await sink.flush(); // S'assurer que les données sont écrites sur le disque
  } finally {
    await sink.close(); // Libérer la ressource
  }
}
```

### Techniques avancées et optimisations de bas niveau

#### RandomAccessFile

Pour les applications nécessitant de lire ou d'écrire à des positions spécifiques dans un fichier (comme les bases de données personnalisées ou la modification de métadonnées de fichiers multimédias), `RandomAccessFile` est indispensable.

```dart
import 'dart:io';

Future<void> modifyFileHeader(String filePath) async {
  final file = File(filePath);
  RandomAccessFile? raf;
  
  try {
    raf = await file.open(mode: FileMode.append);
    // Déplacer le curseur au début du fichier
    await raf.setPosition(0);
    // Écrire de nouveaux octets d'en-tête
    await raf.writeFrom([0xFF, 0xFE]);
  } finally {
    if (raf != null) {
      await raf.close();
    }
  }
}
```

#### Utilisation de `dart:ffi` pour les I/O natives

Si `dart:io` ne fournit pas une fonctionnalité spécifique du système d'exploitation (par exemple, des appels `ioctl` spécifiques, ou des API de système de fichiers très avancées), vous pouvez utiliser `dart:ffi` (Foreign Function Interface) pour appeler directement des bibliothèques C natives depuis Dart.

### Exemples du monde réel complets et commentés (production-grade)

Voici un exemple d'une classe utilitaire robuste pour la gestion sécurisée des fichiers temporaires, illustrant la gestion des erreurs et le nettoyage des ressources.

```dart
import 'dart:io';
import 'package:path/path.dart' as p;

/// Gestionnaire de fichiers temporaires pour l'application.
class TempFileManager {
  final Directory _baseTempDir;

  TempFileManager() : _baseTempDir = Directory.systemTemp;

  /// Crée un fichier temporaire unique et sécurisé.
  Future<File> createTempFile({String prefix = 'app_'}) async {
    try {
      // systemTemp.createTemp garantit un nom unique
      final tempDir = await _baseTempDir.createTemp(prefix);
      final file = File(p.join(tempDir.path, 'data.tmp'));
      await file.create();
      return file;
    } on FileSystemException catch (e) {
      throw Exception('Impossible de créer le fichier temporaire : ${e.message}');
    }
  }

  /// Écrit des données dans un fichier de manière atomique.
  /// Écrit d'abord dans un fichier temporaire, puis le renomme.
  Future<void> writeAtomically(File targetFile, String content) async {
    final tempFile = await createTempFile(prefix: 'write_');
    IOSink? sink;
    
    try {
      sink = tempFile.openWrite();
      sink.write(content);
      await sink.flush();
      await sink.close();
      sink = null; // Marquer comme fermé

      // Le renommage est généralement atomique sur les systèmes POSIX
      await tempFile.rename(targetFile.path);
    } catch (e) {
      // Nettoyage en cas d'erreur
      if (await tempFile.exists()) {
        await tempFile.delete();
      }
      rethrow;
    } finally {
      // S'assurer que le sink est fermé même si une exception se produit avant close()
      if (sink != null) {
        await sink.close();
      }
    }
  }
}
```

### Considérations de performance (Performance considerations)

*   **Taille des tampons (Buffer Size) :** Lors de la lecture de flux, la taille des morceaux (chunks) peut affecter les performances. Bien que Dart gère cela de manière raisonnable par défaut, des ajustements peuvent être nécessaires pour des I/O à très haut débit.
*   **Éviter les petites écritures fréquentes :** L'écriture de données octet par octet ou ligne par ligne directement sur le disque est inefficace. Utilisez un `IOSink` qui met en mémoire tampon les écritures, ou accumulez les données en mémoire avant d'écrire un gros bloc.
*   **Isolates pour les I/O intensives :** Bien que les I/O soient asynchrones, le traitement des données lues (ex: parsing JSON massif, décompression) peut bloquer l'Isolate principal. Pour les fichiers extrêmement volumineux, déléguez la lecture et le traitement à un Isolate séparé en utilisant `Isolate.run()`.

### Considérations de sécurité (Security considerations)

*   **Attaques par traversée de répertoire (Directory Traversal) :** Ne faites jamais confiance aux chemins de fichiers fournis par les utilisateurs. Validez et nettoyez toujours les entrées pour éviter qu'un utilisateur n'accède à des fichiers en dehors du répertoire prévu (ex: en utilisant `../`). Utilisez `path.normalize()` et vérifiez que le chemin résultant commence par le répertoire de base autorisé.
*   **Permissions de fichiers :** Lors de la création de fichiers sensibles, assurez-vous que les permissions du système d'exploitation sont correctement définies pour empêcher la lecture par d'autres utilisateurs du système.
*   **Liens symboliques :** Soyez prudent lors de la manipulation de répertoires contenant des liens symboliques. La méthode `Directory.list()` possède un paramètre `followLinks` (par défaut à `true`). Le suivre aveuglément peut conduire à des boucles infinies ou à l'accès à des zones non autorisées.

### Considérations d'évolutivité (Scalability considerations)

Dans un contexte de serveur (ex: un serveur HTTP écrit en Dart), la gestion asynchrone des I/O permet à un seul Isolate de gérer des milliers de connexions simultanées sans épuiser les threads du système d'exploitation. Cependant, pour utiliser pleinement les processeurs multicœurs, il est nécessaire de déployer plusieurs Isolates (un par cœur) qui partagent le même port d'écoute (via `HttpServer.bind(..., shared: true)`).

### Recommandations pour la mise en production

1.  **Tests rigoureux :** Testez votre code d'I/O avec des fichiers inexistants, des permissions refusées, des disques pleins et des fichiers corrompus.
2.  **Surveillance (Monitoring) :** Dans les applications serveur, surveillez le nombre de descripteurs de fichiers ouverts. Une fuite de descripteurs (fichiers non fermés) fera planter l'application à terme.
3.  **Utilisation de packages robustes :** Pour des opérations complexes sur les chemins, utilisez toujours le package officiel `path`. Pour l'abstraction du système de fichiers (utile pour les tests unitaires), envisagez d'utiliser le package `file` qui permet de mocker le système de fichiers en mémoire [2].

### Références

[1] dart:io library - Dart API docs. https://api.dart.dev/dart-io/dart-io-library.html
[2] file | Dart package - Pub.dev. https://pub.dev/packages/file
[3] File class - dart:io library - Dart API docs. https://api.dart.dev/dart-io/File-class.html
[4] File System in Dart - Scaler Topics. https://www.scaler.com/topics/flutter-tutorial/file-system-in-dart/
