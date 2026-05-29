# SQLite
## SQLite in Embedded and IoT Systems

### Overview
SQLite a été initialement conçu en 2000 pour être utilisé à bord d'un destroyer de la marine américaine (US Navy), ce qui en fait un moteur de base de données intrinsèquement taillé pour l'embarqué et les environnements industriels sévères [1] [2]. Aujourd'hui, SQLite est embarqué dans des millions d'appareils de l'Internet des objets (IoT), des routeurs réseau, des systèmes d'infodivertissement automobile, des dispositifs médicaux et des compteurs intelligents [1] [2]. Sa capacité à fonctionner de manière autonome sans aucune administration et sa résilience exceptionnelle face aux coupures d'alimentation électrique en font le choix de référence pour les systèmes embarqués [1] [2].

### Core Concepts and Terminology
* **Embedded System (Système embarqué)** : Un système informatique dédié (souvent basé sur des microcontrôleurs ou des microprocesseurs ARM/MIPS) doté de ressources matérielles limitées (mémoire flash, RAM, puissance CPU).
* **Power Interruption Resilience (Résilience aux coupures de courant)** : La capacité de SQLite à garantir qu'un arrêt brutal de l'alimentation électrique à n'importe quel instant d'une écriture ne provoquera jamais de corruption physique du fichier de base de données [2].
* **Wear Leveling (Contrôle d'usure)** : Le mécanisme matériel des mémoires flash qui distribue les écritures pour éviter d'user prématurément certaines cellules physiques. SQLite doit être configuré pour minimiser l'amplification d'écriture sur ces supports.

### Embedded System Integration and Resource Constraints
L'intégration de SQLite dans des systèmes embarqués ou IoT nécessite de l'adapter à des ressources matérielles souvent très contraintes :

#### 1. Minimisation de l'empreinte mémoire (RAM et Flash)
* **Taille du binaire** : Par défaut, la bibliothèque SQLite compilée pèse environ $600\text{ Ko}$ à $1\text{ Mo}$ selon les options. Vous pouvez réduire cette taille à moins de $300\text{ Ko}$ en désactivant les fonctionnalités non requises à l'aide de drapeaux de compilation de préprocesseur lors de la compilation de l'amalgame [3] :
  * `-DSQLITE_OMIT_DEPRECATED` : Supprime les API obsolètes [3].
  * `-DSQLITE_OMIT_AUTOVACUUM` : Supprime le support de l'auto-vacuum [3].
  * `-DSQLITE_OMIT_VIEW` / `-DSQLITE_OMIT_TRIGGER` : Supprime le support des vues et des déclencheurs si l'application ne les utilise pas [3].
* **Empreinte RAM** : Configurez un cache de pages minimal à l'aide de `PRAGMA cache_size = 50;` (alloue environ $200\text{ Ko}$ de RAM) [4].

#### 2. Protection de la mémoire Flash (Wear Leveling)
Les mémoires flash bas de gamme utilisées dans de nombreux appareils IoT ont un nombre de cycles d'écriture limité. SQLite, par ses écritures fréquentes de pages et de journaux, peut user prématurément ces composants si sa configuration n'est pas optimisée.
* **Atténuation** :
  * Utilisez le mode WAL avec `PRAGMA synchronous = NORMAL;` pour regrouper les écritures et minimiser les appels de synchronisation physique (`fsync()`) [5].
  * Utilisez `PRAGMA temp_store = MEMORY;` pour vous assurer que tous les fichiers temporaires de tri et d'analyse sont stockés exclusivement en RAM, évitant ainsi d'écrire inutilement sur la mémoire flash [4].

### Power Failure Resilience (Résilience aux pannes)
Dans les systèmes IoT ou industriels, les appareils sont fréquemment éteints de manière brutale par déconnexion de l'alimentation électrique sans procédure d'arrêt propre (shutdown).
* **Garantie SQLite** : Grâce à ses protocoles de validation atomique (Rollback Journal ou WAL), SQLite garantit que la base de données reste saine [2]. Lors du redémarrage de l'appareil, le moteur de base de données détecte automatiquement le journal actif et restaure la base de données dans un état cohérent en quelques millisecondes [2] [5].
* **Le Piège du cache disque menteur** : Pour que la résilience de SQLite fonctionne, le support de stockage physique (la carte SD, la puce eMMC ou la mémoire flash) doit respecter les commandes de synchronisation physique (`fsync()`). Certains supports flash de très mauvaise qualité mentent au système d'exploitation en confirmant que les données sont écrites sur le support non volatile alors qu'elles sont encore dans un cache volatil temporaire. En cas de coupure de courant, ces données sont perdues, ce qui peut briser l'atomicité et corrompre physiquement la base de données.

### Best Practices and Production Recommendations
* **Sélectionner du matériel de stockage industriel** : Pour les déploiements industriels ou IoT critiques, n'utilisez pas de cartes SD grand public. Privilégiez des mémoires flash de classe industrielle (SLC ou pSLC) dotées de contrôleurs d'usure avancés et d'une protection matérielle contre les pertes d'alimentation (Power Loss Protection ou PLP).
* **Compiler avec `-DSQLITE_THREADSAFE=0` si mono-thread** : Si votre application IoT s'exécute sur un système d'exploitation temps réel (RTOS) ou si elle est strictement mono-thread, compilez SQLite avec le drapeau `-DSQLITE_THREADSAFE=0` [3]. Cela supprime l'ensemble des mutex et verrous de threads internes, réduisant la taille du binaire et augmentant les performances d'exécution.
* **Activer `PRAGMA journal_mode = OFF` uniquement si perte acceptable** : Si vous écrivez des données de capteurs non critiques à très haute fréquence et que la perte de données en cas de crash n'est pas un problème, vous pouvez configurer `PRAGMA journal_mode = OFF;` [4]. Cela désactive totalement la journalisation, ce qui supprime l'amplification d'écriture et double les performances d'écriture, mais expose la base de données à des corruptions physiques en cas de coupure de courant.

### Common Mistakes
* **Ignorer la qualité des cartes SD dans les projets Raspberry Pi** : Déployer des milliers de capteurs IoT basés sur des Raspberry Pi équipés de cartes micro-SD bon marché sans optimiser la configuration d'écriture de SQLite, ce qui provoque des corruptions de bases de données massives après quelques mois d'utilisation sur le terrain.
* **Oublier de gérer l'espace disque saturé** : Ne pas implémenter de mécanisme de purge automatique des anciennes données de capteurs, ce qui finit par saturer l'espace disque de l'appareil IoT et bloquer toutes les écritures futures avec une erreur `SQLITE_FULL`.

### References
[1] SQLite Home Page (Famous Users). https://sqlite.org/famous.html  
[2] File Locking And Concurrency In SQLite Version 3. https://sqlite.org/lockingv3.html  
[3] How To Compile SQLite (Options to omit features). https://sqlite.org/howtocompile.html  
[4] Pragma statements supported by SQLite. https://sqlite.org/pragma.html  
[5] Write-Ahead Logging. https://sqlite.org/wal.html
