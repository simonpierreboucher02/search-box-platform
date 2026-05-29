# DuckDB
## DuckDB with JavaScript and Node.js

### Overview
DuckDB est un système de gestion de base de données analytique (OLAP) intégré, conçu pour des performances élevées sur des charges de travail analytiques. Son intégration avec JavaScript et Node.js permet aux développeurs d'exploiter la puissance de DuckDB directement au sein de leurs applications côté serveur ou même dans le navigateur via WebAssembly (DuckDB-Wasm). Cette capacité transforme Node.js en un environnement puissant pour l'analyse de données locales, éliminant le besoin de serveurs de bases de données externes pour de nombreuses tâches analytiques [1].

L'API Node.js pour DuckDB, en particulier la version "Neo" (`@duckdb/node-api`), offre une interface de haut niveau conviviale pour les applications, tout en s'appuyant sur des liaisons de bas niveau (`@duckdb/node-bindings`) qui adhèrent étroitement à l'API C de DuckDB [2]. Cette architecture garantit à la fois des performances optimales et une facilité d'utilisation pour les développeurs JavaScript.

### Core concepts
L'intégration de DuckDB avec Node.js repose sur plusieurs concepts fondamentaux :

- **In-Process Analytics** : Contrairement aux bases de données traditionnelles qui fonctionnent comme des processus séparés, DuckDB s'exécute dans le même processus que l'application Node.js. Cela élimine la latence réseau et les surcoûts de sérialisation/désérialisation lors du transfert de données.
- **Vectorized Execution** : DuckDB traite les données par lots (chunks) de vecteurs plutôt que ligne par ligne, ce qui optimise l'utilisation du cache du processeur et accélère considérablement les requêtes analytiques.
- **Zero-Copy Integration** : Grâce à Apache Arrow, DuckDB peut échanger des données avec Node.js sans copier la mémoire, ce qui est crucial pour les performances lors de la manipulation de grands ensembles de données.
- **Asynchronous API** : L'API Node.js de DuckDB est conçue pour être asynchrone (utilisant des `Promises`), ce qui s'aligne parfaitement avec le modèle d'E/S non bloquant de Node.js.

### Terminology
- **Instance** : Représente le moteur de base de données DuckDB lui-même. Il gère le stockage, la mémoire et les configurations globales.
- **Connection** : Une session établie avec une instance DuckDB pour exécuter des requêtes. Plusieurs connexions peuvent être ouvertes sur une même instance.
- **Prepared Statement** : Une requête SQL précompilée qui peut être exécutée plusieurs fois avec des paramètres différents, offrant de meilleures performances et une protection contre les injections SQL.
- **Data Chunk** : L'unité de base du traitement vectorisé dans DuckDB, contenant un lot de données en colonnes.
- **Appender** : Une interface optimisée pour l'insertion rapide de données en masse dans une table DuckDB.

### Internal architecture
L'architecture interne du client Node.js de DuckDB est structurée en couches pour offrir à la fois performance et flexibilité. Au cœur se trouve le moteur DuckDB écrit en C++. Le package `@duckdb/node-bindings` utilise N-API (Node-API) pour créer un pont natif entre le code C++ de DuckDB et l'environnement d'exécution V8 de Node.js. 

Au-dessus de ces liaisons natives, le package `@duckdb/node-api` (Neo) fournit une API JavaScript/TypeScript idiomatique. Cette couche gère la conversion des types de données entre les représentations C++ de DuckDB et les objets JavaScript, gère le cycle de vie des ressources (comme la fermeture automatique des connexions) et expose des méthodes asynchrones basées sur des promesses pour s'intégrer naturellement dans l'écosystème Node.js [2].

### Query execution behavior
Lorsqu'une requête est exécutée via le client Node.js, elle suit un chemin d'exécution optimisé :
1. **Parsing et Planification** : La requête SQL est analysée et un plan d'exécution est généré par le moteur DuckDB.
2. **Exécution Vectorisée** : Le moteur exécute la requête en traitant les données par lots (chunks) de vecteurs.
3. **Streaming des Résultats** : Les résultats peuvent être récupérés de manière asynchrone et incrémentale. Le client Node.js permet de lire les résultats sous forme de flux (`streamAndReadUntil`), ce qui évite de charger l'intégralité du résultat en mémoire, une caractéristique essentielle pour le traitement de grands volumes de données dans Node.js [2].

### Storage behavior
DuckDB gère le stockage de manière transparente pour l'application Node.js. Il peut fonctionner entièrement en mémoire (`:memory:`) pour des analyses éphémères ultra-rapides, ou s'appuyer sur un fichier persistant sur le disque. Le format de stockage sur disque de DuckDB est optimisé pour les lectures analytiques (stockage en colonnes). De plus, DuckDB peut lire directement des fichiers Parquet ou CSV depuis le système de fichiers local ou via HTTP/S3, en utilisant des techniques de projection pushdown et de filtrage pour minimiser les E/S.

### Performance model
Les performances exceptionnelles de DuckDB dans Node.js s'expliquent par :
- **L'absence de surcharge réseau** : Étant in-process, les requêtes n'ont pas besoin de traverser une pile réseau.
- **L'exécution vectorisée** : Le traitement par lots maximise l'efficacité du CPU.
- **La gestion efficace de la mémoire** : DuckDB gère sa propre mémoire en dehors du tas (heap) V8 de Node.js, évitant ainsi la pression sur le ramasse-miettes (garbage collector) de JavaScript.
- **L'intégration Arrow** : Le transfert de données zero-copy entre DuckDB et Node.js via Apache Arrow élimine les goulots d'étranglement liés à la conversion de données.

### Common workflows

#### Initialisation et Connexion
```javascript
import { DuckDBInstance } from '@duckdb/node-api';

// Création d'une instance en mémoire
const instance = await DuckDBInstance.create(':memory:');
const connection = await instance.connect();
```

#### Exécution de requêtes simples
```javascript
const result = await connection.run('SELECT 42 AS answer');
```

#### Requêtes paramétrées
Les requêtes paramétrées sont recommandées pour la sécurité et les performances :
```javascript
const prepared = await connection.prepare('SELECT $1 AS name, $2 AS age');
prepared.bindVarchar(1, 'Duck');
prepared.bindInteger(2, 5);
const result = await prepared.run();
```

#### Lecture des résultats
Les résultats peuvent être lus de différentes manières selon les besoins :
```javascript
const reader = await connection.runAndReadAll('SELECT * FROM my_table');

// Obtenir un tableau de tableaux (orienté ligne)
const rows = reader.getRows(); 

// Obtenir un tableau d'objets
const rowObjects = reader.getRowObjects(); 

// Obtenir un objet de tableaux (orienté colonne)
const columnsObject = reader.getColumnsObject(); 
```

### Best practices
- **Utiliser l'Instance Cache** : Plusieurs instances dans le même processus ne doivent pas attacher la même base de données. Utilisez `DuckDBInstance.fromCache('my_duckdb.db')` pour éviter les conflits [2].
- **Fermer les connexions** : Bien que les connexions soient fermées automatiquement lorsque leur référence est supprimée, il est recommandé d'appeler explicitement `connection.closeSync()` pour libérer les ressources immédiatement.
- **Utiliser le Streaming pour les grands résultats** : Pour les requêtes retournant de nombreuses lignes, utilisez `connection.stream()` et lisez les données par lots pour éviter de saturer la mémoire de Node.js.
- **Privilégier les requêtes paramétrées** : Utilisez toujours des requêtes paramétrées (`prepare` et `bind`) pour insérer des données dynamiques afin de prévenir les injections SQL.

### Common mistakes
- **Saturer le tas V8** : Tenter de charger un résultat de requête massif directement dans un tableau JavaScript avec `runAndReadAll()` peut provoquer une erreur `Out of Memory` dans Node.js.
- **Oublier de gérer l'asynchronisme** : L'API Neo est basée sur des promesses. Oublier d'utiliser `await` lors de l'exécution de requêtes ou de la création d'instances entraînera des comportements inattendus.
- **Conflits d'accès aux fichiers** : Tenter d'ouvrir le même fichier de base de données DuckDB depuis plusieurs processus Node.js simultanément sans configuration appropriée.

### Advanced techniques
- **Intégration avec Apache Arrow** : Utilisez les capacités d'exportation Arrow de DuckDB pour transférer des données vers d'autres bibliothèques analytiques dans Node.js sans copie de mémoire.
- **Fonctions définies par l'utilisateur (UDF)** : Bien que la prise en charge soit en cours de développement dans l'API Neo, les UDF permettent d'exécuter du code JavaScript personnalisé directement depuis les requêtes SQL de DuckDB.
- **DuckDB-Wasm** : Pour les applications front-end ou les environnements Node.js restreints, DuckDB-Wasm permet d'exécuter DuckDB entièrement via WebAssembly, offrant une portabilité maximale.

### Real-world examples
DuckDB avec Node.js est idéal pour :
- **Tableaux de bord analytiques** : Un serveur Node.js peut utiliser DuckDB pour interroger rapidement des fichiers Parquet stockés sur S3 et servir les données agrégées à une application front-end.
- **Pipelines ETL légers** : Node.js peut orchestrer le téléchargement de données, tandis que DuckDB gère la transformation, le nettoyage et l'exportation des données de manière performante.
- **Agents IA locaux** : Les agents basés sur Node.js peuvent utiliser DuckDB comme mémoire analytique locale pour stocker et interroger rapidement des historiques d'interactions ou des données de contexte.

### Performance considerations
- **Conversion de types** : La conversion de types de données complexes (comme les STRUCT ou les MAP) entre DuckDB et JavaScript peut introduire une surcharge. Utilisez les méthodes `Json` (ex: `getRowsJson()`) si vous avez besoin de sérialiser les résultats pour une API REST [2].
- **Concurrence** : DuckDB gère sa propre concurrence interne. Dans un environnement Node.js (qui est monothread), il est souvent préférable de laisser DuckDB utiliser plusieurs threads pour l'exécution des requêtes via l'option de configuration `threads`.

### Scalability considerations
Bien que DuckDB soit extrêmement performant pour l'analyse locale, il n'est pas conçu pour être une base de données distribuée. Pour la scalabilité horizontale, l'architecture typique consiste à déployer plusieurs instances Node.js, chacune exécutant sa propre instance DuckDB, interrogeant un stockage partagé (comme des fichiers Parquet sur S3).

### Reliability considerations
DuckDB offre des garanties ACID pour les transactions. Cependant, dans un environnement Node.js, si le processus plante de manière inattendue, les transactions non validées seront annulées. Il est crucial de gérer correctement les erreurs et les fermetures de processus pour s'assurer que les connexions DuckDB sont fermées proprement.

### Production recommendations
- **Surveillance de la mémoire** : Surveillez attentivement l'utilisation de la mémoire du processus Node.js, car DuckDB alloue de la mémoire en dehors du tas V8.
- **Gestion des versions** : Assurez-vous que la version du client Node.js correspond à la version du moteur DuckDB souhaitée pour éviter les incompatibilités.
- **Déploiement** : Lors du déploiement d'applications Node.js utilisant DuckDB dans des conteneurs Docker, assurez-vous que l'image de base prend en charge les binaires natifs requis par `@duckdb/node-bindings`.

### Official references
[1] DuckDB Documentation - Client APIs Overview: https://duckdb.org/docs/current/clients/overview
[2] DuckDB Documentation - Node.js Client (Neo): https://duckdb.org/docs/current/clients/node_neo/overview