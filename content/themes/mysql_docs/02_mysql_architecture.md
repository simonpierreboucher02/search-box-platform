# MySQL
## MySQL Architecture

### Overview
L'architecture de MySQL se distingue par sa modularité, caractérisée par une séparation nette entre le traitement logique des requêtes (le serveur SQL) et la gestion physique du stockage des données (les moteurs de stockage pluggables) [1]. Cette conception unique permet à un administrateur d'adapter le comportement physique de la base de données sans modifier l'interface applicative SQL.

### Core Concepts and Terminology
L'architecture globale de MySQL s'articule autour de cinq couches logiques successives :
*   **Couche Application (Client Layer) :** Gère l'établissement des connexions, l'authentification et l'échange de protocoles réseau avec les pilotes applicatifs (JDBC, ODBC, etc.) [2].
*   **Couche d'Administration & Sécurité :** Gère les pools de threads, la vérification des privilèges utilisateur et la gestion des sessions [2].
*   **Couche SQL (Server Layer - Le "Cerveau") :** Englobe le parseur, le préprocesseur, l'optimiseur de requêtes et les caches système [2].
*   **Couche Moteur de Stockage (Storage Engine Layer) :** Interface standardisée (API pluggable) permettant à différents moteurs (InnoDB, MyISAM, Memory) d'interagir avec les fichiers physiques [1].
*   **Couche Physique (Storage Layer) :** Représente les fichiers de données réels, les journaux de transactions (Redo, Undo) et les fichiers de configuration stockés sur le système de fichiers ou le stockage cloud [2].

| Composant | Rôle Principal | Niveau de Couche |
| :--- | :--- | :--- |
| **Thread Pool** | Gère les connexions clientes de manière concurrente sans surcharge CPU. | Couche d'Administration |
| **Parser & Preprocessor** | Valide la syntaxe et résout les noms de tables/colonnes. | Couche SQL |
| **Query Optimizer** | Calcule le coût des différents plans d'accès physiques. | Couche SQL |
| **Pluggable Storage API** | Abstrait les opérations de bas niveau (CRUD) pour le serveur. | Couche Moteur |

### Internal Architecture & Query Execution Behavior
Lorsqu'une requête de lecture (`SELECT`) est soumise au serveur, le flux d'exécution interne suit un chemin rigoureux :
```
[Client] -> [Connection Thread] -> [Parser] -> [Preprocessor] -> [Optimizer] -> [Storage Engine API] -> [Disk/Buffer Pool]
```
1.  **Connection Handling :** Un thread de connexion dédié traite la requête réseau. Si un pool de threads est activé, la requête est attribuée à un worker disponible [2].
2.  **Parsing & Syntax Validation :** Le parseur génère un arbre de syntaxe abstraite (AST). Le préprocesseur vérifie ensuite l'existence des tables et des colonnes et valide les privilèges de l'utilisateur sur ces objets [2].
3.  **Optimization :** L'optimiseur basé sur les coûts (CBO - Cost-Based Optimizer) évalue plusieurs stratégies d'exécution (par exemple, jointure imbriquée vs jointure de hachage, choix de l'index le plus sélectif) [2].
4.  **Execution & Storage API :** Le moteur d'exécution SQL traduit le plan choisi en une série d'appels d'API de bas niveau destinés au moteur de stockage configuré pour la table (généralement InnoDB) [2].

### Common Workflows
*   **Workflow d'une écriture (`INSERT/UPDATE`) :** Contrairement à une lecture, une écriture implique une coordination stricte entre le moteur SQL et le moteur de stockage pour garantir la durabilité. La modification est écrite dans le Buffer Pool en mémoire, enregistrée immédiatement dans le journal Redo d'InnoDB (Write-Ahead Logging) pour assurer la persistance, puis propagée de manière asynchrone sur le disque [2].

### Best Practices & Production Recommendations
*   **Utiliser un Pool de Connexions applicatif :** Éviter d'ouvrir et de fermer une connexion réseau MySQL pour chaque requête SQL. Utilisez un pool de connexions (ex: HikariCP, PgBouncer-like ou les pools natifs des pilotes) pour maintenir un réservoir de connexions pré-établies [2].
*   **Ajuster le nombre maximal de connexions :** Configurer `max_connections` en adéquation avec les ressources mémoire disponibles. Chaque connexion consomme de la mémoire privée (buffers de tri, buffers de jointure).
*   **Monitorer l'état des threads :** Surveiller les variables d'état comme `Threads_connected`, `Threads_running` et `Threads_created` pour détecter les pics d'activité et la saturation des threads.

### Common Mistakes to Avoid
*   **Ignorer la suppression du Query Cache :** Tenter d'activer ou d'optimiser le Query Cache dans des versions anciennes de MySQL (ou chercher son équivalent dans MySQL 8.0). Ce cache bloquait l'exécution globale lors des écritures concurrentes en invalidant massivement les entrées de cache [2].
*   **Surcharger le serveur avec des connexions éphémères :** Ne pas configurer de timeout de connexion (`wait_timeout` et `interactive_timeout`), ce qui peut saturer la table des threads du serveur avec des connexions inactives ("Sleep").

### Advanced Techniques
*   **Optimisation des Threads via Thread Pool :** Pour les architectures hautement concurrentes (plus de 500 connexions simultanées), implémenter l'extension Thread Pool (disponible dans MySQL Enterprise Edition ou Percona Server) pour découpler le ratio 1 thread = 1 connexion et limiter les changements de contexte CPU.

### Performance, Reliability, and Security Considerations
*   **Performance :** L'optimiseur de requêtes dépend de statistiques de table à jour. Exécutez régulièrement `ANALYZE TABLE` pour rafraîchir les métadonnées d'indexation.
*   **Fiabilité :** Le protocole de validation à deux phases (Two-Phase Commit - 2PC) entre le journal binaire (binlog) et le journal de transaction InnoDB (redo log) garantit la cohérence absolue de l'état du serveur en cas de crash [2].
*   **Sécurité :** Désactiver les fonctionnalités inutilisées au niveau de la couche SQL (comme le chargement de fichiers locaux via `local_infile = OFF`) pour réduire la surface d'attaque.

### Real-World Example
Analyse de l'utilisation des threads et des connexions actives sur un serveur en production :

```sql
-- Visualiser les connexions et threads actifs
SHOW STATUS LIKE 'Threads_%';

-- Résultat type :
-- Threads_cached: 8      (Threads réutilisables dans le pool)
-- Threads_connected: 42  (Connexions clientes actuellement ouvertes)
-- Threads_created: 150   (Total de threads créés depuis le démarrage)
-- Threads_running: 3     (Threads exécutant activement une requête)
```

### References
1. [Oracle - Overview of MySQL Storage Engine Architecture](https://dev.mysql.com/doc/en/pluggable-storage-overview.html)
2. [JusDB - MySQL Architecture Explained (2026)](https://www.jusdb.com/blog/mysql-architecture-deep-dive-from-query-execution-to-physical-storage)
