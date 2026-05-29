# SQLite
## Security and Threat Modeling

### Overview
La sécurité d'une base de données embarquée comme SQLite diffère fondamentalement de celle d'un SGBDR client-serveur classique [1]. Dans SQLite, il n'y a pas de comptes utilisateurs de base de données, de rôles ou de privilèges réseau à configurer. La sécurité de SQLite repose entièrement sur la sécurité du système d'exploitation hôte et sur la manière dont l'application cliente interagit avec la bibliothèque [1] [2]. Si une application peut lire et écrire le fichier de base de données physique sur le disque, elle possède un contrôle total sur l'ensemble des données [1].

### Core Concepts and Threat Vectors
* **SQL Injection (Injection SQL)** : L'attaque par laquelle un attaquant injecte du code SQL malveillant dans des variables dynamiques non sécurisées pour manipuler la base de données [1].
* **Untrusted Database Files (Fichiers de base de données non fiables)** : Le risque lié à l'ouverture de fichiers de base de données SQLite fournis par des tiers non fiables, qui peuvent contenir des structures malveillantes exploitant des vulnérabilités de la bibliothèque [1].
* **SQLITE_TRUSTED_SCHEMA** : Une option de configuration critique qui détermine si SQLite fait confiance aux fonctions personnalisées et aux déclencheurs définis au sein du schéma de la base de données [1].
* **Database Encryption (Chiffrement de base de données)** : Le chiffrement physique des pages de données sur le disque pour empêcher la lecture ou la modification directe du fichier par des tiers non autorisés [3].

### Threat Modeling and Mitigation Strategies

#### 1. Prévention des injections SQL
L'injection SQL reste la vulnérabilité la plus courante et la plus destructrice. Dans SQLite, une injection SQL réussie peut non seulement permettre d'extraire des données confidentielles, mais aussi d'exécuter du code arbitraire si le chargement d'extensions est activé [1].
* **Atténuation** : Utilisez systématiquement des requêtes préparées avec des paramètres liés (`sqlite3_bind_*`) au lieu de concaténer des chaînes de caractères [1]. Les paramètres liés séparent strictement le code SQL exécutable des données utilisateur, rendant l'injection physiquement impossible [1].

#### 2. Sécurisation du schéma (Defense Against The Dark Arts)
SQLite stocke la définition de ses tables, index, vues et déclencheurs directement dans une table système cachée nommée `sqlite_schema` [1]. Si votre application ouvre un fichier de base de données externe fourni par un utilisateur, un attaquant peut avoir modifié cette table système pour y insérer des déclencheurs malveillants ou des colonnes générées complexes conçues pour saturer la mémoire, planter l'application ou exécuter du code malveillant lors de la lecture des données [1].
* **Atténuation** : Configurez `PRAGMA trusted_schema = OFF;` (ou compilez avec `-DSQLITE_TRUSTED_SCHEMA=0`) [1]. Cela indique à SQLite de ne pas exécuter automatiquement de fonctions personnalisées ou de déclencheurs définis dans le schéma lors de l'ouverture du fichier, sauf s'ils ont été explicitement autorisés par l'application hôte [1].

#### 3. Chiffrement de la base de données
Par défaut, le fichier SQLite est stocké en texte clair. N'importe qui ayant un accès physique ou logique au fichier peut lire l'intégralité des données.
* **Atténuation** : Utilisez des extensions de chiffrement transparentes éprouvées au niveau de la page [3].
  * **SQLCipher** : L'extension open-source de référence qui chiffre l'intégralité du fichier (y compris les en-têtes et les métadonnées) en utilisant l'algorithme AES-256 [3]. Les pages sont déchiffrées à la volée en mémoire lors de leur lecture par le Pager, garantissant qu'aucun octet clair n'est écrit sur le disque.
  * **SQLiteSEE** (SQLite Encryption Extension) : L'extension officielle payante fournie par l'équipe de développement de SQLite [3].

### Best Practices and Security Hardening
* **Désactiver impérativement le chargement d'extensions** : Sauf si votre application en a explicitement besoin, assurez-vous que le chargement d'extensions dynamiques est désactivé sur toutes vos connexions de bases de données [1].
* **Limiter les ressources (Limits)** : Utilisez l'API `sqlite3_limit()` pour définir des limites strictes sur la taille maximale d'une requête SQL, la longueur des chaînes, le nombre de colonnes dans une table ou la profondeur des déclencheurs [1] [4]. Cela permet de se prémunir contre les attaques par déni de service (DoS) basées sur des requêtes conçues pour saturer les ressources de la machine.
* **Appliquer le principe du moindre privilège au niveau de l'OS** : Configurez les permissions de fichiers du système d'exploitation hôte de manière à ce que seul l'utilisateur système exécutant l'application puisse lire et écrire dans le fichier de base de données SQLite et ses fichiers temporaires (`-wal`, `-journal`).

### Common Mistakes
* **Faire confiance aux fichiers SQLite téléchargés** : Ouvrir un fichier de base de données SQLite arbitraire téléchargé sur Internet sans activer le mode de sécurité strict (`trusted_schema = OFF`) et sans limiter les privilèges de la bibliothèque.
* **Concaténer des entrées utilisateur dans des requêtes d'administration** : Utiliser des fonctions comme `printf` ou la concaténation de chaînes pour construire des instructions `CREATE TABLE` ou `DROP TABLE` basées sur des entrées utilisateur dynamiques, introduisant des failles d'injection SQL d'administration.

### References
[1] Defense Against The Dark Arts. https://sqlite.org/security.html  
[2] Appropriate Uses For SQLite. https://sqlite.org/whentouse.html  
[3] SQLite Encryption Extension. https://sqlite.org/see/doc/trunk/www/index.wiki  
[4] Limits In SQLite. https://sqlite.org/limits.html
