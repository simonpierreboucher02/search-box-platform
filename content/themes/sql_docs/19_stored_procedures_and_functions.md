# SQL
## Stored Procedures and Functions

### Overview
Les **procédures stockées** et les **fonctions** sont des blocs de code SQL précompilés et stockés dans la base de données. Ils permettent d'encapsuler une logique métier complexe, d'améliorer les performances en réduisant le trafic réseau et en permettant la réutilisation du code, et de renforcer la sécurité en contrôlant l'accès aux données sous-jacentes. Bien que souvent regroupées, il existe des distinctions fondamentales entre les procédures stockées et les fonctions, notamment en ce qui concerne leur capacité à retourner des valeurs, à manipuler l'état de la base de données et leur utilisation dans les requêtes SQL.

Historiquement, l'introduction des procédures stockées et des fonctions a marqué une évolution significative dans la gestion des bases de données relationnelles, offrant aux développeurs des outils puissants pour étendre les capacités du langage SQL standard. Elles sont devenues un pilier des applications d'entreprise, facilitant la maintenance, la modularité et l'optimisation des opérations de base de données. Les standards ISO/ANSI SQL ont progressivement intégré des concepts liés aux routines persistantes, bien que chaque système de gestion de base de données (SGBD) ait développé ses propres implémentations et extensions spécifiques, conduisant à des variations syntaxiques et comportementales notables.

Ce document explorera en profondeur les aspects fondamentaux, les mécanismes internes, les meilleures pratiques et les considérations avancées relatives aux procédures stockées et aux fonctions, en mettant en lumière les spécificités de **PostgreSQL**, **MySQL**, **Oracle**, **SQL Server** et **SQLite**.

### Core Concepts

Les **procédures stockées** (Stored Procedures) et les **fonctions** (Functions) sont des sous-programmes qui peuvent être définis, stockés et exécutés directement au sein d'un SGBD. Leur objectif principal est de permettre la réutilisation du code, d'améliorer la performance et de renforcer la sécurité.

#### Procédures Stockées

Une **procédure stockée** est un ensemble d'instructions SQL et de logique de programmation (comme des boucles, des conditions, des déclarations de variables) qui est compilé et stocké dans la base de données. Les procédures stockées sont généralement utilisées pour effectuer des tâches qui impliquent la modification de l'état de la base de données, telles que l'insertion, la mise à jour ou la suppression de données. Elles peuvent accepter des paramètres d'entrée et de sortie, mais ne sont pas obligées de retourner une valeur unique. Elles sont appelées à l'aide d'une instruction `CALL` ou `EXECUTE` (selon le SGBD).

**Caractéristiques clés des procédures stockées :**
*   Peuvent effectuer des opérations DML (Data Manipulation Language) et DDL (Data Definition Language).
*   Peuvent avoir des paramètres d'entrée (`IN`), de sortie (`OUT`) et d'entrée/sortie (`INOUT`).
*   Ne sont pas obligées de retourner une valeur.
*   Ne peuvent pas être utilisées directement dans une clause `SELECT`, `WHERE` ou `HAVING` d'une requête SQL.
*   Sont souvent utilisées pour des tâches transactionnelles ou des processus métier complexes.

#### Fonctions

Une **fonction** est également un bloc de code SQL et de logique de programmation stocké dans la base de données, mais elle est conçue pour calculer et retourner une seule valeur scalaire ou une table de résultats. Les fonctions sont généralement utilisées pour des calculs ou des requêtes qui ne modifient pas l'état de la base de données (fonctions déterministes). Elles peuvent être utilisées dans des expressions SQL, des clauses `SELECT`, `WHERE`, `HAVING` et `ORDER BY`.

**Caractéristiques clés des fonctions :**
*   Doivent retourner une seule valeur scalaire ou une table (fonctions table).
*   Ne devraient idéalement pas effectuer d'opérations DML (lecture seule).
*   Peuvent avoir des paramètres d'entrée (`IN`) mais pas de paramètres de sortie ou d'entrée/sortie.
*   Peuvent être utilisées directement dans des requêtes SQL comme n'importe quelle autre fonction intégrée (par exemple, `SUM()`, `AVG()`).
*   Sont souvent utilisées pour des calculs, des transformations de données ou des filtres complexes.

#### Différences Fondamentales

La distinction la plus cruciale réside dans leur utilisation et leur comportement transactionnel. Les procédures stockées sont plus flexibles en termes d'opérations DML et de gestion des transactions, tandis que les fonctions sont conçues pour être plus pures, agissant comme des expressions dans les requêtes. Le tableau suivant résume les principales différences :

| Caractéristique           | Procédure Stockée                               | Fonction                                              |
| :------------------------ | :---------------------------------------------- | :---------------------------------------------------- |
| **Retour de valeur**      | Optionnel, peut retourner plusieurs valeurs via paramètres OUT ou des jeux de résultats | Obligatoire, retourne une seule valeur scalaire ou une table |
| **Modification de données** | Oui (DML, DDL)                                  | Non (idéalement, lecture seule)                       |
| **Utilisation dans SQL**  | Appelée via `CALL` ou `EXECUTE`                 | Utilisée dans les expressions SQL (`SELECT`, `WHERE`, etc.) |
| **Paramètres**            | `IN`, `OUT`, `INOUT`                            | `IN` seulement                                        |
| **Gestion des transactions** | Peut gérer des transactions (`COMMIT`, `ROLLBACK`) | Ne devrait pas gérer de transactions (dépend du SGBD) |
| **Type de fonction**      | N/A                                             | Scalaire ou Table                                     |

Ces concepts de base sont essentiels pour comprendre comment et quand utiliser chaque type de routine dans un environnement de base de données.

### Terminology

Pour une compréhension approfondie des procédures stockées et des fonctions, il est crucial de maîtriser la terminologie associée :

*   **Routine Persistante (Persistent Routine)** : Terme générique englobant les procédures stockées et les fonctions, indiquant qu'elles sont stockées de manière permanente dans le schéma de la base de données.

*   **Paramètre (Parameter)** : Variable utilisée pour passer des valeurs à une procédure ou une fonction, ou pour en récupérer. On distingue :
    *   **Paramètre d'entrée (IN Parameter)** : Reçoit une valeur de l'appelant. La routine ne peut pas modifier cette valeur pour l'appelant.
    *   **Paramètre de sortie (OUT Parameter)** : La routine affecte une valeur à ce paramètre, qui est ensuite renvoyée à l'appelant.
    *   **Paramètre d'entrée/sortie (INOUT Parameter)** : Reçoit une valeur de l'appelant et peut être modifié par la routine, la nouvelle valeur étant renvoyée à l'appelant.

*   **Valeur de retour (Return Value)** : La valeur unique qu'une fonction est obligée de produire. Pour les procédures stockées, cela peut faire référence à un code de statut ou à un jeu de résultats.

*   **Jeu de résultats (Result Set)** : Ensemble de lignes et de colonnes retourné par une instruction `SELECT` au sein d'une procédure stockée ou d'une fonction table.

*   **Déterministe (Deterministic)** : Une routine est déterministe si elle retourne toujours le même résultat pour les mêmes entrées, et ne produit aucun effet de bord (modification de l'état de la base de données ou du système). Les fonctions sont souvent conçues pour être déterministes.

*   **Non-déterministe (Non-Deterministic)** : Une routine est non-déterministe si elle peut retourner des résultats différents pour les mêmes entrées (par exemple, si elle utilise la date/heure actuelle ou des valeurs aléatoires) ou si elle a des effets de bord.

*   **Effet de bord (Side Effect)** : Toute modification de l'état de la base de données ou du système qui se produit en dehors de la valeur de retour explicite d'une routine. Les procédures stockées peuvent avoir des effets de bord, tandis que les fonctions devraient les éviter.

*   **Schéma (Schema)** : Collection d'objets de base de données (tables, vues, index, procédures, fonctions) appartenant à un utilisateur ou à un groupe d'utilisateurs. Les routines sont généralement associées à un schéma.

*   **Corps de la routine (Routine Body)** : Le code SQL et la logique de programmation qui définissent le comportement de la procédure stockée ou de la fonction.

*   **Surcharge (Overloading)** : La capacité de définir plusieurs procédures ou fonctions avec le même nom mais des signatures de paramètres différentes (nombre, type ou ordre des paramètres). Tous les SGBD ne supportent pas la surcharge.

*   **Sécurité du définisseur (Definer's Rights)** : La routine s'exécute avec les privilèges de l'utilisateur qui l'a créée. C'est un modèle de sécurité courant pour les routines.

*   **Sécurité de l'appelant (Invoker's Rights)** : La routine s'exécute avec les privilèges de l'utilisateur qui l'appelle. Ce modèle offre plus de flexibilité mais peut nécessiter une gestion plus fine des privilèges.

*   **Langage de programmation procédural (Procedural Language)** : Langage étendant SQL avec des constructions de programmation (variables, boucles, conditions) pour écrire des routines. Exemples : PL/pgSQL (PostgreSQL), PL/SQL (Oracle), T-SQL (SQL Server).

Cette terminologie est fondamentale pour discuter et implémenter correctement les routines persistantes dans n'importe quel environnement SQL.

### Relational Theory

Bien que les procédures stockées et les fonctions soient des extensions procédurales au langage SQL déclaratif, leurs fondements théoriques sont ancrés dans la **théorie relationnelle** des bases de données. La théorie relationnelle, introduite par Edgar F. Codd, est basée sur la logique du premier ordre et la théorie des ensembles, et définit comment les données sont structurées et manipulées.

Les procédures stockées et les fonctions opèrent sur des données organisées en **relations** (tables), composées d'**attributs** (colonnes) et de **tuples** (lignes). Leurs opérations, même si elles sont exprimées de manière procédurale, visent à maintenir l'**intégrité référentielle** et l'**intégrité des entités**, qui sont des piliers de la théorie relationnelle. Par exemple, une procédure stockée qui insère des données dans une table liée doit s'assurer que les clés étrangères sont valides, respectant ainsi l'intégrité référentielle.

Les fonctions, en particulier les fonctions scalaires, peuvent être vues comme des opérateurs qui transforment des valeurs atomiques ou des tuples en d'autres valeurs atomiques, sans altérer l'état des relations sous-jacentes. Les fonctions table, quant à elles, génèrent de nouvelles relations (tables) à partir d'entrées, agissant comme des opérateurs relationnels qui produisent un résultat conforme au modèle relationnel.

Cependant, l'aspect procédural des routines introduit une divergence par rapport à la pureté déclarative du modèle relationnel. Alors que SQL standard est un langage déclaratif où l'utilisateur spécifie *ce qu'il veut* sans dicter *comment l'obtenir*, les procédures stockées et les fonctions permettent de spécifier une séquence d'opérations, introduisant ainsi un élément impératif. Cette capacité à contrôler le flux d'exécution et à encapsuler des logiques complexes est ce qui rend les routines si puissantes, mais elle doit être utilisée avec une compréhension claire de ses implications sur la conformité au modèle relationnel et la maintenabilité du code.

En résumé, bien que les routines étendent SQL au-delà de sa nature purement déclarative, elles sont conçues pour interagir avec et manipuler des données qui adhèrent strictement aux principes de la théorie relationnelle. Leur efficacité dépend de la manière dont elles sont utilisées pour préserver et exploiter la structure relationnelle des données.

### Internal Database Mechanisms

Les procédures stockées et les fonctions, une fois définies, sont stockées sous forme compilée ou interprétée au sein du catalogue système de la base de données. Leurs mécanismes internes varient considérablement entre les SGBD, influençant leur performance et leur comportement.

#### Stockage et Compilation

*   **Stockage** : Les définitions des routines sont stockées dans des tables système (par exemple, `pg_proc` dans PostgreSQL, `sys.procedures` et `sys.sql_modules` dans SQL Server, `INFORMATION_SCHEMA.ROUTINES` dans MySQL). Ces tables contiennent le code source, les métadonnées (paramètres, type de retour, propriétaire, etc.) et parfois une représentation pré-compilée.

*   **Compilation/Interprétation** :
    *   **SQL Server et Oracle** : Ces SGBD compilent généralement les procédures et fonctions en un plan d'exécution binaire ou un pseudo-code lors de leur création ou de leur première exécution. Ce plan est ensuite mis en cache. Cela réduit le temps de parsing et d'optimisation lors des exécutions ultérieures, contribuant à de meilleures performances. Les modifications du schéma des objets référencés peuvent invalider le plan mis en cache, nécessitant une re-compilation automatique.
    *   **PostgreSQL** : Les fonctions et procédures PL/pgSQL sont compilées en bytecode lors de leur première exécution dans une session. Ce bytecode est ensuite exécuté par une machine virtuelle interne. Cela offre un bon équilibre entre performance et flexibilité.
    *   **MySQL** : Les routines sont stockées sous forme de texte et sont généralement interprétées à chaque exécution. Bien que des optimisations soient appliquées, cela peut être moins performant que les approches compilées pour des routines complexes. Depuis MySQL 5.7, le cache de requêtes pour les procédures stockées a été supprimé, ce qui signifie que chaque exécution est traitée comme une nouvelle requête.
    *   **SQLite** : SQLite n'a pas de support natif pour les procédures stockées ou les fonctions définies par l'utilisateur en SQL. Les fonctionnalités similaires sont généralement implémentées au niveau de l'application ou via des extensions C/C++.

#### Contexte d'Exécution et Mémoire

Lorsqu'une routine est exécutée, elle opère dans un **contexte d'exécution** spécifique. Ce contexte inclut :

*   **Variables locales** : Chaque exécution d'une routine alloue de la mémoire pour ses variables locales. Cette mémoire est libérée à la fin de l'exécution.
*   **Pile d'appels** : Les appels imbriqués de routines sont gérés via une pile d'appels, similaire aux langages de programmation traditionnels.
*   **Gestion des transactions** : Les routines peuvent participer à des transactions existantes ou en démarrer de nouvelles. La gestion des `COMMIT` et `ROLLBACK` au sein des routines est cruciale et varie selon le SGBD et le type de routine (les fonctions ont souvent des restrictions plus strictes).

#### Optimiseur de Requêtes

L'**optimiseur de requêtes** joue un rôle essentiel dans la performance des routines. Pour les SGBD qui compilent les routines, l'optimiseur analyse le code SQL à l'intérieur de la routine et génère un plan d'exécution optimal. Cependant, l'optimiseur peut avoir des difficultés avec les routines complexes, notamment celles qui utilisent des boucles ou des logiques conditionnelles, car il ne peut pas toujours prédire les chemins d'exécution ou les volumes de données. C'est pourquoi l'écriture de SQL efficace *à l'intérieur* des routines est primordiale.

*   **Paramètres et Plans d'Exécution** : Un défi courant est le 
« **parameter sniffing** » (reniflage de paramètres), où l'optimiseur crée un plan d'exécution basé sur les valeurs des paramètres lors de la première exécution. Si les valeurs des paramètres varient considérablement lors des exécutions ultérieures, le plan optimisé pour la première exécution peut devenir sous-optimal. Des techniques comme `OPTION (RECOMPILE)` (SQL Server) ou l'utilisation de variables locales peuvent aider à atténuer ce problème.

#### Verrous et Concurrence

Les routines, en accédant et en modifiant des données, sont soumises aux mécanismes de **verrouillage** et de **contrôle de concurrence** du SGBD. Une procédure stockée effectuant des mises à jour intensives peut entraîner des blocages si elle n'est pas conçue avec soin. Les fonctions, étant généralement de lecture seule, ont moins d'impact sur la concurrence, mais une fonction qui accède à des données non versionnées ou qui est non-déterministe peut toujours affecter les performances et la cohérence.

En comprenant ces mécanismes internes, les développeurs peuvent concevoir des procédures stockées et des fonctions plus efficaces et robustes, adaptées aux spécificités de leur SGBD.

### Query Behavior

Le comportement des requêtes impliquant des procédures stockées et des fonctions diffère significativement de celui des requêtes SQL déclaratives directes. Comprendre ce cycle de vie est essentiel pour l'optimisation et le débogage.

#### Cycle de Vie d'une Procédure Stockée

1.  **Appel** : Une procédure stockée est appelée explicitement via une instruction `CALL` (standard SQL, MySQL, PostgreSQL, Oracle) ou `EXECUTE` (SQL Server). Les paramètres sont passés à ce stade.
2.  **Résolution du nom** : Le SGBD localise la procédure stockée dans le catalogue système.
3.  **Compilation/Interprétation** : Si la procédure n'est pas déjà compilée ou si son plan est invalidé, le SGBD compile ou interprète le code SQL interne. Cela inclut le parsing, la validation syntaxique et sémantique, et l'optimisation des requêtes individuelles au sein de la procédure.
4.  **Exécution** : Le SGBD exécute les instructions SQL et la logique procédurale séquentiellement. Chaque instruction SQL au sein de la procédure est traitée comme une requête distincte par l'optimiseur, bien que le contexte de la procédure puisse influencer les plans d'exécution (par exemple, via le « parameter sniffing »).
5.  **Retour** : La procédure peut retourner des jeux de résultats, des valeurs via des paramètres `OUT`, ou un code de statut.

#### Cycle de Vie d'une Fonction

1.  **Appel** : Une fonction est appelée comme partie d'une expression dans une requête SQL (par exemple, dans `SELECT`, `WHERE`, `HAVING`, `ORDER BY`). Les paramètres sont passés.
2.  **Résolution du nom** : Le SGBD localise la fonction.
3.  **Compilation/Interprétation** : Similaire aux procédures, la fonction est compilée ou interprétée. Étant donné que les fonctions sont souvent utilisées dans des requêtes plus larges, leur compilation est intégrée au processus d'optimisation de la requête englobante.
4.  **Exécution** : La fonction est exécutée pour chaque ligne ou groupe de lignes où elle est appelée, selon son contexte. Pour les fonctions scalaires, elle retourne une valeur unique. Pour les fonctions table, elle retourne un jeu de résultats qui peut être joint à d'autres tables.
5.  **Intégration dans la requête** : La valeur ou le jeu de résultats de la fonction est intégré dans le plan d'exécution de la requête principale.

#### Différences de Comportement des Requêtes par SGBD

| Caractéristique             | PostgreSQL (PL/pgSQL)                                 | MySQL (SQL/PSM)                                         | SQL Server (T-SQL)                                      | Oracle (PL/SQL)                                         | SQLite                                                |
| :-------------------------- | :---------------------------------------------------- | :------------------------------------------------------ | :------------------------------------------------------ | :------------------------------------------------------ | :---------------------------------------------------- |
| **Appel Procédure**         | `CALL proc_name(...)` ou `SELECT proc_name(...)` (pour les fonctions qui ne retournent pas de table) | `CALL proc_name(...)`                                   | `EXEC proc_name(...)` ou `EXECUTE proc_name(...)`       | `CALL proc_name(...)` ou `EXEC proc_name(...)`          | N/A (via extensions ou application)                   |
| **Appel Fonction**          | `SELECT func_name(...)`                               | `SELECT func_name(...)`                                 | `SELECT dbo.func_name(...)`                             | `SELECT func_name(...) FROM DUAL` ou dans une requête  | N/A (via extensions ou application)                   |
| **Optimisation**            | Compilation en bytecode, optimisation des requêtes internes | Interprétation, optimisation des requêtes internes     | Compilation en plan d'exécution, réutilisation du plan | Compilation en code P-code, réutilisation du plan       | N/A                                                   |
| **Effets de bord Fonctions** | Restreints (fonctions `VOLATILE`, `STABLE`, `IMMUTABLE`) | Permis mais déconseillés, peuvent affecter l'optimisation | Permis mais déconseillés, peuvent affecter l'optimisation | Permis mais déconseillés, peuvent affecter l'optimisation | N/A                                                   |

Il est crucial de noter que l'utilisation de fonctions avec des effets de bord dans des requêtes SQL peut entraîner des comportements imprévisibles et des problèmes de performance, car l'optimiseur de requêtes peut exécuter la fonction plusieurs fois ou dans un ordre inattendu. Les SGBD comme PostgreSQL tentent de limiter cela en classifiant les fonctions (IMMUTABLE, STABLE, VOLATILE) pour aider l'optimiseur.

### Common Workflows

Les procédures stockées et les fonctions sont utilisées dans une multitude de scénarios pour rationaliser les opérations de base de données et implémenter la logique métier. Voici quelques-uns des flux de travail les plus courants :

#### 1. Encapsulation de la Logique Métier Complexe

L'un des usages les plus fréquents est d'encapsuler des règles métier complexes qui impliquent plusieurs opérations sur différentes tables. Au lieu d'écrire la même logique dans chaque application cliente, elle est centralisée dans une procédure stockée.

**Exemple (SQL Server - T-SQL) :**
```sql
CREATE PROCEDURE dbo.TransferFunds
    @SenderAccountId INT,
    @ReceiverAccountId INT,
    @Amount DECIMAL(18, 2)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        -- Vérifier le solde de l'expéditeur
        IF (SELECT Balance FROM Accounts WHERE AccountId = @SenderAccountId) < @Amount
        BEGIN
            RAISERROR('Solde insuffisant pour le transfert.', 16, 1);
        END;

        -- Débiter l'expéditeur
        UPDATE Accounts
        SET Balance = Balance - @Amount
        WHERE AccountId = @SenderAccountId;

        -- Créditer le destinataire
        UPDATE Accounts
        SET Balance = Balance + @Amount
        WHERE AccountId = @ReceiverAccountId;

        -- Enregistrer la transaction
        INSERT INTO Transactions (SenderAccountId, ReceiverAccountId, Amount, TransactionDate)
        VALUES (@SenderAccountId, @ReceiverAccountId, @Amount, GETDATE());

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        DECLARE @ErrorMessage NVARCHAR(4000) = ERROR_MESSAGE();
        DECLARE @ErrorSeverity INT = ERROR_SEVERITY();
        DECLARE @ErrorState INT = ERROR_STATE();

        RAISERROR(@ErrorMessage, @ErrorSeverity, @ErrorState);
    END CATCH;
END;
```

**Explication :** Cette procédure `TransferFunds` gère une transaction bancaire complète, incluant la vérification du solde, le débit, le crédit et l'enregistrement de la transaction. Elle assure l'atomicité de l'opération grâce à un bloc `BEGIN TRANSACTION`/`COMMIT TRANSACTION`/`ROLLBACK TRANSACTION`.

#### 2. Audit et Journalisation

Les procédures stockées sont idéales pour implémenter des mécanismes d'audit, où chaque modification de données doit être enregistrée dans une table de journalisation.

**Exemple (PostgreSQL - PL/pgSQL) :**
```sql
CREATE OR REPLACE FUNCTION log_account_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'DELETE') THEN
        INSERT INTO account_audit (account_id, old_balance, change_type, changed_by, changed_at)
        VALUES (OLD.account_id, OLD.balance, 'DELETE', current_user, NOW());
        RETURN OLD;
    ELSIF (TG_OP = 'UPDATE') THEN
        INSERT INTO account_audit (account_id, old_balance, new_balance, change_type, changed_by, changed_at)
        VALUES (NEW.account_id, OLD.balance, NEW.balance, 'UPDATE', current_user, NOW());
        RETURN NEW;
    ELSIF (TG_OP = 'INSERT') THEN
        INSERT INTO account_audit (account_id, new_balance, change_type, changed_by, changed_at)
        VALUES (NEW.account_id, NEW.balance, 'INSERT', current_user, NOW());
        RETURN NEW;
    END IF;
    RETURN NULL; -- Cette ligne ne devrait jamais être atteinte
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER account_changes_trigger
AFTER INSERT OR UPDATE OR DELETE ON accounts
FOR EACH ROW EXECUTE FUNCTION log_account_changes();
```

**Explication :** Ici, une fonction PL/pgSQL est utilisée comme *trigger* pour enregistrer toutes les modifications (INSERT, UPDATE, DELETE) sur la table `accounts` dans une table `account_audit`. C'est un exemple de fonction qui, bien que ne retournant pas de valeur directement à l'appelant, a un effet de bord contrôlé dans le cadre d'un trigger.

#### 3. Rapports et Agrégations Personnalisés

Les fonctions peuvent être utilisées pour créer des agrégations ou des calculs complexes qui ne sont pas facilement réalisables avec les fonctions SQL standard, ou pour simplifier des requêtes de rapports.

**Exemple (MySQL - SQL/PSM) :**
```sql
DELIMITER //

CREATE FUNCTION CalculateTotalOrderValue (order_id INT)
RETURNS DECIMAL(10, 2)
READS SQL DATA
BEGIN
    DECLARE total_value DECIMAL(10, 2);
    SELECT SUM(quantity * price)
    INTO total_value
    FROM OrderItems
    WHERE OrderId = order_id;
    RETURN total_value;
END //

DELIMITER ;

-- Utilisation de la fonction dans une requête
SELECT OrderId, OrderDate, CalculateTotalOrderValue(OrderId) AS TotalValue
FROM Orders
WHERE OrderDate >= '2023-01-01';
```

**Explication :** La fonction `CalculateTotalOrderValue` calcule la valeur totale d'une commande spécifique en agrégeant les prix des articles. Elle est ensuite utilisée directement dans une clause `SELECT` pour enrichir les résultats d'une requête sur les commandes.

#### 4. Gestion des Séquences et Identifiants Uniques

Bien que les colonnes `AUTO_INCREMENT` ou `SERIAL` soient courantes, les procédures ou fonctions peuvent être utilisées pour gérer des séquences plus complexes ou des identifiants basés sur une logique métier spécifique.

**Exemple (Oracle - PL/SQL) :**
```sql
CREATE OR REPLACE FUNCTION GetNextInvoiceNumber
RETURN VARCHAR2
IS
    v_year VARCHAR2(4) := TO_CHAR(SYSDATE, 'YYYY');
    v_seq_val NUMBER;
BEGIN
    -- Assumer l'existence d'une séquence 'invoice_seq'
    SELECT invoice_seq.NEXTVAL INTO v_seq_val FROM DUAL;
    RETURN 'INV-' || v_year || '-' || LPAD(v_seq_val, 6, '0');
END;
/

-- Utilisation lors de l'insertion
INSERT INTO Invoices (InvoiceId, CustomerId, InvoiceDate)
VALUES (GetNextInvoiceNumber(), 101, SYSDATE);
```

**Explication :** Cette fonction Oracle génère un numéro de facture unique au format `INV-YYYY-######` en utilisant une séquence et la date actuelle. Elle est appelée directement lors de l'insertion d'une nouvelle facture.

#### 5. Sécurité et Contrôle d'Accès Granulaire

Les procédures stockées peuvent être utilisées pour fournir un accès contrôlé aux données sous-jacentes. Au lieu d'accorder des privilèges `SELECT`, `INSERT`, `UPDATE`, `DELETE` directement sur les tables, les utilisateurs reçoivent uniquement des privilèges `EXECUTE` sur les procédures stockées qui effectuent ces opérations. Cela permet de masquer la structure de la base de données et d'appliquer des règles de sécurité au niveau de la logique.

**Exemple (PostgreSQL - PL/pgSQL) :**
```sql
CREATE FUNCTION get_customer_details(p_customer_id INT)
RETURNS TABLE (customer_id INT, customer_name VARCHAR, email VARCHAR)
AS $$
BEGIN
    RETURN QUERY SELECT c.customer_id, c.customer_name, c.email
                 FROM Customers c
                 WHERE c.customer_id = p_customer_id
                   AND EXISTS (SELECT 1 FROM UserPermissions up WHERE up.user_id = current_user AND up.can_view_customers = TRUE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- L'utilisateur 'app_user' n'a pas de SELECT sur la table Customers, mais peut exécuter la fonction.
GRANT EXECUTE ON FUNCTION get_customer_details(INT) TO app_user;
```

**Explication :** La fonction `get_customer_details` retourne les détails d'un client uniquement si l'utilisateur appelant a la permission `can_view_customers`. L'attribut `SECURITY DEFINER` permet à la fonction de s'exécuter avec les privilèges de son créateur (qui a accès à `Customers`), tout en appliquant la logique de permission pour l'appelant. Cela offre un contrôle d'accès très fin.

Ces exemples illustrent la polyvalence des procédures stockées et des fonctions dans la gestion des bases de données modernes, permettant de construire des systèmes robustes, performants et sécurisés.

### Best Practices

L'utilisation efficace des procédures stockées et des fonctions repose sur l'adhésion à un ensemble de meilleures pratiques qui garantissent la performance, la maintenabilité et la sécurité.

#### 1. Modularité et Réutilisation

*   **Découper la logique** : Évitez les routines monolithiques. Décomposez les tâches complexes en routines plus petites et modulaires, chacune ayant une responsabilité unique. Cela facilite le test, le débogage et la réutilisation.
*   **Réutiliser le code** : Identifiez les blocs de code qui sont répétés dans plusieurs routines ou applications et encapsulez-les dans une fonction ou une procédure stockée. Cela réduit la duplication de code et améliore la cohérence.

#### 2. Gestion des Erreurs et des Transactions

*   **Utiliser des blocs `TRY...CATCH`** : Implémentez systématiquement la gestion des erreurs pour intercepter les exceptions et fournir des messages d'erreur significatifs. Cela est crucial pour la robustesse des applications.
    *   **SQL Server (T-SQL)** : `BEGIN TRY...END TRY BEGIN CATCH...END CATCH`
    *   **Oracle (PL/SQL)** : `EXCEPTION WHEN OTHERS THEN...`
    *   **PostgreSQL (PL/pgSQL)** : `BEGIN...EXCEPTION WHEN OTHERS THEN...END`
*   **Gérer les transactions explicitement** : Pour les procédures stockées qui modifient des données, utilisez `BEGIN TRANSACTION`, `COMMIT TRANSACTION` et `ROLLBACK TRANSACTION` pour garantir l'atomicité des opérations. Assurez-vous de gérer les cas où une transaction est déjà ouverte.

#### 3. Performance et Optimisation

*   **Éviter les curseurs** : Dans la mesure du possible, privilégiez les opérations basées sur des ensembles (set-based operations) plutôt que les curseurs (row-by-row processing), qui sont généralement moins performants.
*   **Minimiser les effets de bord dans les fonctions** : Les fonctions devraient être aussi pures que possible (déterministes et sans effets de bord) pour permettre à l'optimiseur de requêtes de les utiliser efficacement. Si une fonction doit avoir des effets de bord, soyez conscient des implications sur la performance et la concurrence.
*   **Utiliser des index appropriés** : Assurez-vous que les requêtes au sein des routines utilisent des index pertinents pour accélérer l'accès aux données.
*   **Gérer le « parameter sniffing »** : Pour les procédures stockées, si le plan d'exécution est sous-optimal pour certaines valeurs de paramètres, envisagez des techniques comme `OPTION (RECOMPILE)` (SQL Server) ou l'utilisation de variables locales pour forcer une nouvelle compilation du plan.
*   **Limiter la complexité** : Des routines trop complexes peuvent être difficiles à optimiser pour le SGBD et à maintenir pour les développeurs.

#### 4. Sécurité

*   **Principe du moindre privilège** : Accordez uniquement les privilèges nécessaires pour exécuter une routine. N'accordez pas de privilèges directs sur les tables si une procédure stockée peut servir d'interface.
*   **Utiliser `SECURITY DEFINER` ou `EXECUTE AS` avec prudence** : Ces options permettent à une routine de s'exécuter avec les privilèges de son créateur ou d'un autre utilisateur. Elles sont puissantes pour le contrôle d'accès granulaire mais doivent être utilisées avec une compréhension complète des risques de sécurité (par exemple, injection SQL si les entrées ne sont pas validées).
*   **Valider les entrées** : Toujours valider et nettoyer les paramètres d'entrée pour prévenir les attaques par injection SQL et d'autres vulnérabilités.

#### 5. Documentation et Nommage

*   **Nommage clair et cohérent** : Utilisez des conventions de nommage claires et cohérentes pour les routines et leurs paramètres (par exemple, `usp_` pour les procédures stockées, `ufn_` pour les fonctions, `p_` pour les paramètres). Cela améliore la lisibilité et la maintenabilité.
*   **Commentaires internes** : Documentez le but de la routine, ses paramètres, sa logique et tout comportement inattendu directement dans le code.

#### 6. Tests

*   **Tester unitairement** : Testez chaque routine de manière isolée pour vérifier son comportement attendu dans différents scénarios, y compris les cas limites et les erreurs.
*   **Tester l'intégration** : Vérifiez que les routines fonctionnent correctement lorsqu'elles sont intégrées dans l'application ou avec d'autres routines.

En suivant ces meilleures pratiques, les développeurs peuvent maximiser les avantages des procédures stockées et des fonctions tout en minimisant les pièges potentiels.

### Common Mistakes

Malgré leurs avantages, les procédures stockées et les fonctions sont souvent mal utilisées, ce qui peut entraîner des problèmes de performance, de maintenabilité et de sécurité. Voici une liste des erreurs courantes et comment les éviter :

#### 1. Abus des Curseurs

**Erreur :** Utiliser des curseurs pour traiter les lignes une par une alors que des opérations basées sur des ensembles (set-based operations) pourraient être utilisées.

**Pourquoi c'est une erreur :** Les curseurs sont généralement très inefficaces et consomment beaucoup de ressources (CPU, mémoire, I/O) car ils forcent le SGBD à traiter les données de manière séquentielle plutôt que parallèle. Ils peuvent entraîner des blocages et des dégradations de performance significatives.

**Comment l'éviter :** Privilégiez toujours les instructions `INSERT`, `UPDATE`, `DELETE` avec des clauses `WHERE` et `JOIN` pour manipuler des ensembles de données. Utilisez des CTE (Common Table Expressions), des tables temporaires ou des variables de table pour décomposer des logiques complexes en étapes basées sur des ensembles.

#### 2. Ignorer la Gestion des Erreurs et des Transactions

**Erreur :** Ne pas inclure de blocs `TRY...CATCH` ou de gestion explicite des transactions (`BEGIN TRANSACTION`, `COMMIT`, `ROLLBACK`) dans les procédures stockées qui modifient des données.

**Pourquoi c'est une erreur :** Une erreur non gérée peut laisser la base de données dans un état incohérent, ou une transaction non validée peut entraîner des blocages persistants et une consommation excessive de ressources. Sans gestion des erreurs, le débogage est également beaucoup plus difficile.

**Comment l'éviter :** Implémentez toujours une gestion robuste des erreurs et des transactions. Assurez-vous que toutes les modifications de données au sein d'une procédure stockée sont atomiques (tout ou rien).

#### 3. Fonctions avec Effets de Bord Non Contrôlés

**Erreur :** Créer des fonctions qui modifient l'état de la base de données (DML) ou qui sont non-déterministes sans une justification solide et une compréhension des conséquences.

**Pourquoi c'est une erreur :** Les fonctions sont censées être des expressions pures. Si elles ont des effets de bord, l'optimiseur de requêtes peut les exécuter plusieurs fois ou dans un ordre inattendu, ce qui peut entraîner des résultats incohérents, des problèmes de performance et des difficultés de débogage. Certains SGBD (comme PostgreSQL) restreignent fortement les fonctions avec effets de bord.

**Comment l'éviter :** Réservez les fonctions pour les calculs et les transformations de données. Si une modification de données est nécessaire, utilisez une procédure stockée. Si une fonction doit être non-déterministe (par exemple, utiliser `NOW()`), assurez-vous que son utilisation est appropriée et que les implications sont comprises.

#### 4. Problèmes de « Parameter Sniffing »

**Erreur :** Laisser l'optimiseur de requêtes créer un plan d'exécution basé sur les valeurs des paramètres de la première exécution, qui peut être sous-optimal pour les exécutions ultérieures avec des valeurs de paramètres différentes.

**Pourquoi c'est une erreur :** Le plan d'exécution mis en cache peut être très efficace pour un jeu de données spécifique, mais catastrophique pour un autre, entraînant une dégradation sévère des performances.

**Comment l'éviter :**
*   **SQL Server :** Utilisez `OPTION (RECOMPILE)` pour forcer une nouvelle compilation à chaque exécution, ou utilisez des variables locales pour stocker les paramètres d'entrée avant de les utiliser dans les requêtes.
*   **Oracle :** Utilisez des `BIND VARIABLES` et assurez-vous que les statistiques sont à jour.
*   **PostgreSQL :** L'optimiseur de PostgreSQL est généralement plus résistant à ce problème, mais des requêtes complexes peuvent toujours bénéficier d'une attention particulière.

#### 5. Manque de Validation des Entrées

**Erreur :** Ne pas valider les paramètres d'entrée des procédures stockées et des fonctions.

**Pourquoi c'est une erreur :** Des entrées non validées peuvent conduire à des erreurs d'exécution, des données incohérentes, voire des vulnérabilités de sécurité comme l'injection SQL.

**Comment l'éviter :** Validez toujours les types de données, les plages de valeurs, les longueurs et les formats des paramètres d'entrée. Utilisez des requêtes paramétrées ou des fonctions d'échappement pour prévenir l'injection SQL.

#### 6. Dépendances Cachées et Manque de Documentation

**Erreur :** Créer des routines sans documenter leur but, leurs paramètres, leurs dépendances et leur comportement attendu.

**Pourquoi c'est une erreur :** Rend le code difficile à comprendre, à maintenir et à déboguer pour d'autres développeurs (ou pour soi-même plus tard). Les modifications de schéma peuvent casser des routines sans que personne ne le sache.

**Comment l'éviter :** Utilisez des commentaires clairs et concis dans le code. Maintenez une documentation externe si nécessaire. Utilisez des outils de gestion de version pour suivre les modifications.

En évitant ces erreurs courantes, les développeurs peuvent tirer pleinement parti de la puissance des procédures stockées et des fonctions tout en maintenant des systèmes robustes et performants.

### Advanced Techniques

Au-delà des utilisations fondamentales, les procédures stockées et les fonctions offrent des capacités avancées qui peuvent être exploitées pour résoudre des problèmes complexes et optimiser les architectures de bases de données.

#### 1. Fonctions Table (Table-Valued Functions - TVF)

Les fonctions table sont des fonctions qui retournent un jeu de résultats (une table) plutôt qu'une seule valeur scalaire. Elles sont extrêmement utiles pour encapsuler des requêtes complexes, des jointures ou des logiques de filtrage, et peuvent être utilisées dans la clause `FROM` d'une requête `SELECT` comme s'il s'agissait d'une table ou d'une vue.

**Exemple (SQL Server - T-SQL) :**
```sql
CREATE FUNCTION dbo.GetCustomersByRegion (@RegionName NVARCHAR(50))
RETURNS TABLE
AS
RETURN
(
    SELECT CustomerId, CustomerName, City, Region
    FROM Customers
    WHERE Region = @RegionName
);

-- Utilisation de la fonction table
SELECT c.CustomerName, o.OrderDate
FROM dbo.GetCustomersByRegion("North") AS c
JOIN Orders AS o ON c.CustomerId = o.CustomerId
WHERE o.OrderDate >= GETDATE() - 30;
```

**Explication :** Cette fonction `GetCustomersByRegion` retourne une table de clients filtrée par région. Elle peut ensuite être jointe à d'autres tables, offrant une modularité et une réutilisabilité accrues pour les requêtes complexes. SQL Server distingue les fonctions table *inline* (qui sont équivalentes à des vues paramétrées et sont souvent optimisées comme telles) et *multi-statement* (qui peuvent contenir une logique plus complexe mais sont généralement moins performantes).

**PostgreSQL (PL/pgSQL) :**
```sql
CREATE FUNCTION get_products_by_category(category_id INT)
RETURNS TABLE (product_id INT, product_name VARCHAR, price NUMERIC)
AS $$
BEGIN
    RETURN QUERY
    SELECT p.product_id, p.product_name, p.price
    FROM Products p
    WHERE p.category_id = category_id;
END;
$$ LANGUAGE plpgsql;

-- Utilisation
SELECT * FROM get_products_by_category(1);
```

**Oracle (PL/SQL) :** Oracle utilise des *pipelined table functions* pour des fonctionnalités similaires, permettant de retourner des collections de types d'objets.

#### 2. Fonctions Récursives

Certains SGBD permettent la création de fonctions ou de procédures récursives, utiles pour traiter des structures hiérarchiques ou arborescentes (par exemple, des organigrammes, des catégories de produits imbriquées).

**Exemple (PostgreSQL - PL/pgSQL avec CTE récursive) :**
```sql
CREATE FUNCTION get_employee_subordinates(employee_id INT)
RETURNS TABLE (subordinate_id INT, subordinate_name VARCHAR, level INT)
AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE subordinates_cte AS (
        SELECT e.employee_id, e.employee_name, 0 AS level
        FROM Employees e
        WHERE e.employee_id = employee_id

        UNION ALL

        SELECT e.employee_id, e.employee_name, s.level + 1
        FROM Employees e
        JOIN subordinates_cte s ON e.manager_id = s.employee_id
    )
    SELECT sc.employee_id, sc.employee_name, sc.level
    FROM subordinates_cte sc;
END;
$$ LANGUAGE plpgsql;

-- Utilisation
SELECT * FROM get_employee_subordinates(101);
```

**Explication :** Cette fonction utilise une CTE récursive pour trouver tous les subordonnés d'un employé donné. La fonction encapsule la logique récursive, la rendant réutilisable.

#### 3. Routines Dynamiques (Dynamic SQL)

Le SQL dynamique permet de construire et d'exécuter des requêtes SQL sous forme de chaînes de caractères à l'intérieur des procédures stockées ou des fonctions. C'est puissant pour des scénarios où la structure de la requête (par exemple, les noms de tables, les colonnes, les clauses `WHERE` complexes) doit être déterminée à l'exécution.

**Exemple (SQL Server - T-SQL) :**
```sql
CREATE PROCEDURE dbo.ExecuteDynamicQuery
    @TableName NVARCHAR(128),
    @WhereClause NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @SQL NVARCHAR(MAX);

    SET @SQL = N'SELECT * FROM ' + QUOTENAME(@TableName) + N' WHERE ' + @WhereClause;

    EXEC sp_executesql @SQL;
END;

-- Utilisation
EXEC dbo.ExecuteDynamicQuery @TableName = 'Customers', @WhereClause = 'City = ''London'' AND CustomerId > 100';
```

**Explication :** La procédure `ExecuteDynamicQuery` construit une requête `SELECT` basée sur les paramètres fournis. `QUOTENAME` est utilisé pour protéger les noms de tables et de colonnes contre l'injection SQL. `sp_executesql` est la méthode préférée pour exécuter du SQL dynamique dans SQL Server car elle permet la paramétrisation, réduisant ainsi les risques d'injection SQL.

**Attention :** Le SQL dynamique doit être utilisé avec une extrême prudence en raison des risques d'**injection SQL**. Toujours valider et échapper les entrées utilisateur, et utiliser des requêtes paramétrées avec `sp_executesql` (SQL Server), `EXECUTE` (PostgreSQL/Oracle) ou des mécanismes similaires pour séparer le code SQL des données.

#### 4. Routines avec Droits du Définisseur vs. Droits de l'Appelant

La sécurité des routines peut être configurée pour s'exécuter avec les privilèges de l'utilisateur qui a créé la routine (droits du définisseur) ou de l'utilisateur qui l'appelle (droits de l'appelant).

*   **Droits du Définisseur (Definer's Rights)** : La routine s'exécute avec les privilèges de son propriétaire. C'est le comportement par défaut dans de nombreux SGBD (SQL Server, Oracle, PostgreSQL par défaut pour les fonctions `SECURITY DEFINER`). Cela permet de masquer les privilèges sous-jacents et de fournir un accès contrôlé aux données.
*   **Droits de l'Appelant (Invoker's Rights)** : La routine s'exécute avec les privilèges de l'utilisateur qui l'appelle. Cela est utile lorsque la routine doit opérer sur des objets auxquels l'appelant a déjà accès, ou pour des fonctions qui ne doivent pas élever les privilèges de l'appelant.

**Exemple (PostgreSQL - PL/pgSQL) :**
```sql
-- Fonction avec droits du définisseur (comportement par défaut pour SECURITY DEFINER)
CREATE FUNCTION get_sensitive_data_definer() RETURNS TEXT AS $$
BEGIN
    RETURN (SELECT sensitive_column FROM sensitive_table LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction avec droits de l'appelant
CREATE FUNCTION get_public_data_invoker() RETURNS TEXT AS $$
BEGIN
    RETURN (SELECT public_column FROM public_table LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY INVOKER;
```

**Explication :** `SECURITY DEFINER` est puissant pour implémenter des modèles de sécurité où les utilisateurs n'ont pas de privilèges directs sur les tables mais peuvent accéder aux données via des routines. `SECURITY INVOKER` est plus sûr par défaut car il ne permet pas d'élévation de privilèges.

Ces techniques avancées, lorsqu'elles sont utilisées judicieusement, peuvent considérablement améliorer la flexibilité, la puissance et la sécurité des applications basées sur des bases de données.

### Real-World Examples

Les procédures stockées et les fonctions sont omniprésentes dans les systèmes de bases de données de production, servant à implémenter des logiques métier critiques, à optimiser les performances et à renforcer la sécurité. Voici quelques scénarios concrets où elles sont utilisées.

#### 1. Gestion des Commandes et du Stock dans un Système E-commerce

Dans un système e-commerce, la création d'une commande est une opération complexe qui implique plusieurs étapes transactionnelles : vérifier la disponibilité des articles, décrémenter le stock, créer l'enregistrement de la commande, créer les lignes de commande, et potentiellement mettre à jour le statut du client. Une procédure stockée est le choix idéal pour encapsuler cette logique.

**Exemple de scénario :** Un client passe une commande pour plusieurs articles.

**Procédure stockée (pseudo-code, adaptable à T-SQL, PL/SQL, PL/pgSQL) :**
```sql
CREATE PROCEDURE CreateOrder (
    IN p_customer_id INT,
    IN p_order_items JSON -- Ou une table temporaire/type de table
)
BEGIN
    DECLARE v_order_id INT;
    BEGIN TRANSACTION;
    BEGIN TRY
        -- 1. Créer l'en-tête de la commande
        INSERT INTO Orders (customer_id, order_date, status)
        VALUES (p_customer_id, CURRENT_TIMESTAMP, 'Pending');
        SET v_order_id = LAST_INSERT_ID(); -- Ou équivalent (SCOPE_IDENTITY(), RETURNING id)

        -- 2. Traiter chaque article de la commande
        FOR EACH item IN p_order_items LOOP
            DECLARE v_product_id INT = item.product_id;
            DECLARE v_quantity INT = item.quantity;
            DECLARE v_price DECIMAL(10, 2);

            -- Vérifier la disponibilité et obtenir le prix
            SELECT price INTO v_price FROM Products WHERE product_id = v_product_id;
            IF (SELECT stock_quantity FROM Products WHERE product_id = v_product_id) < v_quantity THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Stock insuffisant pour le produit ' || v_product_id;
            END IF;

            -- Décrémenter le stock
            UPDATE Products
            SET stock_quantity = stock_quantity - v_quantity
            WHERE product_id = v_product_id;

            -- Ajouter la ligne de commande
            INSERT INTO OrderItems (order_id, product_id, quantity, unit_price)
            VALUES (v_order_id, v_product_id, v_quantity, v_price);
        END LOOP;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        -- Gérer l'erreur, logguer, etc.
        RAISE EXCEPTION 'Erreur lors de la création de la commande: %', SQLERRM;
    END CATCH;
END;
```

**Avantages :**
*   **Atomicité :** L'ensemble de l'opération est une transaction unique ; soit tout réussit, soit tout est annulé.
*   **Cohérence :** Le stock est toujours mis à jour correctement par rapport à la commande.
*   **Performance :** Réduit le nombre d'allers-retours entre l'application et la base de données.
*   **Sécurité :** L'application n'a pas besoin de privilèges directs sur les tables `Products`, `Orders`, `OrderItems`, seulement sur la procédure `CreateOrder`.

#### 2. Calcul de Métriques Financières Complexes

Les fonctions sont souvent utilisées pour calculer des métriques ou des indicateurs complexes qui nécessitent des agrégations ou des logiques spécifiques, et qui sont ensuite utilisées dans des rapports ou des tableaux de bord.

**Exemple de scénario :** Calculer le revenu moyen par client sur une période donnée, en excluant certaines transactions.

**Fonction (pseudo-code, adaptable à SQL Server, Oracle, PostgreSQL) :**
```sql
CREATE FUNCTION CalculateAverageCustomerRevenue (
    IN p_customer_id INT,
    IN p_start_date DATE,
    IN p_end_date DATE
)
RETURNS DECIMAL(18, 2)
BEGIN
    DECLARE v_total_revenue DECIMAL(18, 2);
    DECLARE v_order_count INT;

    SELECT SUM(oi.quantity * oi.unit_price)
    INTO v_total_revenue
    FROM Orders o
    JOIN OrderItems oi ON o.order_id = oi.order_id
    WHERE o.customer_id = p_customer_id
      AND o.order_date BETWEEN p_start_date AND p_end_date
      AND o.status = 'Completed'; -- Exclure les commandes non finalisées

    SELECT COUNT(DISTINCT o.order_id)
    INTO v_order_count
    FROM Orders o
    WHERE o.customer_id = p_customer_id
      AND o.order_date BETWEEN p_start_date AND p_end_date
      AND o.status = 'Completed';

    IF v_order_count > 0 THEN
        RETURN v_total_revenue / v_order_count;
    ELSE
        RETURN 0.00;
    END IF;
END;
```

**Utilisation :**
```sql
SELECT
    c.customer_name,
    CalculateAverageCustomerRevenue(c.customer_id, '2023-01-01', '2023-12-31') AS AvgRevenue2023
FROM Customers c
WHERE c.customer_type = 'Premium';
```

**Avantages :**
*   **Réutilisabilité :** La logique de calcul est centralisée et peut être appelée depuis n'importe quelle requête.
*   **Lisibilité :** Simplifie les requêtes complexes en encapsulant les détails du calcul.
*   **Cohérence :** Assure que la métrique est calculée de la même manière partout.

#### 3. Migration de Données et Nettoyage

Lors de migrations de bases de données ou de tâches de nettoyage de données, les procédures stockées sont inestimables pour automatiser des processus complexes et potentiellement longs.

**Exemple de scénario :** Fusionner des enregistrements clients dupliqués basés sur des critères spécifiques.

**Procédure stockée (pseudo-code) :**
```sql
CREATE PROCEDURE MergeDuplicateCustomers (
    IN p_master_customer_id INT,
    IN p_duplicate_customer_id INT
)
BEGIN
    BEGIN TRANSACTION;
    BEGIN TRY
        -- 1. Mettre à jour les références dans les tables liées
        UPDATE Orders SET customer_id = p_master_customer_id WHERE customer_id = p_duplicate_customer_id;
        UPDATE Invoices SET customer_id = p_master_customer_id WHERE customer_id = p_duplicate_customer_id;
        -- ... autres tables liées

        -- 2. Transférer les données spécifiques du doublon au maître si nécessaire (ex: notes, préférences)
        -- UPDATE Customers SET notes = notes || (SELECT notes FROM Customers WHERE customer_id = p_duplicate_customer_id) WHERE customer_id = p_master_customer_id;

        -- 3. Supprimer l'enregistrement dupliqué
        DELETE FROM Customers WHERE customer_id = p_duplicate_customer_id;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        RAISE EXCEPTION 'Erreur lors de la fusion des clients: %', SQLERRM;
    END CATCH;
END;
```

**Avantages :**
*   **Automatisation :** Permet d'exécuter des tâches complexes de manière répétable.
*   **Contrôle transactionnel :** Assure que la fusion est atomique, évitant les données orphelines ou incohérentes.
*   **Performance :** Exécute la logique directement sur le serveur de base de données, minimisant le transfert de données.

Ces exemples démontrent la flexibilité et la puissance des procédures stockées et des fonctions pour résoudre une variété de défis en ingénierie de bases de données.

### Performance Considerations

L'utilisation de procédures stockées et de fonctions peut avoir un impact significatif sur les performances d'une base de données. Une conception et une implémentation judicieuses sont essentielles pour maximiser les avantages et minimiser les goulots d'étranglement.

#### 1. Réduction du Trafic Réseau

L'un des avantages les plus cités des routines est la **réduction du trafic réseau**. Au lieu d'envoyer plusieurs instructions SQL individuelles depuis l'application cliente vers le serveur de base de données, une seule instruction d'appel de procédure ou de fonction est envoyée. La logique complexe est exécutée côté serveur, ce qui minimise les allers-retours (round-trips) et la quantité de données transférées sur le réseau. Ceci est particulièrement bénéfique dans les architectures distribuées ou lorsque la latence réseau est élevée.

#### 2. Réutilisation des Plans d'Exécution

Pour les SGBD qui compilent les routines (comme SQL Server et Oracle), le plan d'exécution est généré et mis en cache lors de la première exécution. Les exécutions ultérieures de la même routine avec des paramètres différents peuvent réutiliser ce plan mis en cache, évitant ainsi le coût de la compilation et de l'optimisation de la requête. Cela conduit à des temps de réponse plus rapides.

Cependant, comme mentionné précédemment, le phénomène de « **parameter sniffing** » peut transformer cet avantage en inconvénient si le plan mis en cache n'est pas optimal pour toutes les variations de paramètres. Des techniques pour contrer cela incluent :
*   **SQL Server :** `OPTION (RECOMPILE)` pour forcer une nouvelle compilation, ou l'utilisation de variables locales pour stocker les paramètres d'entrée.
*   **Oracle :** S'assurer que les statistiques sont à jour et utiliser des variables de liaison (bind variables).

#### 3. Coût de la Compilation et de l'Interprétation

Bien que la réutilisation des plans soit un avantage, la compilation initiale (ou l'interprétation pour MySQL et SQLite) a un coût. Pour des routines très simples exécutées rarement, le bénéfice peut être marginal. Pour les SGBD qui interprètent le code à chaque exécution, le coût de parsing et d'optimisation est encouru à chaque appel, ce qui peut dégrader les performances pour des routines complexes.

#### 4. Fonctions Scalaires dans les Requêtes

L'utilisation excessive de **fonctions scalaires** (qui retournent une seule valeur) directement dans les clauses `SELECT`, `WHERE` ou `JOIN` peut entraîner des problèmes de performance significatifs. Chaque appel de fonction peut être exécuté pour chaque ligne traitée par la requête, ce qui peut transformer une opération rapide en une opération très lente, surtout si la fonction elle-même est coûteuse en ressources ou si elle effectue des accès aux données.

**Exemple de mauvaise pratique (conceptuel) :**
```sql
SELECT CustomerName, dbo.CalculateCustomerAge(BirthDate) AS Age
FROM Customers
WHERE dbo.CalculateCustomerAge(BirthDate) > 30;
```
Si `CalculateCustomerAge` est appelée pour chaque ligne et n'est pas 
« s_optimisée, cela peut être très coûteux. Il est souvent préférable de calculer ces valeurs une fois et de les stocker, ou de les calculer dans une CTE ou une sous-requête si possible.

#### 5. Fonctions Table (Table-Valued Functions - TVF)

Les fonctions table peuvent être très performantes si elles sont conçues comme des fonctions *inline* (SQL Server) ou si l'optimiseur peut les 
« s_optimisée, cela peut être très coûteux. Il est souvent préférable de calculer ces valeurs une fois et de les stocker, ou de les calculer dans une CTE ou une sous-requête si possible.

#### 5. Fonctions Table (Table-Valued Functions - TVF)

Les fonctions table peuvent être très performantes si elles sont conçues comme des fonctions *inline* (SQL Server) ou si l'optimiseur peut les *dérouler* (unroll) dans la requête principale. Cependant, les fonctions table *multi-statement* (qui contiennent plusieurs instructions SQL et une logique procédurale) peuvent être moins performantes car elles sont souvent traitées comme des boîtes noires par l'optimiseur, ce qui limite les optimisations inter-requêtes.

#### 6. Gestion de la Concurrence et des Verrous

Les procédures stockées qui effectuent des modifications de données intensives peuvent entraîner des problèmes de concurrence si elles ne sont pas conçues avec des stratégies de verrouillage appropriées. Des transactions longues ou des verrous excessifs peuvent bloquer d'autres sessions, réduisant ainsi le débit global du système.

**Comment l'éviter :**
*   **Transactions courtes :** Maintenez les transactions aussi courtes que possible.
*   **Niveaux d'isolation appropriés :** Utilisez le niveau d'isolation de transaction le plus bas qui satisfait les exigences de cohérence des données.
*   **Verrouillage optimiste :** Envisagez des stratégies de verrouillage optimiste lorsque cela est possible.
*   **Conception de la base de données :** Une bonne conception de schéma (normalisation/dénormalisation) peut réduire les conflits de verrouillage.

#### 7. Utilisation de SQL Dynamique

Le SQL dynamique, bien que puissant, peut avoir des implications sur la performance. Chaque exécution de SQL dynamique est une nouvelle requête pour l'optimiseur, ce qui signifie que le plan d'exécution doit être généré à chaque fois, augmentant le coût de compilation. De plus, il est plus difficile pour l'optimiseur de prédire le comportement du SQL dynamique, ce qui peut conduire à des plans sous-optimaux.

**Comment l'éviter :**
*   **Paramétrisation :** Utilisez des requêtes paramétrées avec `sp_executesql` (SQL Server) ou des équivalents pour permettre la réutilisation des plans.
*   **Minimiser l'utilisation :** N'utilisez le SQL dynamique que lorsque c'est absolument nécessaire.

En résumé, pour optimiser les performances des procédures stockées et des fonctions, il est crucial de comprendre comment le SGBD les traite en interne, d'éviter les anti-patterns comme les curseurs et les fonctions scalaires coûteuses dans les requêtes, et de concevoir des routines qui favorisent la réutilisation des plans et minimisent les conflits de concurrence.

### Scalability Considerations

L'évolutivité (scalability) est une préoccupation majeure pour toute application de base de données. Les procédures stockées et les fonctions, en tant que composants centraux de la logique métier, doivent être conçues en tenant compte de la croissance future des données et du nombre d'utilisateurs. Leur impact sur l'évolutivité peut être positif ou négatif selon leur conception.

#### 1. Centralisation de la Logique Métier

Les routines centralisent la logique métier au niveau de la base de données. Cela peut simplifier l'architecture de l'application et réduire la charge sur les serveurs d'application, car moins de logique doit être exécutée et gérée par l'application elle-même. Pour les applications monolithiques, cela peut améliorer l'évolutivité verticale en permettant au serveur de base de données de gérer plus efficacement les opérations.

#### 2. Impact sur l'Évolutivité Horizontale

L'évolutivité horizontale (sharding, partitionnement, réplication) est souvent plus complexe à gérer avec des procédures stockées et des fonctions.

*   **Sharding et Partitionnement :** Si la logique d'une procédure stockée dépend de données réparties sur plusieurs shards ou partitions, la procédure elle-même peut devenir un goulot d'étranglement. Les jointures entre shards ou les transactions distribuées sont coûteuses et complexes à implémenter. Il est souvent préférable de déplacer la logique qui opère sur des données inter-shards vers la couche application.
    *   **SQL Server :** Les vues partitionnées distribuées ou les bases de données élastiques peuvent aider, mais la logique des procédures doit être adaptée.
    *   **PostgreSQL :** Le partitionnement déclaratif est supporté, mais les procédures doivent être conscientes des partitions.
    *   **MySQL :** Le sharding est généralement géré au niveau de l'application ou avec des proxys.

*   **Réplication :** Les procédures stockées et les fonctions peuvent affecter la réplication. Si une procédure exécute une logique complexe qui n'est pas purement déterministe ou qui dépend de l'état du serveur (par exemple, l'utilisation de `GETDATE()` sans précautions), cela peut entraîner des incohérences entre le maître et les réplicas, surtout avec la réplication basée sur les instructions (statement-based replication). La réplication basée sur les lignes (row-based replication) est généralement plus robuste à cet égard.

#### 3. Gestion des Verrous et Concurrence

Des procédures stockées mal conçues qui maintiennent des verrous pendant de longues périodes ou qui accèdent à de grandes quantités de données peuvent devenir des points de contention (hotspots) et limiter l'évolutivité. À mesure que le nombre d'utilisateurs simultanés augmente, ces goulots d'étranglement peuvent entraîner des blocages et des dégradations de performance.

**Recommandations :**
*   **Transactions courtes :** Minimisez la durée des transactions au sein des procédures.
*   **Verrouillage granulaire :** Utilisez des verrous au niveau des lignes plutôt qu'au niveau des tables lorsque c'est possible.
*   **Conception sans contention :** Concevez les procédures pour qu'elles accèdent à des ensembles de données aussi petits que possible et qu'elles libèrent les verrous rapidement.

#### 4. Complexité et Maintenabilité

Des procédures stockées et des fonctions trop complexes peuvent devenir difficiles à maintenir et à faire évoluer. À mesure que les exigences métier changent, la modification de ces routines peut introduire des régressions et des difficultés à tester, ce qui ralentit le développement et l'adaptation à de nouvelles charges.

**Recommandations :**
*   **Modularité :** Décomposez la logique en routines plus petites et réutilisables.
*   **Documentation :** Documentez clairement le but, les paramètres et le comportement de chaque routine.
*   **Tests unitaires :** Mettez en place des tests unitaires pour les routines afin de garantir leur bon fonctionnement lors des modifications.

#### 5. Utilisation des Fonctions Scalaires dans les Requêtes

Comme mentionné dans les considérations de performance, l'utilisation excessive de fonctions scalaires dans les requêtes peut empêcher l'optimiseur de paralléliser efficacement les opérations, ce qui limite l'évolutivité horizontale des requêtes. Chaque appel de fonction peut devenir un point de sérialisation.

En résumé, pour garantir l'évolutivité, les procédures stockées et les fonctions doivent être conçues avec une attention particulière à la gestion des transactions, à la concurrence, à la modularité et à la compatibilité avec les stratégies de sharding et de réplication. Dans les architectures à très haute évolutivité, il est souvent préférable de déplacer une partie de la logique métier vers la couche application pour une meilleure distribution de la charge.

### Security Considerations

La sécurité est un aspect primordial de toute base de données, et les procédures stockées et les fonctions jouent un rôle crucial dans la mise en œuvre de stratégies de sécurité robustes. Cependant, si elles sont mal conçues, elles peuvent également introduire des vulnérabilités significatives.

#### 1. Principe du Moindre Privilège

Le **principe du moindre privilège** est fondamental. Au lieu d'accorder aux utilisateurs ou aux applications des privilèges directs sur les tables (SELECT, INSERT, UPDATE, DELETE), il est préférable de leur accorder uniquement le privilège `EXECUTE` sur les procédures stockées et les fonctions qui effectuent les opérations nécessaires. Cela permet de :

*   **Masquer la structure de la base de données :** Les utilisateurs n'ont pas besoin de connaître les noms des tables ou des colonnes sous-jacentes.
*   **Contrôler l'accès granulaire :** La logique métier au sein de la procédure peut appliquer des règles d'accès complexes (par exemple, un utilisateur ne peut voir que ses propres enregistrements).
*   **Réduire la surface d'attaque :** Moins de privilèges directs signifient moins de points d'entrée pour des attaques potentielles.

#### 2. Injection SQL

L'**injection SQL** est l'une des vulnérabilités les plus critiques. Elle se produit lorsque des données non fiables (souvent des entrées utilisateur) sont concaténées directement dans une chaîne de requête SQL sans validation ou échappement approprié, permettant à un attaquant d'exécuter des commandes SQL arbitraires.

**Comment l'éviter :**
*   **Requêtes paramétrées :** C'est la méthode la plus efficace. Utilisez des paramètres pour toutes les entrées utilisateur. Le SGBD distingue clairement le code SQL des données, empêchant l'exécution de code malveillant.
    *   **SQL Server (T-SQL) :** Utilisez `sp_executesql` avec des paramètres.
    *   **PostgreSQL (PL/pgSQL) :** Utilisez `EXECUTE ... USING` ou des requêtes préparées.
    *   **MySQL (SQL/PSM) :** Utilisez des requêtes préparées avec `PREPARE` et `EXECUTE`.
    *   **Oracle (PL/SQL) :** Utilisez `EXECUTE IMMEDIATE` avec des clauses `USING`.
*   **Validation des entrées :** Validez toujours les types de données, les formats et les plages de valeurs des entrées utilisateur avant de les utiliser dans des requêtes dynamiques.
*   **`QUOTENAME` (SQL Server) ou équivalents :** Si le SQL dynamique est absolument nécessaire pour des identifiants (noms de tables/colonnes), utilisez des fonctions pour les échapper correctement.

**Exemple de vulnérabilité (SQL Server - T-SQL) :**
```sql
-- Vulnérable à l'injection SQL
CREATE PROCEDURE dbo.GetProductByName_Vulnerable @ProductName NVARCHAR(255)
AS
BEGIN
    DECLARE @SQL NVARCHAR(MAX);
    SET @SQL = N'SELECT * FROM Products WHERE ProductName = ''' + @ProductName + '''';
    EXEC(@SQL);
END;

-- Appel malveillant : EXEC dbo.GetProductByName_Vulnerable 'xyz'' OR 1=1 --'
```

**Exemple sécurisé (SQL Server - T-SQL) :**
```sql
-- Sécurisé avec sp_executesql et paramètres
CREATE PROCEDURE dbo.GetProductByName_Secure @ProductName NVARCHAR(255)
AS
BEGIN
    DECLARE @SQL NVARCHAR(MAX);
    SET @SQL = N'SELECT * FROM Products WHERE ProductName = @P1';
    EXEC sp_executesql @SQL, N'@P1 NVARCHAR(255)', @P1 = @ProductName;
END;
```

#### 3. Gestion des Privilèges et des Droits d'Exécution

*   **`SECURITY DEFINER` vs. `SECURITY INVOKER` :**
    *   **`SECURITY DEFINER` (PostgreSQL, Oracle) / `EXECUTE AS OWNER` (SQL Server) :** La routine s'exécute avec les privilèges de l'utilisateur qui l'a créée. C'est puissant pour l'élévation de privilèges contrôlée, mais cela signifie que la routine doit être écrite de manière extrêmement sécurisée pour éviter que l'appelant n'abuse de ces privilèges élevés.
    *   **`SECURITY INVOKER` (PostgreSQL, Oracle) / `EXECUTE AS CALLER` (SQL Server) :** La routine s'exécute avec les privilèges de l'utilisateur qui l'appelle. C'est généralement plus sûr par défaut car il n'y a pas d'élévation de privilèges implicite.
*   **Accorder le minimum de privilèges :** Les utilisateurs ne devraient avoir que le privilège `EXECUTE` sur les routines nécessaires, et non sur les tables sous-jacentes.

#### 4. Chiffrement et Protection des Données Sensibles

Les procédures stockées peuvent être utilisées pour gérer l'accès aux données chiffrées ou pour implémenter des logiques de chiffrement/déchiffrement au niveau de la base de données. Par exemple, une procédure pourrait déchiffrer des données sensibles juste avant de les retourner à un utilisateur autorisé.

*   **Always Encrypted (SQL Server) :** Permet aux applications de chiffrer les données sensibles dans les colonnes de la base de données, avec les clés de chiffrement résidant dans l'application. Les procédures stockées peuvent interagir avec ces colonnes, mais le déchiffrement se fait côté client.
*   **Transparent Data Encryption (TDE) :** Chiffre les fichiers de données au repos. Les procédures stockées opèrent sur les données déchiffrées en mémoire, sans impact direct sur leur logique.

#### 5. Audit et Journalisation

Les procédures stockées peuvent être intégrées dans des systèmes d'audit pour enregistrer qui a accédé à quelles données et quand. Cela est crucial pour la conformité réglementaire et la détection d'activités suspectes.

**Exemple :** Une procédure stockée qui met à jour des informations client pourrait également insérer une entrée dans une table d'audit, enregistrant l'utilisateur, l'heure et les modifications effectuées.

En résumé, une approche proactive de la sécurité lors de la conception et de l'implémentation des procédures stockées et des fonctions est indispensable. Cela inclut la prévention de l'injection SQL, la gestion rigoureuse des privilèges, l'utilisation judicieuse des droits du définisseur/appelant, et l'intégration avec des mécanismes de chiffrement et d'audit.
### Production Recommendations

Pour garantir la stabilité, la performance et la sécurité des systèmes de bases de données en production, l'implémentation et la gestion des procédures stockées et des fonctions doivent suivre des recommandations spécifiques.

#### 1. Gestion du Code Source et Déploiement

*   **Contrôle de Version :** Traitez le code des procédures stockées et des fonctions comme n'importe quel autre code d'application. Stockez-le dans un système de contrôle de version (Git, SVN) pour suivre les modifications, faciliter la collaboration et permettre les retours en arrière.
*   **Déploiement Automatisé :** Utilisez des outils d'automatisation (par exemple, des scripts PowerShell, Python, ou des outils de CI/CD comme Jenkins, GitLab CI) pour déployer les routines en production. Cela réduit les erreurs manuelles et assure la cohérence entre les environnements.
*   **Tests Rigoureux :** Avant tout déploiement en production, les routines doivent passer par des phases de tests unitaires, d'intégration et de performance dans des environnements de staging qui répliquent au mieux l'environnement de production.

#### 2. Surveillance et Performance

*   **Surveillance Active :** Mettez en place une surveillance continue des performances des procédures stockées et des fonctions en production. Utilisez les outils de surveillance du SGBD (par exemple, SQL Server Management Studio Activity Monitor, Oracle Enterprise Manager, pg_stat_statements pour PostgreSQL) pour identifier les routines lentes ou celles qui consomment beaucoup de ressources.
*   **Analyse des Plans d'Exécution :** Analysez régulièrement les plans d'exécution des routines critiques. Des changements dans la distribution des données ou dans les statistiques peuvent rendre un plan précédemment optimal sous-optimal. Reconstruisez les index et mettez à jour les statistiques si nécessaire.
*   **Cache des Procédures :** Surveillez l'efficacité du cache des procédures. Un faible taux de réutilisation du cache peut indiquer des problèmes de paramétrisation ou de SQL dynamique.

#### 3. Sécurité et Audit

*   **Audits de Sécurité Réguliers :** Effectuez des audits de sécurité réguliers sur les routines pour s'assurer qu'elles respectent le principe du moindre privilège et qu'elles ne présentent pas de vulnérabilités (par exemple, injection SQL).
*   **Journalisation des Accès :** Configurez la journalisation des accès et des exécutions des routines, en particulier celles qui manipulent des données sensibles. Cela est crucial pour la conformité et la détection d'activités suspectes.
*   **Gestion des Privilèges :** Revoyez périodiquement les privilèges accordés aux utilisateurs et aux rôles sur les routines. Supprimez les privilèges inutiles.

#### 4. Documentation et Connaissances

*   **Documentation à Jour :** Maintenez une documentation à jour pour toutes les procédures stockées et fonctions, décrivant leur objectif, leurs paramètres, leur logique métier, leurs dépendances et leurs considérations de performance. Cette documentation doit être facilement accessible aux équipes de développement et d'exploitation.
*   **Partage des Connaissances :** Assurez-vous que les connaissances sur les routines critiques sont partagées au sein de l'équipe pour éviter la dépendance vis-à-vis d'un seul individu.

#### 5. Gestion des Changements et Rétrocompatibilité

*   **Stratégie de Versioning :** Si des modifications majeures sont apportées à une routine, envisagez de créer une nouvelle version (par exemple, `MyProcedure_V2`) plutôt que de modifier l'existante, pour maintenir la rétrocompatibilité avec les applications clientes existantes.
*   **Impact des Changements de Schéma :** Soyez conscient de l'impact des changements de schéma sur les routines. Les routines peuvent devenir invalides ou se comporter différemment si les tables ou les colonnes qu'elles référencent sont modifiées ou supprimées. Utilisez des outils d'analyse de dépendances pour identifier les routines affectées avant d'appliquer des changements de schéma.

En adhérant à ces recommandations, les organisations peuvent s'assurer que leurs procédures stockées et fonctions contribuent positivement à la robustesse et à l'efficacité de leurs systèmes de bases de données en production.

### Official References

Les informations présentées dans ce document sont basées sur les documentations officielles des systèmes de gestion de bases de données (SGBD) et les standards SQL.

*   **PostgreSQL**:
    *   [User-Defined Procedures](https://www.postgresql.org/docs/current/xproc.html)
    *   [CREATE PROCEDURE](https://www.postgresql.org/docs/current/sql-createprocedure.html)
    *   [PL/pgSQL - SQL Procedural Language](https://www.postgresql.org/docs/8.0/plpgsql.html)

*   **MySQL**:
    *   [CREATE PROCEDURE and CREATE FUNCTION Syntax](https://dev.mysql.com/doc/en/create-procedure.html)
    *   [MySQL Stored Procedures vs Functions: When to Use Each](https://oneuptime.com/blog/post/2026-03-31-mysql-mysql-stored-procedures-vs-functions-when-to-use-each/view)

*   **SQL Server**:
    *   [Stored Procedures (Database Engine)](https://learn.microsoft.com/en-us/sql/relational-databases/stored-procedures/stored-procedures-database-engine?view=sql-server-ver17)
    *   [Create a stored procedure](https://learn.microsoft.com/en-us/sql/relational-databases/stored-procedures/create-a-stored-procedure?view=sql-server-ver17)

*   **Oracle**:
    *   [CREATE PROCEDURE Statement](https://docs.oracle.com/en/database/oracle/oracle-database/26/lnpls/CREATE-PROCEDURE-statement.html)
    *   [PL/SQL Procedures and Functions](https://docs.oracle.com/en/database/other-databases/timesten/22.1/plsql-developer/pl-sql-procedures-and-functions.html)

*   **SQLite**:
    *   (SQLite n'a pas de support natif pour les procédures stockées ou les fonctions définies par l'utilisateur en SQL. Les fonctionnalités similaires sont généralement implémentées au niveau de l'application ou via des extensions C/C++. Il n'y aura donc pas de référence directe pour les procédures stockées/fonctions SQL natives.)

*   **Standards ISO/ANSI SQL**:
    *   Les standards ISO/ANSI SQL définissent les spécifications générales pour les routines persistantes. Cependant, les documents officiels sont généralement payants et ne sont pas librement accessibles en ligne. Les implémentations varient considérablement entre les SGBD, qui proposent souvent leurs propres extensions au standard.

