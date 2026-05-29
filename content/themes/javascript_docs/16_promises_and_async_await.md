# JavaScript
## Promises and Async/Await

L'évolution de JavaScript, passant d'un simple langage de script pour navigateurs à une plateforme robuste pour le développement d'applications complexes, a nécessité des mécanismes sophistiqués pour gérer les opérations asynchrones. Historiquement, les développeurs s'appuyaient sur des fonctions de rappel (callbacks), ce qui conduisait souvent à un code difficile à maintenir, connu sous le nom de "callback hell" ou "pyramid of doom". L'introduction des Promesses (Promises) dans ECMAScript 2015 (ES6) et de la syntaxe `async/await` dans ECMAScript 2017 (ES8) a fondamentalement transformé la manière dont le code asynchrone est écrit, lu et maintenu en JavaScript [1] [2].

Ce chapitre explore en profondeur les concepts, les mécanismes internes, les API, les meilleures pratiques et les considérations de performance liés aux Promesses et à `async/await`.

### Overview

En JavaScript, l'exécution est intrinsèquement mono-thread (single-threaded), ce qui signifie qu'une seule opération peut être exécutée à la fois dans le thread principal. Pour éviter de bloquer ce thread lors d'opérations longues telles que les requêtes réseau, les accès au système de fichiers ou les temporisateurs, JavaScript utilise un modèle d'exécution asynchrone basé sur une boucle d'événements (event loop) [1].

Une **Promesse** est un objet qui représente l'achèvement (ou l'échec) éventuel d'une opération asynchrone et sa valeur résultante [1]. Elle agit comme un mandataire (proxy) pour une valeur qui n'est pas nécessairement connue au moment de la création de la promesse. Au lieu de renvoyer immédiatement la valeur finale, la méthode asynchrone renvoie une promesse de fournir la valeur à un moment donné dans le futur.

La syntaxe **`async/await`** est une surcouche syntaxique (syntactic sugar) construite par-dessus les Promesses. Elle permet d'écrire du code asynchrone qui ressemble et se comporte comme du code synchrone, rendant le flux de contrôle beaucoup plus intuitif et facilitant la gestion des erreurs via les blocs `try/catch` standard [2].

### Core concepts

Pour maîtriser la programmation asynchrone moderne en JavaScript, il est essentiel de comprendre les concepts fondamentaux qui sous-tendent les Promesses.

#### Les états d'une Promesse

Une Promesse existe toujours dans l'un des trois états mutuellement exclusifs :

| État | Description | Signification |
| :--- | :--- | :--- |
| **Pending** (En attente) | L'état initial. L'opération asynchrone n'est ni terminée avec succès ni échouée. | La valeur finale n'est pas encore disponible. |
| **Fulfilled** (Tenue/Résolue) | L'opération asynchrone s'est terminée avec succès. | La promesse a une valeur résultante. |
| **Rejected** (Rejetée) | L'opération asynchrone a échoué. | La promesse a une raison d'échec (généralement un objet `Error`). |

Une fois qu'une promesse passe de l'état *pending* à *fulfilled* ou *rejected*, elle est considérée comme **settled** (acquittée). Cet état est final ; une promesse ne peut pas changer d'état une fois qu'elle est acquittée, garantissant ainsi l'immuabilité du résultat [1].

#### Thenables

Le terme **thenable** désigne tout objet ou fonction qui possède une méthode `then()`. Toutes les Promesses sont des thenables, mais tous les thenables ne sont pas nécessairement des Promesses natives. Ce concept est crucial pour l'interopérabilité, car il permet aux Promesses natives de JavaScript de fonctionner de manière transparente avec d'autres bibliothèques de promesses (comme Bluebird ou Q) qui implémentent la spécification Promises/A+ [1].

> "To interoperate with the existing Promise implementations, the language allows using thenables in place of promises. For example, `Promise.resolve` will not only resolve promises, but also trace thenables." [1]

### Terminology

La terminologie autour des Promesses peut parfois prêter à confusion. Voici les définitions précises des termes couramment utilisés :

*   **Resolve (Résoudre)** : L'action de déterminer le destin d'une promesse. Résoudre une promesse ne signifie pas nécessairement la tenir (fulfill). Une promesse peut être résolue avec une autre promesse, auquel cas elle adoptera l'état de cette dernière.
*   **Fulfill (Tenir)** : L'action de terminer avec succès l'opération asynchrone, fournissant une valeur.
*   **Reject (Rejeter)** : L'action de signaler l'échec de l'opération asynchrone, fournissant une raison (erreur).
*   **Settle (Acquitter)** : L'état d'une promesse qui n'est plus en attente (pending), c'est-à-dire qu'elle est soit tenue, soit rejetée.
*   **Executor (Exécuteur)** : La fonction passée au constructeur `new Promise()`. Elle est exécutée immédiatement et de manière synchrone, et reçoit deux fonctions en arguments : `resolve` et `reject`.

### Internal mechanics

Comprendre comment JavaScript gère les Promesses en coulisses est essentiel pour écrire du code performant et éviter les comportements inattendus.

#### La file d'attente des microtâches (Microtask Queue)

JavaScript gère l'exécution asynchrone via la boucle d'événements (Event Loop), qui coordonne différentes files d'attente. Les callbacks des Promesses (ceux passés à `.then()`, `.catch()`, et `.finally()`) ne sont pas exécutés immédiatement lorsque la promesse est acquittée. Au lieu de cela, ils sont placés dans la **Microtask Queue** (ou Job Queue) [1].

La Microtask Queue a une priorité plus élevée que la Macrotask Queue (qui gère les événements comme `setTimeout`, `setInterval`, ou les événements DOM). À la fin de chaque cycle d'exécution synchrone, et avant de passer à la prochaine macrotâche, le moteur JavaScript vide entièrement la Microtask Queue. Cela garantit que les callbacks de promesses sont exécutés le plus tôt possible après la fin du code synchrone en cours, mais toujours de manière asynchrone [1].

#### L'exécution de async/await

Lorsqu'une fonction est déclarée avec le mot-clé `async`, elle renvoie implicitement une Promesse. Si la fonction renvoie une valeur non-promesse, cette valeur est automatiquement enveloppée dans une promesse résolue via `Promise.resolve()` [2].

Le mot-clé `await` suspend l'exécution de la fonction asynchrone jusqu'à ce que la promesse attendue soit acquittée. Pendant cette suspension, le contrôle est rendu au contexte appelant, permettant au thread principal de continuer à exécuter d'autres tâches. Une fois la promesse acquittée, l'exécution de la fonction asynchrone reprend là où elle s'était arrêtée. Le code situé après un `await` peut être conceptuellement considéré comme le callback d'un `.then()` attaché à la promesse attendue [2].

### ECMAScript standards & Language evolution

L'intégration des Promesses et de `async/await` dans JavaScript s'est faite par étapes, reflétant l'évolution des besoins de la communauté des développeurs.

1.  **ECMAScript 2015 (ES6)** : Introduction officielle de l'objet global `Promise`. Avant cela, les développeurs utilisaient des bibliothèques tierces basées sur la spécification Promises/A+. L'implémentation native a standardisé le comportement et amélioré les performances.
2.  **ECMAScript 2017 (ES8)** : Introduction des mots-clés `async` et `await`. Cette évolution majeure a permis d'écrire du code asynchrone de manière déclarative, réduisant considérablement la complexité visuelle des chaînes de promesses.
3.  **ECMAScript 2018 (ES9)** : Introduction de l'itération asynchrone avec `for await...of`, permettant de parcourir des itérables asynchrones (comme les flux de données).
4.  **ECMAScript 2020 (ES11)** : Ajout de `Promise.allSettled()`, offrant un moyen de gérer plusieurs promesses indépendamment de leur succès ou de leur échec.
5.  **ECMAScript 2021 (ES12)** : Ajout de `Promise.any()`, qui se résout dès qu'une des promesses est tenue.
6.  **ECMAScript 2022 (ES13)** : Introduction du Top-level `await`, permettant d'utiliser `await` en dehors des fonctions asynchrones dans les modules JavaScript, simplifiant l'initialisation asynchrone des modules.
7.  **ECMAScript 2024 (ES15)** : Ajout de `Promise.withResolvers()`, une méthode utilitaire pour créer une promesse et extraire ses fonctions de résolution et de rejet dans le même espace de noms.

### Syntax and APIs

L'API des Promesses offre un ensemble riche de méthodes pour créer, manipuler et combiner des opérations asynchrones.

#### Création de Promesses

La méthode la plus fondamentale consiste à utiliser le constructeur `Promise` :

```javascript
const myPromise = new Promise((resolve, reject) => {
  // Opération asynchrone (ex: requête réseau, temporisateur)
  setTimeout(() => {
    const success = true;
    if (success) {
      resolve("Opération réussie !");
    } else {
      reject(new Error("L'opération a échoué."));
    }
  }, 1000);
});
```

Il existe également des méthodes statiques pour créer des promesses déjà acquittées :

*   `Promise.resolve(value)` : Renvoie une promesse tenue avec la valeur donnée. Si la valeur est un thenable, la promesse suivra ce thenable [1].
*   `Promise.reject(reason)` : Renvoie une promesse rejetée avec la raison donnée [1].

#### Méthodes d'instance

Les instances de `Promise` disposent de trois méthodes principales pour attacher des callbacks :

*   `Promise.prototype.then(onFulfilled, onRejected)` : Attache des callbacks pour la résolution et/ou le rejet. Renvoie une nouvelle promesse, permettant le chaînage [1].
*   `Promise.prototype.catch(onRejected)` : Un raccourci pour `.then(null, onRejected)`. Utilisé pour gérer les erreurs dans la chaîne [1].
*   `Promise.prototype.finally(onFinally)` : Attache un callback qui sera exécuté que la promesse soit tenue ou rejetée. Utile pour le nettoyage (ex: masquer un indicateur de chargement) [1].

#### Méthodes de concurrence (Static Methods)

La classe `Promise` propose quatre méthodes statiques pour gérer l'exécution concurrente de plusieurs promesses [1] :

| Méthode | Comportement de Résolution | Comportement de Rejet | Cas d'usage typique |
| :--- | :--- | :--- | :--- |
| `Promise.all(iterable)` | Se résout avec un tableau de toutes les valeurs quand **toutes** les promesses sont tenues. | Se rejette immédiatement si **une seule** promesse est rejetée (fail-fast). | Attendre que plusieurs opérations indépendantes soient toutes terminées avec succès. |
| `Promise.allSettled(iterable)` | Se résout avec un tableau d'objets décrivant l'issue de chaque promesse, quand **toutes** sont acquittées. | Ne se rejette jamais (sauf si l'itérable est invalide). | Exécuter plusieurs opérations et collecter tous les résultats, indépendamment des échecs individuels. |
| `Promise.race(iterable)` | Se résout avec la valeur de la **première** promesse tenue. | Se rejette avec la raison de la **première** promesse rejetée. | Implémenter un délai d'attente (timeout) pour une opération asynchrone. |
| `Promise.any(iterable)` | Se résout avec la valeur de la **première** promesse tenue. | Se rejette avec une `AggregateError` si **toutes** les promesses sont rejetées. | Interroger plusieurs miroirs d'une API et utiliser la première réponse réussie. |

#### Syntaxe async/await

La syntaxe `async/await` simplifie l'utilisation des promesses :

```javascript
async function fetchData(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Erreur HTTP: ${response.status}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Échec de la récupération des données:", error);
    throw error; // Relancer l'erreur si nécessaire
  } finally {
    console.log("Opération de récupération terminée.");
  }
}
```

### Common workflows

Les Promesses et `async/await` sont au cœur de nombreux flux de travail quotidiens en JavaScript.

#### Chaînage séquentiel

Lorsque des opérations asynchrones dépendent les unes des autres, elles doivent être exécutées séquentiellement.

**Avec les Promesses :**
```javascript
fetchUser(userId)
  .then(user => fetchUserPosts(user.id))
  .then(posts => fetchPostComments(posts[0].id))
  .then(comments => console.log(comments))
  .catch(error => console.error("Erreur dans la chaîne:", error));
```

**Avec async/await :**
```javascript
async function getUserComments(userId) {
  try {
    const user = await fetchUser(userId);
    const posts = await fetchUserPosts(user.id);
    const comments = await fetchPostComments(posts[0].id);
    console.log(comments);
  } catch (error) {
    console.error("Erreur dans la séquence:", error);
  }
}
```

#### Exécution concurrente

Lorsque des opérations sont indépendantes, elles doivent être exécutées simultanément pour optimiser les performances.

```javascript
async function getDashboardData(userId) {
  try {
    // Démarrage simultané des requêtes
    const userPromise = fetchUser(userId);
    const statsPromise = fetchStats();
    const notificationsPromise = fetchNotifications(userId);

    // Attente de la résolution de toutes les promesses
    const [user, stats, notifications] = await Promise.all([
      userPromise,
      statsPromise,
      notificationsPromise
    ]);

    return { user, stats, notifications };
  } catch (error) {
    console.error("Erreur lors du chargement du tableau de bord:", error);
  }
}
```

### Best practices

Pour écrire un code asynchrone robuste et maintenable, plusieurs meilleures pratiques doivent être suivies :

1.  **Toujours retourner ou attendre (await) les promesses** : Dans une fonction asynchrone, si vous appelez une autre fonction asynchrone, assurez-vous de retourner sa promesse ou d'utiliser `await`. Oublier de le faire peut entraîner des promesses "flottantes" (floating promises) dont les erreurs ne seront pas capturées.
2.  **Préférer async/await pour la lisibilité** : Bien que `.then()` et `.catch()` soient parfaitement valides, `async/await` offre généralement un code plus lisible, en particulier pour les flux de contrôle complexes impliquant des conditions ou des boucles.
3.  **Gérer les erreurs de manière exhaustive** : Utilisez toujours des blocs `try/catch` avec `async/await` ou attachez un `.catch()` à la fin de vos chaînes de promesses. Les rejets de promesses non gérés (Unhandled Promise Rejections) sont une source fréquente de bugs silencieux et peuvent faire planter les applications Node.js.
4.  **Utiliser Promise.all pour la concurrence** : Ne bloquez pas l'exécution séquentiellement avec `await` si les opérations sont indépendantes. Utilisez `Promise.all()` pour les exécuter en parallèle et réduire le temps d'exécution total [2].
5.  **Éviter le mélange des styles** : Essayez de maintenir une cohérence dans votre base de code. Ne mélangez pas inutilement les callbacks traditionnels, les chaînes `.then()` et `async/await` dans la même fonction.

### Common mistakes and anti-patterns

Plusieurs anti-patterns courants peuvent compromettre la qualité du code asynchrone :

#### L'enfer des Promesses (Promise Hell)

Bien que les Promesses aient été conçues pour résoudre le "callback hell", il est possible de recréer une structure similaire en imbriquant inutilement les appels `.then()`.

**Anti-pattern :**
```javascript
fetchData().then(data => {
  processData(data).then(result => {
    saveData(result).then(() => {
      console.log("Terminé");
    });
  });
});
```

**Correction :** Retourner les promesses pour aplatir la chaîne.
```javascript
fetchData()
  .then(data => processData(data))
  .then(result => saveData(result))
  .then(() => console.log("Terminé"));
```

#### Oublier de gérer les erreurs dans les callbacks asynchrones

Si une erreur est levée à l'intérieur d'un callback asynchrone (comme `setTimeout`) au sein d'une promesse, elle ne sera pas capturée par le mécanisme de rejet de la promesse.

**Anti-pattern :**
```javascript
const myPromise = new Promise((resolve, reject) => {
  setTimeout(() => {
    throw new Error("Cette erreur ne sera pas capturée par la promesse !");
  }, 1000);
});
```

**Correction :** Utiliser explicitement `reject()`.
```javascript
const myPromise = new Promise((resolve, reject) => {
  setTimeout(() => {
    try {
      // Code pouvant générer une erreur
      reject(new Error("Erreur gérée correctement."));
    } catch (error) {
      reject(error);
    }
  }, 1000);
});
```

#### L'exécution séquentielle inutile avec await

C'est l'une des erreurs les plus fréquentes avec `async/await`.

**Anti-pattern :**
```javascript
async function loadData() {
  const users = await fetchUsers(); // Attend 2 secondes
  const posts = await fetchPosts(); // Attend 2 secondes supplémentaires
  // Temps total : 4 secondes
}
```

**Correction :** Utiliser `Promise.all()` pour une exécution concurrente.
```javascript
async function loadData() {
  const [users, posts] = await Promise.all([fetchUsers(), fetchPosts()]);
  // Temps total : 2 secondes (le temps de la requête la plus longue)
}
```

### Advanced techniques

Pour les développeurs expérimentés, JavaScript offre des techniques avancées pour manipuler l'asynchronisme.

#### Itération asynchrone (for await...of)

La boucle `for await...of` permet d'itérer sur des objets itérables asynchrones, tels que les flux de lecture (Readable Streams) dans Node.js ou les générateurs asynchrones.

```javascript
async function processStream(stream) {
  for await (const chunk of stream) {
    console.log("Morceau de données reçu :", chunk);
  }
  console.log("Fin du flux.");
}
```

#### Top-level await

Introduit dans ES2022, le Top-level `await` permet d'utiliser le mot-clé `await` à la racine d'un module JavaScript, sans avoir besoin de l'envelopper dans une fonction asynchrone. Cela est particulièrement utile pour l'initialisation de modules qui dépendent de ressources asynchrones (comme le chargement de configurations ou la connexion à une base de données).

```javascript
// db-connection.js
import { connectToDatabase } from './db-utils.js';

// L'exportation attendra que la connexion soit établie
export const db = await connectToDatabase();
```

#### Annulation de Promesses avec AbortController

Les Promesses natives ne possèdent pas de mécanisme intégré d'annulation. Cependant, l'API Web `AbortController` fournit un moyen standard d'annuler des opérations asynchrones, telles que les requêtes `fetch` [1].

```javascript
const controller = new AbortController();
const signal = controller.signal;

fetch('https://api.example.com/data', { signal })
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => {
    if (error.name === 'AbortError') {
      console.log('Requête annulée par l\'utilisateur.');
    } else {
      console.error('Erreur de requête:', error);
    }
  });

// Annuler la requête après 2 secondes
setTimeout(() => controller.abort(), 2000);
```

### Performance considerations (memory, CPU, optimization)

L'utilisation intensive des Promesses et de `async/await` a des implications sur les performances qu'il convient de prendre en compte.

*   **Surcharge de la Microtask Queue** : Créer un nombre excessif de promesses résolues immédiatement peut inonder la Microtask Queue. Puisque la boucle d'événements doit vider cette file avant de traiter d'autres événements (comme le rendu de l'interface utilisateur), cela peut entraîner des blocages de l'interface (UI jank).
*   **Consommation mémoire** : Chaque Promesse est un objet qui alloue de la mémoire. De plus, les fonctions asynchrones conservent leur contexte d'exécution (closures) en mémoire tant que la promesse n'est pas acquittée. Des fuites de mémoire peuvent survenir si des promesses en attente s'accumulent sans jamais être résolues ou rejetées.
*   **Optimisation du moteur (V8)** : Les moteurs JavaScript modernes, comme V8 (utilisé dans Chrome et Node.js), ont considérablement optimisé l'exécution de `async/await`. Dans de nombreux cas, `async/await` est désormais plus performant que les chaînes de promesses équivalentes, car le moteur peut mieux optimiser la suspension et la reprise du contexte d'exécution.

### Security considerations

La sécurité dans le contexte de la programmation asynchrone concerne principalement la gestion des erreurs et la prévention des fuites d'informations.

*   **Unhandled Promise Rejections** : Ne pas gérer les rejets de promesses peut exposer des informations sensibles (comme des traces de pile ou des détails de configuration) dans les journaux d'erreurs ou la console du navigateur. Dans Node.js, un rejet non géré entraînait historiquement un avertissement, mais depuis la version 15, il provoque par défaut l'arrêt brutal du processus, ce qui peut être exploité pour des attaques par déni de service (DoS).
*   **Race Conditions** : Bien que JavaScript soit mono-thread, des conditions de concurrence peuvent survenir au niveau logique si l'ordre d'exécution des opérations asynchrones n'est pas correctement géré, entraînant potentiellement des états incohérents ou des failles de sécurité (par exemple, lors de la vérification des autorisations).

### Browser compatibility

Les Promesses et `async/await` bénéficient d'un excellent support dans les navigateurs modernes.

*   **Promises (ES6)** : Supportées par tous les navigateurs modernes (Chrome, Firefox, Safari, Edge) depuis 2015. Internet Explorer 11 ne les supporte pas nativement et nécessite un polyfill (comme `core-js`).
*   **async/await (ES8)** : Supportés par tous les navigateurs modernes depuis 2017 [2]. Comme pour les Promesses, IE11 nécessite une transpilation (via Babel) et un polyfill (comme `regenerator-runtime`).
*   **Méthodes récentes** : `Promise.allSettled()` (2020), `Promise.any()` (2021) et le Top-level `await` (2022) sont supportés par les versions récentes des navigateurs majeurs, mais peuvent nécessiter des polyfills pour les environnements plus anciens.

### Node.js considerations

Node.js, étant un environnement d'exécution côté serveur fortement axé sur les entrées/sorties asynchrones, a adopté les Promesses de manière agressive.

*   **API basées sur les Promesses** : Historiquement, les API de base de Node.js (comme `fs` ou `crypto`) utilisaient des callbacks. Aujourd'hui, Node.js fournit des versions basées sur les promesses de ces API via le module `fs/promises` ou l'utilitaire `util.promisify()`.
*   **Gestion des erreurs fatales** : Comme mentionné précédemment, les rejets de promesses non gérés (`unhandledRejection`) provoquent l'arrêt du processus Node.js. Il est impératif de mettre en place des gestionnaires globaux ou de s'assurer que chaque chaîne de promesses possède un `.catch()`.
*   **Worker Threads** : Bien que les Promesses gèrent la concurrence asynchrone, elles ne permettent pas l'exécution parallèle sur plusieurs cœurs de processeur. Pour les tâches intensives en CPU dans Node.js, il faut utiliser le module `worker_threads` en conjonction avec les Promesses pour communiquer entre le thread principal et les workers [1].

### Real-world examples

Voici un exemple complet et commenté illustrant l'utilisation professionnelle de `async/await` dans un contexte Node.js, intégrant la gestion des erreurs, la concurrence et l'utilisation d'API modernes.

```javascript
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Traite un lot de fichiers utilisateurs de manière asynchrone.
 * Lit les fichiers, extrait les données, simule un enrichissement via une API,
 * et sauvegarde les résultats.
 *
 * @param {string[]} fileNames - Tableau des noms de fichiers à traiter.
 * @param {string} inputDir - Répertoire source.
 * @param {string} outputDir - Répertoire de destination.
 * @returns {Promise<void>}
 */
async function processUserFiles(fileNames, inputDir, outputDir) {
  console.log(`Début du traitement de ${fileNames.length} fichiers...`);

  try {
    // Étape 1 : Lecture concurrente de tous les fichiers
    // Utilisation de Promise.all pour optimiser les I/O
    const readPromises = fileNames.map(fileName => {
      const filePath = join(inputDir, fileName);
      return readFile(filePath, 'utf-8')
        .then(content => ({ fileName, content: JSON.parse(content) }))
        .catch(error => {
          // Gestion locale de l'erreur pour ne pas faire échouer tout le lot
          console.warn(`Avertissement: Impossible de lire ${fileName}: ${error.message}`);
          return null; // Retourne null pour les fichiers en échec
        });
    });

    const readResults = await Promise.all(readPromises);
    
    // Filtrer les fichiers qui n'ont pas pu être lus
    const validData = readResults.filter(result => result !== null);

    if (validData.length === 0) {
      throw new Error("Aucun fichier valide n'a pu être lu.");
    }

    // Étape 2 : Enrichissement des données (simulation d'appel API)
    // Utilisation de for...of avec await pour un traitement séquentiel
    // (utile si l'API a des limites de taux/rate limiting)
    const enrichedData = [];
    for (const item of validData) {
      console.log(`Enrichissement des données pour ${item.fileName}...`);
      // Simulation d'un délai réseau
      await new Promise(resolve => setTimeout(resolve, 500));
      item.content.lastProcessed = new Date().toISOString();
      item.content.status = 'verified';
      enrichedData.push(item);
    }

    // Étape 3 : Sauvegarde concurrente des résultats
    const writePromises = enrichedData.map(item => {
      const outputPath = join(outputDir, `processed_${item.fileName}`);
      return writeFile(outputPath, JSON.stringify(item.content, null, 2));
    });

    await Promise.all(writePromises);
    console.log("Traitement terminé avec succès.");

  } catch (error) {
    // Gestion globale des erreurs critiques
    console.error("Erreur critique lors du traitement des fichiers:", error);
    // Dans un vrai scénario, on pourrait alerter un système de monitoring ici
    throw error; 
  } finally {
    // Nettoyage ou journalisation finale
    console.log("Fin de l'opération de traitement par lots.");
  }
}

// Exemple d'utilisation (commenté pour éviter l'exécution directe)
/*
const files = ['user1.json', 'user2.json', 'missing.json'];
processUserFiles(files, './input', './output')
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
*/
```

### Professional recommendations

Pour exceller dans l'utilisation des Promesses et de `async/await`, voici les recommandations des experts de l'industrie :

1.  **Standardiser sur async/await** : Dans les nouvelles bases de code, privilégiez systématiquement `async/await` par rapport aux chaînes `.then()`. Cela réduit la charge cognitive et facilite la maintenance.
2.  **Maîtriser Promise.allSettled** : Préférez `Promise.allSettled()` à `Promise.all()` lorsque vous traitez des lots de tâches indépendantes où l'échec d'une tâche ne doit pas invalider l'ensemble du lot.
3.  **Encapsuler la logique asynchrone complexe** : Si une fonction asynchrone devient trop longue ou complexe, extrayez les sous-tâches dans leurs propres fonctions asynchrones. Cela facilite les tests unitaires et la lisibilité.
4.  **Utiliser des Linters** : Configurez ESLint avec des règles spécifiques aux promesses (comme `require-await` ou `no-floating-promises` via `@typescript-eslint`) pour détecter les erreurs courantes dès la phase de développement.
5.  **Comprendre la boucle d'événements** : Une connaissance approfondie de la Macrotask Queue et de la Microtask Queue est indispensable pour déboguer les problèmes de performance et les conditions de concurrence subtiles.

### References

[1] MDN Web Docs. "Promise - JavaScript". Mozilla Developer Network. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise
[2] MDN Web Docs. "async function - JavaScript". Mozilla Developer Network. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function
