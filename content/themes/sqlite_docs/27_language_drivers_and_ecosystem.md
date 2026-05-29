# SQLite
## Language Drivers and Ecosystem

### Overview
Bien que le noyau de SQLite soit écrit en C, la bibliothèque est intégrée dans la quasi-totalité des langages de programmation modernes grâce à un écosystème de pilotes (drivers) et d'ORM (Object-Relational Mapping) extrêmement riche [1] [2]. Chaque langage possède ses propres abstractions pour encapsuler l'API C native de SQLite, offrant des syntaxes adaptées (idiomatiques) tout en tirant parti des performances exceptionnelles du moteur de base de données sous-jacent [1].

### Core Concepts and Terminology
* **Driver (Pilote)** : La bibliothèque logicielle qui fournit l'interface de liaison entre un langage de programmation spécifique et l'API C de SQLite [1].
* **ORM (Object-Relational Mapping)** : Une couche d'abstraction de haut niveau qui permet de manipuler les données de la base de données sous forme d'objets ou de structures natives du langage, masquant le code SQL brut.
* **CGO (C Go)** : Le mécanisme utilisé en Go pour appeler du code C, fréquemment requis pour utiliser SQLite mais qui introduit des contraintes de compilation spécifiques.

### Language Ecosystem and Drivers Overview

#### 1. Python (`sqlite3`)
SQLite est intégré directement dans la bibliothèque standard de Python via le module `sqlite3` [1].
* **Utilisation** : Il respecte la spécification DB-API 2.0 de Python, ce qui le rend extrêmement simple à utiliser.
* **ORM** : **SQLAlchemy** et **Peewee** sont les ORM de référence en Python pour interagir avec SQLite de manière robuste et élégante.

#### 2. Node.js / JavaScript
Dans l'écosystème Node.js, l'accès à SQLite s'effectue principalement via deux packages populaires :
* **`sqlite3`** : Le pilote historique asynchrone, basé sur des liaisons C++ natives.
* **`better-sqlite3`** : Un pilote synchrone hautement optimisé. Contrairement aux idées reçues, l'utilisation d'une API synchrone pour SQLite dans Node.js est beaucoup plus rapide que l'API asynchrone car elle évite la surcharge liée aux allers-retours entre la boucle d'événements (Event Loop) et les threads d'arrière-plan pour des opérations locales qui s'exécutent en quelques microsecondes.
* **ORM** : **Prisma**, **Drizzle ORM** et **Sequelize** offrent un excellent support de SQLite.

#### 3. Rust (`rusqlite`)
L'écosystème Rust propose la bibliothèque **`rusqlite`** pour interagir de manière sûre et performante avec SQLite.
* **Sécurité** : `rusqlite` tire parti du système de types et de possession (ownership) de Rust pour garantir au moment de la compilation qu'aucune fuite de mémoire ou accès concurrent non sécurisé sur la base de données ne peut survenir.
* **Compilation sans C (Pure Rust)** : Si vous souhaitez éviter de dépendre d'un compilateur C lors de la compilation de votre projet Rust, vous pouvez utiliser le crate **`sqlx`** (qui supporte SQLite de manière asynchrone) ou opter pour des implémentations alternatives en pur Rust comme `sqlite-vfs`.

#### 4. Go (`go-sqlite3` vs `modernc.org/sqlite`)
Le pilote Go de référence est **`github.com/mattn/go-sqlite3`**.
* **Contrainte CGO** : Comme il s'appuie sur la bibliothèque C native, son utilisation nécessite d'activer CGO (`CGO_ENABLED=1`), ce qui complique la compilation croisée (cross-compilation) de vos binaires Go.
* **Alternative sans CGO** : Pour compiler vos applications Go de manière totalement autonome sans dépendance C, vous pouvez utiliser le pilote de substitution **`modernc.org/sqlite`**, qui est une traduction automatique du code C de SQLite en pur Go.

| Langage | Pilote de Référence | ORM Populaire | Recommandation Performance |
| :--- | :--- | :--- | :--- |
| **Python** | `sqlite3` (intégré) | SQLAlchemy / Peewee | Utiliser des transactions explicites pour les écritures. |
| **Node.js** | `better-sqlite3` | Drizzle ORM / Prisma | Privilégier `better-sqlite3` pour les performances CPU. |
| **Rust** | `rusqlite` | Diesel / SeaORM | Utiliser le mode `bundled` pour compiler SQLite statiquement. |
| **Go** | `go-sqlite3` | GORM / Ent | Activer le pool de connexions limité à 1 pour les écritures. |

### Best Practices and Production Recommendations
* **Configurer correctement le pool de connexions** : Contrairement aux bases de données réseau (PostgreSQL), SQLite n'aime pas la concurrence d'écriture multi-connexions. Si vous utilisez un ORM ou un framework web, configurez votre pool de connexions pour limiter le nombre maximal de connexions d'écriture à exactement **1** [3]. Cela évite les erreurs de verrouillage `SQLITE_BUSY` lors des écritures simultanées [3].
* **Utiliser les versions embarquées (Bundled)** : Lors de l'installation de vos pilotes de langages, configurez-les pour compiler et lier statiquement la version de SQLite fournie avec le pilote (souvent appelée option `bundled` ou `static`) plutôt que d'utiliser la bibliothèque SQLite partagée du système d'exploitation. Cela garantit que votre application s'exécute toujours avec la même version de SQLite, évitant ainsi les bogues d'incompatibilité de fonctionnalités en production.

### Common Mistakes
* **Abuser de l'asynchronisme dans Node.js ou Go** : Tenter d'exécuter des milliers de petites requêtes de lecture de manière asynchrone et parallèle sur SQLite. Comme SQLite accède directement à la mémoire locale ou au disque local sans latence réseau, la surcharge de gestion de l'asynchronisme (promesses, goroutines) est souvent plus élevée que le temps d'exécution physique de la requête SQL elle-même.
* **Ignorer la compilation croisée en Go** : Tenter de compiler un projet Go intégrant `go-sqlite3` pour une cible Linux ARM depuis une machine Windows sans configurer de chaîne de compilation croisée CGO appropriée, provoquant des échecs de compilation systématiques.

### References
[1] SQLite Home Page. https://sqlite.org/  
[2] SQLite as an Application File Format. https://sqlite.org/appfileformat.html  
[3] SQLite concurrent writes and "database is locked" errors. https://tenthousandmeters.com/blog/sqlite-concurrent-writes-and-database-is-locked-errors/
