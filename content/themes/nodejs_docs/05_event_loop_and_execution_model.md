# Node.js
## Event Loop and Execution Model

### 1. Vue d'ensemble et Contexte Historique/Technologique

Le modèle d'exécution de Node.js repose fondamentalement sur une architecture asynchrone et non bloquante, rendue possible par le concept de l'**Event Loop** (boucle d'événements). Contrairement aux serveurs web traditionnels qui créent un nouveau thread pour chaque connexion cliente, Node.js utilise un unique thread JavaScript pour gérer les requêtes concurrentes. Cette approche est une pierre angulaire de sa performance et de son efficacité, en particulier pour les applications à forte intensité d'E/S.

Historiquement, JavaScript a été conçu comme un langage à thread unique pour l'exécution côté client dans les navigateurs. Node.js a étendu cette capacité au côté serveur, en s'appuyant sur le moteur JavaScript V8 de Google Chrome pour l'exécution du code, et sur la bibliothèque **libuv** pour gérer les opérations d'E/S asynchrones. libuv fournit une abstraction multiplateforme pour les mécanismes d'E/S non bloquants du système d'exploitation, tels que `epoll` sur Linux, `kqueue` sur macOS et BSD, et `IOCP` sur Windows [1]. Cette combinaison permet à Node.js de déléguer les opérations coûteuses en temps (comme les accès disque ou réseau) au noyau du système d'exploitation ou à un pool de threads, libérant ainsi le thread JavaScript principal pour traiter d'autres tâches.

Le rôle central de l'Event Loop est de coordonner l'exécution du code JavaScript, la collecte et le traitement des événements, et l'exécution des rappels en attente. Elle permet à Node.js de maintenir une réactivité élevée même sous une charge importante, en évitant que les opérations bloquantes ne figent l'ensemble de l'application.

### 2. Concepts Fondamentaux

Pour comprendre l'Event Loop, plusieurs concepts fondamentaux doivent être maîtrisés :

*   **Programmation Asynchrone** : En Node.js, la plupart des opérations d'E/S sont asynchrones. Cela signifie qu'une opération est lancée, et le contrôle est immédiatement rendu au programme. Une fois l'opération terminée, un **rappel** (callback) est exécuté. Cette approche évite d'attendre la fin d'une opération, permettant au programme de continuer à traiter d'autres tâches.
*   **Non-bloquant** : Une opération non bloquante ne suspend pas l'exécution du thread principal. Elle délègue la tâche et permet au thread de continuer. L'Event Loop est le mécanisme qui orchestre cette nature non bloquante.
*   **Pile d'Appels (Call Stack)** : C'est une structure de données qui enregistre l'ordre dans lequel les fonctions sont appelées. Lorsque le thread JavaScript exécute une fonction, elle est ajoutée à la pile. Une fois la fonction terminée, elle est retirée de la pile.
*   **File d'Attente de Rappels (Callback Queue / Task Queue)** : C'est une file d'attente où les rappels des opérations asynchrones terminées sont placés, attendant d'être exécutés par l'Event Loop.
*   **Microtask Queue (File d'Attente de Microtâches)** : Une file d'attente de priorité plus élevée que la file de rappels, utilisée pour les promesses (`Promise.then()`, `Promise.catch()`, `Promise.finally()`) et `process.nextTick()`. Les microtâches sont exécutées avant les macrotâches (rappels de l'Event Loop) entre chaque phase de la boucle d'événements.

L'Event Loop est le chef d'orchestre qui, une fois la pile d'appels vide, vérifie la file d'attente de microtâches, puis la file d'attente de rappels, et pousse les fonctions de rappel vers la pile d'appels pour exécution.

### 3. Terminologie

| Terme | Définition |
| :--- | :--- |
| **Event Loop** | Mécanisme central de Node.js qui gère l'exécution asynchrone en déléguant les opérations d'E/S au système d'exploitation et en exécutant les rappels correspondants lorsqu'ils sont prêts. |
| **libuv** | Bibliothèque C multiplateforme qui fournit à Node.js son Event Loop et son pool de threads pour les opérations d'E/S asynchrones. |
| **Call Stack** | Structure de données LIFO (Last In, First Out) qui garde la trace de l'exécution des fonctions synchrones. |
| **Callback Queue** | File d'attente FIFO (First In, First Out) où les rappels des opérations asynchrones terminées attendent d'être exécutés par l'Event Loop. |
| **Microtask Queue** | File d'attente prioritaire pour les rappels de promesses et `process.nextTick()`, exécutée avant la Callback Queue. |
| **Non-blocking I/O** | Opérations d'entrée/sortie qui ne bloquent pas l'exécution du thread principal, permettant à d'autres tâches de s'exécuter en attendant. |
| **Thread Pool** | Ensemble de threads gérés par libuv, utilisés pour exécuter des tâches qui ne peuvent pas être gérées de manière asynchrone par le système d'exploitation (par exemple, certaines opérations sur les fichiers ou la cryptographie). |

### 4. Mécanismes Internes

Le fonctionnement interne de l'Event Loop de Node.js est intimement lié à **libuv**, une bibliothèque C multiplateforme qui gère les opérations asynchrones d'E/S. L'Event Loop de Node.js est implémentée par libuv et se compose de plusieurs phases distinctes, exécutées de manière cyclique [1].

Chaque itération de l'Event Loop est une séquence de phases, chacune ayant sa propre file d'attente de rappels (callbacks) à exécuter. Lorsque l'Event Loop entre dans une phase, elle exécute les opérations spécifiques à cette phase, puis traite les rappels de sa file d'attente jusqu'à ce qu'elle soit vide ou qu'une limite maximale de rappels ait été atteinte. Ensuite, elle passe à la phase suivante.

Les phases principales de l'Event Loop sont (dans l'ordre d'exécution) [1] :

1.  **`timers`** : Cette phase exécute les rappels planifiés par `setTimeout()` et `setInterval()`. Il est important de noter que ces rappels s'exécutent après un seuil de temps spécifié, et non à un moment exact. Les rappels peuvent être retardés par l'exécution d'autres opérations.
2.  **`pending callbacks`** : Exécute les rappels de certaines opérations système différées à la prochaine itération de la boucle, comme les erreurs TCP (`ECONNREFUSED`).
3.  **`idle, prepare`** : Utilisées uniquement en interne par Node.js.
4.  **`poll`** : C'est la phase la plus cruciale. Elle a deux fonctions principales :
    *   Calculer combien de temps elle doit bloquer et interroger les E/S.
    *   Traiter les événements dans sa file d'attente. Si la file d'attente `poll` n'est pas vide, l'Event Loop exécute les rappels de manière synchrone jusqu'à épuisement de la file ou atteinte d'une limite. Si la file d'attente `poll` est vide, l'Event Loop vérifie si des scripts ont été planifiés par `setImmediate()`. Si c'est le cas, elle passe à la phase `check`. Sinon, elle attend que des rappels soient ajoutés à la file d'attente, puis les exécute. Une fois la file `poll` vide, l'Event Loop vérifie les timers dont le seuil de temps a été atteint et, si nécessaire, revient à la phase `timers`.
5.  **`check`** : Cette phase permet l'exécution des rappels planifiés par `setImmediate()`. Ces rappels sont exécutés immédiatement après la phase `poll`.
6.  **`close callbacks`** : Exécute les rappels de fermeture, par exemple `socket.on('close', ...)`, si un socket ou un handle est fermé brusquement.

Entre chaque exécution de l'Event Loop, Node.js vérifie s'il attend des E/S asynchrones ou des timers et s'arrête proprement s'il n'y en a plus.

#### `process.nextTick()` et les Microtâches

`process.nextTick()` n'est pas techniquement une partie de l'Event Loop. Les rappels passés à `process.nextTick()` sont traités dans une file d'attente distincte appelée **`nextTickQueue`** (ou file d'attente de microtâches). Cette file est traitée après l'achèvement de l'opération JavaScript en cours, mais avant que l'Event Loop ne passe à la phase suivante [1]. Cela signifie que les rappels `nextTick` ont une priorité très élevée et peuvent potentiellement "affamer" l'Event Loop si des appels récursifs à `process.nextTick()` sont effectués, empêchant la boucle d'atteindre la phase `poll`.

> "Looking back at our diagram, any time you call `process.nextTick()` in a given phase, all callbacks passed to `process.nextTick()` will be resolved before the event loop continues. This can create some bad situations because it allows you to 'starve' your I/O by making recursive `process.nextTick()` calls, which prevents the event loop from reaching the poll phase." [1]

### 5. Comportement à l'Exécution

Le comportement à l'exécution de Node.js est caractérisé par son modèle mono-thread pour l'exécution du code JavaScript, combiné à un pool de threads (géré par libuv) pour les opérations bloquantes.

**Gestion de la mémoire :**
Node.js utilise le moteur V8, qui gère la mémoire via un processus de **Garbage Collection** (ramasse-miettes). Le Garbage Collector s'exécute périodiquement pour libérer la mémoire allouée aux objets qui ne sont plus référencés. Bien que le Garbage Collection soit généralement efficace, des fuites de mémoire peuvent survenir si des références à des objets sont conservées inutilement (par exemple, dans des fermetures ou des variables globales).

**Cycle de vie :**
1.  **Initialisation :** Node.js démarre, initialise l'Event Loop, et exécute le script principal.
2.  **Exécution :** Le script principal peut planifier des timers, effectuer des appels d'API asynchrones, ou appeler `process.nextTick()`.
3.  **Boucle d'événements :** Une fois le script principal terminé, l'Event Loop commence à traiter les phases décrites précédemment.
4.  **Terminaison :** L'Event Loop continue de tourner tant qu'il y a des opérations asynchrones en attente (timers, connexions réseau, etc.). Lorsqu'il n'y a plus d'opérations en attente, le processus Node.js se termine proprement.

### 6. Principes d'Architecture Logicielle

L'architecture de Node.js favorise certains principes de conception :

*   **Event-Driven Architecture (Architecture Orientée Événements) :** Le flux de contrôle est déterminé par des événements (requêtes HTTP, connexions de base de données, etc.). Les composants réagissent à ces événements via des rappels ou des écouteurs d'événements.
*   **Asynchronous Programming (Programmation Asynchrone) :** L'utilisation intensive de rappels, de promesses et de `async/await` pour gérer les opérations d'E/S sans bloquer le thread principal.
*   **Single Responsibility Principle (Principe de Responsabilité Unique) :** Les modules et les fonctions doivent avoir une seule responsabilité bien définie, ce qui facilite la composition et la réutilisation du code.
*   **Microservices :** La légèreté et la rapidité de démarrage de Node.js en font un excellent choix pour l'architecture en microservices, où les applications sont décomposées en petits services indépendants communiquant via des API.

### 7. Flux de Travail et Cas d'Usage Typiques

Node.js excelle dans les scénarios impliquant de nombreuses opérations d'E/S concurrentes et peu de calculs intensifs (CPU-bound).

**Cas d'usage typiques :**
*   **API RESTful et GraphQL :** Création de serveurs web légers et performants pour servir des données aux applications clientes.
*   **Applications en Temps Réel :** Applications de chat, jeux multijoueurs, outils de collaboration en direct (utilisant des WebSockets comme Socket.io).
*   **Streaming de Données :** Traitement de flux de données continus (audio, vidéo, logs) sans charger l'intégralité des données en mémoire.
*   **Single Page Applications (SPA) :** Serveurs backend pour les applications frontend (React, Angular, Vue) gérant le rendu côté serveur (SSR) ou les API.
*   **Outils en Ligne de Commande (CLI) :** Création d'outils de développement et d'automatisation.

**Flux de travail typique (ex: Serveur HTTP) :**
1.  Le serveur écoute sur un port spécifique.
2.  Une requête HTTP entrante déclenche un événement.
3.  L'Event Loop place le rappel associé à cet événement dans la file d'attente.
4.  Le rappel est exécuté, traitant la requête (par exemple, interrogeant une base de données de manière asynchrone).
5.  Pendant que la base de données traite la requête, l'Event Loop est libre de traiter d'autres requêtes entrantes.
6.  Une fois la réponse de la base de données reçue, un nouveau rappel est placé dans la file d'attente pour envoyer la réponse HTTP au client.

### 8. Bonnes Pratiques

Pour tirer le meilleur parti de l'Event Loop et éviter les problèmes de performance, il est crucial de suivre certaines bonnes pratiques :

*   **Ne pas bloquer l'Event Loop :** Évitez les opérations synchrones coûteuses en temps (calculs intensifs, lectures de fichiers synchrones) dans le thread principal. Utilisez des Worker Threads ou des processus enfants pour les tâches CPU-bound.
*   **Utiliser `async/await` :** Privilégiez `async/await` pour gérer le code asynchrone de manière plus lisible et éviter le "callback hell" (l'enfer des rappels).
*   **Gérer les erreurs asynchrones :** Assurez-vous de toujours gérer les erreurs dans les promesses (avec `.catch()`) et les blocs `try/catch` avec `async/await` pour éviter les plantages inattendus du processus.
*   **Comprendre `process.nextTick()` vs `setImmediate()` :** Utilisez `setImmediate()` si vous souhaitez exécuter un rappel après la phase `poll` (idéal pour différer une tâche sans bloquer les E/S). Utilisez `process.nextTick()` avec précaution, uniquement lorsque vous devez exécuter un rappel immédiatement après l'opération en cours, avant que l'Event Loop ne continue.
*   **Surveiller les performances :** Utilisez des outils de profilage (comme le profiler intégré de Node.js ou des outils tiers) pour identifier les goulots d'étranglement et les fuites de mémoire.

### 9. Erreurs Courantes

*   **Bloquer l'Event Loop avec des calculs lourds :** Exécuter une boucle `while` très longue ou un algorithme complexe dans le thread principal empêchera l'Event Loop de traiter d'autres événements, rendant l'application insensible.
    *   *Solution :* Déplacer ces calculs vers des Worker Threads.
*   **Oublier de gérer les rejets de promesses :** Les promesses rejetées non gérées (Unhandled Promise Rejections) peuvent entraîner la terminaison du processus Node.js (selon la version et la configuration).
    *   *Solution :* Toujours attacher un `.catch()` ou utiliser `try/catch` avec `await`.
*   **Abuser de `process.nextTick()` :** Des appels récursifs à `process.nextTick()` peuvent créer une boucle infinie de microtâches, empêchant l'Event Loop de passer à la phase `poll` et "affamant" les opérations d'E/S.
    *   *Solution :* Utiliser `setImmediate()` pour différer l'exécution sans bloquer l'Event Loop.
*   **Utiliser des API synchrones en production :** Les méthodes comme `fs.readFileSync()` bloquent le thread principal.
    *   *Solution :* Utiliser les versions asynchrones (`fs.readFile()` ou `fs.promises.readFile()`).

### 10. Techniques Avancées

*   **Worker Threads :** Introduits pour gérer les tâches CPU-bound, les Worker Threads permettent d'exécuter du code JavaScript en parallèle dans des threads séparés, partageant la mémoire via des `SharedArrayBuffer`.
*   **Clustering :** Le module `cluster` permet de créer des processus enfants (workers) qui partagent le même port serveur, permettant d'utiliser tous les cœurs du processeur pour gérer les requêtes entrantes.
*   **Streams :** Les streams permettent de traiter les données par morceaux (chunks) au fur et à mesure qu'elles sont disponibles, ce qui est très efficace pour la mémoire lors du traitement de gros fichiers ou de flux réseau.
*   **Optimisation de V8 :** Comprendre comment V8 optimise le code (par exemple, en évitant les changements de forme d'objet ou le polymorphisme) peut améliorer les performances des applications critiques.

### 11. Exemples Concrets

Voici un exemple illustrant l'ordre d'exécution des différentes phases de l'Event Loop et des microtâches :

```javascript
const fs = require('fs');

console.log('1. Début du script (Synchrone)');

setTimeout(() => {
  console.log('2. setTimeout (Phase Timers)');
}, 0);

setImmediate(() => {
  console.log('3. setImmediate (Phase Check)');
});

process.nextTick(() => {
  console.log('4. process.nextTick (Microtask Queue)');
});

Promise.resolve().then(() => {
  console.log('5. Promise.then (Microtask Queue)');
});

fs.readFile(__filename, () => {
  console.log('6. fs.readFile callback (Phase Poll)');
  
  setTimeout(() => {
    console.log('7. setTimeout dans readFile (Phase Timers)');
  }, 0);
  
  setImmediate(() => {
    console.log('8. setImmediate dans readFile (Phase Check)');
  });
  
  process.nextTick(() => {
    console.log('9. process.nextTick dans readFile (Microtask Queue)');
  });
});

console.log('10. Fin du script (Synchrone)');
```

**Ordre de sortie attendu :**
1.  `1. Début du script (Synchrone)`
2.  `10. Fin du script (Synchrone)`
3.  `4. process.nextTick (Microtask Queue)`
4.  `5. Promise.then (Microtask Queue)`
5.  `2. setTimeout (Phase Timers)` (L'ordre entre setTimeout et setImmediate au niveau supérieur peut varier selon les performances du système)
6.  `3. setImmediate (Phase Check)`
7.  `6. fs.readFile callback (Phase Poll)`
8.  `9. process.nextTick dans readFile (Microtask Queue)`
9.  `8. setImmediate dans readFile (Phase Check)` (Dans un cycle d'E/S, setImmediate s'exécute toujours avant setTimeout)
10. `7. setTimeout dans readFile (Phase Timers)`

### 12. Considérations de Performance

*   **CPU :** Node.js n'est pas adapté aux tâches intensives en CPU sur le thread principal. Ces tâches bloquent l'Event Loop. Utilisez des Worker Threads pour ces opérations.
*   **Mémoire :** Surveillez l'utilisation de la mémoire pour éviter les fuites. Les fermetures (closures) mal gérées sont une cause fréquente de fuites de mémoire en JavaScript.
*   **I/O :** Node.js excelle dans les opérations d'E/S. Assurez-vous d'utiliser des API asynchrones pour maximiser le débit.

### 13. Considérations de Sécurité

*   **Déni de Service (DoS) par blocage de l'Event Loop :** Un attaquant peut envoyer des requêtes conçues pour déclencher des calculs lourds ou des expressions régulières inefficaces (ReDoS), bloquant ainsi l'Event Loop et rendant le serveur indisponible.
*   **Atténuations :**
    *   Valider et limiter la taille des entrées utilisateur.
    *   Utiliser des bibliothèques pour se protéger contre le ReDoS.
    *   Déplacer les tâches lourdes vers des Worker Threads.
    *   Mettre en place des limites de taux (rate limiting).

### 14. Considérations de Scalabilité

*   **Scale-up (Vertical) :** Augmenter les ressources (CPU, RAM) du serveur. Node.js peut en tirer parti, mais un seul processus ne peut utiliser qu'un seul cœur CPU.
*   **Scale-out (Horizontal) :**
    *   **Cluster Module :** Permet de créer plusieurs processus Node.js sur une même machine pour utiliser tous les cœurs.
    *   **Load Balancing :** Utiliser un équilibreur de charge (comme Nginx ou HAProxy) pour distribuer le trafic entre plusieurs instances de l'application Node.js réparties sur plusieurs serveurs.
    *   **Microservices :** Découper l'application en services plus petits et indépendants, qui peuvent être mis à l'échelle individuellement.

### 15. Recommandations pour la Production

*   **Utiliser un gestionnaire de processus :** Utilisez des outils comme PM2 ou systemd pour gérer les processus Node.js, assurer leur redémarrage en cas de plantage et faciliter le déploiement en cluster.
*   **Logging et Monitoring :** Mettez en place une journalisation structurée (par exemple, avec Winston ou Pino) et utilisez des outils de surveillance (APM) pour suivre les performances, l'utilisation de la mémoire et l'état de l'Event Loop.
*   **Gestion des erreurs non interceptées :** Écoutez les événements `uncaughtException` et `unhandledRejection` pour enregistrer l'erreur et redémarrer le processus proprement, car l'état de l'application peut être instable.
*   **Variables d'environnement :** Utilisez `NODE_ENV=production` pour activer les optimisations de performance dans Node.js et de nombreuses bibliothèques (comme Express).

### 16. Références Officielles

[1] [The Node.js Event Loop, Timers, and process.nextTick()](https://nodejs.org/en/docs/guides/event-loop-timers-and-nexttick/)
[2] [libuv Design Overview](https://docs.libuv.org/en/v1.x/design.html)
[3] [Node.js Cluster Module](https://nodejs.org/api/cluster.html)
[4] [Node.js Worker Threads](https://nodejs.org/api/worker_threads.html)
