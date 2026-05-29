# SQLite
## SQLite Architecture

### Overview
L'architecture de SQLite est unique en raison de son intégration directe dans le processus de l'application. Elle est conçue de manière modulaire, divisée en sous-systèmes distincts qui transforment une chaîne SQL textuelle en opérations de lecture et d'écriture de bas niveau sur le système de fichiers [1]. L'ensemble fonctionne comme un compilateur dont la cible est une machine virtuelle optimisée pour les bases de données.

### Core Concepts and Terminology
Pour comprendre l'architecture de SQLite, il convient de maîtriser les composants suivants :
* **SQL Compiler (Compilateur SQL)** : Traduit le texte SQL en un programme de bytecode. Il comprend le Tokenizer, le Parser et le Code Generator [1].
* **VDBE (Virtual Database Engine)** : La machine virtuelle qui exécute le bytecode généré par le compilateur [1]. C'est elle qui réalise concrètement le travail de recherche, d'insertion et de modification des données.
* **B-Tree & Pager** : Le moteur de stockage de bas niveau. Le B-Tree structure logiquement les données, tandis que le Pager gère les pages physiques, le cache mémoire et la cohérence transactionnelle [1].
* **VFS (Virtual File System)** : Couche d'abstraction OS permettant à SQLite d'effectuer des opérations d'E/S indépendamment de la plateforme cible (Unix, Windows, systèmes embarqués propriétaires) [1].

### Internal Architecture
Le schéma d'interopérabilité des modules SQLite montre une division claire en trois sous-systèmes principaux : le Front-end (compilateur), le Back-end (moteur d'exécution et de stockage) et les accessoires [1].

```
               +-----------------------------------+
               |           C Interface             |
               +-----------------------------------+
                                 |
        +------------------------v------------------------+
        |                  SQL Compiler                   |
        |  +-------------+   +----------+   +-----------+ |
Front   |  |  Tokenizer  |-->|  Parser  |-->|   Code    | |
End     |  +-------------+   +----------+   | Generator | |
        |                                   +-----------+ |
        +-----------------------------------------|-------+
                                                  v (Bytecode)
        +-------------------------------------------------+
        |             VDBE (Virtual Machine)              |
        +-------------------------------------------------+
                                 |
        +------------------------v------------------------+
        |                 Storage Engine                  |
        |             +---------------------+             |
Back    |             |        B-Tree       |             |
End     |             +---------------------+             |
        |                        |                        |
        |             +---------------------+             |
        |             |        Pager        |             |
        |             +---------------------+             |
        +------------------------|------------------------+
                                 v
        +-------------------------------------------------+
        |             VFS (OS Interface)                  |
        +-------------------------------------------------+
```

#### 1. Le Front-End (Compilateur SQL)
* **Tokenizer (`tokenize.c`)** : Découpe la chaîne SQL brute en une suite de jetons (tokens) individuels [1]. Fait inhabituel, c'est le Tokenizer qui appelle le Parser de manière réentrante pour des raisons de performance et de sécurité des threads.
* **Parser (`parse.y`)** : Analyse la structure des jetons pour s'assurer de leur conformité grammaticale et générer un arbre d'analyse syntaxique. Le parser est généré par **Lemon**, un générateur de parseurs LALR(1) hautement optimisé, réentrant et conçu pour éviter les fuites de mémoire lors des erreurs de syntaxe [1].
* **Code Generator (`select.c`, `insert.c`, `where.c`, etc.)** : Analyse l'arbre syntaxique et génère un programme de bytecode équivalent [1]. C'est ici que réside le **Query Planner** (planificateur de requêtes), qui décide de la meilleure stratégie d'accès aux données (choix des index, ordre des jointures) [1] [2].

#### 2. Le Back-End
* **VDBE (`vdbe.c`)** : Exécute le programme de bytecode. Chaque instruction (opcode) manipule des registres ou interagit directement avec la couche B-Tree. Le VDBE utilise un type de données interne nommé `Mem` (`vdbemem.c`) pour représenter toutes les valeurs SQL (chaînes, entiers, réels, BLOB, NULL) [1].
* **B-Tree (`btree.c`)** : SQLite stocke ses tables et ses index sous forme de structures B-Tree (arbres équilibrés) [1]. Les tables utilisent des B-Trees de type "Table B-Tree" (où les clés sont des entiers `rowid` et les données sont stockées dans les feuilles), tandis que les index utilisent des B-Trees de type "Index B-Tree" (clés composites sans données associées dans les feuilles) [3].
* **Pager (`pager.c`, `wal.c`)** : Gère la lecture/écriture de blocs de données de taille fixe (pages) [1]. Il implémente les algorithmes de verrouillage de fichiers, le cache de pages mémoire (`pcache.c`) et les protocoles de journalisation (Rollback Journal ou WAL) nécessaires pour garantir l'atomicité et la durabilité des transactions [1] [4].

#### 3. VFS (Virtual File System)
La couche VFS (`os_unix.c`, `os_win.c`) fournit une interface uniforme pour les appels système de gestion des fichiers et du temps [1]. Elle permet à SQLite d'être portable sur n'importe quel système d'exploitation sans modifier le code des couches supérieures.

### Storage and Query Execution Behavior
Lorsqu'une requête telle que `SELECT name FROM users WHERE id = 5;` est soumise :
1. L'interface compile la requête en bytecode via `sqlite3_prepare_v2()`.
2. Le bytecode généré ressemble à une suite d'instructions d'assemblage (par exemple : ouvrir un curseur sur la table `users`, effectuer une recherche dichotomique sur la clé `5`, lire la colonne `name`, retourner la ligne).
3. L'application appelle `sqlite3_step()`, ce qui démarre l'exécution du VDBE.
4. Le VDBE demande au module B-Tree de positionner un curseur sur la clé `5`.
5. Le B-Tree détermine sur quelle page physique se trouve cette clé et la demande au Pager.
6. Le Pager vérifie si la page est dans le cache mémoire. Si ce n'est pas le cas, il appelle le VFS pour la lire physiquement depuis le disque, puis la charge en mémoire.
7. Le B-Tree extrait la ligne, le VDBE lit la colonne demandée et la renvoie à l'application cliente.

### Best Practices and Production Recommendations
* **Réutiliser les requêtes préparées** : La compilation SQL (Tokenization, Parsing, Code Generation) est une opération coûteuse. Pour les requêtes exécutées fréquemment, préparez-les une seule fois avec `sqlite3_prepare_v2()` et réutilisez-les en liant de nouveaux paramètres avec les fonctions `sqlite3_bind_*()`.
* **Surveiller la taille des pages** : La taille de page par défaut (4096 octets) est optimale pour la majorité des systèmes de fichiers modernes. Ne la modifiez que si votre profil d'accès aux données le justifie (par exemple, de très grandes lignes ou des écritures extrêmement petites en environnement embarqué).
* **Exploiter `EXPLAIN`** : Utilisez l'instruction `EXPLAIN` ou `EXPLAIN QUERY PLAN` devant vos requêtes pour inspecter le bytecode généré ou comprendre comment le Query Planner va exécuter la recherche [1] [2].

### References
[1] Architecture of SQLite. https://sqlite.org/arch.html  
[2] Query Planning. https://sqlite.org/queryplanner.html  
[3] Exploring SQLite's Internals. https://www.bswanson.dev/blog/exploring-sqlite-internals/  
[4] File Locking And Concurrency In SQLite Version 3. https://sqlite.org/lockingv3.html
