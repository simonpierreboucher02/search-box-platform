# SQL
## Backup, Recovery, and Disaster Planning

## Overview

La **sauvegarde (Backup)**, la **récupération (Recovery)** et la **planification de reprise après sinistre (Disaster Planning)** sont des piliers fondamentaux de la gestion des bases de données relationnelles. Elles garantissent la **disponibilité**, l'**intégrité** et la **persistance** des données face à une multitude de menaces, qu'elles soient d'origine matérielle, logicielle, humaine ou environnementale. Dans un monde où les données sont un actif stratégique, une stratégie robuste de sauvegarde et de récupération n'est pas une option, mais une nécessité absolue pour la continuité des activités (Business Continuity) et la résilience opérationnelle.

Historiquement, la gestion des données a toujours été confrontée au défi de la perte d'informations. Les premières bases de données utilisaient des méthodes rudimentaires de copie de fichiers. Avec l'évolution des systèmes, la complexité et le volume des données ont exigé des solutions plus sophistiquées. L'avènement des bases de données relationnelles a introduit des concepts tels que les journaux de transactions (transaction logs), les modèles de récupération et les points de restauration dans le temps (point-in-time recovery), permettant une granularité et une fiabilité accrues dans la protection des données.

La planification de reprise après sinistre, quant à elle, étend la portée de la récupération au-delà des incidents localisés pour englober des événements catastrophiques affectant des infrastructures entières. Elle implique la mise en place de stratégies et de procédures pour restaurer les opérations informatiques et les données critiques après une perturbation majeure, minimisant ainsi les temps d'arrêt et la perte de données. Les objectifs clés de toute stratégie de reprise après sinistre sont définis par deux métriques essentielles :

*   **Objectif de Temps de Récupération (RTO - Recovery Time Objective)** : Le temps maximal acceptable pendant lequel un système ou une application peut être indisponible après un incident.
*   **Objectif de Point de Récupération (RPO - Recovery Point Objective)** : La quantité maximale de données qu'une organisation est prête à perdre, mesurée en temps, depuis le dernier point de sauvegarde réussi jusqu'au moment de l'incident.

Ces métriques guident le choix des technologies et des stratégies de sauvegarde et de récupération, car un RTO et un RPO plus stricts exigent généralement des solutions plus coûteuses et complexes, telles que la réplication en temps réel ou les sauvegardes fréquentes des journaux de transactions.

Les standards ISO/ANSI SQL ne définissent pas directement les mécanismes de sauvegarde et de récupération, car ceux-ci sont généralement spécifiques à l'implémentation de chaque système de gestion de base de données (SGBD). Cependant, les principes sous-jacents à la gestion des transactions (ACID properties) et à la durabilité des données sont au cœur de ces standards et sont intrinsèquement liés aux capacités de sauvegarde et de récupération offertes par les SGBD. Chaque moteur de base de données majeur (PostgreSQL, MySQL, Oracle, SQL Server, SQLite) propose ses propres outils et approches pour adresser ces besoins critiques, avec des niveaux de sophistication et des fonctionnalités variables.

## Core Concepts

Les concepts fondamentaux de la sauvegarde, de la récupération et de la planification de reprise après sinistre sont essentiels pour comprendre comment protéger efficacement les données d'une base de données. Ces concepts sont interdépendants et forment la base de toute stratégie de protection des données.

### Sauvegarde (Backup)

La **sauvegarde** est le processus de création d'une copie des données d'une base de données à un moment donné. L'objectif principal est de pouvoir restaurer ces données en cas de perte ou de corruption. Il existe plusieurs types de sauvegardes, chacun ayant ses propres avantages et inconvénients en termes de temps de sauvegarde, d'espace de stockage et de temps de récupération.

*   **Sauvegarde Complète (Full Backup)** : Une copie complète de l'intégralité de la base de données à un instant T. C'est la base de toutes les autres sauvegardes. Bien qu'elle soit la plus simple à restaurer, elle est aussi la plus longue à créer et nécessite le plus d'espace de stockage.

*   **Sauvegarde Différentielle (Differential Backup)** : Contient toutes les modifications apportées à la base de données depuis la dernière sauvegarde complète. Elle est plus rapide à créer et prend moins d'espace qu'une sauvegarde complète, mais sa restauration nécessite la dernière sauvegarde complète et la dernière sauvegarde différentielle.

*   **Sauvegarde Incrémentielle (Incremental Backup)** : Contient toutes les modifications apportées à la base de données depuis la dernière sauvegarde, qu'elle soit complète, différentielle ou incrémentielle. C'est le type de sauvegarde le plus rapide et le plus économe en espace, mais sa restauration est la plus complexe, nécessitant la sauvegarde complète initiale et toutes les sauvegardes incrémentielles subséquentes dans l'ordre.

*   **Sauvegarde du Journal des Transactions (Transaction Log Backup)** : Spécifique aux bases de données utilisant un modèle de récupération complet (Full Recovery Model). Elle sauvegarde les enregistrements du journal des transactions, permettant une récupération ponctuelle (point-in-time recovery) et minimisant la perte de données. Ces sauvegardes sont cruciales pour les environnements nécessitant un RPO très faible.

### Récupération (Recovery)

La **récupération** est le processus de restauration d'une base de données à un état cohérent après un échec. Cela implique généralement la restauration des données à partir de sauvegardes et l'application des modifications enregistrées dans les journaux de transactions.

*   **Restauration (Restore)** : Le processus de copie des données d'une sauvegarde vers la base de données. Cela peut être une restauration complète de la base de données, de fichiers spécifiques ou de groupes de fichiers.

*   **Récupération Ponctuelle (Point-in-Time Recovery - PITR)** : La capacité de restaurer une base de données à un moment précis dans le passé. Ceci est généralement réalisé en restaurant une sauvegarde complète, puis en appliquant les sauvegardes du journal des transactions jusqu'au point désiré. C'est une fonctionnalité essentielle pour récupérer des données après des erreurs humaines ou des corruptions logiques.

*   **Modèles de Récupération (Recovery Models)** : Définissent la manière dont le journal des transactions est géré et les types de sauvegardes et de restaurations possibles. Les modèles courants incluent le modèle simple (Simple Recovery Model), où le journal est tronqué automatiquement, et le modèle complet (Full Recovery Model), qui conserve toutes les transactions et permet la récupération ponctuelle.

### Planification de Reprise après Sinistre (Disaster Planning)

La **planification de reprise après sinistre** est un ensemble de procédures et de politiques visant à restaurer les systèmes informatiques et les données après un événement catastrophique qui rendrait les systèmes primaires indisponibles. Elle se concentre sur la continuité des activités et la minimisation de l'impact d'un sinistre.

*   **Objectif de Temps de Récupération (RTO - Recovery Time Objective)** : Le temps maximal acceptable pendant lequel un système ou une application peut être indisponible après un incident. Un RTO faible signifie que le système doit être opérationnel très rapidement.

*   **Objectif de Point de Récupération (RPO - Recovery Point Objective)** : La quantité maximale de données qu'une organisation est prête à perdre, mesurée en temps, depuis le dernier point de sauvegarde réussi jusqu'au moment de l'incident. Un RPO faible signifie une perte de données minimale.

*   **Site de Reprise (Disaster Recovery Site)** : Un emplacement secondaire où les systèmes et les données peuvent être restaurés et les opérations reprises en cas de sinistre affectant le site principal. Il peut s'agir d'un site chaud (hot site), tiède (warm site) ou froid (cold site), chacun offrant des niveaux de préparation et des coûts différents.

*   **Réplication (Replication)** : Le processus de copie continue des données d'une base de données à une autre. La réplication peut être synchrone (garantissant aucune perte de données, mais avec une latence potentielle) ou asynchrone (permettant une meilleure performance, mais avec un risque de perte de données minime en cas de sinistre). Elle est souvent utilisée pour la haute disponibilité (High Availability - HA) et la reprise après sinistre.

Ces concepts sont les fondations sur lesquelles sont bâties les stratégies de protection des données, et leur compréhension est cruciale pour concevoir des systèmes résilients et fiables.

## Terminology

Une compréhension précise de la terminologie est cruciale pour discuter efficacement des stratégies de sauvegarde, de récupération et de reprise après sinistre. Voici une explication rigoureuse des termes clés utilisés dans ce domaine.

*   **Sauvegarde (Backup)** : Une copie des données d'une base de données, créée à un instant donné, dans le but de pouvoir restaurer ces données ultérieurement en cas de perte ou de corruption. Le terme peut désigner l'action (verbe) ou le résultat (nom).

*   **Restauration (Restore)** : Le processus de copie des données d'une sauvegarde vers la base de données active ou une nouvelle base de données. C'est la première étape de la récupération.

*   **Récupération (Recovery)** : Le processus qui suit la restauration, où la base de données est ramenée à un état cohérent et transactionnellement valide. Cela implique souvent l'application des journaux de transactions pour rejouer ou annuler des opérations.

*   **Journal des Transactions (Transaction Log / Write-Ahead Log - WAL)** : Un enregistrement séquentiel de toutes les modifications apportées à la base de données. Il est fondamental pour la durabilité des transactions (propriété ACID) et permet la récupération ponctuelle ainsi que la réplication.

*   **Point de Récupération (Recovery Point)** : Un point dans le temps auquel une base de données peut être restaurée. Il est déterminé par la fréquence des sauvegardes et des journaux de transactions.

*   **Objectif de Temps de Récupération (RTO - Recovery Time Objective)** : La durée maximale acceptable pendant laquelle un système ou une application peut être hors service après un incident. C'est une mesure de la tolérance aux temps d'arrêt.

*   **Objectif de Point de Récupération (RPO - Recovery Point Objective)** : La quantité maximale de données qu'une organisation est prête à perdre, mesurée en temps, depuis le dernier point de sauvegarde réussi jusqu'au moment de l'incident. C'est une mesure de la tolérance à la perte de données.

*   **Plan de Reprise après Sinistre (DRP - Disaster Recovery Plan)** : Un document complet qui décrit les procédures, les ressources et les responsabilités nécessaires pour restaurer les opérations informatiques et les données après un événement catastrophique.

*   **Haute Disponibilité (HA - High Availability)** : Un ensemble de technologies et de pratiques visant à minimiser les temps d'arrêt des systèmes et des applications, souvent par l'utilisation de redondance et de basculement automatique (failover).

*   **Réplication (Replication)** : Le processus de maintien de plusieurs copies des données, généralement sur des serveurs différents, pour des raisons de haute disponibilité, de performance (lecture) ou de reprise après sinistre.

*   **Snapshot (Instantané)** : Une copie ponctuelle de l'état d'un système de fichiers ou d'une base de données. Les snapshots sont souvent utilisés pour des sauvegardes rapides, mais peuvent ne pas être transactionnellement cohérents sans une préparation adéquate de la base de données.

*   **Modèle de Récupération (Recovery Model)** : Un paramètre de configuration de la base de données (spécifique à SQL Server, mais des concepts similaires existent dans d'autres SGBD) qui détermine la manière dont le journal des transactions est géré et les types de sauvegardes et de restaurations disponibles.

*   **Base de Données Primaire (Primary Database)** : La base de données active qui traite les opérations de lecture/écriture.

*   **Base de Données Secondaire/Standby (Secondary/Standby Database)** : Une copie de la base de données primaire, maintenue à jour via la réplication, prête à prendre le relais en cas de défaillance de la primaire.

*   **Basculement (Failover)** : Le processus de transfert des opérations d'une base de données primaire défaillante vers une base de données secondaire. Peut être manuel ou automatique.

*   **Failback** : Le processus de retour des opérations vers la base de données primaire d'origine (ou une nouvelle primaire) après que le problème initial a été résolu.

*   **Archivage (Archiving)** : Le processus de déplacement des données anciennes ou rarement utilisées vers un stockage à long terme, souvent pour des raisons de conformité ou de réduction des coûts, tout en les rendant accessibles si nécessaire.

Ces termes constituent le vocabulaire de base pour toute discussion approfondie sur la protection des données dans les environnements SQL.

## Relational Theory

Bien que la sauvegarde, la récupération et la planification de reprise après sinistre soient des aspects opérationnels de la gestion des bases de données, leurs fondements sont profondément enracinés dans les principes de la théorie relationnelle et, plus largement, dans les propriétés ACID des transactions. La théorie relationnelle, formulée par Edgar F. Codd, met l'accent sur l'intégrité et la cohérence des données, des objectifs qui ne peuvent être atteints sans des mécanismes fiables pour protéger les données contre la perte et la corruption.

Les **propriétés ACID** (Atomicité, Cohérence, Isolation, Durabilité) sont le socle de la fiabilité des transactions dans les systèmes de gestion de bases de données relationnelles. La durabilité, en particulier, est directement liée aux concepts de sauvegarde et de récupération :

*   **Atomicité (Atomicity)** : Une transaction est traitée comme une seule unité indivisible de travail. Soit toutes ses opérations sont effectuées, soit aucune ne l'est. Les mécanismes de récupération doivent garantir que, même en cas de défaillance, la base de données revient à un état où toutes les transactions sont soit entièrement validées, soit entièrement annulées.

*   **Cohérence (Consistency)** : Une transaction doit amener la base de données d'un état valide à un autre état valide, en respectant toutes les contraintes d'intégrité (clés primaires, clés étrangères, contraintes de vérification, etc.). Les sauvegardes doivent capturer un état cohérent de la base de données, et la récupération doit restaurer cet état cohérent.

*   **Isolation (Isolation)** : Les transactions concurrentes doivent s'exécuter de manière isolée, comme si elles étaient exécutées séquentiellement. Cela garantit que les résultats d'une transaction ne sont pas affectés par d'autres transactions en cours. Bien que moins directement lié à la sauvegarde, l'isolation assure que les données sauvegardées reflètent un état non corrompu par des interactions transactionnelles désordonnées.

*   **Durabilité (Durability)** : Une fois qu'une transaction est validée, ses modifications sont permanentes et survivent à toute défaillance ultérieure du système. C'est ici que la sauvegarde et la récupération jouent un rôle primordial. La durabilité est assurée par l'écriture des modifications sur un stockage persistant (disque) et par l'utilisation de journaux de transactions qui permettent de reconstruire l'état de la base de données même après une panne matérielle ou logicielle.

La théorie relationnelle insiste également sur l'**intégrité des données**, qui se manifeste par diverses contraintes : intégrité d'entité (chaque ligne est unique et identifiable par une clé primaire), intégrité référentielle (les clés étrangères référencent des clés primaires existantes), et intégrité de domaine (les valeurs des colonnes respectent des types et des plages définis). Une stratégie de sauvegarde et de récupération doit non seulement restaurer les données, mais aussi garantir que toutes ces contraintes d'intégrité sont maintenues après la récupération. Une sauvegarde corrompue ou une procédure de récupération défectueuse pourrait compromettre l'intégrité relationnelle de la base de données, rendant les données inutilisables même si elles sont physiquement présentes.

En résumé, la sauvegarde et la récupération ne sont pas de simples opérations techniques ; elles sont des implémentations pratiques des principes fondamentaux de la théorie relationnelle et des propriétés ACID, visant à préserver la validité, la fiabilité et la persistance des données qui sont au cœur de tout système de base de données relationnelle.

## Internal Database Mechanisms

Les mécanismes internes des systèmes de gestion de bases de données (SGBD) jouent un rôle crucial dans la manière dont la sauvegarde, la récupération et la planification de reprise après sinistre sont implémentées et fonctionnent. Comprendre ces mécanismes permet d'apprécier les défis et les solutions spécifiques à chaque moteur de base de données.

### Stockage et Fichiers de Données

Le **stockage** est le fondement physique des bases de données. Les données sont organisées en fichiers sur le disque, souvent sous forme de pages ou de blocs. La manière dont ces fichiers sont gérés a un impact direct sur les sauvegardes :

*   **SQL Server** : Utilise des fichiers de données (.mdf, .ndf) et des fichiers journaux (.ldf). Les sauvegardes complètes copient les fichiers de données, tandis que les sauvegardes de journaux copient les transactions du fichier .ldf. La cohérence est assurée par le journal des transactions.
*   **PostgreSQL** : Stocke les données dans des fichiers organisés par tablespaces et utilise un journal de transactions appelé WAL (Write-Ahead Log). `pg_basebackup` est utilisé pour les sauvegardes physiques, et les WAL sont archivés pour la récupération ponctuelle.
*   **MySQL** : Avec le moteur InnoDB (le plus courant), les données sont stockées dans des tablespaces (souvent `ibdata1` et des fichiers `.ibd` par table). Le journal de transactions est géré par les redo logs et les undo logs. `mysqldump` effectue des sauvegardes logiques, tandis que `Percona XtraBackup` permet des sauvegardes physiques à chaud.
*   **Oracle** : Utilise des fichiers de données, des fichiers de contrôle et des fichiers de journalisation (redo logs). RMAN (Recovery Manager) est l'outil principal pour les sauvegardes et la récupération, capable de gérer des sauvegardes complètes, incrémentielles et des archives de redo logs.
*   **SQLite** : Stocke l'intégralité de la base de données dans un seul fichier disque. La sauvegarde la plus simple consiste à copier ce fichier. Cependant, pour garantir la cohérence pendant la copie, il faut s'assurer que la base de données n'est pas en cours d'écriture ou utiliser l'API de sauvegarde intégrée qui gère les verrous.

### Journaux de Transactions (Transaction Logs / WAL)

Les journaux de transactions sont le cœur de la durabilité et de la récupération. Ils enregistrent toutes les modifications apportées à la base de données avant qu'elles ne soient écrites de manière permanente sur les fichiers de données. En cas de panne, le SGBD utilise le journal pour rejouer les transactions validées (roll-forward) et annuler les transactions non validées (roll-back).

*   **SQL Server** : Le journal des transactions (`.ldf`) est essentiel pour les modèles de récupération complet et en bloc. Les sauvegardes du journal permettent la récupération ponctuelle.
*   **PostgreSQL** : Le WAL (Write-Ahead Log) est archivé pour permettre la récupération ponctuelle (PITR) et la réplication en streaming. `pg_wal` contient les fichiers WAL actifs.
*   **MySQL (InnoDB)** : Les redo logs garantissent la durabilité des transactions. Les binlogs (binary logs) sont utilisés pour la réplication et la récupération ponctuelle, enregistrant les modifications logiques.
*   **Oracle** : Les redo logs et les archive logs sont cruciaux. Les redo logs enregistrent les modifications en temps réel, et les archive logs sont des copies des redo logs qui permettent la récupération complète et ponctuelle.
*   **SQLite** : Utilise un journal de restauration (rollback journal) ou un journal WAL pour l'atomicité des transactions. Pour la sauvegarde, il est recommandé d'utiliser l'API de sauvegarde qui gère la lecture cohérente du fichier de base de données.

### Indexation

Les index améliorent les performances des requêtes, mais ils doivent également être sauvegardés et récupérés de manière cohérente avec les données. Généralement, les index sont inclus dans les sauvegardes de données. En cas de récupération, ils sont restaurés avec les tables associées. Certains SGBD peuvent reconstruire les index après une restauration pour optimiser l'espace ou la performance, mais cela peut prolonger le temps de récupération.

### Verrouillage (Locking)

Les mécanismes de verrouillage garantissent l'isolation des transactions concurrentes. Pendant une sauvegarde, le SGBD doit s'assurer que les données copiées sont cohérentes. Les sauvegardes à chaud (online backups) permettent aux opérations de continuer pendant la sauvegarde, en utilisant des mécanismes de cohérence transactionnelle (par exemple, en lisant des versions de données cohérentes ou en utilisant des verrous de courte durée). Les sauvegardes à froid (offline backups) nécessitent l'arrêt de la base de données, garantissant une cohérence totale mais entraînant des temps d'arrêt.

### Parseur et Optimiseur

Bien que le parseur (qui analyse les requêtes SQL) et l'optimiseur (qui détermine le plan d'exécution le plus efficace) ne soient pas directement impliqués dans la sauvegarde et la récupération des données, ils sont des composants essentiels du SGBD qui doivent être fonctionnels après une récupération. La récupération d'une base de données implique la restauration de son schéma, de ses statistiques et de ses métadonnées, qui sont toutes utilisées par le parseur et l'optimiseur pour fonctionner correctement.

### Mémoire (Memory Management)

La gestion de la mémoire (buffers, caches) est vitale pour les performances. Lors d'une récupération, le SGBD doit recharger les données et les index en mémoire. Les mécanismes de 
récupération doivent s'assurer que les données en mémoire sont synchronisées avec l'état persistant sur disque, en particulier après un crash. Les points de contrôle (checkpoints) sont des mécanismes qui forcent l'écriture des pages modifiées de la mémoire vers le disque, réduisant ainsi le temps nécessaire à la récupération après une panne.

## Query Behavior

Le comportement des requêtes SQL est intrinsèquement lié à la disponibilité et à la cohérence des données, qui sont les objectifs ultimes de la sauvegarde et de la récupération. Bien que les requêtes elles-mêmes ne soient pas directement des mécanismes de sauvegarde ou de récupération, leur exécution et leur cycle de vie sont profondément affectés par l'état de la base de données et les stratégies de protection mises en place.

Lorsqu'une base de données est en cours de sauvegarde, en particulier lors de sauvegardes à chaud (online backups), les requêtes continuent de s'exécuter. Le SGBD doit garantir que la sauvegarde capture un état cohérent des données sans interrompre les opérations en cours. Cela est souvent réalisé en utilisant des mécanismes de contrôle de concurrence multi-versions (MVCC - Multi-Version Concurrency Control) ou des verrous de lecture qui permettent aux lecteurs de voir une version cohérente des données pendant que les écrivains continuent de modifier la base de données.

*   **SQL Server** : Les sauvegardes peuvent être effectuées en ligne. Les requêtes de lecture ne sont pas bloquées. Les requêtes d'écriture peuvent être ralenties si elles entrent en conflit avec les opérations de lecture de la sauvegarde.
*   **PostgreSQL** : Grâce à MVCC, les sauvegardes `pg_basebackup` ou les copies de fichiers du répertoire de données peuvent être effectuées en ligne sans bloquer les requêtes. Les transactions en cours ne sont pas affectées, car la sauvegarde lit une version cohérente des données.
*   **MySQL (InnoDB)** : Les sauvegardes physiques avec des outils comme Percona XtraBackup peuvent être effectuées à chaud. InnoDB utilise MVCC, permettant aux requêtes de lecture et d'écriture de continuer pendant la sauvegarde. `mysqldump` peut verrouiller les tables pour garantir la cohérence, ce qui peut bloquer les requêtes d'écriture.
*   **Oracle** : RMAN permet des sauvegardes à chaud sans affecter les requêtes. Les mécanismes d'annulation (undo segments) et de journalisation (redo logs) garantissent la cohérence des données pendant la sauvegarde.
*   **SQLite** : Par défaut, la copie du fichier de base de données peut entraîner une incohérence si des écritures sont en cours. L'API de sauvegarde intégrée de SQLite permet de créer une copie cohérente de la base de données pendant que les requêtes continuent de s'exécuter, en utilisant des verrous de lecture partagés.

Après une récupération, le comportement des requêtes est également crucial. La base de données doit être restaurée à un état où les requêtes peuvent s'exécuter correctement et fournir des résultats précis. Cela implique que le schéma, les index, les statistiques et les données elles-mêmes soient dans un état valide et cohérent. Si la récupération n'est pas complète ou si des données sont corrompues, les requêtes peuvent échouer, retourner des résultats incorrects ou souffrir de performances dégradées.

Le cycle de vie d'une requête, de son analyse à son exécution, dépend de la disponibilité des métadonnées de la base de données. Une récupération réussie doit garantir que le catalogue système (qui contient les définitions de tables, d'index, de vues, etc.) est intact et cohérent. Sans cela, même les requêtes les plus simples ne pourraient pas être traitées.

En outre, la performance des requêtes après une récupération peut être un facteur critique. Si les caches de la base de données sont vidés ou si les statistiques sont obsolètes, les requêtes peuvent être plus lentes jusqu'à ce que le SGBD se réchauffe et que les statistiques soient mises à jour. Une bonne stratégie de récupération doit inclure des étapes pour optimiser les performances post-récupération, telles que la reconstruction des statistiques ou le préchargement des caches si nécessaire.

## Common Workflows

Les workflows courants de sauvegarde, de récupération et de planification de reprise après sinistre varient en fonction des exigences spécifiques de l'entreprise (RTO/RPO), des ressources disponibles et du SGBD utilisé. Cependant, certains schémas généraux et pratiques sont universellement reconnus.

### Workflow de Sauvegarde Régulière

Un workflow de sauvegarde typique implique une combinaison de différents types de sauvegardes pour optimiser l'équilibre entre la fréquence, la taille des sauvegardes et le temps de récupération.

1.  **Sauvegarde Complète Hebdomadaire/Mensuelle** : Une sauvegarde complète de la base de données est effectuée à intervalles réguliers (par exemple, une fois par semaine ou par mois), souvent pendant les périodes de faible activité. C'est le point de départ de toute stratégie de récupération.

2.  **Sauvegarde Différentielle Quotidienne** : Entre les sauvegardes complètes, des sauvegardes différentielles sont effectuées quotidiennement. Elles capturent toutes les modifications depuis la dernière sauvegarde complète, réduisant ainsi le temps de sauvegarde par rapport à une sauvegarde complète quotidienne.

3.  **Sauvegarde du Journal des Transactions Fréquente** : Pour les bases de données critiques nécessitant un RPO faible (modèle de récupération complet), des sauvegardes du journal des transactions sont effectuées très fréquemment (toutes les 15 minutes, toutes les heures, etc.). Cela permet une récupération ponctuelle avec une perte de données minimale.

**Comparaison des SGBD pour les Workflows de Sauvegarde :**

| SGBD        | Sauvegarde Complète                                     | Sauvegarde Différentielle                                | Sauvegarde du Journal des Transactions (ou équivalent) |
| :---------- | :------------------------------------------------------ | :------------------------------------------------------- | :----------------------------------------------------- |
| **SQL Server** | `BACKUP DATABASE ... TO DISK`                           | `BACKUP DATABASE ... TO DISK WITH DIFFERENTIAL`          | `BACKUP LOG ... TO DISK`                               |
| **PostgreSQL** | `pg_basebackup` (physique) ou `pg_dump` (logique)       | Non directement supporté; gestion via WAL et PITR        | Archivage des WAL (`archive_mode = on`)                |
| **MySQL**   | `mysqldump` (logique) ou Percona XtraBackup (physique) | Non directement supporté; gestion via binlogs et PITR    | Binlogs (`log_bin = on`)                               |
| **Oracle**  | RMAN `BACKUP DATABASE FULL`                             | RMAN `BACKUP DATABASE INCREMENTAL LEVEL 1`               | RMAN `BACKUP ARCHIVELOG ALL`                           |
| **SQLite**  | Copie du fichier `.db` ou API de sauvegarde intégrée    | Non applicable (base de données fichier unique)          | Non applicable (journalisation interne)                |

### Workflow de Récupération après Incident

Le workflow de récupération dépend de la nature de l'incident et du type de sauvegarde disponible.

1.  **Restauration Complète** : En cas de perte totale de la base de données, la dernière sauvegarde complète est restaurée.

2.  **Application des Différentielles** : Si des sauvegardes différentielles sont utilisées, la dernière sauvegarde différentielle est appliquée après la restauration complète.

3.  **Application des Journaux de Transactions** : Pour une récupération ponctuelle, les sauvegardes du journal des transactions sont appliquées séquentiellement jusqu'au point désiré avant l'incident.

**Exemple de Récupération (SQL Server) :**

```sql
RESTORE DATABASE MaBaseDeDonnees
FROM DISK = 'C:\Backups\MaBaseDeDonnees_Full.bak'
WITH NORECOVERY; -- Restaure la sauvegarde complète, mais ne la met pas en ligne

RESTORE DATABASE MaBaseDeDonnees
FROM DISK = 'C:\Backups\MaBaseDeDonnees_Diff.bak'
WITH NORECOVERY; -- Applique la sauvegarde différentielle

RESTORE LOG MaBaseDeDonnees
FROM DISK = 'C:\Backups\MaBaseDeDonnees_Log_1.trn'
WITH NORECOVERY; -- Applique le premier journal

-- ... Appliquer tous les journaux jusqu'au point de récupération désiré

RESTORE LOG MaBaseDeDonnees
FROM DISK = 'C:\Backups\MaBaseDeDonnees_Log_N.trn'
WITH RECOVERY; -- Applique le dernier journal et met la base de données en ligne
```

### Workflow de Planification de Reprise après Sinistre (DRP)

Un DRP va au-delà de la simple récupération de données et inclut des stratégies pour restaurer l'ensemble de l'environnement de production.

1.  **Définition des RTO/RPO** : Établir clairement les objectifs de temps et de point de récupération pour chaque système critique.

2.  **Mise en place de la Réplication** : Utiliser des technologies de réplication (streaming replication, Always On Availability Groups, Data Guard, etc.) pour maintenir une copie à jour de la base de données sur un site de reprise.

3.  **Tests Réguliers du DRP** : Effectuer des exercices de reprise après sinistre à intervalles réguliers pour valider les procédures, identifier les lacunes et former le personnel. Ces tests incluent souvent des basculements (failovers) vers le site de reprise et des retours (failbacks) vers le site principal.

4.  **Documentation et Communication** : Maintenir une documentation à jour du DRP et s'assurer que toutes les parties prenantes sont informées des procédures et de leurs rôles.

**Exemple de Stratégie DRP (PostgreSQL) :**

*   **Site Principal** : Serveur PostgreSQL avec `archive_mode = on` et `wal_level = replica`.
*   **Site de Reprise** : Serveur PostgreSQL configuré comme un *standby server* recevant les WAL via *streaming replication*.
*   **RPO** : Quelques secondes (dépend de la latence de la réplication).
*   **RTO** : Quelques minutes (temps nécessaire pour promouvoir le standby en primaire et rediriger les applications).

Ces workflows sont des cadres généraux qui doivent être adaptés aux besoins spécifiques de chaque organisation et aux capacités de chaque SGBD. La clé est la planification, la mise en œuvre rigoureuse et les tests continus.

## Best Practices

L'établissement de meilleures pratiques solides en matière de sauvegarde, de récupération et de planification de reprise après sinistre est crucial pour garantir la résilience et la continuité des opérations d'une base de données. Ces pratiques s'appliquent généralement à tous les SGBD, bien que les implémentations spécifiques puissent varier.

### 1. Définir et Documenter les RTO et RPO

Avant toute chose, il est impératif de définir clairement les **Objectifs de Temps de Récupération (RTO)** et les **Objectifs de Point de Récupération (RPO)** pour chaque base de données et application. Ces métriques doivent être établies en collaboration avec les parties prenantes métier, car elles déterminent le niveau d'investissement et la complexité des solutions de sauvegarde et de récupération. Une fois définis, ces objectifs doivent être documentés et communiqués à toutes les équipes concernées.

### 2. Mettre en Œuvre une Stratégie de Sauvegarde Complète

Une stratégie de sauvegarde ne doit pas se limiter à un seul type de sauvegarde. Une combinaison de sauvegardes complètes, différentielles et de journaux de transactions (pour les SGBD qui les supportent) est généralement la plus efficace. La fréquence de chaque type de sauvegarde doit être alignée sur le RPO défini.

*   **SQL Server** : Utiliser des sauvegardes complètes régulières, des sauvegardes différentielles entre les complètes, et des sauvegardes de journaux de transactions fréquentes pour les bases de données en mode de récupération `FULL` ou `BULK_LOGGED`.
*   **PostgreSQL** : Combiner `pg_basebackup` pour les sauvegardes de base (physiques) avec l'archivage continu des WAL (Write-Ahead Logs) pour permettre la récupération ponctuelle (PITR).
*   **MySQL** : Pour InnoDB, utiliser des outils comme Percona XtraBackup pour des sauvegardes physiques à chaud, complétées par l'activation et la gestion des binlogs pour la récupération ponctuelle. `mysqldump` est utile pour les sauvegardes logiques de schémas ou de petites bases de données.
*   **Oracle** : S'appuyer sur RMAN pour gérer tous les types de sauvegardes (complètes, incrémentielles) et l'archivage des redo logs pour une récupération robuste.
*   **SQLite** : La meilleure pratique est d'utiliser l'API de sauvegarde intégrée (`sqlite3_backup_init`, `sqlite3_backup_step`, `sqlite3_backup_finish`) pour créer une copie cohérente du fichier de base de données, même lorsque la base de données est active. Une simple copie de fichier est risquée si des écritures sont en cours.

### 3. Stocker les Sauvegardes Hors Site et en Sécurité

Les sauvegardes doivent être stockées sur un support distinct de la base de données d'origine et, idéalement, dans un emplacement géographique différent (hors site). Cela protège contre les sinistres locaux (incendie, inondation, panne de courant majeure) qui pourraient affecter à la fois la base de données et ses sauvegardes locales. L'accès aux sauvegardes doit être strictement contrôlé et chiffré pour prévenir les accès non autorisés et les manipulations.

### 4. Tester Régulièrement les Procédures de Récupération

Une sauvegarde n'a de valeur que si elle peut être restaurée avec succès. Il est impératif de tester régulièrement les procédures de récupération sur un environnement de test distinct. Ces tests doivent inclure la restauration de différents types de sauvegardes et la validation de l'intégrité des données récupérées. Les tests permettent d'identifier les problèmes potentiels (sauvegardes corrompues, procédures obsolètes, temps de récupération trop longs) avant qu'un sinistre réel ne se produise.

### 5. Surveiller les Sauvegardes et les Journaux

Mettre en place une surveillance proactive des processus de sauvegarde pour s'assurer qu'ils s'exécutent comme prévu et qu'ils se terminent sans erreur. Surveiller également l'espace disque disponible pour les sauvegardes et l'archivage des journaux de transactions. Des alertes doivent être configurées pour signaler tout échec de sauvegarde ou problème d'espace.

### 6. Gérer la Rétention des Sauvegardes

Définir une politique de rétention claire pour les sauvegardes, en tenant compte des exigences légales, réglementaires et métier. Les sauvegardes doivent être conservées pendant une durée appropriée, puis supprimées en toute sécurité pour libérer de l'espace de stockage et respecter les politiques de confidentialité.

### 7. Utiliser la Réplication pour la Haute Disponibilité et la Reprise après Sinistre

Pour les systèmes critiques nécessitant un RTO et un RPO très faibles, la réplication est une composante essentielle de la stratégie de reprise après sinistre. Elle permet de maintenir une ou plusieurs copies de la base de données à jour, prêtes à prendre le relais en cas de défaillance de la base de données primaire.

*   **SQL Server** : Utiliser les Groupes de Disponibilité Always On (Always On Availability Groups) ou la mise en miroir de bases de données (Database Mirroring) pour la haute disponibilité et la reprise après sinistre.
*   **PostgreSQL** : Mettre en œuvre la réplication en streaming (Streaming Replication) avec des serveurs standby chauds ou tièdes.
*   **MySQL** : Utiliser la réplication basée sur les binlogs (Statement-Based Replication ou Row-Based Replication) ou des solutions comme Group Replication pour la haute disponibilité.
*   **Oracle** : Data Guard est la solution d'Oracle pour la haute disponibilité et la reprise après sinistre, offrant des bases de données standby physiques ou logiques.

### 8. Documenter le Plan de Reprise après Sinistre (DRP)

Le DRP doit être un document vivant, régulièrement mis à jour et testé. Il doit inclure des informations détaillées sur les procédures de récupération, les rôles et responsabilités, les contacts d'urgence, les emplacements des sauvegardes, et les étapes pour restaurer l'ensemble de l'environnement applicatif, pas seulement la base de données.

En adhérant à ces meilleures pratiques, les organisations peuvent construire une défense robuste contre la perte de données et les temps d'arrêt, assurant ainsi la continuité de leurs opérations critiques.

## Common Mistakes

Malgré l'importance cruciale de la sauvegarde, de la récupération et de la planification de reprise après sinistre, de nombreuses organisations commettent des erreurs courantes qui peuvent compromettre gravement leur capacité à récupérer après un incident. Identifier et éviter ces pièges est aussi important que de mettre en œuvre les bonnes pratiques.

### 1. Ne pas Tester les Sauvegardes

C'est l'erreur la plus critique et la plus répandue. Une sauvegarde non testée est une sauvegarde dont on ne peut pas garantir la validité. De nombreuses entreprises découvrent, au moment d'un sinistre réel, que leurs sauvegardes sont corrompues, incomplètes ou que les procédures de restauration ne fonctionnent pas comme prévu. Le test régulier des sauvegardes sur un environnement de restauration dédié est indispensable.

### 2. Stocker les Sauvegardes au Même Endroit que la Base de Données

Stocker les sauvegardes sur le même serveur ou le même système de stockage que la base de données primaire annule l'objectif de la sauvegarde en cas de défaillance matérielle, de sinistre physique (incendie, inondation) ou de cyberattaque (ransomware) affectant cet emplacement. Les sauvegardes doivent être stockées sur des supports distincts et, idéalement, dans un emplacement géographique différent (hors site).

### 3. Négliger la Surveillance des Sauvegardes

Les processus de sauvegarde peuvent échouer pour diverses raisons : espace disque insuffisant, problèmes de réseau, corruption des médias, erreurs de configuration, etc. Ne pas surveiller activement les journaux de sauvegarde et ne pas configurer d'alertes en cas d'échec peut entraîner une période prolongée sans sauvegardes valides, augmentant considérablement le RPO et le risque de perte de données.

### 4. Ne pas Documenter les Procédures de Récupération

En cas de sinistre, le stress et la pression du temps peuvent rendre difficile l'exécution de procédures complexes de récupération sans une documentation claire et à jour. L'absence de documentation détaillée, ou une documentation obsolète, peut prolonger considérablement le RTO et même rendre la récupération impossible, surtout si le personnel clé n'est pas disponible.

### 5. Ignorer les RTO et RPO

Ne pas définir ou ignorer les Objectifs de Temps de Récupération (RTO) et les Objectifs de Point de Récupération (RPO) conduit à des stratégies de sauvegarde et de récupération inadaptées. Une entreprise qui a besoin d'un RPO de quelques minutes mais qui ne fait des sauvegardes complètes qu'une fois par jour s'expose à une perte de données inacceptable. De même, un RTO de quelques heures avec une stratégie de restauration qui prend des jours est irréaliste.

### 6. Manque de Planification de Reprise après Sinistre (DRP)

Se concentrer uniquement sur la récupération de la base de données sans considérer l'ensemble de l'environnement applicatif (serveurs d'applications, équilibreurs de charge, DNS, etc.) est une erreur courante. Un DRP complet doit englober tous les composants nécessaires à la restauration des services métier, pas seulement la base de données.

### 7. Utiliser des Outils Inappropriés ou Non Optimisés

Chaque SGBD offre des outils et des méthodes optimisés pour la sauvegarde et la récupération. Utiliser des méthodes génériques (comme la simple copie de fichiers pour des bases de données actives autres que SQLite avec son API dédiée) ou des outils non optimisés peut entraîner des sauvegardes incohérentes, des performances médiocres ou des temps de récupération excessivement longs.

*   **SQL Server** : Utiliser des sauvegardes de fichiers ou des snapshots de volume sans tenir compte du journal des transactions peut entraîner des incohérences si la base de données est active.
*   **PostgreSQL** : Se fier uniquement à `pg_dump` pour de très grandes bases de données peut entraîner des temps de restauration inacceptables. L'archivage des WAL est essentiel pour le PITR.
*   **MySQL** : `mysqldump` peut être lent pour de grandes bases de données et peut verrouiller les tables. Percona XtraBackup est souvent préféré pour les sauvegardes physiques à chaud.
*   **SQLite** : Copier simplement le fichier `.db` sans utiliser l'API de sauvegarde intégrée ou s'assurer que la base de données est inactive peut entraîner une copie corrompue.

### 8. Négliger la Sécurité des Sauvegardes

Les sauvegardes contiennent des données sensibles et doivent être protégées avec le même niveau de sécurité, voire plus, que la base de données primaire. Ne pas chiffrer les sauvegardes, ne pas contrôler l'accès ou ne pas les protéger contre les ransomwares peut transformer une sauvegarde en une vulnérabilité majeure.

### 9. Ne pas Gérer la Rétention des Sauvegardes

Conserver les sauvegardes indéfiniment peut entraîner des coûts de stockage excessifs et des problèmes de conformité. À l'inverse, une rétention trop courte peut empêcher la récupération de données nécessaires pour des audits ou des exigences légales. Une politique de rétention claire et appliquée est essentielle.

En évitant ces erreurs courantes et en adoptant une approche proactive et rigoureuse, les organisations peuvent renforcer considérablement leur posture de protection des données et leur capacité à faire face aux incidents.

## Advanced Techniques

Au-delà des stratégies de sauvegarde et de récupération de base, il existe des techniques avancées qui permettent d'optimiser la protection des données, de réduire les RTO/RPO et d'améliorer la résilience globale des systèmes de bases de données. Ces techniques exploitent souvent des fonctionnalités spécifiques aux SGBD ou des architectures distribuées.

### 1. Réplication en Streaming et Haute Disponibilité

La **réplication en streaming** est une technique avancée qui maintient une ou plusieurs copies (standby) d'une base de données primaire à jour en temps quasi réel. Elle est fondamentale pour la haute disponibilité (HA) et la reprise après sinistre (DR).

*   **PostgreSQL** : La réplication en streaming permet de configurer des serveurs standby chauds (hot standby) ou tièdes (warm standby). Les transactions sont envoyées du primaire aux standbys via le WAL (Write-Ahead Log). En cas de défaillance du primaire, un standby peut être promu en nouveau primaire, réduisant considérablement le RTO. Des outils comme `pg_auto_failover` ou `Patroni` automatisent le basculement.
    ```sql
    -- Exemple de configuration pour un serveur primaire PostgreSQL (postgresql.conf)
    wal_level = replica
    archive_mode = on
    archive_command = 'cp %p /path/to/wal_archive/%f' -- Archiver les WAL
    max_wal_senders = 10
    synchronous_standby_names = 'ANY 1 (my_standby_server)' -- Réplication synchrone (optionnel)
    ```

*   **SQL Server** : Les **Groupes de Disponibilité Always On (Always On Availability Groups - AG)** offrent une solution de haute disponibilité et de reprise après sinistre. Ils permettent de répliquer un ensemble de bases de données (groupe de disponibilité) vers un ou plusieurs réplicas secondaires. Les AG supportent la réplication synchrone et asynchrone, le basculement automatique et la possibilité d'utiliser les réplicas secondaires pour des lectures en décharge.
    ```sql
    -- Exemple de création d'un groupe de disponibilité (simplifié)
    CREATE AVAILABILITY GROUP MyAG
    WITH (DB_FAILOVER_MODE = AUTOMATIC, CLUSTER_TYPE = WSFC)
    FOR DATABASE MyDB1, MyDB2
    REPLICA ON
        'PRIMARY_SERVER' WITH (ENDPOINT_URL = 'TCP://primary:5022', FAILOVER_MODE = AUTOMATIC, AVAILABILITY_MODE = SYNCHRONOUS_COMMIT, SEEDING_MODE = AUTOMATIC),
        'SECONDARY_SERVER' WITH (ENDPOINT_URL = 'TCP://secondary:5022', FAILOVER_MODE = AUTOMATIC, AVAILABILITY_MODE = SYNCHRONOUS_COMMIT, SEEDING_MODE = AUTOMATIC);
    ```

*   **MySQL** : La **réplication basée sur les binlogs** est la technique standard. Des solutions comme **MySQL Group Replication** ou **Galera Cluster** offrent une réplication multi-maître synchrone pour une haute disponibilité accrue.

*   **Oracle** : **Data Guard** est la solution d'Oracle pour la haute disponibilité et la reprise après sinistre, permettant de créer des bases de données standby physiques ou logiques qui sont maintenues à jour via la réplication des redo logs.

### 2. Sauvegardes Basées sur les Snapshots du Système de Fichiers/Volume

Pour les très grandes bases de données, les sauvegardes traditionnelles peuvent être longues. Les **snapshots au niveau du système de fichiers ou du volume** (par exemple, LVM, ZFS, ou snapshots de stockage SAN/NAS) peuvent créer des copies quasi instantanées des fichiers de données. Cependant, il est crucial de s'assurer que la base de données est dans un état cohérent avant de prendre le snapshot (par exemple, en mettant la base de données en mode 
sauvegarde ou en gelant les E/S) et de s'assurer que le journal des transactions est correctement géré pour la récupération.

### 3. Sauvegardes Incrémentielles Blocs par Blocs (Block-Level Incremental Backups)

Certains SGBD ou outils de sauvegarde tiers supportent les sauvegardes incrémentielles au niveau des blocs. Au lieu de sauvegarder des fichiers entiers ou des modifications logiques, ils ne copient que les blocs de données qui ont été modifiés depuis la dernière sauvegarde. Cela réduit considérablement la taille des sauvegardes et le temps nécessaire pour les créer, ce qui est particulièrement utile pour les très grandes bases de données.

### 4. Sauvegardes et Récupération dans le Cloud

L'utilisation de services de stockage cloud (comme AWS S3, Azure Blob Storage, Google Cloud Storage) pour stocker les sauvegardes offre une solution économique, scalable et géographiquement distribuée pour la reprise après sinistre. De plus, les fournisseurs de cloud proposent souvent des services de base de données managés (RDS, Azure SQL Database, Google Cloud SQL) qui intègrent des fonctionnalités de sauvegarde et de récupération automatiques, simplifiant grandement la gestion.

*   **SQL Server** : Supporte la sauvegarde directe vers Azure Blob Storage. Les services Azure SQL Database et SQL Managed Instance incluent des sauvegardes automatiques et la récupération ponctuelle.
*   **PostgreSQL** : Les WAL peuvent être archivés vers le stockage cloud. Des outils comme `WAL-G` facilitent l'archivage et la restauration des WAL vers/depuis le cloud.
*   **MySQL** : Des outils comme `Percona XtraBackup` peuvent sauvegarder directement vers le cloud. Les services comme AWS RDS for MySQL ou Azure Database for MySQL gèrent les sauvegardes automatiquement.

### 5. Test de Reprise après Sinistre Automatisé

Au lieu de tests manuels occasionnels, des solutions d'orchestration de reprise après sinistre peuvent automatiser le processus de test. Cela inclut le déploiement d'environnements de test, la restauration de sauvegardes, la validation de la cohérence des données et la mesure des RTO/RPO. L'automatisation garantit que les tests sont effectués régulièrement et de manière cohérente, augmentant la confiance dans le plan de reprise.

### 6. Récupération Granulaire

La récupération granulaire permet de restaurer des objets spécifiques (tables, schémas, lignes) plutôt que l'intégralité de la base de données. Ceci est particulièrement utile pour récupérer après des erreurs logiques (suppression accidentelle de données) sans affecter les autres parties de la base de données. Certains SGBD offrent des outils natifs pour cela, tandis que d'autres nécessitent des outils tiers ou des techniques manuelles (par exemple, restaurer la base de données sur un serveur temporaire et exporter les données nécessaires).

Ces techniques avancées, lorsqu'elles sont correctement implémentées, peuvent transformer une stratégie de protection des données d'une simple mesure de précaution en un avantage concurrentiel, garantissant une résilience maximale et une interruption minimale des services.

## Real-World Examples

Les concepts de sauvegarde, de récupération et de planification de reprise après sinistre prennent tout leur sens lorsqu'ils sont illustrés par des scénarios concrets rencontrés dans des environnements de production. Ces exemples mettent en lumière l'application des meilleures pratiques et des techniques avancées.

### 1. Récupération après une Corruption de Base de Données (SQL Server)

**Scénario :** Une base de données SQL Server de production subit une corruption due à une défaillance matérielle du sous-système de stockage. Les utilisateurs signalent des erreurs lors de l'accès à certaines tables.

**Solution :**

1.  **Identifier la corruption :** Utilisation de `DBCC CHECKDB` pour diagnostiquer l'étendue de la corruption.
    ```sql
    DBCC CHECKDB (N'MaBaseDeDonnees') WITH NO_INFOMSGS;
    ```
2.  **Arrêter les applications :** Mettre la base de données hors ligne ou arrêter les applications pour éviter d'aggraver la corruption ou de perdre davantage de données.
3.  **Restauration ponctuelle :** Si la base de données est en mode de récupération `FULL`, restaurer la dernière sauvegarde complète, puis la dernière sauvegarde différentielle, et enfin toutes les sauvegardes du journal des transactions jusqu'à un point juste avant la corruption.
    ```sql
    RESTORE DATABASE MaBaseDeDonnees
    FROM DISK = 'C:\Backups\MaBaseDeDonnees_Full.bak'
    WITH NORECOVERY;

    RESTORE DATABASE MaBaseDeDonnees
    FROM DISK = 'C:\Backups\MaBaseDeDonnees_Diff.bak'
    WITH NORECOVERY;

    RESTORE LOG MaBaseDeDonnees
    FROM DISK = 'C:\Backups\MaBaseDeDonnees_Log_*.trn'
    WITH RECOVERY, STOPAT = '2026-05-29 10:30:00.000'; -- Restaurer jusqu'à un point précis
    ```
4.  **Validation :** Exécuter à nouveau `DBCC CHECKDB` pour s'assurer que la base de données restaurée est cohérente.

### 2. Basculement Automatique en Cas de Panne (PostgreSQL avec Streaming Replication)

**Scénario :** Le serveur principal d'une application web critique utilisant PostgreSQL tombe en panne (par exemple, défaillance du système d'exploitation ou du matériel).

**Solution :**

1.  **Détection de la panne :** Un système de surveillance détecte que le serveur principal PostgreSQL est injoignable.
2.  **Promotion du Standby :** Un outil de gestion de haute disponibilité (comme `Patroni` ou `pg_auto_failover`) ou une intervention manuelle promeut l'un des serveurs standby (maintenu à jour via la réplication en streaming) en nouveau serveur principal.
    ```bash
    # Sur le serveur standby à promouvoir
    pg_ctlcluster 16 main promote
    ```
3.  **Redirection des applications :** Les applications sont redirigées vers la nouvelle instance principale (via un équilibreur de charge, un changement de DNS ou une modification de la chaîne de connexion).
4.  **Vérification :** S'assurer que les applications fonctionnent correctement avec la nouvelle base de données principale.
5.  **Reconstruction de l'ancien primaire :** Une fois l'ancien primaire réparé, il est reconfiguré comme un nouveau standby et rejoint le cluster.

### 3. Récupération d'une Suppression Accidentelle de Données (MySQL InnoDB)

**Scénario :** Un développeur exécute accidentellement une commande `DELETE FROM ma_table;` sur la base de données de production sans clause `WHERE`.

**Solution :**

1.  **Arrêter les écritures :** Immédiatement empêcher toute nouvelle écriture sur la base de données pour éviter que les binlogs ne soient purgés ou que de nouvelles transactions ne compliquent la récupération.
2.  **Identifier le point de restauration :** Déterminer l'heure exacte de la suppression accidentelle et l'heure de la dernière sauvegarde complète/incrémentielle.
3.  **Restauration de la sauvegarde :** Restaurer la dernière sauvegarde complète (ou incrémentielle) sur une instance temporaire.
    ```bash
    # Exemple avec mysqldump
    mysql -u root -p < ma_base_de_donnees_full.sql
    ```
4.  **Application des binlogs :** Utiliser les binlogs pour rejouer les transactions jusqu'à un point juste avant la commande `DELETE`.
    ```bash
    mysqlbinlog --start-datetime=

    mysqlbinlog --start-datetime="2026-05-29 09:00:00" --stop-datetime="2026-05-29 09:05:00" /var/lib/mysql/mysql-bin.000001 | mysql -u root -p
    ```
    (où `09:05:00` est juste avant la suppression accidentelle).
5.  **Extraction des données :** Exporter les données de la table affectée depuis l'instance temporaire.
6.  **Importation des données :** Importer les données récupérées dans la base de données de production.

### 4. Reprise après Sinistre Géographique (Oracle Data Guard)

**Scénario :** Un centre de données entier hébergeant une base de données Oracle critique est rendu indisponible suite à une catastrophe naturelle.

**Solution :**

1.  **Détection de la panne :** Le système de surveillance détecte la perte de connectivité avec le centre de données primaire.
2.  **Activation de la base de données Standby :** La base de données standby physique, située dans un centre de données secondaire géographiquement distant et maintenue à jour via Oracle Data Guard, est activée pour devenir la nouvelle base de données primaire.
    ```sql
    -- Sur la base de données standby
    ALTER DATABASE RECOVER MANAGED STANDBY DATABASE FINISH MEDIA RECOVERY;
    ALTER DATABASE ACTIVATE STANDBY DATABASE;
    ```
3.  **Redirection des applications :** Les applications sont redirigées vers la nouvelle base de données primaire via des changements DNS ou des configurations d'équilibrage de charge.
4.  **Validation :** Vérifier la fonctionnalité complète des applications et la cohérence des données.
5.  **Reconstruction :** Une fois le centre de données primaire restauré, l'ancienne base de données primaire est reconstruite comme une nouvelle base de données standby et rejoint la configuration Data Guard.

### 5. Sauvegarde et Récupération d'une Application Embarquée (SQLite)

**Scénario :** Une application mobile ou de bureau utilise une base de données SQLite locale. L'utilisateur supprime accidentellement des données importantes ou le fichier de base de données est corrompu.

**Solution :**

1.  **Sauvegarde régulière :** L'application implémente une routine de sauvegarde automatique qui copie le fichier SQLite `.db` vers un emplacement sécurisé (par exemple, un service de stockage cloud ou un répertoire de sauvegarde local) à intervalles réguliers, en utilisant l'API de sauvegarde SQLite pour garantir la cohérence.
    ```c
    // Exemple simplifié d'utilisation de l'API de sauvegarde SQLite en C
    sqlite3 *pFrom, *pTo;
    sqlite3_backup *pBackup;
    int rc;

    rc = sqlite3_open("source.db", &pFrom);
    rc = sqlite3_open("backup.db", &pTo);
    pBackup = sqlite3_backup_init(pTo, "main", pFrom, "main");
    if( pBackup ){
      sqlite3_backup_step(pBackup, -1);
      sqlite3_backup_finish(pBackup);
    }
    rc = sqlite3_errcode(pTo);
    sqlite3_close(pFrom);
    sqlite3_close(pTo);
    ```
2.  **Détection de la corruption/perte :** L'application détecte une erreur de base de données ou l'utilisateur signale une perte de données.
3.  **Restauration :** L'application propose à l'utilisateur de restaurer la base de données à partir de la dernière sauvegarde valide. Cela implique de remplacer le fichier `.db` corrompu ou modifié par la copie de sauvegarde.
4.  **Validation :** L'application vérifie l'intégrité de la base de données restaurée et informe l'utilisateur du succès de l'opération.

Ces exemples démontrent la diversité des approches et des outils utilisés pour la sauvegarde, la récupération et la reprise après sinistre, soulignant l'importance d'adapter la stratégie aux besoins spécifiques de chaque environnement et SGBD.

## Performance Considerations

Les opérations de sauvegarde et de récupération ont un impact inévitable sur les performances du système de base de données et de l'infrastructure sous-jacente. Il est crucial de comprendre et de gérer ces impacts pour minimiser les perturbations des opérations normales.

*   **Impact sur les E/S (I/O) :** Les sauvegardes, en particulier les sauvegardes complètes, génèrent une charge importante d'E/S en lecture sur les disques de la base de données et d'E/S en écriture sur les disques de destination. Cela peut ralentir les requêtes de lecture et d'écriture des applications. Il est recommandé de planifier les sauvegardes complètes pendant les périodes de faible activité ou d'utiliser des technologies de snapshot de stockage pour minimiser cet impact.
*   **Impact sur le CPU et la Mémoire :** La compression et le chiffrement des sauvegardes, bien que recommandés pour économiser de l'espace et sécuriser les données, consomment des ressources CPU. Il faut trouver un équilibre entre le taux de compression, le niveau de sécurité et l'impact sur les performances du serveur.
*   **Impact sur le Réseau :** Si les sauvegardes sont envoyées vers un stockage distant (NAS, SAN, Cloud), elles peuvent saturer la bande passante réseau. L'utilisation de réseaux dédiés pour les sauvegardes ou la limitation de la bande passante allouée aux processus de sauvegarde peut être nécessaire.
*   **Temps de Récupération (RTO) :** La performance de la récupération est tout aussi importante. La vitesse de restauration dépend de la vitesse des disques de sauvegarde, de la bande passante réseau et de la capacité du serveur à traiter les données restaurées et à appliquer les journaux de transactions. Des tests réguliers sont essentiels pour mesurer et optimiser les temps de récupération.

## Scalability Considerations

À mesure que le volume de données augmente, les stratégies de sauvegarde et de récupération doivent évoluer pour rester efficaces et respecter les RTO/RPO.

*   **Partitionnement et Sharding :** Pour les très grandes bases de données, le partitionnement (diviser une grande table en parties plus petites) ou le sharding (distribuer les données sur plusieurs serveurs) peut simplifier les sauvegardes. Il est possible de sauvegarder des partitions ou des shards individuellement, réduisant ainsi la taille et le temps de chaque opération de sauvegarde.
*   **Sauvegardes Parallèles :** De nombreux SGBD et outils de sauvegarde supportent l'exécution de sauvegardes en parallèle, utilisant plusieurs threads ou processus pour lire et écrire les données simultanément, ce qui accélère considérablement le processus.
*   **Réplication pour la Scalabilité en Lecture :** Bien que principalement utilisée pour la haute disponibilité, la réplication peut également améliorer la scalabilité en permettant de diriger les requêtes de lecture vers des réplicas secondaires, soulageant ainsi le serveur primaire et potentiellement facilitant les sauvegardes sur ces réplicas.

## Security Considerations

Les sauvegardes contiennent une copie complète des données de l'entreprise, ce qui en fait une cible de choix pour les attaquants. La sécurité des sauvegardes est primordiale.

*   **Chiffrement :** Toutes les sauvegardes, qu'elles soient en transit ou au repos, doivent être chiffrées. Cela garantit que même si les supports de sauvegarde sont volés ou compromis, les données restent inaccessibles sans la clé de déchiffrement.
*   **Contrôle d'Accès :** L'accès aux fichiers de sauvegarde et aux outils de restauration doit être strictement limité aux administrateurs autorisés. Le principe du moindre privilège doit s'appliquer.
*   **Protection contre les Ransomwares :** Les ransomwares ciblent souvent les sauvegardes pour empêcher la récupération. Il est crucial d'utiliser des stockages immuables (WORM - Write Once Read Many) ou des sauvegardes hors ligne (air-gapped) pour protéger les données contre la modification ou la suppression malveillante.
*   **Sécurité du Site de Reprise :** Le site de reprise après sinistre doit bénéficier du même niveau de sécurité physique et logique que le site principal.

## Production Recommendations

Pour garantir une protection optimale des données en environnement de production, voici les recommandations clés :

1.  **Automatiser et Planifier :** Toutes les opérations de sauvegarde doivent être automatisées et planifiées. L'intervention manuelle augmente le risque d'erreur et d'oubli.
2.  **Tester, Tester, Tester :** Effectuer des tests de restauration réguliers et documentés. Un plan de reprise non testé n'est qu'une théorie.
3.  **Surveiller et Alerter :** Mettre en place une surveillance proactive des tâches de sauvegarde et configurer des alertes immédiates en cas d'échec.
4.  **Séparer le Stockage :** Ne jamais stocker les sauvegardes sur le même support physique que la base de données active. Utiliser un stockage distant, hors site ou dans le cloud.
5.  **Gérer la Rétention :** Appliquer une politique de rétention stricte pour éviter l'accumulation inutile de sauvegardes tout en respectant les exigences de conformité.
6.  **Documenter le DRP :** Maintenir un Plan de Reprise après Sinistre (DRP) détaillé, à jour et accessible à l'équipe d'intervention en cas d'urgence.

## Official References

*   [1] Microsoft Learn. "Back up and restore of SQL Server databases". [https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/back-up-and-restore-of-sql-server-databases](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/back-up-and-restore-of-sql-server-databases)
*   [2] PostgreSQL Documentation. "Chapter 26. Backup and Restore". [https://www.postgresql.org/docs/current/backup.html](https://www.postgresql.org/docs/current/backup.html)
*   [3] MySQL Documentation. "Chapter 7 Backup and Recovery". [https://dev.mysql.com/doc/refman/8.0/en/backup-and-recovery.html](https://dev.mysql.com/doc/refman/8.0/en/backup-and-recovery.html)
*   [4] Oracle Database Documentation. "Backup and Recovery User's Guide". [https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html)
*   [5] SQLite Documentation. "How To Corrupt An SQLite Database File". [https://www.sqlite.org/howtocorrupt.html](https://www.sqlite.org/howtocorrupt.html) (Section sur les sauvegardes)
*   [6] SQLite Documentation. "SQLite Backup API". [https://www.sqlite.org/backup.html](https://www.sqlite.org/backup.html)
