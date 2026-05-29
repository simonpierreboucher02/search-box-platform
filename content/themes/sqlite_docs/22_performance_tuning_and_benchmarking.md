# SQLite
## Performance Tuning and Benchmarking

### Overview
SQLite est conçu pour être extrêmement rapide, mais ses performances par défaut sont configurées pour privilégier la sécurité maximale des données plutôt que la vitesse brute [1] [2]. Sans optimisation, SQLite peut sembler lent (par exemple, être limité à seulement quelques dizaines d'insertions par seconde) [2]. Cependant, en appliquant des configurations appropriées et en comprenant les interactions avec le matériel et le système d'exploitation, SQLite peut facilement traiter des dizaines de milliers d'écritures et des millions de lectures par seconde sur du matériel standard [2].

### Core Concepts and Terminology
* **Auto-Commit Mode (Validation automatique)** : Le comportement par défaut de SQLite où chaque instruction SQL d'écriture individuelle s'exécute au sein de sa propre transaction physique implicite [2].
* **Synchronous Write (Écriture synchrone)** : Le niveau de rigueur avec lequel SQLite force le système d'exploitation à synchroniser physiquement les données sur le disque dur [1] [2].
* **Query Optimization (Optimisation de requêtes)** : L'art de structurer les index et les requêtes pour minimiser les E/S physiques et maximiser l'utilisation du cache mémoire [3].

### Key Performance Tuning Configurations (PRAGMA)
Le réglage des performances de SQLite s'effectue principalement à l'aide d'instructions de configuration nommées `PRAGMA` [2]. Voici les configurations recommandées pour maximiser la vitesse en production :

| Commande PRAGMA | Valeur Recommandée | Impact sur les Performances |
| :--- | :--- | :--- |
| **`PRAGMA journal_mode`** | `WAL` | Active le mode d'écriture anticipée (WAL). Permet des écritures beaucoup plus rapides et des lectures/écritures simultanées non bloquantes [1]. |
| **`PRAGMA synchronous`** | `NORMAL` | Réduit le nombre de synchronisations physiques (`fsync()`) sur le disque en mode WAL. Les écritures sont accélérées de manière spectaculaire tout en maintenant une excellente sécurité [1]. |
| **`PRAGMA cache_size`** | `-64000` (soit $64\text{ Mo}$) | Augmente la taille du cache de pages en mémoire vive pour stocker une plus grande partie (ou l'intégralité) de la base de données en RAM [2]. |
| **`PRAGMA temp_store`** | `MEMORY` | Force SQLite à stocker ses tables temporaires et ses index de tri intermédiaires en mémoire vive plutôt que dans des fichiers temporaires sur le disque [2]. |
| **`PRAGMA busy_timeout`** | `5000` (soit $5\text{ s}$) | Définit un timeout automatique pour éviter que l'application ne lève des erreurs de verrouillage immédiates en cas d'accès concurrents [2]. |
| **`PRAGMA mmap_size`** | `268435456` (soit $256\text{ Mo}$) | Active les E/S projetées en mémoire pour accélérer les lectures sur les grands fichiers de base de données [4]. |

### Performance Benchmarking: The Auto-Commit Trap
L'erreur de performance la plus courante et la plus dévastatrice dans SQLite est liée au mode **Auto-Commit** [2].
* Par défaut, si vous exécutez 1000 instructions `INSERT` individuelles à la suite, SQLite démarre une transaction, écrit la ligne, effectue une synchronisation physique complète sur le disque dur (`fsync()`), valide la transaction, puis répète l'opération pour la ligne suivante [2].
* Comme un disque dur ou un SSD moderne ne peut effectuer qu'un nombre limité de synchronisations physiques par seconde (généralement entre 50 et 150 selon le matériel), vos écritures seront bridées à cette vitesse physique [2].
* **La Solution** : Regroupez vos écritures au sein d'une transaction explicite [2] :
  ```sql
  BEGIN TRANSACTION;
  -- Exécuter les 1000 insertions ici...
  COMMIT;
  ```
  En regroupant les écritures, SQLite n'effectue qu'une seule synchronisation physique sur le disque pour l'ensemble des 1000 lignes, faisant passer le temps d'exécution de plusieurs secondes à seulement quelques millisecondes [2].

### Best Practices and Benchmarking Methodology
* **Mesurer avant d'optimiser** : Utilisez des outils de profilage réels et concevez des tests de charge (benchmarks) représentatifs de l'utilisation réelle de votre application (ratio lectures/écritures, volume de données concurrentes).
* **Utiliser `EXPLAIN QUERY PLAN`** : Validez que toutes vos requêtes fréquemment exécutées utilisent des index appropriés et n'effectuent pas de balayages complets de tables (`SCAN TABLE`) [3].
* **Purger périodiquement la base de données** : Si votre application effectue de nombreuses suppressions ou modifications, le fichier de base de données peut se fragmenter physiquement. Exécutez la commande `VACUUM;` périodiquement pendant les heures creuses pour reconstruire le fichier de manière contiguë et optimiser les performances d'E/S.

### Common Mistakes
* **Laisser le mode synchrone à `OFF` en production** : Configurer `PRAGMA synchronous = OFF;` pour maximiser la vitesse. Bien que ce soit le mode le plus rapide, il désactive totalement les garanties de durabilité. En cas de coupure de courant ou de crash du système d'exploitation, votre base de données sera presque certainement corrompue et irrécupérable. Utilisez plutôt le mode WAL avec `synchronous = NORMAL` qui offre des performances presque identiques tout en maintenant la sécurité.
* **Oublier d'activer les index sur les jointures** : Effectuer des jointures complexes entre de grandes tables sans index sur les colonnes de liaison, ce qui force le Query Planner à effectuer des produits cartésiens ou des balayages complets extrêmement lents.

### References
[1] Write-Ahead Logging. https://sqlite.org/wal.html  
[2] Pragma statements supported by SQLite. https://sqlite.org/pragma.html  
[3] Query Planning. https://sqlite.org/queryplanner.html  
[4] Memory-Mapped I/O. https://sqlite.org/mmap.html
