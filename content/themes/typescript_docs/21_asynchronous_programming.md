# TypeScript
## Asynchronous Programming

### Vue d'ensemble

La programmation asynchrone est un paradigme fondamental dans le développement logiciel moderne, particulièrement crucial dans les environnements où les opérations peuvent prendre un temps considérable, comme les requêtes réseau, les accès aux bases de données ou les lectures/écritures de fichiers. En TypeScript, comme en JavaScript, la gestion de l'asynchronisme permet aux applications de rester réactives et performantes en évitant de bloquer le thread d'exécution principal. Au lieu d'attendre qu'une opération longue se termine, le programme peut continuer à exécuter d'autres tâches, et reprendre le traitement de l'opération asynchrone une fois celle-ci achevée. Cette approche est essentielle pour les applications web (côté client et serveur avec Node.js) afin d'offrir une expérience utilisateur fluide et une utilisation efficace des ressources.

TypeScript enrichit les capacités asynchrones de JavaScript en y ajoutant un typage statique robuste. Cela permet de détecter les erreurs liées à l'asynchronisme dès la compilation, améliorant ainsi la fiabilité et la maintenabilité du code. Les concepts clés tels que les **Callbacks**, les **Promises** et les mots-clés **`async`/`await`** sont au cœur de la programmation asynchrone en TypeScript, chacun offrant des niveaux d'abstraction et de facilité d'utilisation différents pour gérer les flux de contrôle non bloquants.

### Concepts clés et terminologie

Pour maîtriser la programmation asynchrone en TypeScript, il est impératif de comprendre les concepts et la terminologie suivants :

*   **Opération Bloquante (Blocking Operation)** : Une opération qui empêche l'exécution de toute autre tâche jusqu'à ce qu'elle soit terminée. Dans un environnement à thread unique comme JavaScript, cela peut rendre l'application non réactive.
*   **Opération Non Bloquante (Non-Blocking Operation)** : Une opération qui permet au programme de continuer à exécuter d'autres tâches pendant qu'elle est en cours. Le résultat est généralement géré via un mécanisme de rappel ou une promesse.
*   **Callback** : Une fonction passée en argument à une autre fonction, qui sera exécutée une fois que l'opération asynchrone est terminée. Historiquement, c'était la méthode principale pour gérer l'asynchronisme en JavaScript, mais elle peut conduire au "Callback Hell" (enfer des callbacks) pour des opérations complexes.

    ```typescript
    function fetchData(callback: (data: string) => void): void {
        setTimeout(() => {
            callback("Données récupérées après 2 secondes");
        }, 2000);
    }

    fetchData((data) => {
        console.log(data); // Affiche "Données récupérées après 2 secondes"
    });
    ```

*   **Promise (Promesse)** : Un objet qui représente l'achèvement (ou l'échec) éventuel d'une opération asynchrone et sa valeur résultante. Les promesses offrent une manière plus structurée de gérer l'asynchronisme que les callbacks, en permettant d'enchaîner les opérations et de gérer les erreurs de manière centralisée.

    ```typescript
    function fetchDataPromise(): Promise<string> {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                const success = true;
                if (success) {
                    resolve("Données récupérées avec succès");
                } else {
                    reject("Échec de la récupération des données");
                }
            }, 2000);
        });
    }

    fetchDataPromise()
        .then((data) => {
            console.log(data); // Affiche "Données récupérées avec succès"
        })
        .catch((error) => {
            console.error(error);
        });
    ```

*   **`async`/`await`** : Une syntaxe introduite en ES2017 (et pleinement supportée par TypeScript) qui permet d'écrire du code asynchrone de manière synchrone, rendant le code plus lisible et plus facile à raisonner. `async` marque une fonction comme asynchrone, et `await` peut être utilisé à l'intérieur de cette fonction pour "attendre" la résolution d'une promesse.

    ```typescript
    async function fetchAndProcessData(): Promise<void> {
        try {
            console.log("Début de la récupération des données...");
            const data = await fetchDataPromise(); // Attend la résolution de la promesse
            console.log("Données traitées :", data);
        } catch (error) {
            console.error("Une erreur est survenue :", error);
        }
    }

    fetchAndProcessData();
    ```

*   **Event Loop (Boucle d'événements)** : Le mécanisme sous-jacent qui permet à JavaScript (et donc TypeScript) de gérer les opérations asynchrones dans un environnement à thread unique. Il surveille la pile d'appels et la file d'attente des tâches (task queue) pour exécuter le code de manière non bloquante.

Voici un tableau comparatif des différentes approches de l'asynchronisme :

| Caractéristique           | Callbacks                                   | Promises                                        | `async`/`await`                                   |
| :------------------------ | :------------------------------------------ | :---------------------------------------------- | :------------------------------------------------ |
| **Lisibilité**            | Faible (Callback Hell)                      | Moyenne (chaînage `.then()`)                    | Élevée (code séquentiel)                          |
| **Gestion des erreurs**   | Difficile (répétition de `if (err)`)        | Facile (`.catch()`)                             | Facile (`try...catch`)                            |
| **Chaînage d'opérations** | Complexe (imbrication)                      | Simple (`.then()`)                              | Très simple (séquence `await`)                    |
| **Typage TypeScript**     | Fonctions avec signatures de callback       | `Promise<T>`                                    | `Promise<T>` (retour de fonction `async`)         |
| **Débogage**              | Complexe                                    | Amélioré                                        | Très bon (pile d'appels claire)                   |

### Mécanismes internes et comportement du système de types

TypeScript, en tant que sur-ensemble de JavaScript, s'appuie sur les mécanismes d'exécution asynchrones de JavaScript. Le **moteur JavaScript** (par exemple, V8 dans Chrome et Node.js) utilise une **boucle d'événements** (Event Loop) pour gérer l'exécution du code. Lorsqu'une opération asynchrone est initiée (par exemple, un `setTimeout`, une requête `fetch`), elle est déléguée à l'environnement d'exécution (navigateur ou Node.js). Une fois l'opération terminée, son callback ou sa résolution de promesse est placé dans une **file d'attente de tâches** (Task Queue ou Microtask Queue).

Le système de types de TypeScript joue un rôle crucial dans la sécurisation du code asynchrone :

*   **Typage des Callbacks** : TypeScript permet de typer précisément les fonctions de callback, y compris leurs arguments et leur valeur de retour, ce qui aide à prévenir les erreurs de type lors de leur invocation.

    ```typescript
    type DataCallback = (error: Error | null, data?: string) => void;

    function fetchDataWithCallback(id: number, cb: DataCallback): void {
        if (id < 0) {
            cb(new Error("ID invalide"));
            return;
        }
        setTimeout(() => {
            cb(null, `Données pour l'ID ${id}`);
        }, 1000);
    }

    fetchDataWithCallback(1, (err, data) => {
        if (err) {
            console.error(err.message);
        } else {
            console.log(data); // data est de type string | undefined
        }
    });
    ```

*   **Typage des Promises** : Les promesses sont typées avec le type générique `Promise<T>`, où `T` est le type de la valeur que la promesse résoudra. Cela garantit que la valeur reçue dans un bloc `.then()` est du type attendu.

    ```typescript
    interface User {
        id: number;
        name: string;
    }

    function fetchUser(id: number): Promise<User> {
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ id, name: `Utilisateur ${id}` });
            }, 500);
        });
    }

    fetchUser(10).then((user: User) => {
        console.log(user.name); // TypeScript sait que user est de type User
    });
    ```

*   **Typage avec `async`/`await`** : Les fonctions `async` retournent implicitement une `Promise`. TypeScript infère le type de la promesse en fonction de la valeur de retour de la fonction `async`. Le mot-clé `await` peut être utilisé uniquement à l'intérieur d'une fonction `async` et "déballe" la valeur résolue de la promesse, permettant à TypeScript de typer cette valeur directement.

    ```typescript
    async function getUserName(id: number): Promise<string> {
        const user = await fetchUser(id); // user est de type User
        return user.name;
    }

    getUserName(11).then(name => {
        console.log(name); // name est de type string
    });
    ```

Le système de types de TypeScript assure que les opérations asynchrones sont utilisées de manière cohérente et sécurisée, réduisant ainsi les erreurs d'exécution liées aux types.

### Comportement du compilateur et syntaxe

Le compilateur TypeScript (`tsc`) joue un rôle essentiel dans la transformation du code asynchrone en JavaScript exécutable, en particulier pour les fonctionnalités `async`/`await`.

*   **Transpilation de `async`/`await`** : Lorsque le code cible (`target`) est défini sur une version d'ECMAScript antérieure à ES2017 (par exemple, `es5` ou `es3`), le compilateur TypeScript transpile les fonctions `async`/`await` en utilisant des générateurs et des promesses. Cela permet d'utiliser cette syntaxe moderne même dans des environnements plus anciens.

    Exemple de `tsconfig.json` :

    ```json
    {
      "compilerOptions": {
        "target": "es5",
        "module": "commonjs",
        "lib": ["es2017", "dom"],
        "esModuleInterop": true,
        "strict": true
      }
    }
    ```

    Avec `target: "es5"`, une fonction `async` comme :

    ```typescript
    async function greet(): Promise<string> {
        return "Hello Async!";
    }
    ```

    Sera transpilée en quelque chose de similaire à (simplifié) :

    ```javascript
    var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
        // ... implémentation de l'awaiter ...
    };
    function greet() {
        return __awaiter(this, void 0, void 0, function* () {
            return "Hello Async!";
        });
    }
    ```

    Le compilateur ajoute des fonctions d'aide (`__awaiter`) pour gérer la logique des promesses et des générateurs. Si `target` est `es2017` ou plus récent, la transpilation est minimale, car le runtime supporte nativement `async`/`await`.

*   **Configuration des bibliothèques (`lib`)** : Pour que TypeScript reconnaisse les types globaux comme `Promise` et les fonctions `async`/`await`, il est nécessaire d'inclure les bibliothèques appropriées dans le `tsconfig.json`. `es2015` (pour `Promise`) et `es2017` (pour `async`/`await`) sont couramment utilisés.

*   **Syntaxe et inférence de type** :
    *   Les fonctions `async` doivent toujours retourner une `Promise<T>`. Si vous retournez une valeur non-Promise, TypeScript l'enveloppera automatiquement dans une `Promise.resolve()`.
    *   `await` ne peut être utilisé qu'à l'intérieur d'une fonction `async`. Tenter de l'utiliser en dehors entraînera une erreur de compilation.
    *   TypeScript infère le type de la valeur résolue par `await`. Par exemple, si `await somePromise()` résout à un `number`, la variable assignée recevra le type `number`.

    ```typescript
    async function processNumber(): Promise<number> {
        const result = await Promise.resolve(123); // result est de type number
        return result * 2;
    }
    ```

### Bonnes pratiques et techniques avancées

1.  **Toujours gérer les erreurs** : Utilisez `try...catch` avec `async`/`await` ou `.catch()` avec les promesses pour gérer les erreurs. Les promesses non gérées peuvent entraîner des plantages d'application ou des comportements inattendus.

    ```typescript
    async function safeFetch(): Promise<string> {
        try {
            const response = await fetch("https://api.example.com/data");
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.text();
            return data;
        } catch (error) {
            console.error("Erreur lors de la récupération :", error);
            return "Données par défaut ou vide";
        }
    }
    ```

2.  **Parallélisation avec `Promise.all` / `Promise.allSettled`** : Pour exécuter plusieurs opérations asynchrones en parallèle et attendre que toutes soient terminées, utilisez `Promise.all`. Si vous avez besoin que toutes les promesses se terminent (qu'elles réussissent ou échouent), utilisez `Promise.allSettled`.

    ```typescript
    async function fetchMultipleData(): Promise<void> {
        const [data1, data2] = await Promise.all([
            fetchDataPromise(),
            fetchDataPromise() // Supposons que fetchDataPromise retourne une Promise<string>
        ]);
        console.log("Données 1:", data1);
        console.log("Données 2:", data2);
    }

    async function fetchWithSettled(): Promise<void> {
        const results = await Promise.allSettled([
            fetchDataPromise(),
            Promise.reject("Erreur simulée")
        ]);
        results.forEach(result => {
            if (result.status === "fulfilled") {
                console.log("Succès:", result.value);
            } else {
                console.error("Échec:", result.reason);
            }
        });
    }
    ```

3.  **Utiliser `Promise.race` / `Promise.any`** : `Promise.race` résout ou rejette dès que la première promesse du tableau résout ou rejette. `Promise.any` résout dès que la première promesse du tableau résout, et rejette si toutes les promesses rejettent.

4.  **Annulation de Promesses (avec `AbortController`)** : Bien que les promesses ne soient pas nativement annulables, l'API `AbortController` peut être utilisée pour signaler l'annulation d'opérations asynchrones, notamment les requêtes `fetch`.

    ```typescript
    async function cancellableFetch(url: string, signal: AbortSignal): Promise<string> {
        const response = await fetch(url, { signal });
        return response.text();
    }

    const controller = new AbortController();
    const signal = controller.signal;

    // Pour annuler après un certain temps
    setTimeout(() => controller.abort(), 1000);

    cancellableFetch("https://api.example.com/long-data", signal)
        .then(data => console.log(data))
        .catch(error => {
            if (error.name === "AbortError") {
                console.log("Requête annulée !");
            } else {
                console.error("Erreur :", error);
            }
        });
    ```

5.  **Promisification** : Convertir des fonctions basées sur des callbacks en fonctions retournant des promesses, souvent avec `util.promisify` en Node.js ou manuellement.

    ```typescript
    import { promisify } from 'util';
    import * as fs from 'fs';

    const readFilePromise = promisify(fs.readFile);

    async function readMyFile(path: string): Promise<string> {
        try {
            const content = await readFilePromise(path, { encoding: 'utf8' });
            return content;
        } catch (error) {
            console.error("Erreur de lecture de fichier :", error);
            throw error;
        }
    }
    ```

### Erreurs courantes et comment les éviter

1.  **Oublier `await`** : Si `await` est omis devant une promesse, la fonction continuera son exécution sans attendre la résolution de la promesse, ce qui peut entraîner des résultats inattendus ou des erreurs.

    ```typescript
    async function wrongApproach() {
        const data = fetchDataPromise(); // data est une Promise<string>, pas la valeur résolue
        console.log(data); // Affiche Promise { <pending> }
    }
    // Correction:
    async function correctApproach() {
        const data = await fetchDataPromise(); // data est la valeur string résolue
        console.log(data); // Affiche la valeur réelle
    }
    ```

2.  **"Callback Hell" ou "Pyramide de la Mort"** : L'imbrication excessive de callbacks rend le code difficile à lire, à maintenir et à déboguer. Les promesses et `async`/`await` sont les solutions privilégiées pour éviter cela.

    ```typescript
    // Callback Hell
    getData(function(a) {
        getMoreData(a, function(b) {
            getEvenMoreData(b, function(c) {
                console.log(c);
            });
        });
    });

    // Solution avec async/await
    async function processAllData() {
        const a = await getDataPromise();
        const b = await getMoreDataPromise(a);
        const c = await getEvenMoreDataPromise(b);
        console.log(c);
    }
    ```

3.  **Promesses non gérées (Unhandled Promise Rejections)** : Ne pas avoir de `.catch()` ou de `try...catch` pour une promesse qui rejette peut entraîner des erreurs non capturées et des plantages de l'application. En Node.js, cela peut être fatal. Dans les navigateurs, cela peut entraîner des avertissements dans la console.

4.  **Ne pas comprendre l'Event Loop** : Une mauvaise compréhension de la façon dont l'Event Loop fonctionne peut conduire à des problèmes de performance ou à des comportements inattendus, en particulier avec `setTimeout(..., 0)` ou `process.nextTick`.

5.  **Utiliser `async` sans `await`** : Bien que techniquement possible, une fonction `async` sans `await` est souvent un signe que la fonction n'a pas besoin d'être asynchrone ou qu'il y a une erreur logique. Elle retourne toujours une promesse, ce qui peut être inefficace si la fonction est synchrone.

### Cas d'usage réels et recommandations pour l'entreprise

La programmation asynchrone est omniprésente dans les applications TypeScript modernes :

*   **Applications Web Front-end (React, Angular, Vue)** : Récupération de données depuis des API REST/GraphQL, gestion des événements utilisateur, animations non bloquantes. `async`/`await` est la norme pour interagir avec les services backend.
*   **Applications Back-end (Node.js avec Express, NestJS)** : Traitement des requêtes HTTP, accès aux bases de données (MongoDB, PostgreSQL), opérations de système de fichiers, communication avec des services externes. L'architecture non bloquante de Node.js repose entièrement sur l'asynchronisme.
*   **Microservices** : Orchestration de multiples appels de services, gestion des flux de messages asynchrones (Kafka, RabbitMQ).
*   **Outils de Build et Automatisation** : Tâches de compilation, minification, déploiement qui impliquent des opérations I/O.

**Recommandations pour l'entreprise** :

*   **Standardisation** : Adoptez `async`/`await` comme approche par défaut pour la programmation asynchrone en raison de sa lisibilité et de sa facilité de débogage. Réservez les promesses directes pour les cas où `async`/`await` n'est pas applicable (par exemple, création de nouvelles promesses à partir d'API basées sur des callbacks).
*   **Gestion centralisée des erreurs** : Implémentez des mécanismes de gestion globale des erreurs pour les promesses non gérées (par exemple, `process.on('unhandledRejection')` en Node.js, ou des Error Boundaries dans React) pour éviter les plantages inattendus.
*   **Tests Unitaires et d'Intégration** : Assurez-vous que les tests couvrent adéquatement les scénarios asynchrones, y compris les cas d'erreur et les conditions de course.
*   **Documentation** : Documentez clairement les fonctions asynchrones, leurs attentes (paramètres, types de retour) et leurs comportements en cas d'erreur.

### Considérations de performance et de maintenabilité

*   **Performance** :
    *   **Éviter les opérations bloquantes** : La principale considération de performance est d'éviter toute opération synchrone longue qui bloquerait l'Event Loop. Cela inclut les calculs intensifs ou les I/O synchrones.
    *   **Parallélisation judicieuse** : Utilisez `Promise.all` ou `Promise.allSettled` pour exécuter des opérations indépendantes en parallèle, réduisant ainsi le temps total d'exécution. Cependant, soyez conscient des limites de ressources (par exemple, nombre de connexions simultanées à une base de données).
    *   **Gestion des ressources** : Assurez-vous de libérer les ressources (connexions, descripteurs de fichiers) après les opérations asynchrones, même en cas d'erreur.

*   **Maintenabilité** :
    *   **Clarté du code** : `async`/`await` améliore considérablement la lisibilité et la maintenabilité du code asynchrone en le rendant plus proche du code synchrone.
    *   **Typage fort** : Le typage de TypeScript pour les promesses et les fonctions `async` réduit les erreurs de type et facilite la refactorisation.
    *   **Modularité** : Décomposez les opérations asynchrones complexes en fonctions plus petites et bien définies, chacune gérant une partie spécifique du flux asynchrone.
    *   **Gestion des dépendances** : Utilisez des bibliothèques de gestion d'état (comme Redux-Saga, MobX-State-Tree pour le front-end) ou des frameworks (NestJS pour le back-end) qui offrent des patterns structurés pour gérer l'asynchronisme à grande échelle.

### Références officielles

*   **Documentation TypeScript sur `async`/`await`** : [https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-1.html#asyncawait](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-1.html#asyncawait)
*   **Documentation MDN Web Docs sur les Promesses** : [https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Global_Objects/Promise](https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Global_Objects/Promise)
*   **Documentation MDN Web Docs sur `async` et `await`** : [https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Statements/async_function](https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Statements/async_function)
*   **Node.js `util.promisify`** : [https://nodejs.org/docs/latest/api/util.html#utilpromisifyoriginal](https://nodejs.org/docs/latest/api/util.html#utilpromisifyoriginal)
*   **API `AbortController`** : [https://developer.mozilla.org/fr/docs/Web/API/AbortController](https://developer.mozilla.org/fr/docs/Web/API/AbortController)
