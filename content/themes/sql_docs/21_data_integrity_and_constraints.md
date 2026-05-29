# SQL
## Data Integrity and Constraints

La **cohérence des données** est un aspect fondamental de la gestion des bases de données relationnelles, garantissant la validité, la précision et la fiabilité des informations stockées. Elle est cruciale pour maintenir la qualité des données et la logique métier, empêchant l'insertion de données incorrectes ou incohérentes qui pourraient compromettre l'intégrité globale du système. Les **contraintes** sont les mécanismes par lesquels les systèmes de gestion de bases de données (SGBD) appliquent ces règles de cohérence, agissant comme des gardiens qui valident les données avant qu'elles ne soient stockées ou modifiées.

### Overview

L'intégrité des données fait référence à la maintenance et à l'assurance de la précision et de la cohérence des données au fil de leur cycle de vie. Elle est un pilier de la conception des bases de données relationnelles, directement liée aux principes d'ACID (Atomicité, Cohérence, Isolation, Durabilité). La cohérence, en particulier, assure que toute transaction amène la base de données d'un état valide à un autre état valide. Historiquement, les contraintes ont évolué avec les modèles de bases de données, passant de vérifications applicatives rudimentaires à des mécanismes intégrés et déclaratifs au sein des SGBD, offrant une meilleure performance, une maintenance simplifiée et une garantie de cohérence même en cas d'accès concurrents ou d'erreurs applicatives. Les standards ISO/ANSI SQL définissent un ensemble riche de contraintes pour assurer cette intégrité.

### Core Concepts

Les concepts fondamentaux de l'intégrité des données sont classés en plusieurs catégories :

*   **Intégrité d'entité** : Chaque ligne d'une table doit être identifiée de manière unique. Ceci est appliqué par la contrainte de **clé primaire** (PRIMARY KEY), qui garantit que la colonne ou l'ensemble de colonnes désigné contient des valeurs uniques et non nulles.
*   **Intégrité référentielle** : Les relations entre les tables doivent être maintenues. La contrainte de **clé étrangère** (FOREIGN KEY) assure que les valeurs d'une colonne (ou d'un ensemble de colonnes) dans une table correspondent à des valeurs existantes dans la clé primaire d'une autre table, ou sont NULL. Elle prévient les "références orphelines".
*   **Intégrité de domaine** : Les valeurs de chaque colonne doivent être conformes à un ensemble de valeurs prédéfini. Ceci est appliqué par les **types de données** (VARCHAR, INT, DATE, etc.), les contraintes **NOT NULL**, **UNIQUE** et **CHECK**.
*   **Intégrité définie par l'utilisateur** : Règles spécifiques à l'application qui ne sont pas couvertes par les types d'intégrité précédents. Elles sont généralement implémentées via des contraintes `CHECK`, des déclencheurs (triggers) ou des procédures stockées.

### Terminology

*   **Contrainte (Constraint)** : Une règle appliquée aux données d'une table. Elle est utilisée pour limiter le type de données qui peut être inséré ou mis à jour dans une table.
*   **Clé Primaire (Primary Key)** : Une colonne ou un ensemble de colonnes qui identifie de manière unique chaque enregistrement dans une table. Elle ne peut pas contenir de valeurs NULL et doit être unique.
*   **Clé Étrangère (Foreign Key)** : Une colonne ou un ensemble de colonnes dans une table qui fait référence à la clé primaire d'une autre table. Elle établit un lien entre les deux tables.
*   **Contrainte NOT NULL** : Garantit qu'une colonne ne peut pas contenir de valeurs NULL.
*   **Contrainte UNIQUE** : Garantit que toutes les valeurs d'une colonne sont différentes.
*   **Contrainte CHECK** : Permet de spécifier une condition que toutes les valeurs d'une colonne doivent satisfaire.
*   **Index (Index)** : Une structure de données qui améliore la vitesse des opérations de récupération de données sur une table. Les clés primaires et uniques créent souvent des index implicitement.

### Relational Theory

Les contraintes d'intégrité sont directement ancrées dans la théorie relationnelle, notamment dans les concepts de **dépendances fonctionnelles** et de **formes normales**. L'intégrité d'entité découle de la nécessité d'identifier de manière unique les tuples (lignes) dans une relation (table), ce qui est la base de la première forme normale (1NF) et de l'identification des clés candidates. L'intégrité référentielle est une manifestation directe des relations entre les entités, assurant que les références d'une table à une autre sont valides, un concept essentiel pour la troisième forme normale (3NF) et au-delà, où les attributs non-clés dépendent entièrement de la clé primaire. Les contraintes de domaine garantissent que les attributs respectent les définitions de leur domaine, renforçant la validité sémantique des données.

### Internal Database Mechanisms

Les SGBD implémentent les contraintes de diverses manières :

*   **Validation au niveau du moteur** : Les contraintes sont vérifiées par le moteur de base de données lui-même lors des opérations `INSERT`, `UPDATE` et `DELETE`. Cela garantit que les règles sont appliquées de manière cohérente, quelle que soit l'application cliente.
*   **Indexation pour les contraintes UNIQUE et PRIMARY KEY** : Pour les contraintes `UNIQUE` et `PRIMARY KEY`, les SGBD créent généralement des index uniques (souvent des B-trees) pour garantir l'unicité et accélérer les recherches. Ces index sont mis à jour lors des modifications de données, et la violation de l'unicité est détectée à ce niveau.
*   **Verrouillage (Locking)** : Lors de la vérification des contraintes référentielles, des verrous peuvent être appliqués sur les tables parentes et enfants pour éviter les conditions de concurrence qui pourraient entraîner des violations d'intégrité. Par exemple, lors de la suppression d'une ligne parente, le SGBD doit vérifier qu'aucune ligne enfant n'y fait référence, ce qui peut nécessiter un verrou partagé sur la table enfant.
*   **Gestion des erreurs** : Lorsqu'une contrainte est violée, le SGBD génère une erreur et annule l'opération qui a causé la violation, garantissant ainsi que la base de données reste dans un état cohérent.

### Query Behavior

Les contraintes influencent directement le comportement des requêtes :

*   **INSERT/UPDATE/DELETE** : Toute tentative d'insertion, de mise à jour ou de suppression de données qui violerait une contrainte entraînera une erreur et l'annulation de la transaction. Par exemple, tenter d'insérer une valeur NULL dans une colonne `NOT NULL` échouera.
*   **Performance** : L'application des contraintes a un coût de performance. La vérification de l'unicité ou de la référence peut nécessiter des lectures d'index ou de tables supplémentaires. Cependant, ce coût est généralement justifié par la garantie de l'intégrité des données et peut même améliorer les performances des requêtes `SELECT` en permettant à l'optimiseur de faire des hypothèses plus fortes sur les données.
*   **Optimisation** : Les contraintes, en particulier les clés primaires et étrangères, fournissent des informations précieuses à l'optimiseur de requêtes. Elles lui permettent de mieux comprendre les relations entre les tables et d'élaborer des plans d'exécution plus efficaces, par exemple en choisissant des jointures optimisées.

### Common Workflows

*   **Création de table avec contraintes** : Définir les contraintes dès la création de la table est la meilleure pratique.
    ```sql
    CREATE TABLE Customers (
        customer_id INT PRIMARY KEY,
        first_name VARCHAR(50) NOT NULL,
        last_name VARCHAR(50) NOT NULL,
        email VARCHAR(100) UNIQUE,
        age INT CHECK (age >= 18)
    );

    CREATE TABLE Orders (
        order_id INT PRIMARY KEY,
        customer_id INT NOT NULL,
        order_date DATE,
        amount DECIMAL(10, 2) CHECK (amount > 0),
        FOREIGN KEY (customer_id) REFERENCES Customers(customer_id)
    );
    ```
*   **Ajout de contraintes à une table existante** : Les contraintes peuvent être ajoutées après la création de la table, mais cela peut nécessiter une validation des données existantes.
    ```sql
    ALTER TABLE Products
    ADD CONSTRAINT PK_ProductID PRIMARY KEY (product_id);

    ALTER TABLE OrderDetails
    ADD CONSTRAINT FK_OrderDetails_Orders FOREIGN KEY (order_id) REFERENCES Orders(order_id);
    ```
*   **Gestion des violations de contraintes** : Les applications doivent être conçues pour gérer les erreurs de violation de contraintes, par exemple en affichant des messages d'erreur significatifs à l'utilisateur.

### Best Practices

*   **Définir les contraintes au niveau de la base de données** : Toujours préférer l'application des contraintes par le SGBD plutôt que par la logique applicative. Cela garantit la cohérence même si plusieurs applications accèdent à la même base de données.
*   **Utiliser des clés primaires auto-incrémentées** : Pour simplifier la gestion des clés primaires et éviter les collisions, surtout dans les environnements distribués.
*   **Nommer les contraintes** : Toujours donner des noms significatifs aux contraintes (`PK_TableName_ColumnName`, `FK_ChildTable_ParentTable`, `UQ_TableName_ColumnName`, `CK_TableName_ColumnName`). Cela facilite le débogage et la gestion.
*   **Choisir les bonnes actions de clé étrangère** : Utiliser `ON DELETE` et `ON UPDATE` avec `CASCADE`, `SET NULL`, `RESTRICT` ou `NO ACTION` selon la logique métier. `RESTRICT` (par défaut dans de nombreux SGBD) ou `NO ACTION` sont souvent les plus sûrs pour éviter les suppressions accidentelles.
*   **Éviter les contraintes `CHECK` trop complexes** : Les contraintes `CHECK` peuvent être coûteuses en performance si elles impliquent des sous-requêtes ou des fonctions complexes. Préférer la logique applicative pour les validations complexes.

### Common Mistakes

*   **Oublier les contraintes NOT NULL** : Entraîne des données manquantes et des problèmes de logique métier.
*   **Ne pas utiliser de clés étrangères** : Conduit à des données orphelines et à une perte d'intégrité référentielle, rendant la base de données incohérente.
*   **Contraintes mal nommées ou non nommées** : Rend difficile l'identification et la gestion des contraintes, surtout lors de la suppression ou de la modification.
*   **Dépendre uniquement de la logique applicative** : La logique applicative peut être contournée ou contenir des bugs, ce qui compromet l'intégrité des données. Les contraintes au niveau de la base de données sont la dernière ligne de défense.
*   **Contraintes `CHECK` trop permissives ou trop restrictives** : Une contrainte `CHECK` mal définie peut soit laisser passer des données invalides, soit bloquer des données valides.

### Advanced Techniques

*   **Contraintes différées (Deferred Constraints)** : Certains SGBD (notamment PostgreSQL et Oracle) permettent de différer la vérification des contraintes jusqu'à la fin de la transaction, ce qui est utile pour les opérations complexes impliquant des dépendances circulaires ou des mises à jour en masse.
*   **Contraintes basées sur des fonctions/expressions** : PostgreSQL permet des contraintes `CHECK` basées sur des fonctions ou des expressions complexes, offrant une grande flexibilité.
*   **Contraintes partielles (Partial Constraints)** : PostgreSQL permet de créer des index uniques ou des contraintes `CHECK` qui ne s'appliquent qu'à un sous-ensemble de lignes, en utilisant une clause `WHERE`.

### Real-World Examples

Considérons un système de gestion de bibliothèque :

*   Une table `Books` avec `book_id` comme `PRIMARY KEY` et `ISBN` comme `UNIQUE`.
*   Une table `Authors` avec `author_id` comme `PRIMARY KEY`.
*   Une table `BookAuthors` (table de jonction) avec `book_id` et `author_id` comme `FOREIGN KEY`s vers `Books` et `Authors` respectivement, et une `PRIMARY KEY` composite sur `(book_id, author_id)`.
*   Une contrainte `CHECK` sur la table `Books` pour s'assurer que `publication_year` est une année valide (par exemple, entre 1000 et l'année actuelle).
*   Une contrainte `NOT NULL` sur le titre du livre.

Ces contraintes garantissent que chaque livre a un identifiant unique, que les ISBN sont uniques, que les auteurs et les livres sont correctement liés, et que les données sont sémantiquement valides.

### Performance Considerations

Bien que les contraintes garantissent l'intégrité, elles peuvent avoir un impact sur les performances :

*   **Coût d'écriture** : Les opérations `INSERT`, `UPDATE`, `DELETE` sont plus lentes car le SGBD doit vérifier toutes les contraintes applicables. Les index uniques, en particulier, doivent être mis à jour et vérifiés.
*   **Bénéfices de lecture** : Les index créés par les clés primaires et uniques améliorent considérablement les performances des requêtes `SELECT` qui utilisent ces colonnes dans leurs clauses `WHERE` ou `JOIN`.
*   **Contraintes `CHECK` complexes** : Les contraintes `CHECK` qui exécutent des fonctions ou des sous-requêtes peuvent être coûteuses. Il est préférable de les garder simples ou de les déplacer vers la logique applicative si elles sont trop gourmandes en ressources.

### Scalability Considerations

Dans les architectures distribuées ou hautement évolutives, la gestion des contraintes peut devenir complexe :

*   **Sharding** : Avec le sharding, les contraintes de clé étrangère entre les shards sont difficiles à maintenir au niveau de la base de données. Souvent, l'intégrité référentielle est gérée au niveau de l'application ou via des mécanismes de cohérence éventuelle.
*   **Réplication** : Les contraintes sont généralement répliquées avec les données, assurant la cohérence sur les réplicas. Cependant, dans les architectures multi-maîtres, les conflits de contraintes uniques peuvent survenir et nécessiter une résolution spécifique.
*   **Contraintes distribuées** : L'application de contraintes uniques ou référentielles sur des données réparties sur plusieurs nœuds est un défi majeur et est souvent gérée par des systèmes de coordination distribués ou par la logique applicative.

### Security Considerations

Les contraintes jouent un rôle indirect mais important dans la sécurité :

*   **Prévention des données invalides** : En empêchant l'insertion de données malformées ou hors limites, les contraintes réduisent la surface d'attaque pour certaines vulnérabilités (par exemple, des valeurs numériques trop grandes qui pourraient causer des débordements).
*   **Intégrité des données** : En garantissant la cohérence des données, les contraintes aident à maintenir la fiabilité des informations, ce qui est essentiel pour la sécurité des systèmes qui s'appuient sur ces données.
*   **Injections SQL** : Bien que les contraintes ne préviennent pas directement les injections SQL, elles peuvent limiter les dégâts en rejetant les données qui ne respectent pas les règles de domaine ou de format attendues.

### Production Recommendations

*   **Surveillance des violations de contraintes** : Mettre en place une surveillance pour détecter et alerter en cas de violations de contraintes. Cela peut indiquer des bugs applicatifs ou des tentatives d'insertion de données malveillantes.
*   **Tests rigoureux** : Tester minutieusement toutes les contraintes lors du développement pour s'assurer qu'elles se comportent comme prévu et qu'elles ne bloquent pas les opérations légitimes.
*   **Documentation** : Documenter clairement toutes les contraintes et leur objectif pour faciliter la maintenance et la compréhension du schéma de la base de données.
*   **Performance Tuning** : Examiner les plans d'exécution des requêtes qui modifient les données pour identifier les goulots d'étranglement liés à la vérification des contraintes et optimiser si nécessaire.

### Official References

*   **PostgreSQL** :
    *   [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
    *   [Primary Keys](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-PRIMARY-KEYS)
    *   [Foreign Keys](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FOREIGN-KEYS)
*   **MySQL** :
    *   [Constraints](https://dev.mysql.com/doc/refman/8.0/en/constraints.html)
    *   [Primary Keys](https://dev.mysql.com/doc/refman/8.0/en/primary-key-optimization.html)
    *   [Foreign Keys](https://dev.mysql.com/doc/refman/8.0/en/foreign-key-constraints.html)
*   **SQL Server** :
    *   [Unique Constraints and Check Constraints](https://learn.microsoft.com/en-us/sql/relational-databases/tables/unique-constraints-and-check-constraints)
    *   [Primary and Foreign Key Constraints](https://learn.microsoft.com/en-us/sql/relational-databases/tables/primary-and-foreign-key-constraints)
*   **Oracle** :
    *   [Managing Integrity Constraints](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Constraints.html)
    *   [Primary Keys](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Constraints.html#GUID-35439401-0730-413F-930B-77114131497C)
    *   [Foreign Keys](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/Constraints.html#GUID-0021620C-445B-444F-943C-30230327317E)
*   **SQLite** :
    *   [Constraints](https://www.sqlite.org/lang_createtable.html#constraints)
    *   [Foreign Key Support](https://www.sqlite.org/foreignkeys.html)
*   **ISO/ANSI SQL Standards** : Les standards ne sont pas disponibles publiquement gratuitement, mais les documentations des SGBD ci-dessus s'y réfèrent constamment.
