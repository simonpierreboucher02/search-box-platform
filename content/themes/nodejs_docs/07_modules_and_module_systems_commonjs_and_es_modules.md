# Node.js
## Modules and Module Systems (CommonJS and ES Modules)

### 1. Overview

Le système de modules de Node.js constitue le fondement de son architecture logicielle, permettant aux développeurs de structurer le code en unités logiques, autonomes et réutilisables. Historiquement, le langage JavaScript, conçu initialement pour des scripts simples dans les navigateurs, était dépourvu de mécanisme natif pour la modularisation. Cette lacune a conduit à l'émergence de diverses spécifications communautaires pour pallier ce manque, notamment lors de l'avènement de JavaScript côté serveur. Node.js a adopté dès ses débuts la spécification **CommonJS (CJS)**, qui est rapidement devenue la norme incontournable pour le développement backend en JavaScript [1].

Cependant, avec l'évolution continue du langage et la publication de la norme ECMAScript 2015 (ES6), un système de modules officiel et standardisé a été introduit : les **ECMAScript Modules (ESM)**. Conçus pour unifier les écosystèmes client et serveur, les ESM offrent une approche native, asynchrone et statiquement analysable. Node.js a progressivement intégré le support des ESM, aboutissant à une coexistence des deux systèmes. Aujourd'hui, Node.js offre une interopérabilité complexe mais robuste entre CommonJS et ESM, permettant aux développeurs de choisir le paradigme le plus adapté à leurs besoins tout en naviguant dans une période de transition technologique majeure [2].

### 2. Core concepts

Les modules en Node.js reposent sur le principe d'encapsulation. Chaque fichier JavaScript est traité comme un module distinct, possédant sa propre portée (scope). Les variables, fonctions ou classes définies dans un module sont privées par défaut et ne sont accessibles de l'extérieur que si elles sont explicitement exportées.

**CommonJS (CJS)** repose sur un modèle de chargement synchrone. L'importation d'un module s'effectue via la fonction `require()`, et l'exportation se fait en assignant des valeurs à l'objet `module.exports` ou à son alias `exports`. Ce modèle est particulièrement adapté aux environnements serveur où les fichiers sont accessibles localement et rapidement, rendant le blocage I/O négligeable lors de la phase d'initialisation [1].

**ES Modules (ESM)**, en revanche, utilise une syntaxe déclarative basée sur les mots-clés `import` et `export`. Contrairement à CommonJS, le chargement et la résolution des dépendances en ESM sont asynchrones et s'effectuent en plusieurs phases (construction, instanciation, évaluation). Cette nature statique permet aux moteurs JavaScript et aux outils de construction (bundlers) d'analyser le graphe de dépendances avant l'exécution du code, ouvrant la voie à des optimisations avancées telles que le *tree-shaking* (élimination du code mort) [2].

### 3. Terminology

Le tableau suivant récapitule les termes clés essentiels pour comprendre les systèmes de modules dans Node.js.

| Terme | Définition |
| :--- | :--- |
| **Module** | Unité de code encapsulée dans un fichier distinct, exposant une interface publique tout en masquant son implémentation interne. |
| **CommonJS (CJS)** | Système de modules historique de Node.js, caractérisé par un chargement synchrone et l'utilisation de `require()` et `module.exports`. |
| **ES Modules (ESM)** | Standard officiel de modules JavaScript (ECMAScript), caractérisé par un chargement asynchrone, une analyse statique et l'utilisation de `import` et `export`. |
| **Tree-shaking** | Processus d'optimisation consistant à éliminer le code non utilisé (mort) lors de la phase de construction, rendu possible par la nature statique des ESM. |
| **Module Wrapper** | Mécanisme interne de Node.js (spécifique à CJS) qui enveloppe le code d'un module dans une fonction avant son exécution, créant ainsi une portée locale. |
| **Top-level Await** | Fonctionnalité exclusive aux ESM permettant d'utiliser le mot-clé `await` à la racine d'un module, en dehors de toute fonction asynchrone. |
| **Package.json "type"** | Champ de configuration permettant de définir le système de modules par défaut d'un projet (`"commonjs"` ou `"module"`). |
| **Conditional Exports** | Fonctionnalité permettant à un package de fournir différentes implémentations (CJS ou ESM) selon la manière dont il est importé. |

### 4. Internal mechanisms

Les mécanismes internes de gestion des modules dans Node.js diffèrent fondamentalement entre CommonJS et ESM, impliquant des interactions distinctes avec le moteur V8 et le cœur de Node.js.

Pour **CommonJS**, Node.js utilise un mécanisme appelé *Module Wrapper*. Avant d'exécuter le code d'un module, Node.js l'enveloppe dans une fonction interne. Cette fonction injecte des variables spécifiques au module, telles que `exports`, `require`, `module`, `__filename` et `__dirname`. Ce processus garantit que les variables déclarées dans le module restent locales et ne polluent pas l'objet global. Le chargement est géré par la classe interne `Module`, qui met en cache les modules évalués pour optimiser les appels ultérieurs à `require()` [1].

> "Variables local to the module will be private, because the module is wrapped in a function by Node.js (see module wrapper)." [1]

Pour **ES Modules**, le processus est plus complexe et s'appuie fortement sur les spécifications du moteur V8. Le chargement d'un ESM se déroule en trois phases distinctes :
1.  **Construction (Parsing)** : Node.js lit le fichier, le parse et détermine ses dépendances (les instructions `import`).
2.  **Instanciation** : Le moteur V8 alloue de la mémoire pour les exports et lie les imports aux exports correspondants dans le graphe de dépendances. À ce stade, aucun code n'est encore exécuté.
3.  **Évaluation** : Le code du module est exécuté, remplissant les espaces mémoire alloués avec les valeurs réelles.

Cette séparation des phases permet la gestion élégante des dépendances circulaires et rend possible l'analyse statique du code [2].

### 5. Runtime behavior

Le comportement à l'exécution met en évidence les différences architecturales entre les deux systèmes.

Dans **CommonJS**, l'exécution est synchrone et dynamique. Lorsqu'une instruction `require()` est rencontrée, l'exécution du module courant est suspendue, le module requis est chargé, évalué, puis mis en cache. L'objet retourné par `require()` est une copie par valeur (pour les types primitifs) ou par référence (pour les objets) de `module.exports` au moment de l'évaluation. Si un module est requis plusieurs fois, la version en cache est retournée, évitant ainsi des exécutions redondantes [1].

Dans **ES Modules**, le comportement est asynchrone et statique. Le graphe de dépendances est entièrement résolu avant le début de l'exécution. Les imports en ESM créent des liaisons directes (live bindings) en lecture seule vers les exports du module source. Si la valeur exportée change dans le module source, cette modification est immédiatement reflétée dans tous les modules qui l'ont importée. De plus, les ESM s'exécutent toujours en mode strict (`"use strict"`), ce qui modifie certains comportements par défaut de JavaScript (par exemple, `this` à la racine du module est `undefined` au lieu de l'objet global) [2].

### 6. Architecture principles

L'utilisation des modules dans Node.js s'inscrit dans plusieurs principes d'architecture logicielle fondamentaux.

Le principe de **Séparation des Préoccupations (Separation of Concerns)** est au cœur de la modularisation. En divisant une application en modules distincts, chacun responsable d'une fonctionnalité spécifique, le code devient plus lisible, testable et maintenable.

Le principe d'**Encapsulation** est garanti par la portée locale des modules. Les détails d'implémentation internes sont masqués, et seule une interface publique (API) bien définie est exposée via les exports. Cela réduit le couplage entre les différentes parties du système.

Enfin, l'adoption croissante des ESM favorise l'**Interopérabilité Isomorphe**. En utilisant un standard commun entre le client (navigateur) et le serveur (Node.js), les développeurs peuvent partager plus facilement du code, des bibliothèques et des outils de construction à travers l'ensemble de la pile technologique.

### 7. Common workflows

Les flux de travail typiques varient selon le système de modules choisi et les contraintes du projet.

Pour les projets **CommonJS**, le flux de travail est direct. Les développeurs créent des fichiers `.js`, utilisent `require()` pour importer des dépendances locales ou issues de `node_modules`, et exportent leurs fonctionnalités via `module.exports`. Ce flux est omniprésent dans les applications Node.js existantes et les scripts utilitaires.

Pour les projets **ES Modules**, le flux de travail nécessite une configuration initiale. Les développeurs doivent indiquer à Node.js d'interpréter les fichiers comme des ESM, généralement en ajoutant `"type": "module"` dans le fichier `package.json`. Les fichiers utilisent alors l'extension `.js` (ou `.mjs` pour forcer l'interprétation ESM indépendamment du `package.json`). Les imports utilisent des spécificateurs stricts, nécessitant souvent l'inclusion de l'extension du fichier (par exemple, `import { util } from './util.js'`) [2].

Un flux de travail de plus en plus courant est la création de **packages à double mode (Dual-mode packages)**. Les auteurs de bibliothèques utilisent le champ `"exports"` du `package.json` pour fournir simultanément une version CommonJS et une version ESM de leur code, assurant ainsi une compatibilité maximale avec l'écosystème [3].

### 8. Best practices

L'adoption de bonnes pratiques est cruciale pour garantir la pérennité et la performance des applications Node.js.

*   **Privilégier les ES Modules pour les nouveaux projets** : Les ESM représentent le standard de l'industrie. Leur utilisation facilite l'analyse statique, le tree-shaking et l'interopérabilité avec le code front-end [4].
*   **Utiliser le champ "exports" dans package.json** : Pour les auteurs de bibliothèques, définir explicitement les points d'entrée via `"exports"` permet de masquer les fichiers internes et de fournir des implémentations conditionnelles (CJS/ESM) de manière propre et sécurisée.
*   **Inclure les extensions de fichiers dans les imports ESM** : Contrairement à CommonJS, les ESM exigent des spécificateurs de chemin complets, y compris l'extension du fichier, pour les imports relatifs. Cela garantit une résolution rapide et conforme aux standards du web [2].
*   **Éviter les dépendances circulaires complexes** : Bien que les ESM gèrent mieux les dépendances circulaires que CommonJS grâce aux liaisons directes, une architecture présentant de nombreuses dépendances circulaires est souvent le symptôme d'un défaut de conception et doit être refactorisée.

### 9. Common mistakes

Plusieurs erreurs courantes peuvent survenir, en particulier lors de la transition ou de l'interopérabilité entre CJS et ESM.

*   **Oublier l'extension de fichier dans les imports ESM** : Tenter d'importer un fichier local via `import './module'` au lieu de `import './module.js'` entraînera une erreur de résolution `ERR_MODULE_NOT_FOUND`.
*   **Utiliser des variables spécifiques à CJS dans un ESM** : Les variables `__dirname`, `__filename`, `require` et `module` ne sont pas disponibles dans les ES Modules. Leur utilisation provoquera une erreur `ReferenceError`. En ESM, il faut utiliser `import.meta.url` et `import.meta.dirname` pour obtenir des informations équivalentes [2].
*   **Mélanger les exports nommés et par défaut de manière confuse** : Lors de l'importation d'un module CommonJS depuis un ESM, Node.js expose l'objet `module.exports` comme l'export par défaut. Tenter de déstructurer directement un export nommé d'un module CJS qui ne le supporte pas explicitement peut conduire à des valeurs `undefined`.

### 10. Advanced techniques

Les développeurs expérimentés peuvent tirer parti de techniques avancées pour optimiser leurs applications.

Le **Top-level Await** est une fonctionnalité puissante des ESM permettant d'utiliser le mot-clé `await` en dehors de toute fonction asynchrone. Cela est particulièrement utile pour l'initialisation asynchrone de modules, comme la connexion à une base de données ou le chargement de configurations avant que le module ne soit considéré comme prêt et exporté.

L'utilisation des **Import Attributes** (anciennement Import Assertions) permet d'importer des fichiers non-JavaScript de manière sécurisée. Par exemple, l'importation d'un fichier JSON en ESM nécessite l'attribut `with { type: 'json' }` pour garantir que le fichier est bien interprété comme des données et non comme du code exécutable [2].

Le chargement dynamique via **`import()`** est disponible tant en CJS qu'en ESM. Il permet de charger des modules de manière asynchrone à l'exécution, ce qui est idéal pour le fractionnement de code (code splitting) ou le chargement conditionnel de fonctionnalités lourdes, réduisant ainsi le temps de démarrage de l'application.

### 11. Real-world examples

Le code suivant illustre un exemple concret de niveau production utilisant les ES Modules, incluant le Top-level Await et l'importation de JSON.

```javascript
// config.js
// Importation d'un fichier JSON avec les Import Attributes (Node.js >= 17.1.0)
import configData from './config.json' with { type: 'json' };

export const databaseUrl = configData.dbUrl;
export const port = configData.port || 3000;

// database.js
import { databaseUrl } from './config.js';

// Simulation d'une connexion asynchrone à une base de données
async function connectToDatabase(url) {
  console.log(`Connexion à ${url}...`);
  return new Promise((resolve) => setTimeout(() => resolve({ status: 'connected' }), 1000));
}

// Utilisation du Top-level Await pour initialiser la connexion
// Le module ne sera considéré comme chargé que lorsque la promesse sera résolue
export const dbConnection = await connectToDatabase(databaseUrl);

// server.js
import http from 'node:http';
import { port } from './config.js';
import { dbConnection } from './database.js';

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ message: 'Serveur opérationnel', db: dbConnection.status }));
});

server.listen(port, () => {
  console.log(`Serveur en écoute sur le port ${port}`);
});
```

### 12. Performance considerations

Le choix du système de modules a un impact mesurable sur les performances de l'application.

Lors de la phase de démarrage (Cold Start), CommonJS peut présenter un léger avantage dans les environnements serveur traditionnels en raison de son approche synchrone et de l'absence de phase d'analyse statique complexe. Cependant, cette différence est souvent négligeable dans les applications à longue durée de vie.

Les ES Modules brillent par leur capacité à être optimisés par les outils de construction. L'analyse statique permet le **tree-shaking**, réduisant considérablement la taille des bundles finaux, ce qui diminue l'empreinte mémoire et accélère le temps de parsing par le moteur V8. De plus, le chargement asynchrone des ESM permet une meilleure utilisation des ressources CPU lors de la résolution de graphes de dépendances complexes, évitant le blocage du thread principal [4].

### 13. Security considerations

La sécurité des modules implique la gestion rigoureuse des dépendances et la prévention des injections.

L'un des risques majeurs réside dans la compromission de packages tiers (Supply Chain Attacks). L'utilisation de mécanismes de verrouillage des dépendances (`package-lock.json`) et d'outils d'audit (`npm audit`) est indispensable.

Les ES Modules introduisent une amélioration de sécurité avec les **Import Attributes**. En forçant la déclaration du type de contenu (par exemple, `type: 'json'`), Node.js empêche l'exécution accidentelle ou malveillante de code JavaScript dissimulé dans un fichier censé contenir uniquement des données. De plus, l'exécution stricte (`"use strict"`) imposée par les ESM élimine certaines vulnérabilités liées aux comportements permissifs de l'ancien JavaScript [2].

### 14. Scalability considerations

La scalabilité d'une application Node.js repose sur une architecture modulaire bien pensée.

Le passage à l'échelle vertical (Scale-up) bénéficie de la séparation claire des préoccupations offerte par les modules. Un code bien encapsulé est plus facile à profiler et à optimiser pour tirer parti de ressources CPU ou mémoire supplémentaires.

Pour le passage à l'échelle horizontal (Scale-out), l'utilisation de modules sans état (stateless) est primordiale. Les modules ne doivent pas conserver d'état global mutable qui pourrait différer entre plusieurs instances de l'application réparties sur différents serveurs ou conteneurs. L'approche déclarative des ESM encourage la création de modules purs et prévisibles, facilitant ainsi le déploiement dans des environnements distribués ou serverless.

### 15. Production recommendations

Pour un déploiement et une exploitation optimaux en production, les recommandations suivantes doivent être appliquées :

1.  **Standardiser le projet sur ESM** : Configurez `"type": "module"` dans le `package.json` pour bénéficier des standards modernes et des optimisations futures du moteur V8.
2.  **Gérer l'interopérabilité avec prudence** : Si vous devez utiliser des packages CommonJS anciens, encapsulez leur importation dans des modules adaptateurs spécifiques pour isoler la logique d'interopérabilité du reste de votre code métier.
3.  **Utiliser des chemins absolus ou des alias** : Pour les grands projets, configurez des alias de chemins (via le champ `"imports"` du `package.json`) pour éviter les chemins relatifs complexes et fragiles (par exemple, `../../../../utils/logger.js`).
4.  **Surveiller la taille du graphe de dépendances** : Utilisez des outils d'analyse pour identifier et éliminer les dépendances inutilisées ou redondantes, réduisant ainsi la surface d'attaque et le temps de démarrage.

### 16. Official references

[1] Node.js Documentation. "Modules: CommonJS modules". Disponible sur : https://nodejs.org/api/modules.html
[2] Node.js Documentation. "Modules: ECMAScript modules". Disponible sur : https://nodejs.org/api/esm.html
[3] LogRocket Blog. "CommonJS vs. ES modules in Node.js". Disponible sur : https://blog.logrocket.com/commonjs-vs-es-modules-node-js/
[4] Syncfusion Blogs. "CommonJS vs ES Modules in JavaScript: Core Differences, Practical Use Cases, and Best Practices". Disponible sur : https://www.syncfusion.com/blogs/post/js-commonjs-vs-es-modules
