# MySQL
## Monitoring and Performance Schema

### Overview
Le monitoring d'un serveur de production est indispensable pour garantir sa stabilité, anticiper les goulots d'étranglement et diagnostiquer rapidement l'origine des incidents [1]. MySQL intègre pour cela un outil d'instrumentation interne extrêmement puissant et granulaire : la **Performance Schema** [2]. Elle permet de collecter en temps réel des métriques détaillées sur l'utilisation des ressources système, les temps d'attente des verrous, l'exécution des requêtes SQL et l'activité d'I/O, sans impacter significativement les performances globales du serveur si elle est correctement configurée [2].

### Core Concepts and Terminology
*   **Performance Schema :** Un moteur de stockage de données virtuel (`performance_schema`) contenant des tables d'instrumentation qui capturent l'activité interne du serveur MySQL en temps réel [2].
*   **Sys Schema :** Un schéma d'aide à l'administration (`sys`) qui regroupe les données complexes de la Performance Schema sous forme de vues simplifiées et de rapports lisibles par l'homme [2].
*   **Instruments (Instruments) :** Les points de code du serveur MySQL qui sont surveillés pour collecter des données (ex. l'attente d'un verrou, l'écriture d'un fichier).
*   **Consumers (Consommateurs) :** Les destinations physiques (tables de la Performance Schema) où les données collectées par les instruments sont stockées et agrégées [2].

| Métrique Critique | Source d'Information | Seuil d'Alerte Recommandé |
| :--- | :--- | :--- |
| **Utilisation CPU** | Système d'exploitation / Prometheus. | > 85% de manière continue. |
| **Hit Ratio du Buffer Pool** | `performance_schema` / `sys.buffer_pool_hit_ratio` [2]. | < 95% (indique un manque de RAM ou des index manquants). |
| **Temps moyen d'attente des verrous** | `performance_schema.events_waits_summary_global_by_event_name` [2].| > 1000 ms (indique une contention sévère). |
| **Nombre de connexions actives** | `Threads_connected` (Statut global). | > 80% de `max_connections`. |
| **Retard de réplication (Lag)** | `Seconds_Behind_Source` (Statut réplique). | > 10 secondes en production. |

### Internal Architecture & Performance Schema Mechanics
La Performance Schema est conçue pour être extrêmement légère et non bloquante pour le moteur d'exécution principal :
1.  **Allocation mémoire statique :** Toutes les structures de données de la Performance Schema sont allouées de manière statique au démarrage du serveur MySQL. Elle n'utilise pas d'allocation mémoire dynamique lors de l'exécution des requêtes clientes, évitant ainsi tout risque de fragmentation ou de fuite de mémoire.
2.  **Instrumentation sans verrouillage (Lock-Free) :** La collecte des données utilise des structures de tampons circulaires sans verrou (lock-free ring buffers). Si le serveur subit une charge de travail extrême et que la Performance Schema ne parvient pas à enregistrer un événement à temps, l'événement est simplement ignoré plutôt que de ralentir ou de bloquer l'exécution de la requête SQL du client.

```
[Modification SQL] -> [Query Execution Engine]
                             | (Lock-Free Instrumentation)
                             v
                 [Performance Schema Instruments] -> (Filtered by Consumers) -> [performance_schema Tables]
```

### Common Workflows
*   **Workflow d'identification des requêtes les plus gourmandes en ressources :**
    Utiliser la table `events_statements_summary_by_digest` de la Performance Schema pour identifier les requêtes qui consomment le plus de temps CPU global :
    ```sql
    SELECT 
        digest_text, 
        count_star, 
        ROUND(sum_timer_wait/1000000000000, 2) as total_wait_seconds,
        ROUND(avg_timer_wait/1000000000000, 4) as avg_wait_seconds
    FROM performance_schema.events_statements_summary_by_digest
    ORDER BY sum_timer_wait DESC
    LIMIT 5;
    ```

### Best Practices & Production Recommendations
*   **Activer la Performance Schema par défaut :** Conserver `performance_schema = ON` en production (c'est le comportement par défaut depuis MySQL 5.6). L'overhead de performance est négligeable (~1% à 3% de CPU) par rapport à la valeur inestimable des données de diagnostic fournies lors d'un incident.
*   **Utiliser le schéma `sys` pour les analyses rapides :** Privilégier les vues du schéma `sys` (ex. `sys.statements_with_temp_tables`, `sys.innodb_buffer_stats_by_table`) pour vos analyses quotidiennes. Elles évitent d'avoir à écrire des requêtes complexes impliquant de multiples jointures sur les tables brutes de la Performance Schema [2].
*   **Mettre en place un outil de monitoring externe :** Intégrer MySQL avec un outil de monitoring moderne comme **Prometheus** (via le `mysqld_exporter`) combiné à **Grafana**, ou utiliser des solutions spécialisées comme **Percona Monitoring and Management (PMM)** pour disposer de tableaux de bord visuels en temps réel et d'alertes automatisées [1].

### Common Mistakes to Avoid
*   **Activer tous les instruments de la Performance Schema en production :** Activer l'intégralité des instruments de niveau micro-seconde (comme l'instrumentation de chaque allocation mémoire unitaire). Cela peut provoquer une dégradation sensible des performances du serveur. Conservez la configuration d'instrumentation par défaut, qui est parfaitement équilibrée pour la production.
*   **Ignorer le Slow Query Log :** Désactiver le Slow Query Log sous prétexte d'utiliser la Performance Schema. Le Slow Query Log reste un outil indispensable, simple et fiable pour capturer et archiver l'historique des requêtes lentes directement dans un fichier texte plat.

### Advanced Techniques
*   **Surveillance fine de la mémoire (Memory Instrumentation) :** Vous pouvez activer l'instrumentation de la mémoire pour identifier précisément quel composant interne de MySQL (ex. le Buffer Pool, le moteur de tri, les connexions clientes) consomme le plus de RAM physique sur votre serveur :
    ```sql
    -- Activer l'instrumentation de la mémoire
    UPDATE performance_schema.setup_instruments 
    SET ENABLED = 'YES', TIMED = 'YES' 
    WHERE NAME LIKE 'memory/%';
    
    -- Analyser la consommation mémoire par composant
    SELECT EVENT_NAME, CURRENT_NUMBER_OF_BYTES_USED 
    FROM performance_schema.memory_summary_global_by_event_name 
    ORDER BY CURRENT_NUMBER_OF_BYTES_USED DESC 
    LIMIT 5;
    ```

### Performance, Reliability, and Security Considerations
*   **Performance :** L'utilisation de tables de la Performance Schema n'acquiert aucun verrou sur les tables de données utilisateur, garantissant que vos requêtes de monitoring n'impactent jamais la concurrence applicative.
*   **Fiabilité :** Le dictionnaire de données et les statistiques de la Performance Schema sont réinitialisés lors de chaque redémarrage du serveur MySQL.
*   **Sécurité :** Restreindre l'accès en lecture aux schémas `performance_schema`, `sys` et `information_schema` aux seuls comptes d'administration et de monitoring (principe du moindre privilège).

### Real-World Example
Utilisation du schéma `sys` pour identifier instantanément les tables subissant le plus de lectures physiques sur disque (goulots d'I/O) :

```sql
-- Identifier les tables consommant le plus d'I/O de lecture
SELECT table_schema, table_name, io_read, io_read_latency 
FROM sys.io_global_by_table_by_latency 
ORDER BY io_read DESC 
LIMIT 5;
```

### References
1. [Percona - Monitoring MySQL Performance: Essential Metrics and Tools](https://www.percona.com/blog/monitoring-mysql-performance-essential-metrics-and-tools/)
2. [OneUptime - How to Find Slow Queries Using Performance Schema](https://oneuptime.com/blog/post/2026-03-31-mysql-find-slow-queries-performance-schema/view)
