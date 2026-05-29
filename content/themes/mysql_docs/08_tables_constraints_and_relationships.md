# MySQL
## Tables, Constraints, and Relationships

### Overview
Dans un système de gestion de bases de données relationnelles comme MySQL, la modélisation des relations et l'application de contraintes d'intégrité sont fondamentales pour garantir la cohérence et la qualité des données [1]. Les contraintes empêchent l'introduction de données invalides, orphelines ou incohérentes, déchargeant ainsi l'application de cette responsabilité critique et assurant que la base de données reste une source unique de vérité.

### Core Concepts and Terminology
*   **Contrainte de Clé Primaire (Primary Key Constraint) :** Garantit l'unicité et la non-nullité de l'identifiant de chaque ligne d'une table.
*   **Contrainte d'Unicité (Unique Constraint) :** Interdit les doublons sur une colonne ou un groupe de colonnes, tout en autorisant généralement plusieurs valeurs `NULL` (comportement par défaut de MySQL).
*   **Contrainte de Clé Étrangère (Foreign Key Constraint) :** Établit un lien d'intégrité référentielle entre une colonne d'une table enfant et la clé primaire d'une table parente [2].
*   **Contrainte de Validation (Check Constraint) :** Valide que les valeurs d'une colonne respectent une expression logique spécifique avant d'autoriser l'insertion ou la modification (pleinement supporté depuis MySQL 8.0.16) [1].

| Type de Contrainte | Objectif Principal | Impact sur les Performances |
| :--- | :--- | :--- |
| **`PRIMARY KEY`** | Identification unique de la ligne. | Crée l'index clustered d'InnoDB (indispensable) [3]. |
| **`FOREIGN KEY`** | Maintien de l'intégrité référentielle. | Nécessite une vérification d'index lors des écritures (léger overhead) [2]. |
| **`UNIQUE`** | Prévention des doublons de données. | Crée un index secondaire unique automatique [3]. |
| **`CHECK`** | Validation logique des données. | Très faible coût CPU lors des opérations d'écriture. |

### Internal Architecture & Storage Engine Behavior
Sous le moteur InnoDB, la gestion des tables et des contraintes implique des mécanismes physiques spécifiques :
1.  **Indexation automatique des clés étrangères :** Pour éviter des balayages complets de tables (table scans) extrêmement coûteux lors de la validation des contraintes d'intégrité référentielle, MySQL exige que toutes les clés étrangères soient indexées. Si vous ne créez pas explicitement d'index sur la colonne de clé étrangère, MySQL en génère un automatiquement [2].
2.  **Cascade d'actions (ON DELETE / ON UPDATE) :** InnoDB prend en charge les actions de cascade pour propager automatiquement les modifications. Par exemple, avec `ON DELETE CASCADE`, la suppression d'une ligne dans la table parente supprime automatiquement toutes les lignes liées dans la table enfant. Ces opérations sont exécutées de manière atomique au sein de la même transaction d'écriture [2].

### Common Workflows
*   **Workflow d'ajout d'une clé étrangère sur une table existante :**
    1.  Vérifier que toutes les données existantes de la colonne enfant possèdent une correspondance exacte dans la table parente (sinon l'opération échouera).
    2.  S'assurer que les types de données des deux colonnes sont strictement identiques (par exemple, `INT UNSIGNED` des deux côtés).
    3.  Appliquer l'instruction DDL : `ALTER TABLE enfant ADD CONSTRAINT fk_parent FOREIGN KEY (parent_id) REFERENCES parent(id) ON DELETE RESTRICT;`.

### Best Practices & Production Recommendations
*   **Préférer `ON DELETE RESTRICT` ou `ON DELETE NO ACTION` par défaut :** Empêcher la suppression accidentelle de données parentes critiques. N'utilisez `ON DELETE CASCADE` que pour les données dépendantes non critiques (par exemple, les éléments d'un panier d'achat ou les logs d'activité).
*   **Utiliser des clés primaires simples et compactes :** Éviter les clés primaires composites complexes ou les chaînes de caractères trop longues (comme des clés naturelles textuelles). InnoDB stockant la valeur de la clé primaire dans chaque entrée d'index secondaire, des clés primaires volumineuses gonflent inutilement la taille de tous les index secondaires de la table [3].
*   **Nommer explicitement toutes les contraintes :** Ne laissez pas MySQL générer des noms aléatoires pour vos contraintes (ex. `fk_users_orders`). Des noms explicites facilitent grandement l'analyse des erreurs et la maintenance du schéma.

### Common Mistakes to Avoid
*   **Désactiver les clés étrangères pour gagner de la performance :** Supprimer les contraintes de clés étrangères sous prétexte d'accélérer les écritures, en espérant que l'application gérera seule l'intégrité. Cela conduit inévitablement à l'apparition de données orphelines et corrompues en production à la suite de bugs applicatifs ou d'arrêts brutaux du réseau.
*   **Oublier de vérifier les types de données lors des jointures :** Tenter de lier une clé étrangère `INT` signée à une clé primaire `INT UNSIGNED`. MySQL refusera de créer la contrainte ou générera des erreurs de conversion implicites lors des requêtes de jointure.

### Advanced Techniques
*   **Désactivation temporaire de l'intégrité référentielle pour les imports massifs :** Lors de l'importation de volumes de données massifs (par exemple, lors d'une restauration de sauvegarde ou d'une migration de données), vous pouvez désactiver temporairement la vérification des clés étrangères pour accélérer drastiquement le processus, à condition d'être absolument certain de la cohérence des données importées :
    ```sql
    SET foreign_key_checks = 0;
    -- Importation des données --
    SET foreign_key_checks = 1;
    ```

### Performance, Reliability, and Security Considerations
*   **Performance :** Les cascades d'actions (`ON DELETE CASCADE`) sur de grandes tables peuvent déclencher des verrous massifs et bloquer l'accès à de nombreuses lignes. Pour les suppressions massives, il est souvent préférable de procéder par petits lots (batching) programmés au niveau applicatif.
*   **Fiabilité :** Les contraintes d'unicité et de validation empêchent l'apparition d'états incohérents au repos, garantissant que même en cas de bug majeur du code applicatif, la base de données reste intègre.
*   **Sécurité :** Restreindre l'accès DDL (modification de structure de table) aux seuls comptes administrateurs de bases de données (DBA) et utiliser des comptes applicatifs limités aux privilèges DML (`SELECT`, `INSERT`, `UPDATE`, `DELETE`).

### Real-World Example
Modélisation d'une relation classique 1:N (Utilisateurs et Commandes) avec application stricte des contraintes d'intégrité :

```sql
-- Table parente
CREATE TABLE customers (
    customer_id INT UNSIGNED AUTO_INCREMENT,
    company_name VARCHAR(100) NOT NULL,
    PRIMARY KEY (customer_id)
) ENGINE=InnoDB;

-- Table enfant
CREATE TABLE orders (
    order_id INT UNSIGNED AUTO_INCREMENT,
    customer_id INT UNSIGNED NOT NULL,
    order_date DATE NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL,
    PRIMARY KEY (order_id),
    -- Déclaration de la clé étrangère indexée automatiquement
    CONSTRAINT fk_orders_customer_id 
        FOREIGN KEY (customer_id) 
        REFERENCES customers(customer_id) 
        ON DELETE RESTRICT 
        ON UPDATE CASCADE,
    -- Contrainte de validation pour s'assurer que le montant est positif
    CONSTRAINT chk_order_total 
        CHECK (total_amount >= 0.00)
) ENGINE=InnoDB;
```

### References
1. [OneUptime - MySQL Schema Design Best Practices](https://oneuptime.com/blog/post/2026-03-31-mysql-mysql-schema-design-best-practices/view)
2. [Devart - Database Design Best Practices: Key Principles for Success](https://www.devart.com/blog/database-design-best-practices.html)
3. [Severalnines - An Overview of MySQL Database Indexing](https://severalnines.com/blog/overview-mysql-database-indexing/)
