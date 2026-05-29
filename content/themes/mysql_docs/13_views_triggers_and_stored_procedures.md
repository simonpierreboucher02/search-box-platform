# MySQL
## Views, Triggers, and Stored Procedures

### Overview
MySQL permet d'encapsuler la logique métier directement au sein de la base de données à l'aide d'objets programmatiques : les vues, les déclencheurs (triggers) et les procédures stockées [1]. Bien que ces outils offrent des avantages indéniables en termes de sécurité, de centralisation de la logique et de réduction du trafic réseau entre l'application et la base de données, leur utilisation en environnement de production exige une grande rigueur pour éviter des dégradations de performance et des difficultés de maintenance du code [1].

### Core Concepts and Terminology
*   **Vue (View) :** Une table virtuelle définie par une requête `SELECT` pré-enregistrée. Elle ne stocke pas de données physiques elle-même, mais présente les données des tables sous-jacentes [1].
*   **Déclencheur (Trigger) :** Un bloc de code SQL exécuté automatiquement en réponse à un événement spécifique (`INSERT`, `UPDATE` ou `DELETE`) sur une table donnée [1].
*   **Procédure Stockée (Stored Procedure) :** Un ensemble d'instructions SQL compilé et stocké sur le serveur, pouvant accepter des paramètres d'entrée/sortie et contenant des structures de contrôle (boucles, conditions) [1].
*   **Fonction Stockée (Stored Function) :** Similaire à une procédure stockée, mais conçue pour renvoyer une valeur unique et pouvant être appelée directement au sein d'une expression SQL [1].

| Objet Programmatique | Déclencheur d'Exécution | Retourne une Valeur | Modifie les Données | Usage Principal |
| :--- | :--- | :--- | :--- | :--- |
| **`VIEW`** | Appel explicite via `SELECT`. | Non (présente un jeu de données). | Oui (si la vue est updatable). | Masquer la complexité du schéma, restreindre l'accès à certaines colonnes [1]. |
| **`TRIGGER`** | Événement DML automatique (`BEFORE/AFTER`) [1]. | Non | Oui | Audit de modifications, maintien de règles d'intégrité complexes [1]. |
| **`STORED PROCEDURE`** | Appel explicite via `CALL`. | Via paramètres `OUT` uniquement. | Oui | Regroupement de traitements batch complexes, réduction du trafic réseau [1]. |
| **`STORED FUNCTION`** | Appel au sein d'une expression SQL. | Oui (obligatoire). | Déconseillé en production. | Calculs répétitifs, formatage de données personnalisé. |

### Internal Architecture & Execution Algorithms
La gestion de l'exécution de ces objets par le serveur MySQL présente des particularités physiques importantes :
1.  **Algorithmes de traitement des Vues :** MySQL utilise deux algorithmes pour résoudre les vues :
    *   `MERGE` : L'optimiseur fusionne la définition de la vue avec la requête SQL parente. C'est l'algorithme le plus efficace car il permet d'utiliser les index des tables sous-jacentes.
    *   `TEMPTABLE` : Si la vue contient des fonctions d'agrégation, des clauses `DISTINCT` ou `GROUP BY`, MySQL est contraint de matérialiser le résultat de la vue dans une table temporaire interne en mémoire avant d'exécuter la requête parente, ce qui nuit gravement aux performances sur de grands volumes de données.
2.  **Contexte d'exécution des Triggers :** Les triggers s'exécutent au sein du même thread et de la même transaction d'écriture que l'instruction DML qui les a déclenchés. Si un trigger échoue, l'intégralité de la transaction d'écriture parente est annulée (`ROLLBACK`), garantissant ainsi la cohérence mais augmentant le risque de blocage si le trigger effectue des opérations complexes ou lentes.

### Common Workflows
*   **Workflow de création d'un Trigger d'audit historique :**
    ```sql
    CREATE TABLE salary_audit (
        employee_id INT,
        old_salary DECIMAL(10,2),
        new_salary DECIMAL(10,2),
        changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    DELIMITER //
    CREATE TRIGGER after_salary_update
    AFTER UPDATE ON employees
    FOR EACH ROW
    BEGIN
        IF OLD.salary <> NEW.salary THEN
            INSERT INTO salary_audit (employee_id, old_salary, new_salary)
            VALUES (OLD.id, OLD.salary, NEW.salary);
        END IF;
    END//
    DELIMITER ;
    ```

### Best Practices & Production Recommendations
*   **Limiter la logique métier dans la base de données :** Éviter de coder l'intégralité des règles métier complexes de l'application dans des procédures stockées. Le code SQL est difficile à versionner (via Git), difficile à tester unitairement et complique le scaling horizontal (il est plus facile d'ajouter des serveurs d'application web que de cloner un serveur de base de données principal).
*   **Garder les Triggers ultra-rapides et légers :** Les triggers s'exécutant de manière synchrone lors de chaque écriture, évitez d'y inclure des requêtes complexes, des balayages de tables ou des verrous sur d'autres tables chaudes pour ne pas paralyser les performances d'écriture du serveur.
*   **Déclarer les fonctions avec les bons attributs :** Lors de la création d'une fonction stockée, spécifiez explicitement son comportement vis-à-vis des données (`DETERMINISTIC`, `NO SQL` ou `READS SQL DATA`) pour permettre à l'optimiseur d'appliquer les meilleures stratégies de mise en cache et d'exécution.

### Common Mistakes to Avoid
*   **Créer des Vues imbriquées complexes :** Créer des vues basées sur d'autres vues, elles-mêmes basées sur des vues complexes. L'optimiseur perd rapidement la capacité de fusionner les requêtes, ce qui force des matérialisations massives de tables temporaires sur disque (`Using temporary`).
*   **Ignorer les privilèges `DEFINER` :** Ne pas prêter attention à la clause `DEFINER` lors de la création d'une procédure ou d'un trigger. Par défaut, l'objet s'exécute avec les privilèges de l'utilisateur qui l'a créé (souvent `root`), ce qui peut poser des failles de sécurité majeures si un utilisateur malveillant parvient à modifier indirectement le comportement de l'objet.

### Advanced Techniques
*   **Gestion des curseurs dans les procédures stockées :** Pour traiter des jeux de données ligne par ligne au sein du serveur (par exemple, pour des tâches de maintenance ou de migration de données nocturnes), utilisez des curseurs combinés avec des gestionnaires d'erreurs (`DECLARE CONTINUE HANDLER FOR NOT FOUND`) pour contrôler précisément le flux d'exécution.

### Performance, Reliability, and Security Considerations
*   **Performance :** Les procédures stockées réduisent le trafic réseau en évitant les allers-retours de données entre le serveur d'application et la base de données pour les traitements séquentiels complexes.
*   **Fiabilité :** L'utilisation de triggers d'audit garantit que l'historique des modifications critiques est enregistré de manière absolument fiable, indépendamment du canal par lequel la modification a été soumise (API applicative, script DBA manuel, outil tiers).
*   **Sécurité :** Les vues permettent de mettre en place un contrôle d'accès fin au niveau des colonnes (Role-Based Access Control). Vous pouvez accorder à un utilisateur le privilège de lire une vue spécifique tout en lui interdisant totalement l'accès direct aux tables physiques sous-jacentes contenant des données sensibles.

### Real-World Example
Création d'une procédure stockée sécurisée pour traiter un transfert de fonds entre deux comptes :

```sql
DELIMITER //
CREATE PROCEDURE sp_transfer_funds(
    IN p_source_id INT,
    IN p_dest_id INT,
    IN p_amount DECIMAL(10,2),
    OUT p_success BOOLEAN
)
SQL SECURITY DEFINER
BEGIN
    DECLARE v_source_balance DECIMAL(10,2);
    
    -- Gestion des erreurs
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_success = FALSE;
    END;

    START TRANSACTION;
    
    -- Vérifier le solde du compte émetteur avec verrouillage
    SELECT balance INTO v_source_balance 
    FROM accounts WHERE account_id = p_source_id FOR UPDATE;
    
    IF v_source_balance >= p_amount THEN
        UPDATE accounts SET balance = balance - p_amount WHERE account_id = p_source_id;
        UPDATE accounts SET balance = balance + p_amount WHERE account_id = p_dest_id;
        COMMIT;
        SET p_success = TRUE;
    ELSE
        ROLLBACK;
        SET p_success = FALSE;
    END IF;
END//
DELIMITER ;
```

### References
1. [OneUptime - MySQL Schema Design Best Practices](https://oneuptime.com/blog/post/2026-03-31-mysql-mysql-schema-design-best-practices/view)
