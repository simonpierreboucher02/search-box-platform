# MySQL
## Replication Fundamentals

### Overview
La réplication est la fonctionnalité clé de MySQL permettant de copier automatiquement les données d'un serveur de base de données (le serveur source ou "Master") vers un ou plusieurs autres serveurs (les répliques ou "Slaves") [1]. Elle constitue la base de la haute disponibilité, de la répartition de la charge de lecture (Read Scaling), de la mise en place de sauvegardes sans impact sur la production et de la reprise d'activité après sinistre (Disaster Recovery) [2].

### Core Concepts and Terminology
*   **Binary Log (Binlog) :** Le journal d'activité central du serveur source. Il enregistre toutes les modifications de structure (DDL) et de données (DML) sous forme d'événements physiques ou logiques [1].
*   **Relay Log :** Le journal d'activité local sur le serveur réplique. Il stocke temporairement les événements de réplication reçus du serveur source avant leur application locale [2].
*   **Replication Formats :**
    *   *Statement-Based Replication (SBR) :* Copie les requêtes SQL littérales. Risque d'incohérences avec des fonctions non déterministes (ex. `NOW()`, `UUID()`) [1].
    *   *Row-Based Replication (RBR) :* Copie les modifications physiques réelles des lignes. Format le plus sûr et recommandé en production [1].
    *   *Mixed-Based Replication (MBR) :* Utilise SBR par défaut et bascule automatiquement sur RBR pour les requêtes non déterministes [1].
*   **Global Transaction Identifier (GTID) :** Un identifiant unique global attribué à chaque transaction validée sur le serveur source, facilitant grandement la gestion de la topologie de réplication et le basculement (failover) automatique [1].

| Composant / Thread | Rôle Physique | Emplacement |
| :--- | :--- | :--- |
| **`Binlog Dump Thread`** | Lit les événements du Binlog source et les envoie à la réplique [2]. | Serveur Source |
| **`Replication I/O Thread`** | Se connecte à la source, lit les événements et les écrit dans le Relay Log [2]. | Serveur Réplique |
| **`Replication SQL Thread`** | Lit les événements du Relay Log et les applique localement sur la réplique [2]. | Serveur Réplique |

### Internal Architecture & Replication Flow
Le flux de réplication classique asynchrone s'exécute via une architecture multi-threads :
```
[Source: Modification SQL] -> [Binlog] -> (Binlog Dump Thread)
                                                 | (Network)
                                                 v
                                    [Replica: I/O Thread] -> [Relay Log] -> [SQL Thread] -> [Replica Data]
```
1.  **Écriture sur la source :** Lorsqu'une transaction est validée sur le serveur source, elle est enregistrée dans le journal binaire (Binlog) [1].
2.  **Transmission réseau :** Le thread `Binlog Dump` de la source lit les nouveaux événements du Binlog et les transmet via le réseau au thread `I/O` de la réplique [2].
3.  **Réception sur la réplique :** Le thread `I/O` de la réplique reçoit les événements et les écrit immédiatement dans le journal relais (`Relay Log`) local [2].
4.  **Application locale :** Le thread `SQL` de la réplique lit les événements du Relay Log et les applique séquentiellement (ou en parallèle via la réplique multi-threads) sur la base de données locale de la réplique [2].

### Common Workflows
*   **Workflow d'activation de la réplication basée sur les GTID :**
    1.  Configurer les variables suivantes dans le fichier `my.cnf` sur tous les serveurs :
        ```ini
        gtid_mode = ON
        enforce_gtid_consistency = ON
        log_bin = mysql-bin
        log_replica_updates = ON # (Nécessaire pour les cascades de réplication)
        ```
    2.  Redémarrer les serveurs.
    3.  Sur la réplique, exécuter la commande de liaison :
        ```sql
        CHANGE REPLICATION SOURCE TO 
            SOURCE_HOST='master_ip', 
            SOURCE_USER='repl_user', 
            SOURCE_PASSWORD='password', 
            SOURCE_AUTO_POSITION=1;
        START REPLICA;
        ```

### Best Practices & Production Recommendations
*   **Activer systématiquement la réplication basée sur les GTID :** Les GTID éliminent le besoin de manipuler manuellement les noms de fichiers binlogs et les positions physiques (offsets), rendant l'administration et le failover extrêmement fiables et automatisables [1].
*   **Utiliser le format Row-Based (RBR) par défaut :** Configurer `binlog_format = ROW` pour garantir une cohérence absolue des données entre la source et ses répliques, indépendamment de la complexité ou du non-déterminisme des requêtes SQL [1].
*   **Configurer les répliques en lecture seule :** Activer `read_only = ON` et `super_read_only = ON` sur toutes les répliques pour empêcher des écritures accidentelles directes (hors réplication) qui briseraient la cohérence avec le serveur source.

### Common Mistakes to Avoid
*   **Ignorer le délai de réplication (Replication Lag) :** Ne pas monitorer la variable `Seconds_Behind_Source` sur les répliques. Si le thread SQL de la réplique est trop lent pour appliquer les modifications, la réplique affichera des données obsolètes à l'application.
*   **Utiliser des identifiants de serveurs identiques :** Omettre de configurer un `server_id` unique pour chaque instance MySQL au sein de la topologie de réplication, ce qui empêche l'établissement de la connexion de réplication.

### Advanced Techniques
*   **Réplication multi-threads (Multi-Threaded Replica - MTS) :** Pour éliminer le retard de réplication (lag) causé par l'application séquentielle des transactions sur la réplique par un seul thread SQL, activez la réplication parallèle en configurant `replica_parallel_workers` (ex. à 4 ou 8 workers) et `replica_parallel_type = LOGICAL_CLOCK` pour permettre l'application concurrente des transactions indépendantes.

### Performance, Reliability, and Security Considerations
*   **Performance :** L'activation de la réplication multi-threads permet de saturer les ressources CPU de la réplique pour rattraper rapidement le retard accumulé lors des traitements batch massifs sur la source.
*   **Fiabilité :** La réplication semi-synchrone (Semi-Synchronous Replication) offre un niveau de fiabilité supérieur à la réplication asynchrone classique en forçant le serveur source à attendre qu'au moins une réplique ait écrit la transaction dans son Relay Log avant de confirmer la validation au client, éliminant ainsi le risque de perte de données lors d'un basculement de serveur source.
*   **Sécurité :** Chiffrer le trafic réseau de réplication en configurant des connexions SSL/TLS sécurisées entre la source et ses répliques (`REQUIRE_SSL = 1`).

### Real-World Example
Vérification de l'état de santé de la réplication sur un serveur réplique :

```sql
-- Afficher les détails de la réplication
SHOW REPLICA STATUS\G

-- Métriques critiques à surveiller :
-- Replica_IO_Running: Yes  (Indique que la connexion réseau avec la source est active)
-- Replica_SQL_Running: Yes (Indique que le thread d'application locale fonctionne)
-- Seconds_Behind_Source: 0  (Indique le retard de réplication en secondes - doit être proche de 0)
-- Last_SQL_Error:          (Doit être vide - affiche les erreurs de réplication bloquantes)
```

### References
1. [Oracle - Understanding MySQL Global Transaction Identifiers (GTIDs)](https://blogs.oracle.com/mysql/understanding-mysql-global-transaction-identifiers-gtids-and-their-role-in-replication)
2. [DoltHub - Deep Dive on MySQL's Replication Protocol](https://www.dolthub.com/blog/2024-06-17-mysql-replication/)
