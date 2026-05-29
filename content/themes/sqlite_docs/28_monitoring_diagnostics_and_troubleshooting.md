# SQLite
## Monitoring, Diagnostics, and Troubleshooting

### Overview
Bien que SQLite soit un moteur de base de données embarqué sans processus serveur à surveiller, le maintien en conditions opérationnelles d'une application en production nécessite d'implémenter des mécanismes de surveillance (monitoring), de diagnostic et de résolution des problèmes (troubleshooting) [1] [2]. SQLite propose un ensemble d'outils, d'API de diagnostic et de tables système virtuelles pour inspecter l'état interne du moteur, mesurer les performances des requêtes et identifier les causes de pannes ou de corruptions de données [1] [2].

### Core Concepts and Terminology
* **Error Codes (Codes d'erreur)** : Les valeurs entières retournées par les API de SQLite pour indiquer le succès ou l'échec d'une opération (les codes d'erreur étendus fournissent des diagnostics extrêmement précis) [1].
* **Trace and Profile APIs (API de traçage)** : Des fonctions de rappel (callbacks) qui permettent à l'application d'intercepter et de journaliser chaque instruction SQL exécutée ainsi que son temps d'exécution réel [1].
* **Database Metrics (Métriques de base de données)** : Les indicateurs physiques de la base de données (taille du fichier, taux d'utilisation du cache, fragmentation des pages B-Tree).

### Diagnostics and Troubleshooting Tools

#### 1. Codes d'erreur étendus (Extended Error Codes)
Par défaut, SQLite retourne des codes d'erreur de base simples (comme `SQLITE_IOERR` pour une erreur d'E/S) [1]. Pour obtenir un diagnostic précis, vous devez activer les codes d'erreur étendus à l'aide de `sqlite3_extended_result_codes(db, 1)` [1].
* **Exemple** : Si une écriture échoue, au lieu de recevoir le code générique `SQLITE_IOERR`, SQLite peut vous retourner `SQLITE_IOERR_WRITE` (échec d'écriture physique), `SQLITE_IOERR_BLOCKED` (verrouillé par un autre processus) ou `SQLITE_IOERR_CHECKRESERVED` (échec de vérification du verrou reserved), facilitant grandement l'identification de la cause racine.

#### 2. Profilage des requêtes SQL (Trace API)
Pour identifier les requêtes lentes en production, vous pouvez enregistrer une fonction de rappel de traçage à l'aide de l'API `sqlite3_trace_v2()` [1].
* Cette fonction intercepte chaque instruction SQL au moment de son exécution et mesure son temps d'exécution en nanosecondes.
* Vous pouvez configurer votre application pour n'enregistrer dans vos journaux (logs) que les requêtes dont le temps d'exécution dépasse un seuil critique (par exemple, plus de 100 millisecondes).

#### 3. Tables système virtuelles pour le diagnostic
SQLite intègre plusieurs tables virtuelles système indispensables pour diagnostiquer l'état physique de la base de données [1] [2] :
* **`sqlite_schema`** (historiquement `sqlite_master`) : Contient la définition complète du schéma de la base de données (création des tables, index, déclencheurs) [1].
* **`dbstat`** : Si elle est activée lors de la compilation, cette table virtuelle permet d'analyser l'espace disque exact consommé par chaque page physique, d'identifier le taux de remplissage des B-Trees et de mesurer le niveau de fragmentation physique de chaque table [1].

### Troubleshooting Common Production Issues

#### 1. Erreur `SQLITE_BUSY` (Database is locked)
Cette erreur survient lorsqu'une connexion tente d'écrire ou de lire alors qu'une autre connexion détient un verrou exclusif sur le fichier [1] [3].
* **Résolution** :
  1. Configurez un timeout de verrouillage automatique à l'aide de `PRAGMA busy_timeout = 5000;` [2].
  2. Activez le mode WAL pour permettre aux lectures de s'exécuter simultanément aux écritures sans blocage [4].
  3. Si vous utilisez plusieurs connexions d'écriture, assurez-vous de regrouper vos écritures dans des blocs de transactions courts et de fermer rapidement vos transactions.

#### 2. Erreur `SQLITE_CORRUPT` (Database disk image is malformed)
Cette erreur indique que la structure physique interne du fichier binaire a été altérée [1] [5].
* **Résolution** :
  1. Ne tentez pas d'écrire dans le fichier corrompu.
  2. Exécutez `PRAGMA integrity_check;` pour mesurer l'étendue des dégâts [2].
  3. Utilisez l'utilitaire de récupération `.recover` du CLI pour reconstruire un fichier de base de données sain à partir des données physiques encore lisibles [2].

### Best Practices and Production Recommendations
* **Activer la journalisation des erreurs système (Global Error Log)** : Utilisez l'API globale `sqlite3_config(SQLITE_CONFIG_LOG, ...)` au démarrage de votre application pour enregistrer une fonction de rappel de journalisation système [1]. SQLite y enverra automatiquement des avertissements et des messages d'erreur détaillés (comme des avertissements de corruption de fichiers, des échecs de verrouillage ou des allocations mémoire suspectes) même si ces erreurs ne sont pas interceptées directement par le code de vos requêtes individuelles.
* **Surveiller la taille des fichiers temporaires** : En production, surveillez non seulement la taille du fichier principal (`base.db`), mais aussi celle du fichier WAL (`base.db-wal`). Si le fichier WAL grandit de manière excessive, cela indique qu'un lecteur à exécution lente ou une transaction non fermée bloque le processus de checkpoint automatique [4].

### Common Mistakes
* **Ignorer les avertissements de compilation** : Ne pas activer les options de diagnostic lors de la compilation de SQLite, ce qui prive l'application des tables système de diagnostic comme `dbstat`.
* **Interpréter à tort `SQLITE_SCHEMA` comme une erreur fatale** : Paniquer lorsque l'API retourne le code d'erreur `SQLITE_SCHEMA`. Ce code indique simplement que le schéma de la base de données a été modifié par une autre connexion et que vos requêtes préparées doivent être recompilées. Si vous utilisez `sqlite3_prepare_v2()`, SQLite gère cette recompilation de manière totalement automatique et transparente.

### References
[1] SQLite C/C++ Interface. https://sqlite.org/c3ref/intro.html  
[2] Command Line Shell For SQLite. https://sqlite.org/cli.html  
[3] SQLite concurrent writes and "database is locked" errors. https://tenthousandmeters.com/blog/sqlite-concurrent-writes-and-database-is-locked-errors/  
[4] Write-Ahead Logging. https://sqlite.org/wal.html  
[5] How To Corrupt An SQLite Database File. https://sqlite.org/howtocorrupt.html
