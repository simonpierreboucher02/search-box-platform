# MySQL
## Partitioning and Sharding

### Overview
Lorsque la volumétrie d'une base de données MySQL atteint des centaines de gigaoctets ou des téraoctets, les performances des index B-Tree classiques commencent à décliner et les opérations d'administration (comme les sauvegardes ou les reconstructions d'index) deviennent extrêmement longues [1]. Pour surmonter ces limites d'échelle, deux stratégies architecturales majeures peuvent être déployées : le **partitionnement** (division logique et physique des données au sein d'un même serveur) et le **sharding** (distribution horizontale des données sur plusieurs serveurs indépendants) [1].

### Core Concepts and Terminology
*   **Partitionnement (Partitioning) :** Divise une table unique en plusieurs segments physiques indépendants (partitions) gérés de manière transparente par le serveur MySQL [1].
*   **Partition Pruning (Élagage de partitions) :** Le mécanisme par lequel l'optimiseur de MySQL analyse la clause `WHERE` d'une requête et élimine de l'exécution toutes les partitions qui ne contiennent manifestement pas les données recherchées, évitant ainsi des lectures physiques inutiles [1].
*   **Sharding (Fractionnement horizontal) :** Architecture de base de données distribuée où les données sont réparties horizontalement sur plusieurs serveurs physiques distincts (shards), chacun gérant une fraction du jeu de données global [2].
*   **Shard Key (Clé de partitionnement) :** La colonne ou l'attribut de données utilisé pour déterminer sur quel serveur physique (shard) une ligne spécifique doit être écrite et lue [2].

| Stratégie | Portée Physique | Transparence Applicative | Complexité d'Infrastructure | Limite Principale |
| :--- | :--- | :--- | :--- | :--- |
| **Partitionnement** | Un seul serveur MySQL [1]. | Absolue (géré par le moteur de stockage) [1]. | Faible | Limité par les ressources matérielles du serveur unique [1]. |
| **Sharding** | Multi-serveurs physiques [2]. | Faible (nécessite un middleware ou du code applicatif) [2]. | Très élevée | Les jointures entre serveurs différents (cross-shard joins) sont très complexes et lentes [2]. |

### Internal Architecture & Partitioning Types
MySQL prend en charge plusieurs types de partitionnement physique sous InnoDB [1] :
1.  **RANGE Partitioning :** Assigne les lignes aux partitions en fonction de l'appartenance de la clé de partitionnement à une plage de valeurs continues. Idéal pour les données historiques (par exemple, créer une partition par mois ou par an) [1].
2.  **LIST Partitioning :** Similaire au partitionnement par plage, mais les lignes sont assignées en fonction de l'appartenance de la clé à une liste de valeurs discrètes définies (par exemple, partitionner par pays ou par région).
3.  **HASH Partitioning :** Répartit uniformément les lignes entre un nombre prédéfini de partitions à l'aide d'une fonction de hachage appliquée sur la clé, assurant une distribution homogène des données.
4.  **KEY Partitioning :** Similaire au partitionnement HASH, mais MySQL utilise sa propre fonction de hachage interne (basée sur MD5) pour répartir les lignes.

```
[Requête SQL: WHERE date >= '2026-05-01']
                 |
                 v (Partition Pruning)
         [MySQL Optimizer]
         /       |       \
[Partition Jan] [Partition Feb] [Partition May (Read Only This)]
```

### Common Workflows
*   **Workflow de maintenance de partitions historiques (Range Partitioning) :**
    Lorsqu'un nouveau mois commence, vous devez ajouter une nouvelle partition pour accueillir les futures données et éventuellement supprimer la partition la plus ancienne pour libérer de l'espace disque de manière instantanée :
    ```sql
    -- Supprimer une partition obsolète (opération instantanée, beaucoup plus rapide qu'un DELETE massif)
    ALTER TABLE logs_historiques DROP PARTITION p_2025_01;

    -- Ajouter une nouvelle partition pour le mois futur
    ALTER TABLE logs_historiques ADD PARTITION (
        PARTITION p_2026_06 VALUES LESS THAN (TO_DAYS('2026-07-01'))
    );
    ```

### Best Practices & Production Recommendations
*   **Utiliser le partitionnement pour les données temporelles (Time-Series) :** Le partitionnement par plage (`RANGE`) basé sur des dates est le cas d'usage le plus performant et le plus simple en production. Il permet de purger des millions de lignes obsolètes en une fraction de seconde via un `DROP PARTITION`, sans générer d'écritures massives dans le Redo Log ni fragmenter le Buffer Pool [1].
*   **S'assurer de l'utilisation de l'élagage de partitions (Partition Pruning) :** Pour que le partitionnement soit efficace, toutes vos requêtes fréquentes doivent inclure la clé de partitionnement dans leur clause `WHERE`. Utilisez `EXPLAIN` pour vérifier que MySQL ne parcourt que les partitions nécessaires.
*   **Préférer des solutions de Sharding matures :** Si vous devez mettre en place une architecture de sharding multi-serveurs, évitez de coder la logique de routage dans votre application. Utilisez des middlewares de sharding matures et open source comme **Vitess** (utilisé par YouTube et Slack) qui gèrent de manière transparente le routage des requêtes, le failover et les transactions distribuées au-dessus de multiples instances MySQL standard [2].

### Common Mistakes to Avoid
*   **Ignorer la contrainte de clé unique :** Tenter de créer un partitionnement sur une table possédant des clés uniques (ou clés primaires) sans inclure la colonne de partitionnement dans **toutes** les clés uniques de la table. MySQL exige cette règle pour pouvoir garantir l'unicité d'une clé sans avoir à parcourir toutes les partitions physiques lors d'une écriture.
*   **Créer un nombre excessif de partitions :** Créer des milliers de partitions sur une même table (par exemple, une partition par jour sur 10 ans). Chaque partition physique étant gérée comme un fichier distinct sous InnoDB, un excès de partitions sature le cache de fichiers du système d'exploitation (`table_open_cache`) et dégrade les performances globales du serveur. Limitez-vous généralement à moins de 100 partitions par table.

### Advanced Techniques
*   **Subpartitioning (Sous-partitionnement) :** MySQL permet de combiner plusieurs types de partitionnement sur une même table (par exemple, partitionner par plage de dates `RANGE`, puis sous-partitionner chaque plage par un hachage `HASH` de l'identifiant utilisateur), offrant un niveau de granularité physique extrême pour les très grandes tables.

### Performance, Reliability, and Security Considerations
*   **Performance :** L'élagage de partitions (`Partition Pruning`) réduit drastiquement l'I/O disque en ciblant uniquement les fichiers physiques contenant les données requises.
*   **Fiabilité :** Le partitionnement permet de réaliser des opérations de maintenance (comme la vérification de table ou la reconstruction d'index) de manière isolée sur une seule partition physique sans impacter la disponibilité des autres partitions.
*   **Sécurité :** Restreindre les privilèges d'administration DDL requis pour manipuler les partitions aux seuls comptes d'administration système (DBA).

### Real-World Example
Création d'une table de logs d'activité partitionnée par plage d'années :

```sql
CREATE TABLE activity_logs (
    log_id BIGINT UNSIGNED AUTO_INCREMENT,
    user_id INT UNSIGNED NOT NULL,
    action_name VARCHAR(50) NOT NULL,
    created_at DATETIME NOT NULL,
    -- La clé primaire doit obligatoirement inclure la colonne de partitionnement
    PRIMARY KEY (log_id, created_at)
) ENGINE=InnoDB
PARTITION BY RANGE (YEAR(created_at)) (
    PARTITION p_2024 VALUES LESS THAN (2025),
    PARTITION p_2025 VALUES LESS THAN (2026),
    PARTITION p_2026 VALUES LESS THAN (2027),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);

-- Vérifier l'élagage de partitions lors d'une requête
EXPLAIN SELECT * FROM activity_logs WHERE created_at >= '2026-01-01' AND created_at < '2026-12-31';
-- Le résultat de l'EXPLAIN doit afficher 'p_2026' dans la colonne 'partitions'
```

### References
1. [OneUptime - MySQL Schema Design Best Practices](https://oneuptime.com/blog/post/2026-03-31-mysql-mysql-schema-design-best-practices/view)
2. [Severalnines - Sharding in MySQL: An Overview](https://severalnines.com/blog/sharding-mysql-overview/)
