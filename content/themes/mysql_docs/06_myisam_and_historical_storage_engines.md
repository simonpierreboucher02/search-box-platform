# MySQL
## MyISAM and Historical Storage Engines

### Overview
Avant l'avènement d'InnoDB comme moteur par défaut, MySQL s'est fait connaître grâce à **MyISAM**, un moteur de stockage non transactionnel caractérisé par sa simplicité, sa rapidité en lecture seule et sa faible empreinte sur le disque [1]. Bien que MyISAM et d'autres moteurs historiques (comme HEAP/Memory, Merge ou CSV) soient aujourd'hui largement obsolètes pour les applications de production modernes, la compréhension de leur architecture reste essentielle pour les tâches de maintenance d'anciens systèmes et pour apprécier les gains technologiques apportés par InnoDB.

### Core Concepts and Terminology
*   **MyISAM :** Un moteur de stockage qui gère chaque table à l'aide de trois fichiers distincts sur le disque :
    *   `.frm` : Définition de la structure de la table (obsolète dans MySQL 8.0, géré par le dictionnaire de données global).
    *   `.MYD` (MyISAM Data) : Le fichier contenant les lignes de données physiques.
    *   `.MYI` (MyISAM Index) : Le fichier contenant les structures d'index B-Tree de la table [1].
*   **Key Buffer (Key Cache) :** La zone mémoire dédiée à MyISAM. Contrairement au Buffer Pool d'InnoDB qui met en cache les données et les index, le Key Buffer de MyISAM ne met en cache **que les pages d'index** (fichiers `.MYI`). La mise en cache des données (fichiers `.MYD`) est entièrement déléguée au cache de pages du système d'exploitation [1].
*   **Verrouillage de table (Table-level locking) :** Le mécanisme de concurrence de MyISAM. Toute opération d'écriture (`INSERT`, `UPDATE`, `DELETE`) verrouille l'intégralité de la table, empêchant les autres clients de lire ou d'écrire jusqu'à la fin de l'opération [1].

| Caractéristique | MyISAM | InnoDB |
| :--- | :--- | :--- |
| **Transactions** | Non | Oui [1] |
| **Verrouillage** | Table (Table-level) [1] | Ligne (Row-level) [1] |
| **Récupération après crash** | Manuelle (Risque de perte de données) | Automatique (Via Redo/Undo logs) [2] |
| **Mise en cache** | Index uniquement (Key Buffer) [1] | Données et Index (Buffer Pool) [2] |
| **Clés étrangères** | Non | Oui [1] |

### Internal Architecture & Concurrency Behavior
L'architecture de MyISAM est extrêmement simple. Sans le support des transactions ou des journaux d'annulation (Undo/Redo), les écritures sont appliquées directement dans le fichier `.MYD` et les index mis à jour dans le fichier `.MYI`.

Cette simplicité présente toutefois un inconvénient majeur en matière de concurrence :
*   Lorsqu'une session cliente exécute un `UPDATE`, MyISAM acquiert un verrou d'écriture exclusif sur la table.
*   Toutes les autres requêtes de lecture (`SELECT`) ou d'écriture sur cette table sont placées dans une file d'attente.
*   Sous une charge de travail OLTP classique avec de nombreuses écritures concurrentes, ce comportement crée un goulot d'étranglement massif, entraînant une augmentation exponentielle des temps de réponse des requêtes [1].

### Common Workflows
*   **Réparation de tables corrompues :** En l'absence de mécanisme de journalisation transactionnelle, tout arrêt brutal du serveur MySQL (panne de courant, crash du processus) alors qu'une écriture MyISAM est en cours laisse la table dans un état corrompu. Le workflow de récupération nécessite l'utilisation de l'instruction SQL `REPAIR TABLE` ou de l'utilitaire externe `myisamchk` pour reconstruire les index et tenter de sauver les données résiduelles.

### Best Practices & Migration Recommendations
*   **Migrer vers InnoDB :** Il est fortement recommandé de migrer toutes les tables MyISAM existantes vers InnoDB [1]. La commande de migration est simple et peut être exécutée en ligne :
    ```sql
    ALTER TABLE ma_table ENGINE = InnoDB;
    ```
*   **Optimiser le Key Buffer (si MyISAM est requis) :** Si vous devez impérativement utiliser MyISAM pour des raisons historiques, ajustez la variable `key_buffer_size` pour allouer suffisamment de mémoire aux index de vos tables.

### Common Mistakes to Avoid
*   **Utiliser MyISAM pour des applications transactionnelles :** Tenter de simuler des transactions sur MyISAM en utilisant des verrous de table manuels (`LOCK TABLES`). Cela détruit les performances et n'offre aucune garantie de durabilité ou d'atomicité en cas de crash.
*   **Négliger la maintenance des tables MyISAM :** Contrairement à InnoDB, MyISAM ne réorganise pas automatiquement l'espace libéré par les lignes supprimées. Sans exécution régulière de `OPTIMIZE TABLE`, les fichiers `.MYD` accumulent de la fragmentation physique ("trous" de données), dégradant les performances de lecture.

### Advanced Techniques
*   **Packed Indexes :** MyISAM permet de compresser les index de chaînes de caractères (préfixes d'index) pour réduire la taille du fichier `.MYI` et maximiser l'efficacité du Key Buffer.

### Performance, Reliability, and Security Considerations
*   **Performance :** MyISAM peut s'avérer légèrement plus rapide qu'InnoDB pour des tables en lecture seule stricte (comme un dictionnaire de codes postaux) en raison de l'absence de surcharge liée à la gestion des transactions et du MVCC. Toutefois, cette différence s'est estompée avec les versions récentes de MySQL.
*   **Fiabilité :** Le risque de perte de données est le principal défaut de MyISAM. Une panne système au milieu d'une écriture peut corrompre définitivement les données du fichier `.MYD`.
*   **Sécurité :** MyISAM ne prend pas en charge les fonctionnalités de sécurité avancées comme le chiffrement des espaces de table au repos (tablespace encryption) disponible sous InnoDB.

### Real-World Example
Analyse et réparation d'une table MyISAM suspectée de corruption après un arrêt brutal du serveur :

```sql
-- Vérifier l'état de santé de la table MyISAM
CHECK TABLE anciennes_statistiques;

-- Si le résultat indique "Corrupted", exécuter la réparation
REPAIR TABLE anciennes_statistiques;
```

### References
1. [Severalnines - An Overview of MySQL Database Indexing](https://severalnines.com/blog/overview-mysql-database-indexing/)
2. [OneUptime - How to Understand InnoDB Architecture in MySQL](https://oneuptime.com/blog/post/2026-03-31-mysql-innodb-architecture/view)
