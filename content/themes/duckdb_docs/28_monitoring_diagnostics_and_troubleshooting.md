# DuckDB
## Monitoring, Diagnostics, and Troubleshooting

La surveillance, le diagnostic et le dépannage sont des composantes essentielles pour maintenir la fiabilité, les performances et la stabilité de tout système de gestion de base de données. Dans le contexte de DuckDB, un système de base de données analytique en mémoire (OLAP) conçu pour être embarqué, ces processus prennent une dimension particulière. Contrairement aux systèmes de bases de données client-serveur traditionnels, DuckDB s'exécute directement dans le processus de l'application hôte. Cette architecture intégrée implique que les outils de surveillance et de diagnostic doivent être légers, précis et capables de fournir des informations détaillées sans imposer une surcharge significative sur le système hôte.

Ce document explore en profondeur les mécanismes internes de DuckDB pour le **monitoring** (surveillance), les **diagnostics** (diagnostics) et le **troubleshooting** (dépannage). Nous examinerons comment DuckDB expose ses métriques internes, comment profiler les requêtes pour identifier les goulots d'étranglement, comment configurer et utiliser le système de journalisation, et comment gérer les erreurs internes et les états restreints.

### Core concepts

Pour comprendre comment surveiller et diagnostiquer DuckDB, il est crucial de maîtriser plusieurs concepts fondamentaux liés à son architecture et à son fonctionnement :

- **Query Profiling** : Le processus d'analyse de l'exécution d'une requête SQL pour comprendre comment le moteur de base de données la traite. Cela inclut l'examen du plan d'exécution logique et physique, ainsi que la mesure du temps passé et des ressources consommées par chaque opérateur.
- **Metrics** : Des mesures quantitatives exposées par DuckDB qui fournissent des informations sur l'état du système, l'utilisation des ressources (comme la mémoire et le CPU) et les performances des requêtes.
- **Logging** : L'enregistrement systématique des événements, des erreurs et des informations de débogage générés par DuckDB pendant son exécution.
- **Internal Errors** : Des erreurs fatales qui se produisent lorsque DuckDB rencontre une condition inattendue ou une violation d'assertion dans sa logique interne, indiquant généralement un bug dans le moteur lui-même.
- **Restricted Mode** : Un état de sécurité dans lequel DuckDB entre après avoir rencontré une erreur interne fatale, empêchant toute opération ultérieure pour éviter la corruption des données.

### Terminology

| Terme | Définition |
| :--- | :--- |
| **EXPLAIN** | Une instruction SQL qui affiche le plan d'exécution logique et physique d'une requête sans l'exécuter. |
| **EXPLAIN ANALYZE** | Une instruction SQL qui exécute la requête et affiche le plan d'exécution annoté avec des métriques de performance réelles (temps d'exécution, cardinalité). |
| **Query Tree** | La représentation hiérarchique d'une requête, composée d'un nœud racine (`QUERY_ROOT`) et de nœuds opérateurs (`OPERATOR`). |
| **Buffer Manager** | Le composant de DuckDB responsable de la gestion de la mémoire et de la mise en cache des données lues depuis le stockage. |
| **WAL (Write-Ahead Log)** | Un journal utilisé pour garantir la durabilité des transactions en enregistrant les modifications avant qu'elles ne soient appliquées aux fichiers de données principaux. |
| **duckdb_logs** | Une vue système spéciale dans DuckDB qui permet d'interroger les journaux d'événements comme une table standard. |

### Internal architecture

L'architecture interne de DuckDB pour la surveillance et le diagnostic est conçue pour être modulaire et peu intrusive. Les métriques sont collectées à différents niveaux du moteur d'exécution :

1. **Niveau de la requête (`QUERY_ROOT`)** : Les métriques globales telles que le temps CPU total, la latence globale, la taille de l'ensemble de résultats et la mémoire maximale allouée sont mesurées pour l'ensemble de la requête.
2. **Niveau de l'opérateur (`OPERATOR`)** : Des métriques spécifiques sont collectées pour chaque nœud du plan d'exécution physique (par exemple, un `Hash Join` ou un `Table Scan`). Cela inclut le temps passé dans l'opérateur, le nombre de lignes scannées et la cardinalité.
3. **Niveau du système et du stockage (`EXECUTION` et `FILE`)** : DuckDB surveille l'utilisation globale de la mémoire par le gestionnaire de tampons (`Buffer Manager`), les temps de lecture/écriture sur le système de fichiers, et les latences liées au WAL et aux points de contrôle (`Checkpoints`).

Le système de journalisation (Logging) est également intégré au cœur du moteur. Lorsqu'il est activé, les événements sont capturés et peuvent être dirigés vers différentes destinations (en mémoire, vers la sortie standard `stdout`, ou vers des fichiers CSV). Les journaux structurés, tels que ceux générés par le client HTTP interne, peuvent être analysés dynamiquement à l'aide de macros spécifiques.

### Query execution behavior

Lorsqu'une requête est soumise à DuckDB, elle passe par plusieurs phases : l'analyse syntaxique (Parsing), la planification logique (Logical Planning), l'optimisation (Optimization) et la planification physique (Physical Planning). Le comportement d'exécution peut être surveillé et diagnostiqué à l'aide des outils de profilage.

L'instruction `EXPLAIN` permet de visualiser le plan d'exécution généré par l'optimiseur. Cependant, pour un diagnostic précis des performances, `EXPLAIN ANALYZE` est l'outil de choix. Il exécute la requête et fournit des métriques d'exécution réelles pour chaque opérateur.

> "Profiling is essential to help understand why certain queries exhibit specific performance characteristics. DuckDB contains several built-in features to enable query profiling." [2]

Les métriques de phase (`PHASE_TIMING`) permettent de décomposer le temps passé dans chaque étape de la préparation de la requête, comme `PLANNER_BINDING`, `PHYSICAL_PLANNER_CREATE_PLAN`, ou `CUMULATIVE_OPTIMIZER_TIMING`. Cela aide à identifier si une requête est lente en raison d'une optimisation complexe ou de l'exécution elle-même.

### Storage behavior

Le comportement du stockage et de la mémoire est un aspect critique des performances de DuckDB. Les métriques du groupe `EXECUTION` et `FILE` fournissent une visibilité sur ces opérations :

- **Gestion de la mémoire** : La métrique `TOTAL_MEMORY_ALLOCATED` indique la quantité totale de mémoire allouée par le gestionnaire de tampons. `SYSTEM_PEAK_BUFFER_MEMORY` montre le pic d'utilisation de la mémoire, ce qui est crucial pour diagnostiquer les erreurs de type "Out-of-Memory" (OOM).
- **Opérations d'E/S** : Les métriques telles que `TOTAL_BYTES_READ` et `TOTAL_BYTES_WRITTEN` quantifient le volume de données échangé avec le système de fichiers. Les latences spécifiques, comme `ATTACH_LOAD_STORAGE_LATENCY` ou `WRITE_TO_WAL_LATENCY`, aident à identifier les goulots d'étranglement liés au disque.

### Performance model

Le modèle de performance de DuckDB repose sur son exécution vectorisée et son traitement en colonnes. Pour maintenir ces performances, il est essentiel de surveiller les métriques clés. La rapidité de DuckDB provient de sa capacité à traiter des lots (batches) de données en mémoire CPU cache.

Les diagnostics de performance se concentrent souvent sur :
- **La cardinalité des opérateurs** (`OPERATOR_CARDINALITY`) : Une estimation incorrecte de la cardinalité par l'optimiseur peut conduire à des plans d'exécution sous-optimaux (par exemple, choisir un mauvais type de jointure).
- **Le temps passé par opérateur** (`OPERATOR_TIMING`) : Identifier l'opérateur qui consomme le plus de temps (le goulot d'étranglement).
- **L'utilisation de la mémoire temporaire** (`SYSTEM_PEAK_TEMP_DIR_SIZE`) : Si une requête dépasse la mémoire vive disponible, DuckDB déverse (spill) des données sur le disque, ce qui dégrade considérablement les performances.

### Common workflows

Voici des flux de travail classiques pour la surveillance et le diagnostic dans DuckDB, illustrés par des exemples SQL.

**1. Profilage d'une requête avec EXPLAIN ANALYZE**
Pour comprendre pourquoi une requête est lente, utilisez `EXPLAIN ANALYZE` et exportez le résultat dans un format lisible, comme un arbre ou un graphe.

```sql
-- Activer le profilage détaillé
PRAGMA enable_profiling = 'json';

-- Exécuter la requête avec analyse
EXPLAIN ANALYZE SELECT * FROM my_large_table WHERE column_a > 100;
```

**2. Activation et interrogation des journaux (Logging)**
Pour surveiller les événements du système ou les requêtes exécutées, activez la journalisation et interrogez la vue système.

```sql
-- Activer la journalisation avec le niveau INFO
CALL enable_logging(level = 'info');

-- Exécuter des opérations
SELECT count(*) FROM my_table;

-- Interroger les journaux
SELECT timestamp, log_level, log_message FROM duckdb_logs ORDER BY timestamp DESC;
```

**3. Surveillance des requêtes HTTP (Structured Logging)**
Si vous interrogez des données sur le réseau (par exemple, des fichiers Parquet sur S3), vous pouvez surveiller le trafic HTTP.

```sql
-- Activer la journalisation spécifique pour HTTP
CALL enable_logging('HTTP');

-- Interroger un fichier distant
SELECT * FROM 'https://example.com/data.parquet' LIMIT 10;

-- Analyser les journaux structurés HTTP
SELECT request.method, request.url, response.status_code 
FROM duckdb_logs_parsed('HTTP');
```

### Best practices

- **Utiliser EXPLAIN avant d'exécuter des requêtes lourdes** : Vérifiez toujours le plan d'exécution des requêtes complexes pour vous assurer que les filtres sont poussés vers le bas (Filter Pushdown) et que les index sont utilisés.
- **Surveiller l'utilisation de la mémoire** : Dans les environnements contraints (comme les fonctions Lambda ou les conteneurs Docker), surveillez de près `SYSTEM_PEAK_BUFFER_MEMORY` pour éviter les crashs dus à des dépassements de mémoire.
- **Configurer des limites de mémoire** : Utilisez `PRAGMA memory_limit='XGB'` pour empêcher DuckDB de consommer toute la mémoire du système hôte.
- **Utiliser des formats de sortie visuels pour le profilage** : Exportez les plans d'exécution au format `html` (pour treeflex) ou `mermaid` pour une analyse visuelle plus facile des requêtes complexes.

### Common mistakes

- **Ignorer les avertissements de déversement sur disque (Spilling)** : Ne pas surveiller la taille du répertoire temporaire (`SYSTEM_PEAK_TEMP_DIR_SIZE`). Si cette valeur augmente de manière significative, la requête est probablement ralentie par des E/S disque.
- **Laisser le profilage activé en production** : Le profilage détaillé (`EXPLAIN ANALYZE` ou `PRAGMA enable_profiling`) introduit une surcharge (overhead). Il doit être désactivé dans les environnements de production à haute concurrence.
- **Ne pas gérer les erreurs internes** : Ignorer le message "database has been invalidated because of a previous fatal error". Une fois qu'une erreur interne se produit, la connexion doit être fermée et la base de données redémarrée.

### Advanced techniques

- **Analyse des métriques personnalisées** : DuckDB permet d'activer ou de désactiver des groupes de métriques spécifiques. Par exemple, pour se concentrer uniquement sur les performances du système de fichiers lors de l'optimisation du stockage :
  ```sql
  -- Activer uniquement les métriques de fichiers
  -- (Nécessite une configuration via l'API client ou des pragmas spécifiques selon la version)
  ```
- **Journalisation dénormalisée** : Pour des analyses avancées des journaux, DuckDB permet de configurer la journalisation pour produire des sorties dénormalisées, facilitant l'ingestion dans des systèmes de gestion de logs externes (comme ELK ou Datadog).

### Real-world examples

Dans une architecture d'agents locaux d'IA, un agent peut utiliser DuckDB pour analyser des logs JSON volumineux. Si l'agent rencontre des lenteurs, le développeur peut utiliser `EXPLAIN ANALYZE` pour découvrir que l'extraction de clés JSON (`json_extract`) est le goulot d'étranglement. La solution diagnostiquée serait de convertir les données JSON en format Parquet ou d'utiliser le type `JSON` natif de DuckDB pour des requêtes plus rapides.

Un autre exemple concerne le dépannage de pipelines de données. Si un pipeline échoue par intermittence, l'activation de `CALL enable_logging(storage = 'file', storage_config = {'path': '/var/log/duckdb.log'})` permet de conserver une trace persistante des erreurs et des requêtes exécutées juste avant le crash, facilitant ainsi l'analyse post-mortem.

### Performance considerations

La collecte de métriques et la journalisation ont un coût. Bien que DuckDB soit optimisé pour minimiser cette surcharge, l'activation de niveaux de journalisation très verbeux (comme `TRACE` ou `DEBUG`) ou le profilage continu de toutes les requêtes peut dégrader les performances globales, en particulier dans les scénarios à haut débit transactionnel (bien que DuckDB soit orienté OLAP). Il est recommandé d'utiliser ces outils de manière ciblée lors des phases de développement ou de dépannage actif.

### Scalability considerations

Dans les déploiements à grande échelle, la gestion des journaux (logs) devient un défi. DuckDB, étant un processus embarqué, ne gère pas nativement la rotation des logs ou l'expédition vers des serveurs centralisés. Les développeurs doivent configurer DuckDB pour écrire les logs dans des fichiers (`storage = 'file'`) et utiliser des agents externes (comme Filebeat ou Fluentd) pour collecter, parser et expédier ces logs vers des systèmes de surveillance centralisés pour assurer la scalabilité de l'observabilité.

### Reliability considerations

La fiabilité de DuckDB est protégée par son mécanisme de gestion des erreurs internes. 

> "Internal errors signal an assertion failure within DuckDB. They usually occur due to unexpected conditions or errors in the program's logic." [4]

Lorsqu'une telle erreur se produit, DuckDB entre en **Restricted Mode**. Ce comportement est crucial pour la fiabilité : il empêche le moteur de continuer à fonctionner dans un état indéfini, ce qui pourrait entraîner une corruption silencieuse des données. Le dépannage de ces erreurs nécessite de redémarrer la session de la base de données et, idéalement, de signaler le problème avec un exemple reproductible sur le tracker d'issues de DuckDB.

### Production recommendations

1. **Désactiver le profilage par défaut** : Assurez-vous que `enable_profiling` est désactivé dans les configurations de production.
2. **Journalisation ciblée** : Activez la journalisation au niveau `WARN` ou `ERROR` pour capturer les problèmes sans inonder les disques de logs d'information.
3. **Surveillance externe** : Intégrez les métriques de DuckDB (exposées via des requêtes SQL sur les vues système) dans vos outils de surveillance d'application (APM) existants, comme Prometheus ou Datadog, en créant des scripts qui interrogent périodiquement l'état de DuckDB.
4. **Gestion des erreurs fatales** : Implémentez une logique de reconnexion robuste dans votre application hôte pour gérer les cas où DuckDB entre en mode restreint suite à une erreur interne.

### Official references

- [1] DuckDB Metrics Documentation: https://duckdb.org/docs/current/dev/metrics
- [2] DuckDB Profiling Documentation: https://duckdb.org/docs/current/dev/profiling
- [3] DuckDB Logging Overview: https://duckdb.org/docs/current/operations_manual/logging/overview
- [4] DuckDB Internal Errors: https://duckdb.org/docs/current/dev/internal_errors
- [5] DuckDB Performance Guide: https://duckdb.org/docs/current/guides/performance/overview