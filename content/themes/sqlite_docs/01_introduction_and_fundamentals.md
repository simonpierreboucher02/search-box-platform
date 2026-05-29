# SQLite
## Introduction and Fundamentals

### Overview
SQLite est un moteur de base de données relationnelle SQL autonome, sans serveur, sans configuration et hautement fiable [1]. Contrairement à la majorité des autres bases de données SQL (telles que PostgreSQL, MySQL ou Oracle), SQLite n'est pas un processus serveur distinct avec lequel l'application communique via des sockets réseau. Au lieu de cela, la bibliothèque SQLite est liée directement à l'application, devenant une partie intégrante de celle-ci. L'ensemble de la base de données (schéma, tables, index et données) est stocké dans un seul fichier ordinaire sur le disque dur de l'hôte, ce qui en fait un choix idéal pour le stockage de données locales, les applications embarquées et les architectures "local-first" [2].

### Core Concepts and Terminology
Le fonctionnement de SQLite repose sur plusieurs concepts clés qui le distinguent des systèmes de gestion de bases de données relationnelles (SGBDR) traditionnels :
* **Base de données embarquée (Embedded Database)** : SQLite fonctionne au sein de l'espace d'adressage du processus de l'application cliente. Il n'y a aucun processus intermédiaire (daemon) à gérer ou à configurer.
* **Zéro-Configuration (Zero-Configuration)** : SQLite ne nécessite aucune installation, configuration, initialisation ou administration. Il n'y a pas de serveurs à démarrer, arrêter ou surveiller, ni de privilèges d'accès à configurer.
* **Fichier de base de données unique (Single Database File)** : Une base de données SQLite complète est contenue dans un seul fichier disque standard. Ce fichier est multiplateforme et peut être copié librement entre des systèmes d'architectures différentes (32 bits ou 64 bits, big-endian ou little-endian) sans altération.
* **Manifest Typing (Typage dynamique)** : Contrairement au typage rigide et statique de la plupart des SGBDR, SQLite associe le type de données à la valeur elle-même, et non à la colonne dans laquelle elle est stockée. Cela offre une flexibilité de développement unique, bien que des tables strictes soient désormais disponibles pour les cas exigeant une conformité classique [3].

### Internal Architecture and Storage Behavior
D'un point de vue architectural, SQLite est structuré comme un compilateur qui traduit les instructions SQL en bytecode, exécuté ensuite par une machine virtuelle intégrée appelée le VDBE (Virtual Database Engine) [4].

| Composant | Rôle Principal |
| :--- | :--- |
| **Interface C** | Point d'entrée de la bibliothèque (fonctions `sqlite3_open`, `prepare`, `step`, etc.). |
| **Compilateur SQL** | Analyseur lexical (Tokenizer), analyseur syntaxique (Parser) et générateur de code bytecode. |
| **Machine Virtuelle (VDBE)** | Exécute les instructions de bytecode pour manipuler les données. |
| **B-Tree** | Organise les données sur disque sous forme de structures arborescentes pour les tables et les index. |
| **Pager** | Gère le cache mémoire, les verrous de fichiers et implémente les garanties ACID. |
| **OS Interface (VFS)** | Abstraction du système d'exploitation pour la portabilité (Unix, Windows). |

Le stockage physique repose sur un modèle paginé. Le fichier de base de données est divisé en blocs de taille fixe appelés "pages" (généralement de 4096 octets) [5]. Le Pager gère la lecture et l'écriture de ces pages, en s'assurant que les transactions respectent les propriétés ACID (Atomicité, Cohérence, Isolation, Durabilité) grâce à l'utilisation d'un journal de rollback ou d'un journal d'écriture anticipée (WAL) [6].

### File System Interactions and Common Workflows
SQLite interagit avec le système de fichiers hôte par l'intermédiaire de l'interface VFS (Virtual File System) [4]. Lors de l'exécution d'écritures, SQLite ne se contente pas de modifier le fichier principal. Il crée des fichiers temporaires pour garantir la sécurité des transactions :
1. **Fichier principal (`base.db`)** : Contient l'état persistant de la base de données.
2. **Journal de Rollback (`base.db-journal`)** : Créé temporairement lors des transactions traditionnelles pour stocker l'état d'origine des pages modifiées en cas d'annulation ou de panne [6].
3. **Write-Ahead Log (`base.db-wal`)** : Utilisé en mode WAL pour enregistrer les modifications de manière séquentielle avant de les reporter dans le fichier principal lors des points de contrôle (checkpoints) [6].
4. **Fichier de mémoire partagée (`base.db-shm`)** : Utilisé uniquement en mode WAL pour coordonner l'accès concurrent entre plusieurs processus.

Un workflow typique d'application consiste à ouvrir la base de données via `sqlite3_open_v2()`, à compiler une requête SQL avec `sqlite3_prepare_v2()`, à lier des paramètres, à exécuter la requête avec un ou plusieurs appels à `sqlite3_step()`, puis à libérer la déclaration avec `sqlite3_finalize()`.

### Best Practices and Production Recommendations
* **Utiliser des requêtes préparées** : Ne jamais concaténer de chaînes de caractères pour construire des requêtes SQL afin d'éviter les injections SQL et de maximiser la réutilisation du cache de compilation.
* **Activer le mode WAL** : Pour la majorité des applications de production, le mode WAL (`PRAGMA journal_mode=WAL;`) offre de bien meilleures performances d'écriture et permet des lectures et écritures simultanées [6].
* **Gérer les transactions explicitement** : Regrouper les opérations d'écriture multiples au sein d'un bloc `BEGIN TRANSACTION ... COMMIT;`. Par défaut, SQLite exécute chaque instruction d'écriture dans sa propre transaction (auto-commit), ce qui provoque un accès disque physique extrêmement lent pour chaque ligne insérée.
* **Définir un timeout de verrouillage** : Utiliser `PRAGMA busy_timeout = 5000;` pour éviter que l'application ne lève immédiatement une erreur `SQLITE_BUSY` en cas de concurrence d'écriture temporaire.

### Common Mistakes
* **Oublier de finaliser les statements** : Ne pas appeler `sqlite3_finalize()` sur les requêtes préparées peut entraîner des fuites de mémoire et maintenir des verrous actifs sur la base de données.
* **Écritures individuelles massives** : Insérer des milliers de lignes individuellement sans transaction explicite est l'erreur de performance la plus courante. Cela force SQLite à synchroniser physiquement le disque pour chaque ligne.
* **Utilisation sur des systèmes de fichiers réseau (NFS, SMB)** : SQLite repose sur des verrous de fichiers POSIX ou Windows rigoureux. Les systèmes de fichiers réseau ont souvent des implémentations de verrouillage boguées ou lentes, ce qui peut corrompre la base de données ou dégrader fortement les performances [2].

### References
[1] SQLite Home Page. https://sqlite.org/  
[2] Appropriate Uses For SQLite. https://sqlite.org/whentouse.html  
[3] Datatypes In SQLite. https://sqlite.org/datatype3.html  
[4] Architecture of SQLite. https://sqlite.org/arch.html  
[5] Database File Format. https://sqlite.org/fileformat.html  
[6] Write-Ahead Logging. https://sqlite.org/wal.html
