# Dart
## Isolates and Concurrency

### Aperçu général et introduction historique/conceptuelle

Dart, un langage de programmation optimisé pour le développement client rapide sur n'importe quelle plateforme, adopte un modèle de concurrence basé sur les **isolates**. Contrairement aux threads traditionnels qui partagent la mémoire, les isolates de Dart sont des unités d'exécution indépendantes qui ne partagent pas la mémoire, garantissant ainsi l'absence de conditions de concurrence (race conditions) et de verrous (deadlocks) liés au partage de mémoire. Ce modèle est inspiré de l'acteur model, où les entités concurrentes communiquent uniquement par échange de messages. Cette approche simplifie considérablement la programmation concurrente en éliminant une classe entière de bugs complexes.

Historiquement, la gestion de la concurrence a toujours été un défi dans les langages de programmation. Les threads partagés, bien que puissants, introduisent des complexités liées à la synchronisation et à la gestion de l'état partagé. Dart a choisi une voie différente pour offrir une concurrence sûre et performante, particulièrement adaptée aux applications réactives comme celles développées avec Flutter, où une interface utilisateur fluide est primordiale. Les isolates permettent d'exécuter des calculs intensifs en arrière-plan sans bloquer le thread principal de l'interface utilisateur, assurant ainsi une expérience utilisateur réactive.

### Concepts clés et définitions académiques

*   **Isolate** : Un isolate est une unité d'exécution indépendante dans Dart, possédant sa propre pile d'exécution, son propre tas (heap) et son propre événement loop. Les isolates ne partagent pas la mémoire, ce qui signifie qu'ils ne peuvent pas accéder directement aux variables ou à l'état d'un autre isolate. Ils communiquent exclusivement par le biais de messages.

*   **Event Loop** : Chaque isolate possède son propre event loop, qui est responsable de l'exécution du code du programme, de la collecte et du traitement des événements. L'event loop traite les événements de manière séquentielle, un à la fois, garantissant ainsi que le code Dart s'exécute de manière non bloquante dans un isolate donné.

*   **Asynchronous Programming** : La programmation asynchrone en Dart est gérée par des constructions comme `Future`, `Stream` et les mots-clés `async`/`await`. Ces mécanismes permettent d'exécuter des opérations qui peuvent prendre du temps (comme les I/O réseau ou disque) sans bloquer l'event loop principal de l'isolate. Bien que l'asynchronisme permette à un isolate de faire plusieurs choses 
à la fois, la véritable parallélisation des tâches intensives en CPU nécessite les isolates.

*   **Ports (SendPort et ReceivePort)** : Les isolates communiquent entre eux en envoyant et en recevant des messages via des ports. Un `SendPort` est utilisé pour envoyer des messages, tandis qu'un `ReceivePort` est utilisé pour les écouter. Chaque `ReceivePort` a un `SendPort` correspondant. Les messages sont copiés (ou transférés si les objets sont transférables) entre les isolates, garantissant ainsi l'isolation de la mémoire.

*   **Future** : Un objet `Future` représente le résultat d'une opération asynchrone qui n'est pas encore terminée. Il peut soit se compléter avec une valeur, soit avec une erreur. Les `Future` sont fondamentaux pour la programmation asynchrone en Dart.

*   **Stream** : Un `Stream` est une séquence de valeurs asynchrones. Il peut émettre zéro, une ou plusieurs valeurs au fil du temps. Les `Stream` sont utilisés pour gérer des événements récurrents, comme les entrées utilisateur ou les données réseau continues.

### Terminologie technique précise

*   **Main Isolate** : L'isolate principal est celui où l'application Dart commence son exécution. Il est généralement responsable de la gestion de l'interface utilisateur dans les applications Flutter et doit rester réactif pour assurer une expérience utilisateur fluide.

*   **Worker Isolate (Isolate de travail)** : Un isolate de travail est un isolate créé explicitement pour effectuer des tâches intensives en CPU ou des opérations bloquantes sans affecter l'isolate principal. Il s'exécute en parallèle avec l'isolate principal.

*   **Message Passing (Passage de messages)** : Le mécanisme par lequel les isolates communiquent. Au lieu de partager des objets en mémoire, les isolates échangent des copies de données ou des objets transférables via des ports. Cela évite les problèmes de synchronisation et de cohérence des données inhérents aux modèles de mémoire partagée.

*   **Event Queue (File d'événements)** : Une file d'attente dans chaque isolate qui contient les événements à traiter. L'event loop de l'isolate traite ces événements un par un dans l'ordre FIFO (First-In, First-Out).

*   **Microtask Queue (File de microtâches)** : Une file d'attente de priorité plus élevée que l'event queue. Les microtâches sont exécutées avant les événements de l'event queue. Elles sont souvent utilisées pour des tâches qui doivent être complétées immédiatement après une opération asynchrone, comme la résolution d'un `Future`.

### Comportement à l'exécution (Runtime behavior) et cycle de vie

Chaque application Dart démarre avec un isolate principal. Cet isolate exécute la fonction `main()` et gère son propre event loop. Lorsque des opérations asynchrones sont rencontrées (par exemple, un `Future` ou un `Stream`), elles sont planifiées pour être exécutées ultérieurement dans l'event loop, permettant au code principal de continuer son exécution sans blocage.

Le cycle de vie d'un isolate de travail commence par sa création via `Isolate.spawn()` ou `Isolate.run()`. Lors de la création, une fonction d'entrée est spécifiée, qui sera exécutée dans le nouvel isolate. Cet isolate a son propre event loop et sa propre mémoire. Il peut communiquer avec l'isolate parent (ou d'autres isolates) via des `SendPort` et `ReceivePort`.

Un isolate de travail peut être de courte durée, exécutant une tâche unique et se terminant une fois la tâche accomplie (comme avec `Isolate.run()`), ou de longue durée, restant actif pour traiter plusieurs messages et effectuer des calculs continus. La terminaison d'un isolate peut être explicite (via `Isolate.exit()`) ou implicite lorsque son event loop n'a plus d'événements à traiter et qu'il n'y a plus de ports ouverts pour recevoir des messages.

### Comportement vis-à-vis du système de types (Type system behavior)

Le système de types de Dart est fortement typé et sûr. Cela s'applique également aux données échangées entre isolates. Lorsque des messages sont envoyés entre isolates, les objets sont sérialisés et désérialisés (ou transférés si possible). Cela signifie que les types des objets sont préservés, et le système de types de Dart garantit que les données reçues correspondent aux types attendus. Les objets complexes sont généralement copiés, ce qui peut entraîner un surcoût de performance pour les très grandes structures de données. Cependant, Dart offre des optimisations pour certains types d'objets (comme les listes de bytes) qui peuvent être transférés efficacement sans copie complète.

### Fonctionnalités linguistiques détaillées avec exemples de code réels et complexes

#### `async` et `await`

Les mots-clés `async` et `await` sont la pierre angulaire de la programmation asynchrone en Dart. Ils permettent d'écrire du code asynchrone qui ressemble à du code synchrone, améliorant ainsi la lisibilité et la maintenabilité.

```dart
import 'dart:io';
import 'dart:convert';

Future<String> readFileContent(String path) async {
  final file = File(path);
  // Simule une opération I/O longue
  await Future.delayed(Duration(seconds: 2)); 
  return await file.readAsString();
}

Future<Map<String, dynamic>> parseJsonFile(String path) async {
  final content = await readFileContent(path);
  return jsonDecode(content) as Map<String, dynamic>;
}

void main() async {
  print('Début de l\'opération asynchrone...');
  try {
    // Création d'un fichier temporaire pour l'exemple
    final tempFile = File('temp_data.json');
    await tempFile.writeAsString('{"name": "Dart", "version": 3.0, "stable": true}');

    final data = await parseJsonFile('temp_data.json');
    print('Données parsées: $data');
    print('Fin de l\'opération asynchrone.');

    await tempFile.delete(); // Nettoyage
  } catch (e) {
    print('Erreur lors du traitement du fichier: $e');
  }
}
```

Dans cet exemple, `await` met en pause l'exécution de la fonction `async` jusqu'à ce que le `Future` soit complété, sans bloquer l'event loop principal. Cela permet à d'autres tâches de s'exécuter pendant l'attente.

#### Isolates pour le parallélisme

Pour les tâches intensives en CPU qui pourraient bloquer l'interface utilisateur, les isolates sont essentiels. L'API `Isolate.run()` simplifie l'exécution de fonctions dans un isolate séparé.

```dart
import 'dart:isolate';

// Fonction intensive en CPU à exécuter dans un isolate séparé
int fibonacci(int n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

void main() async {
  print('Calcul de Fibonacci dans l\'isolate principal...');
  final resultMain = fibonacci(35); // Tâche bloquante si exécutée directement
  print('Fibonacci(35) (main isolate): $resultMain');

  print('Calcul de Fibonacci dans un isolate de travail...');
  // Exécution de la fonction fibonacci dans un isolate séparé
  final resultWorker = await Isolate.run(() => fibonacci(40));
  print('Fibonacci(40) (worker isolate): $resultWorker');

  print('Opérations concurrentes terminées.');
}
```

Cet exemple montre comment `Isolate.run()` permet d'exécuter une fonction coûteuse en calcul (`fibonacci(40)`) dans un isolate séparé, évitant ainsi de bloquer l'isolate principal qui exécute `fibonacci(35)` et d'autres opérations. Le résultat est renvoyé via un `Future`.

Pour une communication bidirectionnelle et des isolates de longue durée, `Isolate.spawn()` est utilisé avec des `SendPort` et `ReceivePort`.

```dart
import 'dart:isolate';
import 'dart:async';

// Message envoyé à l'isolate de travail
class IsolateMessage {
  final SendPort replyPort;
  final String data;

  IsolateMessage(this.replyPort, this.data);
}

// Fonction d'entrée de l'isolate de travail
void workerEntry(SendPort mainSendPort) {
  final receivePort = ReceivePort();
  mainSendPort.send(receivePort.sendPort); // Envoyer le SendPort de l'isolate de travail au main isolate

  receivePort.listen((dynamic message) {
    if (message is IsolateMessage) {
      final result = 'Processed: ${message.data.toUpperCase()}';
      message.replyPort.send(result); // Envoyer le résultat au port de réponse spécifié
    } else if (message == 'shutdown') {
      receivePort.close();
      Isolate.current.kill();
    }
  });
}

void main() async {
  print('Démarrage de l\'isolate principal...');

  final mainReceivePort = ReceivePort();
  final isolate = await Isolate.spawn(workerEntry, mainReceivePort.sendPort);

  // Attendre que l'isolate de travail envoie son SendPort
  final workerSendPort = await mainReceivePort.first as SendPort;

  // Envoyer des messages à l'isolate de travail et recevoir les réponses
  final replyPort1 = ReceivePort();
  workerSendPort.send(IsolateMessage(replyPort1.sendPort, 'hello'));
  print('Réponse 1: ${await replyPort1.first}');
  replyPort1.close();

  final replyPort2 = ReceivePort();
  workerSendPort.send(IsolateMessage(replyPort2.sendPort, 'world'));
  print('Réponse 2: ${await replyPort2.first}');
  replyPort2.close();

  // Arrêter l'isolate de travail
  workerSendPort.send('shutdown');
  isolate.kill();
  mainReceivePort.close();

  print('Isolate principal terminé.');
}
```

Cet exemple illustre une communication bidirectionnelle robuste entre l'isolate principal et un isolate de travail. L'isolate principal envoie des données à traiter, et l'isolate de travail renvoie les résultats. La gestion des ports et la terminaison de l'isolate sont également démontrées.

### Workflows courants et cas d'usage réels

*   **Traitement de données volumineuses** : Parsing de fichiers JSON ou XML de grande taille, traitement d'images ou de vidéos, calculs scientifiques complexes. Ces tâches peuvent être déchargées vers des isolates de travail pour éviter de bloquer l'UI.
*   **Opérations réseau intensives** : Effectuer un grand nombre de requêtes HTTP, télécharger des fichiers volumineux, ou gérer des connexions WebSocket persistantes en arrière-plan.
*   **Traitement en temps réel** : Dans les jeux ou les applications multimédias, les isolates peuvent être utilisés pour la logique de jeu, le rendu graphique ou le traitement audio sans impacter la fluidité de l'interface.
*   **Bases de données locales** : Exécuter des requêtes complexes sur des bases de données locales (comme SQLite) dans un isolate séparé pour maintenir la réactivité de l'application.

### Bonnes pratiques de conception (Best practices)

*   **Utiliser `async`/`await` pour l'asynchronisme, Isolates pour le parallélisme** : Ne pas confondre les deux. `async`/`await` gère les opérations non bloquantes sur un seul thread, tandis que les isolates permettent un véritable parallélisme sur plusieurs cœurs CPU.
*   **Minimiser la communication entre isolates** : Le passage de messages entre isolates a un coût. Il est préférable d'envoyer des blocs de travail importants et de recevoir des résultats agrégés plutôt que d'échanger de nombreux petits messages.
*   **Utiliser `Isolate.run()` pour les tâches simples et courtes** : Pour les calculs CPU-intensifs qui n'ont pas besoin d'une communication complexe ou d'un état persistant, `Isolate.run()` est plus simple et plus efficace.
*   **Gérer le cycle de vie des isolates de longue durée** : Assurez-vous de fermer les `ReceivePort` et de tuer les isolates (`isolate.kill()`) lorsque vous n'en avez plus besoin pour éviter les fuites de ressources.
*   **Sérialisation efficace des messages** : Pour les objets complexes, envisagez des formats de sérialisation efficaces (comme `jsonEncode`/`jsonDecode` ou des bibliothèques comme `protobuf`) pour minimiser le coût du passage de messages.
*   **Gestion des erreurs** : Implémentez des mécanismes robustes de gestion des erreurs dans les isolates de travail et assurez-vous que les erreurs sont correctement propagées à l'isolate appelant.

### Erreurs courantes à éviter (Common mistakes)

| Mauvaise pratique | Bonne pratique |
| :---------------- | :------------- |
| **Partager l'état mutable directement** entre isolates. Cela est impossible en Dart et tenter de le faire mènera à des erreurs de compilation ou d'exécution. | **Communiquer via le passage de messages** en utilisant `SendPort` et `ReceivePort`. Chaque isolate possède sa propre mémoire, garantissant l'isolation. |
| **Bloquer l'isolate principal** avec des opérations synchrones longues, même si elles sont asynchrones. | **Décharger les tâches intensives en CPU** vers des isolates de travail en utilisant `Isolate.run()` ou `Isolate.spawn()`. |
| **Créer trop d'isolates** pour des tâches triviales, ce qui peut entraîner un surcoût de création et de gestion des isolates. | **Évaluer la nécessité d'un isolate** : n'utilisez un isolate que lorsque le bénéfice de la parallélisation l'emporte sur le coût de la création et de la communication. |
| **Oublier de fermer les ports** ou de tuer les isolates de longue durée, ce qui peut entraîner des fuites de mémoire. | **Gérer explicitement le cycle de vie** des isolates et des ports, en utilisant `receivePort.close()` et `isolate.kill()`.

### Techniques avancées et optimisations de bas niveau

*   **`RawReceivePort`** : Pour un contrôle plus fin sur la gestion des messages et des performances, `RawReceivePort` peut être utilisé. Il ne met pas en œuvre `Stream`, ce qui permet une gestion plus directe des callbacks.
*   **`IsolateGroup`** : Les isolates créés avec `Isolate.spawn()` appartiennent au même `IsolateGroup`, ce qui permet des optimisations de performance comme le partage de code. La communication est également plus rapide au sein du même groupe.
*   **Transferable objects** : Certains objets, comme les `TypedData` (par exemple, `Uint8List`), peuvent être transférés entre isolates sans être copiés. Cela réduit considérablement le coût de la communication pour les grandes quantités de données binaires.
*   **`Isolate.spawnUri()`** : Permet de créer un isolate à partir d'un URI, ce qui est utile pour charger du code dynamiquement ou pour des scénarios de plugins. Cependant, il est généralement plus lent que `Isolate.spawn()` car il ne partage pas le même `IsolateGroup`.

### Exemples du monde réel complets et commentés (production-grade)

Considérons un scénario où une application Flutter doit télécharger un fichier volumineux, le décompresser, puis analyser son contenu JSON, tout en maintenant une interface utilisateur fluide.

```dart
import 'dart:io';
import 'dart:convert';
import 'dart:isolate';
import 'dart:async';

// --- Modèle de communication pour l'isolate de travail ---

enum WorkerCommand {
  processFile,
  shutdown,
}

class WorkerRequest {
  final int id;
  final WorkerCommand command;
  final String filePath;
  final SendPort replyPort;

  WorkerRequest(this.id, this.command, this.filePath, this.replyPort);
}

class WorkerResponse {
  final int id;
  final dynamic data;
  final String? error;

  WorkerResponse(this.id, this.data, {this.error});
}

// --- Fonction d'entrée de l'isolate de travail ---

void fileProcessorWorker(SendPort mainSendPort) {
  final workerReceivePort = ReceivePort();
  mainSendPort.send(workerReceivePort.sendPort); // Envoyer le SendPort de l'isolate de travail

  workerReceivePort.listen((dynamic message) async {
    if (message is WorkerRequest) {
      try {
        switch (message.command) {
          case WorkerCommand.processFile:
            final file = File(message.filePath);
            final content = await file.readAsString();
            final decodedJson = jsonDecode(content);
            message.replyPort.send(WorkerResponse(message.id, decodedJson));
            break;
          case WorkerCommand.shutdown:
            workerReceivePort.close();
            Isolate.current.kill();
            break;
        }
      } catch (e) {
        message.replyPort.send(WorkerResponse(message.id, null, error: e.toString()));
      }
    }
  });
}

// --- Classe de gestion de l'isolate dans l'isolate principal ---

class FileProcessingIsolate {
  late Isolate _isolate;
  late SendPort _workerSendPort;
  final ReceivePort _mainReceivePort = ReceivePort();
  int _requestIdCounter = 0;
  final Map<int, Completer<dynamic>> _pendingRequests = {};

  Future<void> spawn() async {
    _isolate = await Isolate.spawn(fileProcessorWorker, _mainReceivePort.sendPort);
    _workerSendPort = await _mainReceivePort.first as SendPort;

    _mainReceivePort.listen((dynamic message) {
      if (message is WorkerResponse) {
        final completer = _pendingRequests.remove(message.id);
        if (completer != null) {
          if (message.error != null) {
            completer.completeError(message.error!);
          } else {
            completer.complete(message.data);
          }
        }
      }
    });
  }

  Future<dynamic> processFile(String filePath) async {
    final requestId = _requestIdCounter++;
    final completer = Completer<dynamic>();
    _pendingRequests[requestId] = completer;

    final replyPort = ReceivePort();
    _workerSendPort.send(WorkerRequest(requestId, WorkerCommand.processFile, filePath, replyPort.sendPort));

    // Attendre la réponse spécifique pour cette requête
    replyPort.listen((response) {
      if (response is WorkerResponse && response.id == requestId) {
        if (response.error != null) {
          completer.completeError(response.error!);
        } else {
          completer.complete(response.data);
        }
        replyPort.close(); // Fermer le port de réponse après utilisation
      }
    });

    return completer.future;
  }

  void shutdown() {
    _workerSendPort.send(WorkerRequest(-1, WorkerCommand.shutdown, '', ReceivePort().sendPort)); // ID -1 pour le shutdown
    _isolate.kill();
    _mainReceivePort.close();
  }
}

void main() async {
  final processor = FileProcessingIsolate();
  await processor.spawn();

  // Créer un fichier temporaire pour l'exemple
  final tempFile = File('large_data.json');
  await tempFile.writeAsString('{"items": ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z"]}');

  print('Début du traitement du fichier...');
  try {
    final result = await processor.processFile('large_data.json');
    print('Résultat du traitement: $result');
  } catch (e) {
    print('Erreur lors du traitement: $e');
  }

  processor.shutdown();
  await tempFile.delete();
  print('Application terminée.');
}
```

Cet exemple de qualité production montre comment gérer des requêtes multiples et des réponses asynchrones entre l'isolate principal et un isolate de travail. Il inclut la gestion des erreurs, l'identification des requêtes/réponses via un `id`, et la fermeture propre des ressources.

### Considérations de performance (Performance considerations)

*   **Coût de création d'isolate** : La création d'un isolate n'est pas gratuite. Elle implique l'allocation de mémoire et la configuration d'un nouvel event loop. Pour des tâches très courtes, le coût de création peut annuler les bénéfices de la parallélisation. `Isolate.run()` est optimisé pour ces cas.
*   **Coût du passage de messages** : La sérialisation et la désérialisation des messages entre isolates ont un coût. Évitez d'envoyer de très petits messages fréquemment. Regroupez les données et envoyez-les en blocs plus importants.
*   **Transfert de mémoire** : Utilisez des objets transférables (comme `Uint8List`) lorsque vous traitez de grandes quantités de données binaires pour éviter les copies coûteuses.
*   **`IsolateGroup`** : Les isolates au sein du même `IsolateGroup` bénéficient de partages de ressources et d'une communication plus rapide. Préférez `Isolate.spawn()` à `Isolate.spawnUri()` lorsque cela est possible.

### Considérations de sécurité (Security considerations)

L'isolation de la mémoire des isolates de Dart est une caractéristique de sécurité fondamentale. Elle empêche l'accès direct à la mémoire d'un autre isolate, éliminant ainsi une classe entière de vulnérabilités liées à la corruption de mémoire ou aux conditions de concurrence non contrôlées. La communication par passage de messages est intrinsèquement plus sûre car elle force une interface bien définie pour l'échange de données.

Cependant, il est important de noter que si un isolate de travail est compromis (par exemple, en exécutant du code non fiable), il peut toujours consommer des ressources CPU ou mémoire de manière excessive, affectant la performance globale de l'application. La validation des données reçues d'autres isolates est cruciale, surtout si ces données proviennent de sources externes ou non fiables.

### Considérations d'évolutivité (Scalability considerations)

Le modèle d'isolates de Dart est intrinsèquement évolutif. En permettant l'exécution de tâches sur plusieurs cœurs CPU, il permet aux applications de tirer parti des architectures matérielles modernes. Pour les applications serveur ou les services backend, la capacité de créer des isolates pour gérer des requêtes concurrentes peut améliorer considérablement le débit et la réactivité.

L'évolutivité est également facilitée par la nature 
non-bloquante de l'event loop, permettant à un seul isolate de gérer un grand nombre d'opérations asynchrones sans nécessiter de threads supplémentaires. Pour les tâches véritablement parallèles, l'ajout d'isolates permet une mise à l'échelle horizontale sur les cœurs disponibles.

### Recommandations pour la mise en production

*   **Surveillance des performances** : Utilisez des outils de profilage (comme Dart DevTools) pour surveiller l'utilisation des isolates, le temps de CPU et la consommation de mémoire. Identifiez les goulots d'étranglement et optimisez la communication entre isolates.
*   **Gestion des erreurs robuste** : Implémentez des mécanismes de gestion des erreurs complets, y compris des `try-catch` dans les isolates de travail et des mécanismes de signalement des erreurs à l'isolate principal.
*   **Tests unitaires et d'intégration** : Testez rigoureusement le comportement des isolates et la communication entre eux pour s'assurer de leur fiabilité et de leur correction.
*   **Optimisation de la sérialisation** : Pour les applications à haute performance, explorez des bibliothèques de sérialisation binaires ou des formats de données optimisés pour réduire la surcharge du passage de messages.
*   **Gestion des ressources** : Assurez-vous que tous les `ReceivePort` sont fermés et que les isolates sont terminés lorsqu'ils ne sont plus nécessaires pour éviter les fuites de ressources et les problèmes de stabilité.

### Références officielles de la documentation Dart, spécifications de langage et ressources GitHub.

*   **Isolates - Dart programming language**: [https://dart.dev/language/isolates](https://dart.dev/language/isolates)
*   **Concurrency in Dart - Dart programming language**: [https://dart.dev/language/concurrency](https://dart.dev/language/concurrency)
*   **Asynchronous programming - Dart programming language**: [https://dart.dev/language/async](https://dart.dev/language/async)
*   **Dart API Documentation (Isolate class)**: [https://api.dart.dev/stable/dart-isolate/Isolate-class.html](https://api.dart.dev/stable/dart-isolate/Isolate-class.html)
*   **Dart API Documentation (SendPort class)**: [https://api.dart.dev/stable/dart-isolate/SendPort-class.html](https://api.dart.dev/stable/dart-isolate/SendPort-class.html)
*   **Dart API Documentation (ReceivePort class)**: [https://api.dart.dev/stable/dart-isolate/ReceivePort-class.html](https://api.dart.dev/stable/dart-isolate/ReceivePort-class.html)
*   **Flutter documentation on Isolates**: [https://docs.flutter.dev/perf/isolates](https://docs.flutter.dev/perf/isolates)
*   **Dart Language Specification**: [https://dart.dev/guides/language/spec](https://dart.dev/guides/language/spec)
*   **Dart GitHub Repository**: [https://github.com/dart-lang/sdk](https://github.com/dart-lang/sdk)
