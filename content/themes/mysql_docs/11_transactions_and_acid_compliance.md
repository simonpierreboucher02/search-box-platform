# MySQL
## Transactions and ACID Compliance

### Overview
Le support des transactions et la conformité aux propriétés ACID (Atomicity, Consistency, Isolation, Durability) sont les piliers de la fiabilité d'InnoDB, le moteur de stockage par défaut de MySQL [1]. Une transaction est une unité de travail logique qui regroupe plusieurs instructions SQL. InnoDB garantit que soit toutes ces instructions s'exécutent avec succès, soit aucune d'entre elles ne s'applique, préservant ainsi l'intégrité de la base de données même en cas de panne matérielle ou de crash du système [1].

### Core Concepts and Terminology
La conformité ACID d'InnoDB repose sur quatre principes fondamentaux :
*   **Atomicity (Atomicité) :** Garantit que toutes les modifications d'une transaction sont validées (`COMMIT`) ou toutes annulées (`ROLLBACK`). Implémentée physiquement via les **Undo Logs** [1].
*   **Consistency (Cohérence) :** Assure que la base de données passe d'un état valide à un autre état valide, en respectant toutes les contraintes d'intégrité (clés étrangères, contraintes uniques, contraintes de validation) [1].
*   **Isolation (Isolation) :** Détermine comment les modifications apportées par des transactions concurrentes sont visibles les unes pour les autres. Gérée par le mécanisme **MVCC (Multi-Version Concurrency Control)** et les verrous [2].
*   **Durability (Durabilité) :** Garantit qu'une fois la transaction validée, ses modifications sont enregistrées de manière permanente sur le disque, même en cas de coupure de courant immédiate. Implémentée via le **Redo Log** et le **Doublewrite Buffer** [1].

| Propriété ACID | Mécanisme d'Implémentation InnoDB | Composant Physique Associé |
| :--- | :--- | :--- |
| **Atomicité** | Journalisation des modifications inverses pour annulation. | Undo Logs (`.ibdata` ou tablespaces undo dédiés) [1]. |
| **Cohérence** | Validation des contraintes + récupération après crash. | Doublewrite Buffer et vérification des schémas [1]. |
| **Isolation** | Clichés de lecture cohérents sans verrouillage. | MVCC et verrous de lignes (Gap, Next-Key) [2]. |
| **Durability** | Écriture anticipée des modifications physiques (WAL). | Redo Logs (`ib_logfile*` ou capacité de log dynamique) [1]. |

### Internal Architecture & Isolation Levels
InnoDB implémente les quatre niveaux d'isolation standard de la norme SQL-92 [2] :
1.  **READ UNCOMMITTED :** Les transactions peuvent lire les modifications non validées d'autres transactions (Dirty Reads). Aucune isolation réelle [2].
2.  **READ COMMITTED :** Une transaction ne peut lire que les données validées. Chaque instruction `SELECT` au sein de la même transaction crée et lit son propre cliché (snapshot) de données fraîches, ce qui peut entraîner des lectures non répétables (Non-Repeatable Reads) si une autre transaction valide des modifications entre-temps [2].
3.  **REPEATABLE READ (Niveau par défaut d'InnoDB) :** Garantit que plusieurs lectures identiques au sein de la même transaction renverront toujours le même résultat. Le cliché de données est établi lors de la première lecture de la transaction. De plus, InnoDB utilise des verrous de plage (Next-Key Locks) pour empêcher l'insertion de lignes fantômes (Phantom Reads) [2].
4.  **SERIALIZABLE :** Isolation maximale. InnoDB convertit implicitement toutes les requêtes `SELECT` simples en requêtes de verrouillage partagé (`SELECT ... FOR SHARE`), forçant les transactions à s'exécuter de manière séquentielle [2].

### Common Workflows
*   **Workflow de gestion d'une transaction classique :**
    ```sql
    START TRANSACTION;
    UPDATE accounts SET balance = balance - 100.00 WHERE account_id = 1;
    UPDATE accounts SET balance = balance + 100.00 WHERE account_id = 2;
    -- Si une erreur survient (ex. solde insuffisant validé applicativement) :
    -- ROLLBACK;
    -- Sinon, valider les modifications de manière permanente :
    COMMIT;
    ```

### Best Practices & Production Recommendations
*   **Conserver le niveau `REPEATABLE READ` ou passer à `READ COMMITTED` :** `REPEATABLE READ` est excellent pour la cohérence des données financières. Cependant, pour les applications web à forte concurrence (comme les réseaux sociaux), passer au niveau `READ COMMITTED` (en configurant `transaction-isolation = READ-COMMITTED`) réduit considérablement la durée de rétention des verrous et le risque de deadlocks, au prix de la perte des lectures répétables [2].
*   **Garder les transactions les plus courtes possibles :** Éviter d'inclure des appels réseau externes ou des traitements applicatifs lourds au sein d'une transaction SQL. Des transactions longues maintiennent des verrous actifs, bloquent les autres clients et saturent l'espace des Undo Logs (empêchant le nettoyage MVCC) [1].
*   **Toujours activer l'autocommit de manière intelligente :** MySQL fonctionne par défaut en mode `autocommit = 1` (chaque instruction SQL isolée constitue sa propre transaction). Regroupez vos écritures logiques connexes au sein de blocs `START TRANSACTION ... COMMIT` explicites pour éviter la surcharge d'I/O liée à de multiples validations unitaires [1].

### Common Mistakes to Avoid
*   **Mélanger des tables InnoDB et MyISAM dans une transaction :** Tenter de faire un `ROLLBACK` sur une transaction impliquant une table MyISAM. Les modifications sur la table MyISAM persisteront car ce moteur ne supporte pas la journalisation d'annulation, laissant la base de données dans un état incohérent [3].
*   **Ignorer la gestion des erreurs de verrouillage :** Ne pas intercepter les erreurs de type "Deadlock found when trying to get lock" ou "Lock wait timeout exceeded" au niveau applicatif. L'application doit être conçue pour intercepter ces erreurs et retenter la transaction automatiquement [1].

### Advanced Techniques
*   **Multi-Version Concurrency Control (MVCC) :** Pour permettre des lectures hautement performantes sans verrouillage, InnoDB utilise le MVCC. Lorsqu'une ligne est modifiée, l'ancienne version n'est pas écrasée immédiatement ; elle est conservée dans l'espace Undo Log. Les requêtes de lecture accèdent à ces anciennes versions de lignes pour reconstruire l'état de la base de données tel qu'il était au moment de la création du cliché de lecture de la transaction, évitant ainsi d'être bloquées par des verrous d'écriture [2].

### Performance, Reliability, and Security Considerations
*   **Performance :** Le nettoyage des anciennes versions de lignes MVCC inutilisées (Purge Phase) est géré par des threads d'arrière-plan. Si des transactions restent ouvertes trop longtemps, l'historique des Undo Logs s'accumule, dégradant les performances globales du serveur.
*   **Fiabilité :** Le mécanisme de Double-1 (`sync_binlog = 1` et `innodb_flush_log_at_trx_commit = 1`) garantit qu'aucune transaction validée ne sera perdue lors d'un crash [1].
*   **Sécurité :** Utiliser des niveaux d'isolation appropriés pour empêcher la fuite d'informations sensibles (comme la lecture de soldes temporaires non validés sous `READ UNCOMMITTED`).

### Real-World Example
Analyse de l'état des transactions actives et de la taille de l'historique Undo Log :

```sql
-- Vérifier la taille de la liste d'historique Undo Log (Purge lag)
SHOW ENGINE INNODB STATUS;
-- Rechercher la ligne : "History list length 142"
-- Une valeur supérieure à 10 000 indique que des transactions longues empêchent le nettoyage MVCC.

-- Lister les transactions en cours d'exécution depuis trop longtemps
SELECT trx_id, trx_state, trx_started, trx_query 
FROM information_schema.innodb_trx 
WHERE trx_started < NOW() - INTERVAL 10 SECOND;
```

### References
1. [OneUptime - How to Understand InnoDB Architecture in MySQL](https://oneuptime.com/blog/post/2026-03-31-mysql-innodb-architecture/view)
2. [Oracle - Transaction Isolation Levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)
3. [Reddit - Why would you choose MyISAM over InnoDB?](https://www.reddit.com/r/mysql/comments/1fal2sx/why_would_you_choose_myisam_over_innodb/)
