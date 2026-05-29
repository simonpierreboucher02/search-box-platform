# MySQL
## Troubleshooting and Diagnostics

### Overview
Le dépannage et le diagnostic rapide des incidents sur un serveur MySQL de production est une compétence essentielle pour tout administrateur de base de données (DBA) ou ingénieur de fiabilité des sites (SRE) [1]. Qu'il s'agisse d'un pic soudain d'utilisation CPU, d'un effondrement des temps de réponse applicatifs, de connexions refusées ou de blocages de verrous, disposer d'une méthodologie de diagnostic structurée et connaître les outils d'investigation natifs de MySQL permet de résoudre les incidents en un minimum de temps, limitant ainsi l'impact sur l'activité de l'entreprise [1].

### Core Concepts and Terminology
*   **Error Log (Journal d'erreurs) :** Le fichier de log central de MySQL. Il enregistre tous les événements critiques de la vie du serveur (démarrage, arrêt, crashs d'InnoDB, alertes de corruption, erreurs de configuration réseau) [2].
*   **Slow Query Log (Journal des requêtes lentes) :** Enregistre toutes les requêtes SQL dont le temps d'exécution dépasse un seuil de tolérance défini (`long_query_time`), indispensable pour identifier les requêtes inefficaces qui saturent le serveur [3].
*   **Processlist (Liste des processus) :** Affiche en temps réel la liste des sessions clientes actives, les requêtes SQL qu'elles exécutent et leur état actuel (ex. en attente d'un verrou, en cours de tri) [4].
*   **InnoDB Monitor :** Un module de diagnostic interne d'InnoDB qui génère un rapport textuel extrêmement détaillé sur l'état physique interne du moteur (transactions actives, verrous en attente, activité du Buffer Pool, I/O d'arrière-plan) [1].

| Symptôme de Panne | Cause Physique Probable | Outil d'Investigation Prioritaire |
| :--- | :--- | :--- |
| **Pic CPU à 100%** | Requêtes inefficaces sans index, tris sur disque. | `SHOW PROCESSLIST` [4] ou `sys.statement_analysis` [1]. |
| **Connexions refusées** | Limite `max_connections` saturée, fuite de connexions. | `SHOW GLOBAL STATUS LIKE 'Threads_connected'`. |
| **Requêtes bloquées** | Contention de verrous de lignes, transactions longues. | `sys.innodb_lock_waits` [1] ou `SHOW ENGINE INNODB STATUS`. |
| **Crash soudain du serveur** | Manque de mémoire RAM (OOM killer), corruption physique. | Journal d'erreurs du système (`dmesg`) ou Error Log de MySQL [2]. |
| **Retard de réplication** | Écritures massives sur la source, thread SQL réplique saturé. | `SHOW REPLICA STATUS` sur le serveur secondaire. |

### Internal Architecture & Crash Recovery Diagnostics
Lorsqu'un incident grave survient (comme un crash physique du serveur), le processus de diagnostic doit suivre un pipeline rigoureux :
1.  **Analyse du crash d'InnoDB :** Si le serveur MySQL s'est arrêté brutalement, le moteur InnoDB tente de se reconstruire automatiquement au démarrage via le processus de **Crash Recovery** en lisant le Redo Log [1]. Si le crash a été causé par une corruption physique grave des pages de données sur le disque, InnoDB peut refuser de démarrer pour protéger l'intégrité des données restantes.
2.  **Utilisation du mode de récupération forcé (Forced Recovery) :** Dans cette situation critique, l'administrateur peut configurer la variable `innodb_force_recovery` (valeurs de 1 à 6) dans le fichier `my.cnf` pour forcer le démarrage du serveur MySQL en mode dégradé (lecture seule, désactivation de certains contrôles physiques d'arrière-plan) afin de pouvoir exporter et sauver les données vers un autre serveur sain.

```
[Server Crash] -> [MySQL Restart] -> [InnoDB Crash Recovery (Redo Log)]
                                             |
                                    (Recovery Success?)
                                    /                 \
                                  (Yes)               (No: Physical Corruption)
                                   /                           \
                           [Server Online]             [Set innodb_force_recovery = 1-6]
                                                                v
                                                       [Export & Save Data]
```

### Common Workflows
*   **Workflow de diagnostic rapide lors d'un ralentissement général de la production :**
    1.  Se connecter au serveur MySQL et lister les requêtes en cours d'exécution :
        ```sql
        SHOW FULL PROCESSLIST;
        -- Identifier les requêtes qui s'exécutent depuis plusieurs secondes (colonne Time élevée)
        -- et dont l'état (State) indique 'Waiting for table metadata lock' or 'updating'.
        ```
    2.  Si une requête inefficace bloque les autres clients, l'interrompre immédiatement en utilisant son identifiant de thread :
        ```sql
        KILL 1234; -- Interrompt le thread numéro 1234
        ```
    3.  Activer temporairement le Slow Query Log pour capturer les futures requêtes lentes sans redémarrer le serveur :
        ```sql
        SET GLOBAL slow_query_log = 'ON';
        SET GLOBAL long_query_time = 1.0; -- Capturer les requêtes prenant plus d'une seconde
        ```

### Best Practices & Production Recommendations
*   **Analyser régulièrement le Slow Query Log avec des outils adaptés :** Ne lisez pas le fichier de log des requêtes lentes à la main s'il contient des milliers de lignes. Utilisez des outils d'agrégation professionnels comme **pt-query-digest** (de Percona) pour regrouper les requêtes similaires, calculer leurs statistiques d'exécution et identifier instantanément les requêtes ayant le plus fort impact cumulé sur le serveur [3].
*   **Configurer des alertes de monitoring proactives :** N'attendez pas que les utilisateurs signalent un ralentissement. Configurez des alertes automatiques sur les métriques clés (utilisation CPU, espace disque libre, nombre de connexions actives, temps moyen d'attente des verrous) via des outils comme Prometheus ou Datadog [1].
*   **Conserver l'historique des crashs d'InnoDB :** Si vous observez des crashs intermittents, conservez les rapports complets de `SHOW ENGINE INNODB STATUS` générés automatiquement dans le journal d'erreurs de MySQL en activant la variable `innodb_status_output_on_crash = ON`.

### Common Mistakes to Avoid
*   **Augmenter aveuglément la limite `max_connections` lors d'un ralentissement :** Face à des connexions saturées causées par des requêtes lentes qui s'accumulent, augmenter `max_connections` de 500 à 5000 sans résoudre la cause racine des requêtes lentes. Cela ne fera qu'augmenter la consommation de mémoire vive et de CPU, provoquant un effondrement complet du serveur ou un crash par manque de mémoire (OOM).
*   **Supprimer les fichiers de données InnoDB physiques à la main :** Tenter de libérer de l'espace disque d'urgence en supprimant des fichiers `.ibd` directement depuis le terminal Linux. Cela détruit instantanément la cohérence du dictionnaire de données et corrompt définitivement la base de données. Utilisez exclusivement des instructions SQL (`DROP TABLE`, `TRUNCATE TABLE` ou `ALTER TABLE ... DROP PARTITION`) pour libérer de l'espace de manière sécurisée [1].

### Advanced Techniques
*   **Analyse des verrous mutuels (Deadlocks) :** Pour comprendre précisément pourquoi deux transactions se sont bloquées mutuellement et ont provoqué une erreur de deadlock, analysez le rapport de deadlock détaillé d'InnoDB :
    ```sql
    -- Activer l'enregistrement de tous les deadlocks dans l'Error Log de MySQL
    SET GLOBAL innodb_print_all_deadlocks = 'ON';
    
    -- Le rapport affiché dans le log d'erreurs détaillera :
    -- 1. Les requêtes SQL exactes exécutées par les deux transactions.
    -- 2. Les index physiques et les verrous (Record/Gap) qu'elles détenaient et attendaient.
    ```

### Performance, Reliability, and Security Considerations
*   **Performance :** L'activation du Slow Query Log avec un seuil raisonnable (ex. `long_query_time = 1.0` ou `2.0`) présente un impact de performance totalement négligeable en production.
*   **Fiabilité :** En cas de corruption physique suspectée, utilisez l'utilitaire externe `innochecksum` sur les fichiers `.ibd` (serveur arrêté) pour valider l'intégrité des pages avant de tenter un démarrage.
*   **Sécurité :** Restreindre l'accès en lecture à l'Error Log et aux fichiers de configuration de MySQL aux seuls utilisateurs système autorisés (groupe `mysql` et administrateurs).

### Real-World Example
Utilisation de la table `innodb_trx` de la Performance Schema pour identifier et analyser instantanément une transaction bloquante qui s'exécute depuis trop longtemps en production :

```sql
-- Trouver la transaction la plus ancienne en cours d'exécution
SELECT trx_id, trx_state, trx_started, trx_mysql_thread_id, trx_query 
FROM information_schema.innodb_trx 
ORDER BY trx_started ASC 
LIMIT 1;

-- Si cette transaction bloque la production, vous pouvez tuer sa connexion
-- KILL <trx_mysql_thread_id>;
```

### References
1. [OneUptime - How to Find Slow Queries Using Performance Schema](https://oneuptime.com/blog/post/2026-03-31-mysql-find-slow-queries-performance-schema/view)
2. [Oracle - The Error Log](https://dev.mysql.com/doc/refman/8.0/en/error-log.html)
3. [Percona - Analyzing Slow Queries with pt-query-digest](https://www.percona.com/blog/analyzing-mysql-slow-queries-with-pt-query-digest/)
4. [Oracle - SHOW PROCESSLIST Syntax](https://dev.mysql.com/doc/refman/8.0/en/show-processlist.html)
