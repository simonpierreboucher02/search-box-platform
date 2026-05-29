# SQLite
## Locking and Concurrency Model

### Overview
Le modèle de verrouillage et de concurrence de SQLite est conçu pour garantir la cohérence des données tout en maximisant l'accès simultané des lecteurs [1]. Contrairement aux SGBDR traditionnels qui gèrent le verrouillage au niveau des lignes ou des tables en mémoire, SQLite effectue son contrôle de concurrence en s'appuyant sur des verrous physiques appliqués directement sur le fichier de base de données par l'intermédiaire du système d'exploitation [1].

### Core Concepts and Terminology
* **Pager Module (Module Pager)** : Le composant interne de SQLite responsable de la gestion du cache mémoire, de la journalisation et de l'acquisition des verrous de fichiers [1].
* **Locking States (États de verrouillage)** : Les 5 états progressifs dans lesquels peut se trouver une connexion à la base de données : `UNLOCKED`, `SHARED`, `RESERVED`, `PENDING` et `EXCLUSIVE` [1].
* **Rollback Concurrency (Concurrence en mode rollback)** : Le modèle de concurrence par défaut où l'écriture est exclusive et bloque toute lecture [1].
* **BEGIN CONCURRENT** : Une extension moderne (disponible dans certaines branches de SQLite) qui permet à plusieurs rédacteurs de travailler simultanément en différant la détection des conflits au moment de la validation (commit) [2].

### The 5 Locking States
Pour coordonner l'accès concurrent, SQLite utilise une machine à états de verrouillage rigoureuse sur le fichier de base de données [1] :

| État de Verrouillage | Description du Comportement | Concurrence Autorisée |
| :--- | :--- | :--- |
| **UNLOCKED** | Aucun verrou n'est détenu sur le fichier. La base de données ne peut être ni lue ni écrite. | État par défaut de toute connexion inactive. |
| **SHARED** | Requis pour lire des données. Les données lues sont garanties cohérentes et figées. | Un nombre illimité de processus peut détenir un verrou `SHARED` simultanément. Aucun rédacteur n'est autorisé. |
| **RESERVED** | Indique qu'un processus planifie d'écrire dans le futur mais effectue actuellement des lectures. | Un seul verrou `RESERVED` peut être actif à la fois. Les lecteurs existants et nouveaux (`SHARED`) peuvent continuer. |
| **PENDING** | Le processus détenant le verrou `RESERVED` veut écrire immédiatement et attend la fin des lecteurs actifs. | Aucun nouveau verrou `SHARED` n'est autorisé. Empêche la famine du rédacteur. |
| **EXCLUSIVE** | Requis pour écrire physiquement des données dans le fichier de base de données. | Un seul verrou `EXCLUSIVE` est autorisé. Aucun autre verrou d'aucune sorte ne peut coexister. |

#### Transition des verrous lors d'une transaction d'écriture
Le Pager gère la transition de manière ordonnée pour éviter les interblocages (deadlocks) [1] :

```
[SHARED] (Lecture)
   |
   v
[RESERVED] (Planification d'écriture - création du journal)
   |
   v
[PENDING] (Attente de la fin des lecteurs actifs)
   |
   v
[EXCLUSIVE] (Écriture physique dans le fichier principal)
```

### File System Locks and OS Portability
SQLite délègue l'application de ces verrous à l'interface système VFS [1].
* **Sous Unix/Linux** : SQLite utilise des verrous consultatifs POSIX via l'appel système `fcntl()` [1]. Ces verrous sont associés au couple (processus, inode). Un piège classique sous Unix est qu'un verrou POSIX est libéré dès qu'un processus ferme *n'importe quel* descripteur de fichier associé au même fichier de base de données, même s'il possède d'autres connexions actives.
* **Sous Windows** : SQLite utilise l'API `LockFile()` et `UnlockFileEx()` pour appliquer des verrous physiques obligatoires sur des plages d'octets spécifiques situées au-delà de la fin logique du fichier de base de données (généralement sur la page de verrouillage à l'offset $1\text{ Go}$) [1].

### Best Practices and Production Recommendations
* **Définir un Timeout de Concurrence** : Par défaut, si SQLite ne peut pas obtenir un verrou requis, il retourne immédiatement l'erreur `SQLITE_BUSY`. Configurez toujours un timeout de verrouillage automatique à l'aide de `PRAGMA busy_timeout = 5000;` (en millisecondes) [3]. SQLite tentera alors de réacquérir le verrou de manière répétée pendant cette période avant de lever une erreur, ce qui élimine la majorité des erreurs de concurrence transitoires.
* **Utiliser des Transactions Immédiates pour l'Écriture** : Si vous savez qu'une transaction va effectuer des écritures, ne commencez pas par un simple `BEGIN TRANSACTION;` (qui acquiert un verrou `SHARED` par défaut) [1]. Utilisez plutôt `BEGIN IMMEDIATE TRANSACTION;` [1]. Cela acquiert immédiatement le verrou `RESERVED`, empêchant d'autres processus de démarrer des écritures concurrentes et évitant ainsi les erreurs `SQLITE_BUSY` en milieu de transaction d'écriture.
* **Préférer le mode WAL pour la Concurrence** : Si votre application nécessite de nombreuses lectures simultanées à des écritures, n'utilisez pas le mode Rollback classique. Activez le mode WAL (`PRAGMA journal_mode=WAL;`), car il utilise un modèle de verrouillage différent où les lecteurs n'acquièrent pas de verrous sur le fichier principal et ne bloquent jamais le rédacteur [4].

### Common Mistakes
* **Fermer des descripteurs de fichiers manuellement sous Unix** : Avoir plusieurs connexions actives sur la même base de données dans un même processus et fermer l'une d'elles, ce qui libère silencieusement l'ensemble des verrous de fichiers POSIX pour toutes les autres connexions du processus, risquant de provoquer des corruptions de données.
* **Utiliser SQLite sur des systèmes de fichiers réseau** : Déployer SQLite sur NFS, SMB/CIFS ou AFP. Les implémentations de verrouillage de plages d'octets sur ces protocoles réseau sont notoirement boguées, lentes ou incomplètes. Si le verrouillage réseau échoue, deux processus peuvent obtenir simultanément un verrou `EXCLUSIVE`, détruisant définitivement la structure physique de la base de données.

### References
[1] File Locking And Concurrency In SQLite Version 3. https://sqlite.org/lockingv3.html  
[2] SQLite concurrent writes and "database is locked" errors. https://tenthousandmeters.com/blog/sqlite-concurrent-writes-and-database-is-locked-errors/  
[3] Pragma statements supported by SQLite. https://sqlite.org/pragma.html  
[4] Write-Ahead Logging. https://sqlite.org/wal.html
