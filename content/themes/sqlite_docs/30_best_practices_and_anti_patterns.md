# SQLite
## Best Practices and Anti-Patterns

### Overview
SQLite est un moteur de base de données d'une flexibilité et d'une fiabilité exceptionnelles, mais sa nature embarquée et ses mécanismes internes uniques nécessitent d'adopter des pratiques de conception et de développement spécifiques [1] [2]. Ce document synthétise les meilleures pratiques validées en production par l'écosystème SQLite et met en lumière les anti-patterns (les mauvaises pratiques) les plus courants à éviter absolument pour garantir le succès de vos projets [1] [2].

### Core Concepts and Terminology
* **Best Practices (Bonnes pratiques)** : Les modèles de conception et de configuration qui maximisent les performances, la sécurité et la fiabilité de SQLite en production [1].
* **Anti-Patterns (Mauvaises pratiques)** : Les approches architecturales ou de développement qui contredisent la philosophie de SQLite, provoquant des goulots d'étranglement de performance, des corruptions de données ou des failles de sécurité [2].
* **WAL Mode** : Le mode d'écriture anticipée recommandé pour la majorité des applications web et concurrentes [3].

### Summary of Best Practices (Les Bonnes Pratiques)

#### 1. Configuration et Concurrence
* **Activer le mode WAL** : Sauf contraintes matérielles ou de lecture seule strictes, utilisez toujours le mode WAL (`PRAGMA journal_mode=WAL;`) associé à une synchronisation normale (`PRAGMA synchronous=NORMAL;`) [3]. Cela offre le meilleur compromis entre vitesse d'écriture et sécurité des données.
* **Définir un Timeout Automatique** : Ne laissez jamais la configuration par défaut de rejet immédiat des verrous. Configurez systématiquement `PRAGMA busy_timeout = 5000;` pour gérer de manière totalement transparente la concurrence d'accès temporaire [4].
* **Limiter le Pool d'Écriture à 1** : Si vous utilisez un framework web ou un ORM multithread, configurez votre pool de connexions pour limiter le nombre maximal de connexions d'écriture à exactement **1**, tout en permettant plusieurs connexions de lecture simultanées [5].

#### 2. Conception de Schéma et SQL
* **Utiliser `INTEGER PRIMARY KEY` pour vos identifiants** : Déclarez toujours votre clé primaire numérique sous cette forme exacte pour créer un alias direct du `rowid` physique et bénéficier de recherches dichotomiques ultra-rapides [1].
* **Exploiter les Tables `STRICT` pour la Cohérence** : Pour les nouveaux projets exigeant une conformité stricte des types, activez les tables `STRICT` afin de détecter les erreurs de typage au plus tôt dans le cycle de développement [6].
* **Activer la vérification des clés étrangères** : N'oubliez pas d'exécuter `PRAGMA foreign_keys = ON;` immédiatement après chaque ouverture de connexion pour garantir l'intégrité référentielle de vos données [4].

#### 3. API et Développement
* **Utiliser des Requêtes Préparées avec Paramètres Liés** : Ne concaténez jamais de chaînes de caractères pour construire vos requêtes SQL. Utilisez des paramètres liés (`sqlite3_bind_*`) pour vous prémunir définitivement contre les injections SQL [2].
* **Regrouper les Écritures dans des Transactions Explicites** : Évitez le mode auto-commit pour les écritures multiples. Enveloppez vos opérations dans des blocs `BEGIN TRANSACTION ... COMMIT;` pour diviser le temps d'accès disque par 100 [2].

### Summary of Anti-Patterns (Les Mauvaises Pratiques à Éviter)

#### 1. L'Anti-Pattern "Database-on-Network-Share" (SQLite sur réseau partagé)
* **Description** : Stocker le fichier de base de données SQLite sur un système de fichiers réseau partagé (NFS, SMB/CIFS, AWS EFS) pour permettre à plusieurs serveurs d'y accéder simultanément.
* **Conséquences** : Les performances s'effondrent en raison de la latence réseau sur chaque appel de verrouillage physique, et les implémentations de verrouillage réseau défaillantes provoquent fréquemment des corruptions physiques irréparables du fichier.
* **Alternative** : Utilisez des outils de réplication modernes conçus pour SQLite comme **LiteFS** ou **Litestream**, ou migrez vers un SGBDR client-serveur classique (PostgreSQL) si vous avez besoin d'un accès réseau simultané direct [2].

#### 2. L'Anti-Pattern "BLOB-Abuse" (Stockage de fichiers massifs)
* **Description** : Stocker des milliers de grands fichiers binaires (images haute résolution, vidéos, fichiers PDF de plusieurs mégaoctets) directement sous forme de BLOBs dans des tables SQLite fréquemment lues.
* **Conséquences** : Sature rapidement le cache de pages mémoire de SQLite, augmente drastiquement la fragmentation du fichier de base de données et ralentit l'ensemble des requêtes de lecture de la table (en raison du chargement des pages de débordement).
* **Alternative** : Enregistrez les fichiers physiques sur le disque dur de la machine (ou sur un stockage objet comme S3) et ne stockez que leurs chemins d'accès locaux ou leurs URLs dans SQLite [7].

#### 3. L'Anti-Pattern "Long-Running-Read-Transactions" (Transactions de lecture infinies)
* **Description** : Ouvrir une transaction de lecture (`BEGIN; SELECT ...`) et la laisser ouverte indéfiniment (par exemple, en attendant une entrée utilisateur ou une réponse d'API réseau) avant de la fermer.
* **Conséquences** : En mode WAL, une transaction de lecture ouverte bloque le processus de checkpoint automatique. Le fichier WAL ne peut plus être purgé ni réinitialisé et grandit de manière excessive (plusieurs gigaoctets), ce qui finit par saturer le disque dur et dégrader fortement les performances de lecture.
* **Alternative** : Gardez vos transactions de lecture les plus courtes possible. Lisez les données requises, fermez immédiatement la transaction, effectuez vos traitements logiques ou vos appels réseau, puis ouvrez une nouvelle transaction si nécessaire.

### Synthesis Table: When to Use and When Not to Use SQLite

| Utilisez SQLite si : | Évitez SQLite (et préférez PostgreSQL) si : |
| :--- | :--- |
| Les données sont stockées localement sur la même machine que l'application [2]. | Plusieurs serveurs distants doivent écrire simultanément dans la base de données via le réseau [2]. |
| L'application nécessite une latence de lecture ultra-faible (inférieure à la milliseconde) [2]. | Le volume de données d'écriture concurrentes est extrêmement élevé et constant. |
| Le système est embarqué, mobile, ou IoT autonome sans administration [2]. | Vous avez besoin de fonctionnalités d'entreprise avancées (comme les procédures stockées ou la sécurité basée sur les rôles). |
| Vous concevez un format de fichier d'application robuste et portable [2]. | Vous devez stocker des téraoctets de données (bien que SQLite supporte théoriquement jusqu'à $140\text{ To}$) [8]. |

### References
[1] Query Planning. https://sqlite.org/queryplanner.html  
[2] Appropriate Uses For SQLite. https://sqlite.org/whentouse.html  
[3] Write-Ahead Logging. https://sqlite.org/wal.html  
[4] Pragma statements supported by SQLite. https://sqlite.org/pragma.html  
[5] SQLite concurrent writes and "database is locked" errors. https://tenthousandmeters.com/blog/sqlite-concurrent-writes-and-database-is-locked-errors/  
[6] Datatypes In SQLite (Strict Tables). https://sqlite.org/datatype3.html  
[7] Internal versus External Blob Storage. https://sqlite.org/intern_vs_extern_blobs.html  
[8] Limits In SQLite. https://sqlite.org/limits.html
