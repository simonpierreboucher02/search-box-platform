# SQLite
## SQLite on Mobile (iOS and Android)

### Overview
SQLite est le moteur de base de données standard de facto pour le développement d'applications mobiles sur iOS et Android [1]. Intégré nativement au cœur de ces deux systèmes d'exploitation, SQLite alimente des milliards d'appareils mobiles à travers le monde [1]. Son architecture légère, son absence de processus serveur et sa fiabilité exceptionnelle en font le choix idéal pour stocker les données locales des applications, gérer le cache hors ligne et supporter les architectures synchronisées [1] [2].

### Core Concepts and Terminology
* **Native Integration (Intégration native)** : La présence physique de la bibliothèque SQLite préinstallée dans les répertoires système d'iOS et d'Android, accessible directement par les API du système [1].
* **Core Data / Room** : Les frameworks d'abstraction de base de données officiels fournis par Apple (iOS) et Google (Android) qui encapsulent SQLite sous forme d'ORM (Object-Relational Mapping) modernes [2].
* **Power Constraints (Contraintes énergétiques)** : Les limitations matérielles spécifiques aux appareils mobiles (autonomie de la batterie, cycles d'écriture de la mémoire flash) qui imposent des stratégies d'optimisation strictes pour les accès à la base de données.

### Platform Integrations and APIs

#### 1. SQLite sur iOS
Sous iOS, la bibliothèque SQLite est écrite en C et est accessible directement par n'est-ce que l'import de l'en-tête `<sqlite3.h>`.
* **Core Data** : Le framework d'Apple utilise par défaut SQLite comme moteur de stockage physique d'arrière-plan [2]. Bien que Core Data gère le cycle de vie des objets, il traduit toutes les requêtes en instructions SQL SQLite hautement optimisées.
* **Swift & Objective-C** : De nombreux développeurs préfèrent contourner Core Data pour utiliser des wrappers Swift plus légers et directs comme **GRDB.swift** ou **FMDB**, qui offrent un contrôle plus fin sur les performances, le mode WAL et les requêtes SQL brutes.

#### 2. SQLite sur Android
Android intègre SQLite de manière native via le package Java `android.database.sqlite`.
* **Room Persistence Library** : C'est l'ORM officiel recommandé par Google pour le développement Android moderne [2]. Room fournit une couche d'abstraction robuste sur SQLite, permettant des vérifications de requêtes SQL au moment de la compilation et un support complet des flux réactifs (LiveData, RxJava, Kotlin Coroutines Flow) [2].
* **NDK** : Pour les applications de jeux vidéo ou les applications multiplateformes (écrites en C++ ou Rust), les développeurs peuvent lier directement leur propre version de SQLite via le NDK d'Android pour s'assurer de la cohérence des versions et des fonctionnalités disponibles.

### Mobile-Specific Performance and Resource Tuning
Le développement mobile impose des contraintes de ressources uniques qui nécessitent d'adapter la configuration de SQLite :

* **Économie de batterie (E/S disques)** : Les opérations d'écriture sur le disque flash des smartphones consomment beaucoup d'énergie. Pour préserver la batterie, minimisez le nombre d'écritures physiques en regroupant toutes vos modifications dans des transactions explicites et en utilisant le mode WAL avec `PRAGMA synchronous = NORMAL;` [3].
* **Gestion de la mémoire vive (RAM)** : Les smartphones peuvent tuer brutalement les applications d'arrière-plan qui consomment trop de mémoire vive. Configurez une taille de cache raisonnable (par exemple, `PRAGMA cache_size = 500;` alloue environ $2\text{ Mo}$ de cache, ce qui est amplement suffisant pour la majorité des bases de données mobiles) [4].
* **Chiffrement local des données** : Les appareils mobiles sont sujets à la perte ou au vol. Pour protéger les données personnelles des utilisateurs stockées dans SQLite, utilisez l'extension de chiffrement transparent **SQLCipher** au lieu de stocker les données en texte clair [5].

### Best Practices and Production Recommendations
* **Gérer proprement le cycle de vie des connexions** : Sur mobile, évitez d'ouvrir et de fermer la base de données à chaque requête. Ouvrez une connexion unique (singleton) lors du démarrage de l'application et réutilisez-la pour l'ensemble des requêtes. Fermez proprement la connexion lorsque l'application est détruite par le système.
* **Effectuer les requêtes hors du thread principal (UI Thread)** : Ne lancez jamais de requêtes de base de données (en particulier des écritures ou des jointures complexes) sur le thread d'interface utilisateur (UI Thread). Cela peut provoquer des micro-saccades (lags) ou déclencher une erreur système d'application ne répondant pas (ANR sur Android, Watchdog sur iOS). Utilisez des threads d'arrière-plan ou des mécanismes asynchrones (Coroutines, GCD).
* **Migrer les schémas de manière sécurisée** : Les utilisateurs mobiles mettent à jour leurs applications à des moments imprévisibles. Vous devez gérer les migrations de schémas de manière incrémentielle (par exemple, de la version 1 à la version 2, puis de la version 2 à la version 3) en utilisant les outils de migration de Room ou de Core Data pour éviter de perdre les données locales de l'utilisateur lors d'une mise à jour.

### Common Mistakes
* **Stocker de grands fichiers binaires dans SQLite** : Insérer des images prises par l'appareil photo ou des fichiers PDF directement sous forme de BLOB dans SQLite. Cela sature rapidement le cache de pages et dégrade fortement les performances de l'application. Enregistrez les fichiers physiques dans le répertoire de documents de l'application et ne stockez que leur chemin d'accès local dans SQLite.
* **Ignorer les pannes d'espace disque** : Les smartphones des utilisateurs sont fréquemment saturés. Si vous n'interceptez pas les erreurs d'écriture (comme `SQLITE_FULL`), votre application peut planter brutalement ou corrompre ses données.

### References
[1] Appropriate Uses For SQLite (Application file format). https://sqlite.org/whentouse.html  
[2] SQLite Home Page (Famous Users). https://sqlite.org/famous.html  
[3] Write-Ahead Logging. https://sqlite.org/wal.html  
[4] Pragma statements supported by SQLite. https://sqlite.org/pragma.html  
[5] SQLCipher Project. https://www.zetetic.net/sqlcipher/
