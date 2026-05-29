# MySQL
## Database Administration and Maintenance

### Overview
L'administration et la maintenance régulières d'un serveur MySQL sont indispensables pour garantir des performances stables, prévenir la corruption des données et optimiser l'utilisation de l'espace disque en production [1]. Une base de données non maintenue accumule inévitablement de la fragmentation physique, souffre de statistiques obsolètes qui induisent l'optimiseur en erreur, et s'expose à des risques de pannes critiques par saturation des ressources système [1].

### Core Concepts and Terminology
*   **Fragmentation d'index (Index Fragmentation) :** Phénomène physique sous InnoDB où la suppression ou la modification fréquente de lignes laisse des "trous" vides au sein des pages d'index de 16 Ko, augmentant inutilement la taille de la table sur le disque et réduisant l'efficacité de la mise en cache [1].
*   **Table Reconstruction (Reconstruction de table) :** Processus consistant à recréer physiquement la table et ses index pour compacter l'espace disque et éliminer la fragmentation. Exécuté via l'instruction `OPTIMIZE TABLE` [1].
*   **Dictionnaire de données (Data Dictionary) :** Composant central introduit dans MySQL 8.0 qui stocke de manière transactionnelle et sécurisée toutes les métadonnées des objets de la base de données au sein de tables InnoDB internes masquées, éliminant ainsi les anciens fichiers de métadonnées fragiles (`.frm`, `.par`) [2].
*   **Online DDL (Opérations de structure en ligne) :** Fonctionnalité d'InnoDB permettant de modifier la structure d'une table (ex. ajouter une colonne ou un index) tout en autorisant les requêtes d'écriture (`INSERT`, `UPDATE`, `DELETE`) concurrentes des utilisateurs [3].

| Tâche de Maintenance | Fréquence Recommandée | Outil / Instruction SQL | Impact sur la Production |
| :--- | :--- | :--- | :--- |
| **Mise à jour des statistiques** | Hebdomadaire (sur tables actives) | `ANALYZE TABLE` [1]. | Très faible (non bloquant, actualise les métadonnées) [1]. |
| **Défragmentation** | Mensuelle (selon le taux de trous) | `OPTIMIZE TABLE` [1]. | Moyen à élevé (reconstruit la table en ligne, consomme de l'I/O) [1]. |
| **Nettoyage des logs** | Quotidien (automatisé) | `log_rotate` / Variables de rétention. | Nul |
| **Vérification d'intégrité** | Trimestriel (ou après crash) | `CHECK TABLE` | Moyen (verrouille temporairement en lecture). |

### Internal Architecture & Online DDL Mechanics
L'architecture de modification de structure en ligne (Online DDL) d'InnoDB est un chef-d'œuvre d'ingénierie qui permet de maintenir la disponibilité du service lors des phases de déploiement [3] :
1.  **Phase d'initialisation (Preparation) :** Le serveur MySQL acquiert un verrou de métadonnées exclusif (Metadata Lock - MDL) très court sur la table pour préparer le plan de modification de structure.
2.  **Phase d'exécution (Execution) :** Pendant que le moteur InnoDB crée la nouvelle structure de table en arrière-plan et y copie les données existantes, il ouvre un journal temporaire en mémoire vive appelé **Online DDL Log** (ou `innodb_online_alter_log_max_size`). Toutes les requêtes d'écriture concurrentes soumises par les utilisateurs de l'application pendant cette phase sont exécutées normalement et enregistrées simultanément dans ce journal temporaire [3].
3.  **Phase de finalisation (Commit) :** InnoDB applique les modifications accumulées dans l'Online DDL Log sur la nouvelle table, acquiert à nouveau un court verrou exclusif MDL pour remplacer l'ancienne table par la nouvelle, puis libère les verrous. La modification de structure est terminée sans interruption de service pour l'application [3].

```
[Online DDL Start] -> [Acquire Short MDL Lock] -> [Create New Table Structure (Background)]
                                                        |
                                            (User Writes Continue)
                                                        |
                                                        v
                                            [Online DDL Log (RAM)]
                                                        |
                                                        v
[Online DDL End]   <- [Acquire Short MDL Lock] <- [Apply Log & Swap Tables]
```

### Common Workflows
*   **Workflow d'optimisation et de défragmentation d'une table volumineuse :**
    1.  Vérifier l'espace disque perdu (fragmentation) de la table :
        ```sql
        SELECT table_schema, table_name, 
               ROUND(data_length/1024/1024, 2) as data_mb,
               ROUND(index_length/1024/1024, 2) as index_mb,
               ROUND(data_free/1024/1024, 2) as free_space_mb
        FROM information_schema.tables 
        WHERE table_schema = 'production_db' AND data_free > 100 * 1024 * 1024; -- > 100 Mo perdus
        ```
    2.  Exécuter la reconstruction de la table en ligne :
        ```sql
        OPTIMIZE TABLE ma_table_fragmentee;
        -- Pour les tables InnoDB, MySQL traduit cette commande en un ALTER TABLE ... ENGINE=InnoDB en ligne.
        ```

### Best Practices & Production Recommendations
*   **Planifier les reconstructions de tables de manière sélective :** N'exécutez pas `OPTIMIZE TABLE` de manière aveugle sur toutes vos tables toutes les nuits. Cette opération consomme énormément d'I/O disque et de ressources CPU. Ciblez uniquement les tables subissant de nombreuses suppressions ou modifications et présentant un espace libre inutilisé (`data_free`) significatif (ex. > 20% de la taille de la table) [1].
*   **Surveiller la taille de l'Online DDL Log :** Si vous effectuez une modification de structure en ligne sur une table extrêmement active, augmentez la valeur de la variable `innodb_online_alter_log_max_size` (par défaut 128 Mo) pour éviter que l'opération n'échoue en cours de route par saturation du journal de modifications temporaire [3].
*   **Utiliser des outils de migration de schéma en ligne tiers pour les très grandes tables :** Pour les tables de plusieurs centaines de gigaoctets, même l'Online DDL natif peut s'avérer risqué en cas de coupure réseau ou de saturation de l'espace disque temporaire. Utilisez des outils industriels éprouvés comme **gh-ost** (GitHub Online Schema Migrator) ou `pt-online-schema-change` de Percona, qui effectuent la migration par petits lots de données de manière extrêmement sécurisée et facilement interruptible.

### Common Mistakes to Avoid
*   **Lancer des modifications de structure massives sans vérifier l'espace disque disponible :** InnoDB ayant besoin de créer une copie physique temporaire de la table lors d'une reconstruction ou d'une modification de structure, assurez-vous de disposer d'au moins **1,5 à 2 fois la taille de la table cible** en espace disque libre avant de lancer l'opération.
*   **Ignorer les verrous de métadonnées (Metadata Locks) :** Lancer un `ALTER TABLE` alors qu'une transaction longue est en cours d'exécution sur la même table. Bien que l'opération s'exécute en ligne, la phase d'initialisation sera bloquée en attente du verrou de métadonnées (MDL), ce qui bloquera consécutivement toutes les requêtes d'écriture et de lecture des autres utilisateurs, paralysant ainsi l'application en quelques secondes.

### Advanced Techniques
*   **Tablespace Transport (Transport d'espaces de table) :** Pour copier rapidement de très grandes tables entre deux serveurs MySQL indépendants (par exemple, pour alimenter un environnement de staging avec des données de production), évitez les exports logiques lents. Utilisez la fonctionnalité de transport d'espace de table d'InnoDB qui permet de détacher le fichier physique `.ibd` d'un serveur et de l'attacher directement sur l'autre serveur de manière quasi instantanée :
    ```sql
    -- Sur le serveur source : préparer le fichier .ibd pour l'export
    FLUSH TABLES ma_table FOR EXPORT;
    -- (Copier le fichier .ibd vers le serveur cible)
    UNLOCK TABLES;

    -- Sur le serveur cible : importer le fichier .ibd
    ALTER TABLE ma_table IMPORT TABLESPACE;
    ```

### Performance, Reliability, and Security Considerations
*   **Performance :** L'exécution régulière de `ANALYZE TABLE` maintient la précision de la distribution des clés d'index, garantissant que l'optimiseur choisira toujours le plan d'exécution le plus rapide pour vos requêtes [1].
*   **Fiabilité :** Le dictionnaire de données transactionnel de MySQL 8.0 élimine tout risque de corruption de métadonnées lors d'un arrêt brutal du serveur au milieu d'une opération DDL [2].
*   **Sécurité :** Restreindre l'exécution des commandes de maintenance et d'administration aux seuls comptes d'administration système (DBA) ou à des scripts automatisés sécurisés.

### Real-World Example
Script SQL d'administration pour mettre à jour les statistiques de toutes les tables d'un schéma spécifique afin d'optimiser les choix de l'optimiseur de requêtes :

```sql
-- Générer dynamiquement les commandes ANALYZE TABLE pour toutes les tables du schéma
SELECT CONCAT('ANALYZE TABLE ', table_schema, '.', table_name, ';') AS sql_to_execute
FROM information_schema.tables 
WHERE table_schema = 'production_db' AND table_type = 'BASE TABLE';

-- Exemple de résultat généré à exécuter :
-- ANALYZE TABLE production_db.customers;
-- ANALYZE TABLE production_db.orders;
```

### References
1. [OneUptime - MySQL Schema Design Best Practices](https://oneuptime.com/blog/post/2026-03-31-mysql-mysql-schema-design-best-practices/view)
2. [Oracle - MySQL 8.0 Data Dictionary Architecture](https://dev.mysql.com/doc/refman/8.0/en/data-dictionary.html)
3. [Oracle - InnoDB Online DDL Operations](https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html)
