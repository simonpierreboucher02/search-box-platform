# SQLite
## SQLite on Desktop (Windows, macOS, Linux)

### Overview
SQLite est largement utilisé dans le développement d'applications de bureau (desktop) sur Windows, macOS et Linux [1]. Des logiciels de renommée mondiale tels que Mozilla Firefox, Adobe Photoshop, Dropbox, et même des composants internes de systèmes d'exploitation (comme macOS et Windows) intègrent SQLite pour gérer les préférences des utilisateurs, stocker les historiques de navigation, indexer les fichiers ou servir de format de fichier d'application standard [1] [2]. Sa portabilité totale et sa simplicité d'intégration en font un composant clé de l'écosystème desktop.

### Core Concepts and Terminology
* **Cross-Platform Compatibility (Compatibilité multiplateforme)** : La capacité d'un fichier de base de données SQLite unique à être copié et lu sans aucune modification entre des systèmes d'exploitation et des architectures matérielles différentes [1].
* **Application File Format (Format de fichier d'application)** : L'utilisation de SQLite comme alternative moderne et robuste aux formats de fichiers personnalisés (XML, JSON, fichiers binaires propriétaires) pour enregistrer les projets ou les documents créés par un logiciel de bureau [2].
* **Local-First Architecture** : Une approche de conception logicielle où l'application desktop fonctionne principalement sur une base de données locale rapide (SQLite) et synchronise ses modifications en arrière-plan avec un serveur cloud lorsque la connexion Internet est disponible.

### Desktop Integration and Ecosystem
Sur les systèmes de bureau, SQLite est généralement intégré de trois manières différentes :

#### 1. Format de fichier d'application standard
L'équipe de développement de SQLite recommande activement d'utiliser SQLite comme format de fichier pour les documents d'application (comme le format `.psd` de Photoshop ou `.docx` de Word) [2].
* **Avantages** : Vous bénéficiez gratuitement des transactions ACID (pas de perte de données si l'ordinateur s'éteint brutalement pendant l'enregistrement), d'un accès aléatoire rapide aux données sans devoir charger l'intégralité du fichier en mémoire, et de la possibilité d'interroger le fichier à l'aide d'outils tiers standards [2].
* **Exemple** : Les logiciels de CAO ou de montage vidéo utilisent fréquemment SQLite pour enregistrer les projets des utilisateurs.

#### 2. Intégration dans les frameworks desktop modernes
* **Electron / Tauri** : Pour les applications desktop construites avec des technologies web (HTML/CSS/JavaScript), SQLite est accessible via des liaisons (bindings) Node.js (comme `better-sqlite3`) ou Rust (comme `rusqlite`). C'est l'alternative idéale à l'API `IndexedDB` des navigateurs pour stocker de grands volumes de données de manière persistante et performante sur la machine de l'utilisateur.
* **Qt (C++)** : Le framework de développement d'applications desktop Qt intègre un pilote SQL natif pour SQLite (`QSQLITE`), permettant d'intégrer des bases de données locales de manière transparente dans des interfaces graphiques riches.
* **.NET / C# (Windows Presentation Foundation / WinUI)** : L'écosystème Microsoft propose le package officiel `Microsoft.Data.Sqlite` pour intégrer SQLite de manière performante dans les applications Windows natives.

### Desktop-Specific Performance and Security Strategies
Les ordinateurs de bureau possèdent généralement plus de ressources (processeurs multi-cœurs, SSD rapides, grande quantité de RAM) que les appareils mobiles, mais ils font face à d'autres défis :

* **SSD et E/S rapides** : Tirez parti de la puissance des SSD desktop en activant le mode WAL et en augmentant la taille du cache mémoire (`PRAGMA cache_size = -128000;` alloue $128\text{ Mo}$ de cache) [3] [4]. Les lectures et écritures s'effectueront à la vitesse maximale autorisée par le matériel.
* **Multi-processus concurrents** : Sur un ordinateur de bureau, l'utilisateur peut ouvrir plusieurs instances de votre application ou utiliser des utilitaires d'indexation d'arrière-plan. Utilisez `PRAGMA busy_timeout = 10000;` pour gérer la concurrence d'accès sur le fichier de base de données unique de manière transparente [4].
* **Sécurisation des fichiers locaux** : Sur les ordinateurs partagés, protégez le fichier de base de données SQLite en le stockant dans le répertoire de données d'application sécurisé de l'utilisateur (par exemple, `%APPDATA%` sous Windows, `~/Library/Application Support` sous macOS, ou `~/.local/share` sous Linux) et appliquez des permissions de fichiers OS restrictives (lecture/écriture uniquement pour le propriétaire).

### Best Practices and Production Recommendations
* **Assurer la rétrocompatibilité des schémas** : Contrairement aux applications web où vous contrôlez le serveur, les utilisateurs desktop peuvent installer de nouvelles versions tout en conservant d'anciens fichiers de base de données. Utilisez la commande `PRAGMA user_version` pour stocker la version actuelle du schéma et implémentez un mécanisme de migration automatique et robuste lors de l'ouverture du fichier.
* **Gérer proprement le mode veille de l'OS** : Les ordinateurs desktop peuvent entrer en mode veille prolongée ou hibernation à tout moment. Assurez-vous que votre application intercepte les événements système de mise en veille pour valider et fermer les transactions d'écriture actives avant que le système ne s'endorme, évitant ainsi de bloquer les fichiers temporaires `-wal` ou `-shm`.

### Common Mistakes
* **Stocker le fichier de base de données dans le répertoire d'installation** : Tenter d'écrire le fichier de base de données SQLite dans le répertoire de l'application (comme `C:\Program Files\My_App`). Sur les systèmes d'exploitation modernes, ces répertoires sont strictement protégés en lecture seule pour les utilisateurs standard, ce qui provoquera des erreurs d'accès refusé (`SQLITE_READONLY` ou `SQLITE_CANTOPEN`).
* **Ignorer la fragmentation disque** : Laisser la base de données grandir et se fragmenter au fil des ans sans jamais exécuter de commande `VACUUM;` ou de réindexation, ce qui finit par dégrader les performances d'E/S sur les disques durs traditionnels.

### References
[1] SQLite Home Page (Famous Users). https://sqlite.org/famous.html  
[2] SQLite as an Application File Format. https://sqlite.org/appfileformat.html  
[3] Write-Ahead Logging. https://sqlite.org/wal.html  
[4] Pragma statements supported by SQLite. https://sqlite.org/pragma.html
