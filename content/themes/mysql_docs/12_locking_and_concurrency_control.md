# MySQL
## Locking and Concurrency Control

### Overview
Le verrouillage est le mécanisme fondamental utilisé par InnoDB pour orchestrer l'accès concurrent aux données tout en garantissant la cohérence et le respect des niveaux d'isolation des transactions [1]. Contrairement aux moteurs plus simples qui verrouillent des tables entières, InnoDB utilise un système de verrouillage au niveau de la ligne extrêmement fin et sophistiqué. Cependant, une mauvaise compréhension de ces mécanismes peut entraîner des contentions de verrous majeures, des dépassements de délais d'attente (lock wait timeouts) et des verrous mutuels bloquants (deadlocks) en production [1].

### Core Concepts and Terminology
InnoDB utilise plusieurs types de verrous physiques et logiques pour gérer la concurrence :
*   **Shared Locks (S - Verrous partagés) :** Permettent à une transaction de lire une ligne. Plusieurs transactions peuvent détenir simultanément un verrou partagé sur la même ligne [1].
*   **Exclusive Locks (X - Verrous exclusifs) :** Permettent à une transaction de modifier ou de supprimer une ligne. Une seule transaction peut détenir un verrou exclusif sur une ligne donnée [1].
*   **Intention Locks (IS / IX) :** Verrous de niveau table indiquant qu'une transaction a l'intention d'acquérir des verrous partagés ou exclusifs sur des lignes de cette table, optimisant ainsi la détection de conflits au niveau de la table [1].
*   **Record Locks :** Verrous appliqués directement sur les enregistrements d'index physiques [1].
*   **Gap Locks (Verrous d'intervalle) :** Verrous appliqués sur l'espace (l'intervalle) entre deux enregistrements d'index, ou sur l'espace avant le premier ou après le dernier enregistrement, pour empêcher l'insertion de nouvelles valeurs par d'autres transactions [1].
*   **Next-Key Locks :** La combinaison d'un Record Lock sur l'enregistrement d'index et d'un Gap Lock sur l'intervalle précédant cet enregistrement. C'est le mécanisme par défaut d'InnoDB pour éliminer les lectures fantômes sous le niveau d'isolation `REPEATABLE READ` [1].

| Type de Verrou | Portée Physique | Objectif Principal | Niveau d'Isolation Typique |
| :--- | :--- | :--- | :--- |
| **Record Lock** | Enregistrement d'index unique. | Protéger une ligne spécifique contre les modifications concurrentes [1]. | Tous les niveaux d'isolation. |
| **Gap Lock** | Intervalle entre deux clés d'index. | Empêcher l'insertion de nouvelles lignes dans une plage de recherche [1]. | `REPEATABLE READ` [1]. |
| **Next-Key Lock** | Ligne + Intervalle précédent. | Éliminer les lectures fantômes lors des balayages de plages [1]. | `REPEATABLE READ` (par défaut) [1]. |

### Internal Architecture & Lock Escalation
InnoDB applique ses verrous directement sur les structures d'index de la table (y compris l'index clustered principal) plutôt que sur les lignes physiques elles-mêmes [1]. Si une table ne possède pas d'index approprié pour une requête de modification, InnoDB est contraint de parcourir l'index clustered masqué de la table, ce qui l'oblige à **verrouiller chaque ligne lue**, avant de relâcher les verrous sur les lignes ne correspondant pas à la clause `WHERE` (sous `READ COMMITTED` uniquement) [1].

Contrairement à d'autres bases de données (comme SQL Server), InnoDB ne pratique pas l'escalade de verrous (Lock Escalation). Il peut gérer des millions de verrous de lignes individuels en mémoire sans jamais les regrouper en un verrou de table unique, grâce à une structure de données de verrouillage hautement optimisée en mémoire.

### Common Workflows
*   **Workflow de sélection avec verrouillage explicite :**
    Pour réserver des lignes en vue d'une modification ultérieure au sein de la même transaction, utilisez les clauses de verrouillage explicites :
    ```sql
    START TRANSACTION;
    -- Acquérir un verrou exclusif (bloque les lectures verrouillées et les écritures concurrentes)
    SELECT balance FROM accounts WHERE account_id = 1 FOR UPDATE;
    -- Effectuer la modification
    UPDATE accounts SET balance = balance - 50.00 WHERE account_id = 1;
    COMMIT; -- Libère automatiquement tous les verrous acquis
    ```

### Best Practices & Production Recommendations
*   **Toujours indexer les colonnes de modification :** S'assurer que toutes les requêtes `UPDATE` et `DELETE` utilisent un index sélectif dans leur clause `WHERE` pour éviter qu'InnoDB ne verrouille l'intégralité de la table [1].
*   **Utiliser le niveau d'isolation `READ COMMITTED` pour réduire les verrous :** Si votre application tolère les lectures non répétables, passer à `READ COMMITTED` désactive la majorité des Gap Locks, réduisant drastiquement les risques de contentions et de deadlocks [1].
*   **Ordonner systématiquement les opérations d'écriture applicatives :** Pour éviter les deadlocks, assurez-vous que toutes vos transactions accèdent aux mêmes tables et modifient les mêmes lignes dans le même ordre logique (par exemple, toujours modifier le compte de l'émetteur avant celui du destinataire).

### Common Mistakes to Avoid
*   **Abuser de `SELECT ... FOR UPDATE` :** Utiliser le verrouillage exclusif sur des requêtes de lecture simple qui n'ont pas besoin d'être suivies d'une écriture immédiate. Cela paralyse la concurrence de l'application.
*   **Ignorer la détection des deadlocks :** Penser que les deadlocks indiquent une corruption de la base de données. Les deadlocks sont un comportement normal dans un SGBDR concurrent. L'application doit simplement être programmée pour intercepter l'erreur MySQL `1213` et retenter la transaction.

### Advanced Techniques
*   **Sélection non bloquante avec `NOWAIT` et `SKIP LOCKED` :** MySQL 8.0 introduit des options de verrouillage très puissantes pour les files d'attente de tâches :
    *   `FOR UPDATE NOWAIT` : Échoue immédiatement avec une erreur si les lignes cibles sont déjà verrouillées par une autre transaction.
    *   `FOR UPDATE SKIP LOCKED` : Ignore silencieusement les lignes verrouillées par d'autres transactions et ne renvoie que les lignes libres, idéal pour implémenter des files d'attente de messages hautement concurrentes.

### Performance, Reliability, and Security Considerations
*   **Performance :** Surveiller le temps moyen d'attente des verrous via la variable d'état `Innodb_row_lock_time_avg`. Une valeur élevée indique une contention sévère sur certaines tables chaudes.
*   **Fiabilité :** Configurer `innodb_lock_wait_timeout` (par défaut 50 secondes) à une valeur plus agressive en production (ex. 5 à 10 secondes) pour éviter que des requêtes bloquées ne saturent la file d'attente des threads du serveur.
*   **Sécurité :** Restreindre l'utilisation des instructions de verrouillage manuel au niveau applicatif pour éviter les dénis de service accidentels causés par des transactions laissées ouvertes.

### Real-World Example
Analyse et diagnostic d'une situation de blocage de verrous en production :

```sql
-- Identifier les transactions qui attendent un verrou et celles qui les bloquent
SELECT 
    r.trx_id waiting_trx_id, 
    r.trx_mysql_thread_id waiting_thread,
    r.trx_query waiting_query,
    b.trx_id blocking_trx_id, 
    b.trx_mysql_thread_id blocking_thread,
    b.trx_query blocking_query
FROM information_schema.innodb_lock_waits w
JOIN information_schema.innodb_trx r ON r.trx_id = w.requesting_trx_id
JOIN information_schema.innodb_trx b ON b.trx_id = w.blocking_trx_id;

-- Si nécessaire, tuer la connexion bloquante (en utilisant le blocking_thread identifié)
-- KILL 42;
```

### References
1. [Oracle - Transaction Isolation Levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)
