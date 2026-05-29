# MySQL
## Storage Engines Overview

### Overview
La force historique de MySQL réside dans son architecture de moteurs de stockage pluggables [1]. Le serveur SQL gère la connectivité, l'analyse syntaxique et l'optimisation des requêtes, tandis que le moteur de stockage s'occupe exclusivement de la manière dont les données sont écrites, lues, verrouillées et indexées sur le support physique. Bien qu'InnoDB soit le moteur par défaut et le choix universel pour la majorité des applications, MySQL prend en charge plusieurs autres moteurs spécialisés pour répondre à des besoins spécifiques.

### Core Concepts and Terminology
*   **Moteur de stockage (Storage Engine) :** Un composant logiciel qui implémente l'interface standardisée de MySQL pour manipuler les données physiques des tables.
*   **InnoDB :** Le moteur transactionnel par défaut, offrant la conformité ACID, le verrouillage au niveau de la ligne et la récupération après crash [1].
*   **MyISAM :** L'ancien moteur par défaut (avant la version 5.5). Non transactionnel, il utilise un verrouillage au niveau de la table [2].
*   **Memory (HEAP) :** Stocke toutes les données en mémoire vive (RAM) pour un accès extrêmement rapide, mais les données sont perdues en cas de redémarrage du serveur [1].
*   **NDB (MySQL Cluster) :** Un moteur de base de données distribuée hautement disponible, conçu pour le partitionnement horizontal et le clustering sans point de défaillance unique.

| Moteur | Transactions (ACID) | Niveau de Verrouillage | Clés Étrangères | Cas d'Usage Typique |
| :--- | :--- | :--- | :--- | :--- |
| **InnoDB** | Oui | Ligne (Row-level) | Oui | Applications OLTP, e-commerce, ERP [1]. |
| **MyISAM** | Non | Table (Table-level) | Non | Données en lecture seule, archivage historique léger [2]. |
| **Memory** | Non | Table (Table-level) | Non | Tables de session temporaires, caches rapides [1]. |
| **Archive** | Non | Ligne (Append-only) | Non | Stockage de logs, audit de données volumineuses à faible coût d'I/O. |

### Internal Architecture & Pluggable Engine Behavior
Le serveur MySQL interagit avec les moteurs de stockage via une API C++ standardisée appelée `handler`. Cette API définit des méthodes virtuelles pures pour toutes les opérations CRUD élémentaires, telles que :
*   `ha_open()` : Ouvrir un fichier de table.
*   `index_read()` : Rechercher une ligne à l'aide d'un index.
*   `rnd_next()` : Lire la ligne suivante (balayage de table).
*   `write_row()` : Insérer une nouvelle ligne.

Lorsqu'une requête SQL est exécutée, le moteur d'exécution du serveur appelle ces méthodes sans avoir besoin de connaître les détails de l'implémentation physique du moteur de stockage sous-jacent. Par exemple, un `INSERT` sur une table InnoDB déclenchera l'écriture dans le buffer pool et les redo logs, tandis que sur une table Memory, il écrira directement dans une structure de données en mémoire.

### Common Workflows
*   **Changement de moteur de stockage :** Il est possible de convertir à chaud le moteur de stockage d'une table existante à l'aide de l'instruction DDL `ALTER TABLE`. MySQL crée alors une copie temporaire de la table avec la nouvelle structure physique, y copie toutes les données, puis remplace l'ancienne table de manière atomique.

### Best Practices & Production Recommendations
*   **Standardiser sur InnoDB :** Sauf justification technique rigoureuse, toutes les tables de production doivent utiliser InnoDB [1]. Le mélange de tables transactionnelles (InnoDB) et non transactionnelles (MyISAM) au sein d'une même transaction brise l'atomicité et la cohérence de la base de données.
*   **Désactiver les moteurs inutilisés :** Si possible, configurez MySQL pour rejeter la création de tables utilisant des moteurs non approuvés en ajustant les variables comme `disabled_storage_engines`.

### Common Mistakes to Avoid
*   **Utiliser Memory pour des données persistantes :** Stocker des informations critiques (comme des sessions utilisateurs ou des paniers d'achat) dans des tables `Memory`. En cas de panne de courant ou de redémarrage de maintenance, la structure de la table persiste, mais toutes les lignes de données sont définitivement perdues [1].
*   **Croire que MyISAM est plus rapide qu'InnoDB :** C'était vrai dans les années 2000, mais les optimisations massives apportées à InnoDB (Buffer Pool multi-instances, Adaptive Hash Index, etc.) le rendent aujourd'hui beaucoup plus performant que MyISAM, y compris pour les charges de travail majoritairement en lecture [2].

### Advanced Techniques
*   **Utilisation du moteur Federated :** Le moteur `FEDERATED` permet d'accéder à des données situées sur un serveur MySQL distant sans utiliser de réplication. Une table locale configurée avec `ENGINE=FEDERATED` pointe vers une table physique sur un serveur distant, les requêtes SQL étant transmises de manière transparente via le réseau.

### Performance, Reliability, and Security Considerations
*   **Performance :** Le verrouillage au niveau de la table de MyISAM et Memory provoque une contention sévère dès que plusieurs clients tentent d'écrire simultanément. InnoDB, avec son verrouillage de ligne fin, offre une scalabilité linéaire sous forte charge concurrentielle [2].
*   **Fiabilité :** Seul InnoDB offre une garantie de récupération automatique après crash (Crash Recovery) en relisant les journaux Redo au démarrage. Une panne système sur une table MyISAM corrompt fréquemment les fichiers d'index (`.MYI`) et de données (`.MYD`), nécessitant une réparation manuelle lente et risquée via `REPAIR TABLE` [2].
*   **Sécurité :** Les tables Memory ne chiffrent pas les données stockées en RAM, ce qui peut poser des problèmes de conformité (ex. PCI-DSS) si des données sensibles y sont stockées de manière temporaire.

### Real-World Example
Comment identifier les moteurs de stockage utilisés par les tables de votre base de données :

```sql
-- Lister le moteur de stockage de toutes les tables d'un schéma spécifique
SELECT table_name, engine, table_rows, data_length
FROM information_schema.tables
WHERE table_schema = 'ma_base_de_donnees';

-- Exemple de conversion d'une ancienne table MyISAM vers InnoDB
ALTER TABLE logs_historiques ENGINE = InnoDB;
```

### References
1. [Oracle - Alternative Storage Engines](https://dev.mysql.com/doc/refman/9.5/en/storage-engines.html)
2. [Reddit - Why would you choose MyISAM over InnoDB?](https://www.reddit.com/r/mysql/comments/1fal2sx/why_would_you_choose_myisam_over_innodb/)
