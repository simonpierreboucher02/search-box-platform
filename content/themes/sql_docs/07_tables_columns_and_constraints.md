# SQL
## Tables, Columns, and Constraints


## Overview

Les **tables**, les **colonnes** et les **contraintes** constituent les piliers fondamentaux de tout système de gestion de bases de données relationnelles (SGBDR). Elles définissent la structure logique où les données sont stockées, organisées et maintenues avec intégrité. Historiquement, le modèle relationnel a été introduit par Edgar F. Codd en 1970, révolutionnant la manière dont les données étaient conceptualisées et gérées, en s'éloignant des modèles hiérarchiques et réseau préexistants. Ce modèle est basé sur la théorie mathématique des ensembles et de la logique du premier ordre, offrant une base solide pour l'intégrité et la cohérence des données [1].

Le standard **ANSI/ISO SQL** spécifie la syntaxe et la sémantique pour la définition et la manipulation de ces éléments. Bien que le standard fournisse un cadre général, chaque SGBDR majeur (PostgreSQL, MySQL, Oracle, SQL Server, SQLite) implémente ces concepts avec ses propres extensions et particularités, souvent pour optimiser les performances, la sécurité ou pour s'adapter à des cas d'usage spécifiques. La compréhension de ces différences est cruciale pour la conception de bases de données portables et performantes.

### Contexte Historique et Normatif

Avant l'avènement du modèle relationnel, les bases de données étaient souvent structurées de manière hiérarchique (comme IMS d'IBM) ou en réseau (comme CODASYL), où les relations entre les données étaient gérées par des pointeurs physiques. Ces approches rendaient la modification du schéma complexe et la navigation des données rigide. Codd a proposé une approche où les données sont vues comme des relations (tables) et les opérations sont basées sur l'algèbre relationnelle, offrant une indépendance logique et physique des données. Le premier standard SQL a été publié par l'ANSI en 1986, suivi par l'ISO en 1987, et a depuis évolué avec des révisions majeures comme SQL:92, SQL:1999, SQL:2003, SQL:2008, SQL:2011, SQL:2016 et SQL:2023, ajoutant des fonctionnalités telles que les objets, XML, JSON, et des améliorations de la concurrence et de la sécurité [2].

### Comparaison des Implémentations (Overview)

Bien que les concepts de base soient universels, les SGBDR diffèrent dans leur gestion des tables, colonnes et contraintes. Par exemple, la gestion des types de données, des jeux de caractères, des collations, et des options de stockage peut varier considérablement. Oracle, par exemple, a une approche très stricte de la conformité ACID et de la gestion des transactions, tandis que MySQL, en particulier avec le moteur MyISAM (bien que InnoDB soit maintenant le moteur par défaut), a historiquement privilégié la vitesse au détriment de certaines garanties d'intégrité. PostgreSQL est réputé pour sa conformité stricte aux standards SQL et son extensibilité, tandis que SQL Server est fortement intégré à l'écosystème Microsoft. SQLite, conçu pour les applications embarquées, privilégie la simplicité et la légèreté, avec un système de types de données plus flexible (typage dynamique) que ses homologues serveurs [3].

```sql
-- Exemple de création de table basique (syntaxe générale)
CREATE TABLE Employees (
    EmployeeID INT PRIMARY KEY,
    FirstName VARCHAR(50) NOT NULL,
    LastName VARCHAR(50) NOT NULL,
    HireDate DATE DEFAULT CURRENT_DATE
);
```

Ce simple exemple illustre la création d'une table `Employees` avec des colonnes et des contraintes de base. Les détails de ces éléments seront explorés en profondeur dans les sections suivantes.

[1]: https://www.ibm.com/docs/en/db2/11.5?topic=relational-history-of-relational-model "History of the Relational Model - IBM Db2 Documentation"
[2]: https://www.iso.org/standard/79893.html "ISO/IEC 9075-1:2023 Information technology — Database languages — SQL — Part 1: Framework (SQL/Framework)"
[3]: https://www.sqlite.org/datatype3.html "SQLite Datatypes"

## Core Concepts

Les **tables**, les **colonnes** et les **contraintes** sont les briques fondamentales de la modélisation des données dans un SGBDR relationnel. Elles permettent de structurer les informations de manière logique et d'assurer leur intégrité.

### Tables

Une **table** est une collection de données organisées en lignes et en colonnes. Chaque table représente une entité ou un type d'objet du monde réel (par exemple, `Employés`, `Produits`, `Commandes`). Dans le modèle relationnel, une table est formellement appelée une **relation**. Chaque ligne d'une table représente une instance unique de cette entité, et chaque colonne représente un attribut de cette entité.

#### Propriétés des Tables

*   **Nom Unique**: Chaque table dans une base de données (ou un schéma) doit avoir un nom unique. Ce nom doit être descriptif et suivre les conventions de nommage de la base de données.
*   **Structure Définie**: La structure d'une table est définie par l'ensemble de ses colonnes, chacune ayant un nom, un type de données et des propriétés spécifiques.
*   **Ordre Non Garanti**: L'ordre des lignes dans une table n'est intrinsèquement pas garanti par le modèle relationnel. Pour obtenir un ordre spécifique, une clause `ORDER BY` doit être utilisée dans les requêtes.
*   **Unicité des Lignes**: Idéalement, chaque ligne d'une table doit être unique, ce qui est souvent assuré par une clé primaire.

#### Comparaison des Implémentations (Tables)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Schémas** | Fortement supporté (logique de regroupement d'objets) | Supporté (base de données = schéma) | Fortement supporté (utilisateur = schéma) | Fortement supporté (logique de regroupement d'objets) | Non supporté (base de données unique) |
| **Tables Temporaires** | `CREATE TEMPORARY TABLE` (session-scoped) | `CREATE TEMPORARY TABLE` (session-scoped) | `CREATE GLOBAL TEMPORARY TABLE` (session-scoped, on commit delete/preserve rows) | `CREATE #TABLE` (session-scoped), `CREATE ##TABLE` (global-scoped) | Non supporté directement, mais les tables normales peuvent être utilisées et supprimées |
| **Tables Partitionnées** | Support natif (déclaratif) | Support natif (par plage, liste, hachage) | Support natif (très avancé) | Support natif (par plage, liste, hachage) | Non supporté |
| **Tables Externes** | Support via FDW (Foreign Data Wrappers) | Non supporté directement | Support natif (Oracle External Tables) | Non supporté directement | Non supporté |

```sql
-- Exemple de création de table avec des options spécifiques à PostgreSQL
CREATE TABLE Products (
    ProductID SERIAL PRIMARY KEY,
    ProductName VARCHAR(100) NOT NULL,
    Price NUMERIC(10, 2) DEFAULT 0.00
) WITH (OIDS = FALSE); -- OIDS est obsolète mais illustre une option spécifique

-- Exemple de création de table avec des options spécifiques à MySQL
CREATE TABLE Orders (
    OrderID INT AUTO_INCREMENT PRIMARY KEY,
    OrderDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    CustomerID INT,
    INDEX (CustomerID) -- Index explicite
) ENGINE=InnoDB; -- Spécification du moteur de stockage
```

### Colonnes

Une **colonne** représente un attribut spécifique d'une entité. Par exemple, dans une table `Employés`, les colonnes pourraient être `Nom`, `Prénom`, `DateEmbauche`, `Salaire`. Chaque colonne a un **type de données** qui détermine le genre de valeurs qu'elle peut stocker (par exemple, entier, texte, date, booléen) et la quantité d'espace de stockage requise. Les colonnes peuvent également avoir des propriétés supplémentaires comme la nullabilité, les valeurs par défaut, et l'auto-incrémentation.

#### Propriétés des Colonnes

*   **Nom Unique**: Chaque colonne dans une table doit avoir un nom unique et descriptif.
*   **Type de Données**: Définit le format et la nature des données stockées. Les types de données sont cruciaux pour l'intégrité des données et l'optimisation des performances.
*   **Nullabilité**: Indique si la colonne peut contenir des valeurs `NULL` (absence de valeur). `NOT NULL` contraint la colonne à toujours contenir une valeur.
*   **Valeur par Défaut**: Une valeur qui est automatiquement insérée dans la colonne si aucune valeur n'est spécifiée lors de l'insertion d'une nouvelle ligne.
*   **Auto-incrémentation**: Une propriété qui génère automatiquement une valeur numérique unique et séquentielle pour la colonne lors de l'insertion d'une nouvelle ligne, souvent utilisée pour les clés primaires.

#### Comparaison des Implémentations (Types de Données et Auto-incrémentation)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Entiers Auto-incrémentés** | `SERIAL`, `BIGSERIAL`, `IDENTITY` | `AUTO_INCREMENT` | `IDENTITY`, Séquences + Triggers | `IDENTITY` | `AUTOINCREMENT` (avec `INTEGER PRIMARY KEY`) |
| **UUID/GUID** | `UUID` (type natif) | `CHAR(36)` ou `BINARY(16)` | `RAW(16)` ou `VARCHAR2(36)` | `UNIQUEIDENTIFIER` (type natif) | `TEXT` ou `BLOB` |
| **JSON** | `JSON`, `JSONB` (binaire optimisé) | `JSON` (type natif) | `JSON` (type natif, depuis 12c) | `NVARCHAR(MAX)` avec fonctions JSON | `TEXT` (avec fonctions JSON) |
| **Boolean** | `BOOLEAN` (type natif) | `TINYINT(1)` (0/1) | `NUMBER(1)` (0/1) | `BIT` (0/1) | `INTEGER` (0/1) |

```sql
-- Exemple de définition de colonne avec différentes syntaxes d'auto-incrémentation
-- PostgreSQL
CREATE TABLE Users_PG (
    UserID SERIAL PRIMARY KEY,
    Username VARCHAR(50) NOT NULL UNIQUE
);

-- MySQL
CREATE TABLE Users_MySQL (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    Username VARCHAR(50) NOT NULL UNIQUE
);

-- SQL Server
CREATE TABLE Users_SQLServer (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    Username NVARCHAR(50) NOT NULL UNIQUE
);

-- Oracle (depuis 12c)
CREATE TABLE Users_Oracle (
    UserID NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    Username VARCHAR2(50) NOT NULL UNIQUE
);

-- SQLite
CREATE TABLE Users_SQLite (
    UserID INTEGER PRIMARY KEY AUTOINCREMENT,
    Username TEXT NOT NULL UNIQUE
);
```

### Contraintes

Les **contraintes** sont des règles appliquées aux colonnes ou aux tables pour maintenir l'intégrité et la cohérence des données. Elles garantissent que les données stockées respectent des critères prédéfinis, empêchant ainsi l'insertion ou la mise à jour de données invalides. Les contraintes sont essentielles pour la fiabilité d'une base de données.

#### Types de Contraintes Courantes

*   **PRIMARY KEY (Clé Primaire)**: Identifie de manière unique chaque ligne d'une table. Une table ne peut avoir qu'une seule clé primaire, qui doit être `NOT NULL` et unique.
*   **FOREIGN KEY (Clé Étrangère)**: Établit une liaison entre les données de deux tables. Une clé étrangère dans une table pointe vers une clé primaire (ou une clé unique) dans une autre table, assurant l'intégrité référentielle.
*   **UNIQUE**: Garantit que toutes les valeurs d'une colonne (ou d'un groupe de colonnes) sont uniques. Contrairement à la clé primaire, une table peut avoir plusieurs contraintes `UNIQUE`, et les colonnes `UNIQUE` peuvent accepter des valeurs `NULL` (avec des nuances selon les SGBDR).
*   **NOT NULL**: Empêche une colonne de contenir des valeurs `NULL`.
*   **CHECK**: Définit une condition que toutes les valeurs d'une colonne doivent satisfaire. Par exemple, une colonne `Age` pourrait avoir une contrainte `CHECK (Age >= 0)`.
*   **DEFAULT**: Fournit une valeur par défaut pour une colonne si aucune valeur n'est spécifiée lors de l'insertion.

#### Comparaison des Implémentations (Contraintes)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Contraintes CHECK** | Fortement supporté | Supporté (mais ignoré dans certaines versions/moteurs avant 8.0.16) | Fortement supporté | Fortement supporté | Supporté (mais ignoré dans certaines versions avant 3.25.0) |
| **Contraintes de Clé Étrangère** | Support complet (actions `ON DELETE`, `ON UPDATE`) | Support complet (actions `ON DELETE`, `ON UPDATE`, nécessite InnoDB) | Support complet | Support complet | Supporté (mais désactivé par défaut, doit être activé par `PRAGMA foreign_keys = ON;`) |
| **Index sur Clés Étrangères** | Créé automatiquement | Non créé automatiquement (recommandé) | Créé automatiquement | Créé automatiquement | Non créé automatiquement |
| **Contraintes Différables** | `DEFERRABLE INITIALLY DEFERRED/IMMEDIATE` | Non supporté | `DEFERRABLE INITIALLY DEFERRED/IMMEDIATE` | Non supporté | Non supporté |

```sql
-- Exemple de contraintes de table
CREATE TABLE Departments (
    DepartmentID INT PRIMARY KEY,
    DepartmentName VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE Employees_With_Constraints (
    EmployeeID INT PRIMARY KEY,
    FirstName VARCHAR(50) NOT NULL,
    LastName VARCHAR(50) NOT NULL,
    Email VARCHAR(100) UNIQUE CHECK (Email LIKE '%@%.%'),
    HireDate DATE DEFAULT CURRENT_DATE,
    Salary NUMERIC(10, 2) CHECK (Salary >= 0),
    DepartmentID INT,
    CONSTRAINT FK_Department FOREIGN KEY (DepartmentID) REFERENCES Departments(DepartmentID)
        ON DELETE SET NULL ON UPDATE CASCADE
);
```

Ce code illustre la mise en œuvre de diverses contraintes pour assurer l'intégrité des données. La contrainte `FK_Department` assure que chaque employé est associé à un département existant, et définit le comportement en cas de suppression ou de mise à jour du département référencé.

[1]: https://www.postgresql.org/docs/current/ddl-constraints.html "PostgreSQL Documentation: Constraints"
[2]: https://dev.mysql.com/doc/refman/8.0/en/constraint-types.html "MySQL Documentation: Constraint Types"
[3]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/Constraints.html "Oracle Database SQL Reference: Constraints"
[4]: https://learn.microsoft.com/en-us/sql/relational-databases/tables/create-primary-keys?view=sql-server-ver16 "SQL Server Documentation: Create Primary Keys"
[5]: https://www.sqlite.org/foreignkeys.html "SQLite Documentation: Foreign Key Support"

## Terminology

Une compréhension précise de la terminologie est essentielle pour discuter et concevoir des bases de données relationnelles. Voici les termes clés liés aux tables, colonnes et contraintes :

*   **Relation (Table)** : Une collection de tuples (lignes) ayant les mêmes attributs (colonnes). C'est la représentation logique d'une entité.
*   **Attribut (Colonne)** : Une caractéristique ou une propriété d'une relation. Chaque attribut a un nom unique au sein de sa relation et un domaine (type de données).
*   **Tuple (Ligne/Enregistrement)** : Une instance unique d'une relation, composée d'un ensemble de valeurs pour chaque attribut. Chaque tuple représente un enregistrement complet.
*   **Domaine (Type de Données)** : L'ensemble de toutes les valeurs possibles qu'un attribut peut prendre. Par exemple, le domaine d'un attribut `Age` pourrait être l'ensemble des entiers positifs.
*   **Schéma de Relation** : La description de la structure d'une relation, incluant son nom et la liste de ses attributs avec leurs domaines respectifs.
*   **Clé Primaire (Primary Key - PK)** : Un attribut ou un ensemble minimal d'attributs qui identifie de manière unique chaque tuple dans une relation. La clé primaire ne peut pas contenir de valeurs NULL.
*   **Clé Candidate (Candidate Key)** : Tout attribut ou ensemble minimal d'attributs qui peut servir de clé primaire. Une relation peut avoir plusieurs clés candidates, dont l'une est choisie comme clé primaire.
*   **Clé Étrangère (Foreign Key - FK)** : Un attribut ou un ensemble d'attributs dans une relation (la relation référençante) qui fait référence à la clé primaire (ou à une clé candidate) d'une autre relation (la relation référencée). Elle établit des liens entre les tables et assure l'intégrité référentielle.
*   **Intégrité Référentielle** : Une règle qui garantit que les valeurs de la clé étrangère dans la relation référençante correspondent toujours à des valeurs existantes de la clé primaire dans la relation référencée, ou sont NULL.
*   **Contrainte** : Une règle qui restreint les valeurs pouvant être stockées dans la base de données afin de maintenir la validité et la cohérence des données.
*   **NULL** : Une marque spéciale indiquant l'absence de valeur. Ce n'est pas zéro, ni une chaîne vide, mais l'indication qu'une valeur est inconnue ou inapplicable.

## Relational Theory

La théorie relationnelle, formulée par Edgar F. Codd, est le fondement mathématique des bases de données relationnelles. Elle repose sur des concepts de la théorie des ensembles et de la logique du premier ordre, offrant une base formelle pour la structuration, la manipulation et l'intégrité des données.

### Principes Fondamentaux

1.  **Représentation des Données en Relations** : Toutes les données sont représentées sous forme de tables bidimensionnelles (relations). Chaque relation a un nom unique et un ensemble d'attributs (colonnes).
2.  **Indépendance Logique et Physique des Données** : Le modèle relationnel sépare la manière dont les données sont logiquement organisées de la manière dont elles sont physiquement stockées. Cela permet de modifier le schéma physique sans affecter les applications qui accèdent aux données logiquement.
3.  **Opérations Basées sur l'Algèbre Relationnelle** : Les données sont manipulées à l'aide d'opérations définies par l'algèbre relationnelle (sélection, projection, jointure, union, intersection, différence, produit cartésien). Ces opérations sont déclaratives, c'est-à-dire qu'elles spécifient ce que l'on veut obtenir, et non comment l'obtenir.
4.  **Intégrité des Données** : La théorie relationnelle définit des règles d'intégrité pour maintenir la cohérence des données :
    *   **Intégrité d'Entité** : Chaque relation doit avoir une clé primaire, et aucune partie de la clé primaire ne peut être NULL. Cela garantit que chaque tuple est identifiable de manière unique.
    *   **Intégrité Référentielle** : Si une clé étrangère existe dans une relation, ses valeurs doivent soit correspondre à une valeur de clé primaire existante dans la relation référencée, soit être entièrement NULL. Cela maintient la cohérence des liens entre les tables.

### Normalisation

La **normalisation** est un processus de conception de base de données relationnelle qui vise à réduire la redondance des données et à améliorer l'intégrité des données. Elle implique la décomposition des tables en des tables plus petites et la définition de relations entre elles, en suivant un ensemble de règles appelées formes normales (1NF, 2NF, 3NF, BCNF, 4NF, 5NF). L'objectif est d'éliminer les anomalies d'insertion, de mise à jour et de suppression.

*   **Première Forme Normale (1NF)** : Chaque attribut doit contenir des valeurs atomiques (indivisibles), et il ne doit pas y avoir de groupes d'attributs répétitifs.
*   **Deuxième Forme Normale (2NF)** : La relation doit être en 1NF, et tous les attributs non-clés doivent dépendre entièrement de la clé primaire (pas de dépendances fonctionnelles partielles).
*   **Troisième Forme Normale (3NF)** : La relation doit être en 2NF, et il ne doit pas y avoir de dépendances fonctionnelles transitives (les attributs non-clés ne doivent pas dépendre d'autres attributs non-clés).

### Comparaison des Implémentations (Théorie Relationnelle)

Bien que tous les SGBDR relationnels adhèrent aux principes fondamentaux de la théorie relationnelle, des différences subtiles peuvent exister dans la manière dont ils appliquent ou étendent ces principes. Par exemple, certains SGBDR peuvent offrir des fonctionnalités qui, bien que pratiques, peuvent légèrement s'écarter de la pureté théorique pour des raisons de performance ou de flexibilité.

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Conformité ACID** | Forte | Forte (avec InnoDB) | Très forte | Forte | Forte (avec WAL) |
| **Typage des Données** | Stricte | Stricte (mais peut être coercitif) | Stricte | Stricte | Dynamique (typeless) |
| **NULL et Logique à Trois Valeurs** | Implémentation standard | Implémentation standard | Implémentation standard | Implémentation standard | Implémentation standard |
| **Vues Matérialisées** | Support natif | Non supporté directement (simulable) | Support natif | Support natif (Indexed Views) | Non supporté |

```sql
-- Exemple de normalisation (de 1NF à 2NF)
-- Table non normalisée (contient des dépendances partielles)
CREATE TABLE Orders_Denormalized (
    OrderID INT PRIMARY KEY,
    OrderDate DATE,
    CustomerID INT,
    CustomerName VARCHAR(100),
    ProductID INT,
    ProductName VARCHAR(100),
    Quantity INT,
    Price DECIMAL(10, 2)
);

-- Après normalisation en 2NF
CREATE TABLE Orders_Normalized (
    OrderID INT PRIMARY KEY,
    OrderDate DATE,
    CustomerID INT,
    FOREIGN KEY (CustomerID) REFERENCES Customers(CustomerID)
);

CREATE TABLE OrderItems (
    OrderItemID INT PRIMARY KEY AUTO_INCREMENT,
    OrderID INT,
    ProductID INT,
    Quantity INT,
    Price DECIMAL(10, 2),
    FOREIGN KEY (OrderID) REFERENCES Orders_Normalized(OrderID),
    FOREIGN KEY (ProductID) REFERENCES Products(ProductID)
);

CREATE TABLE Customers (
    CustomerID INT PRIMARY KEY,
    CustomerName VARCHAR(100)
);

CREATE TABLE Products (
    ProductID INT PRIMARY KEY,
    ProductName VARCHAR(100)
);
```

Cet exemple illustre comment la décomposition d'une table `Orders_Denormalized` en `Orders_Normalized`, `OrderItems`, `Customers` et `Products` permet de respecter la 2ème forme normale en éliminant les dépendances partielles et en réduisant la redondance des données.

[1]: https://www.postgresql.org/docs/current/datatype.html "PostgreSQL Documentation: Data Types"
[2]: https://dev.mysql.com/doc/refman/8.0/en/data-types.html "MySQL Documentation: Data Types"
[3]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/Data-Types.html "Oracle Database SQL Reference: Data Types"
[4]: https://learn.microsoft.com/en-us/sql/t-sql/data-types/data-types-transact-sql?view=sql-server-ver16 "SQL Server Documentation: Data Types"
[5]: https://www.sqlite.org/datatype3.html "SQLite Documentation: Datatypes In SQLite Version 3"
## Internal Database Mechanisms

La manière dont les SGBDR gèrent en interne les tables, colonnes et contraintes a un impact direct sur les performances, la fiabilité et l'évolutivité. Ces mécanismes incluent le stockage des données, l'indexation, la gestion de la concurrence et l'optimisation des requêtes.

### Stockage des Données

Les données des tables sont stockées sur disque dans des fichiers organisés selon des structures spécifiques au SGBDR. Chaque ligne est généralement stockée comme un enregistrement, et les colonnes sont stockées séquentiellement au sein de cet enregistrement. La manière dont les pages de données sont gérées, la taille des blocs de données et la façon dont les enregistrements sont mis à jour (in-place ou par versionnement) varient considérablement.

*   **Heap Tables (Tables en tas)** : Les lignes sont stockées sans ordre particulier. L'accès aux données se fait par balayage complet de la table ou via des index.
*   **Clustered Tables (Tables clusterisées)** : Les données sont physiquement stockées dans l'ordre de la clé primaire (ou d'un index clusterisé). Cela peut accélérer les requêtes basées sur cette clé, mais ralentir les insertions/mises à jour si l'ordre physique doit être maintenu.

#### Comparaison des Implémentations (Stockage)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Moteurs de Stockage** | Unifié (PostgreSQL lui-même) | Pluggable (InnoDB, MyISAM, Memory, etc.) | Unifié (Oracle Database) | Unifié (SQL Server) | Unifié (SQLite lui-même) |
| **Organisation Physique** | Heap tables par défaut, Index-Organized Tables via extensions | InnoDB: Clustered by PK; MyISAM: Heap | Heap tables, Index-Organized Tables (IOT) | Heap tables, Clustered Index (par défaut pour PK) | Heap tables |
| **MVCC (Multi-Version Concurrency Control)** | Oui (très robuste) | Oui (InnoDB) | Oui | Oui | Oui (via WAL) |
| **Stockage des LOBs (Large Objects)** | TOAST (The Oversized-Attribute Storage Technique) | Stockage interne ou externe selon la taille | LOB segments | Stockage interne ou externe | Stockage interne ou externe |

### Indexation

Les **index** sont des structures de données spéciales qui améliorent la vitesse de récupération des données sur une ou plusieurs colonnes d'une table. Ils fonctionnent de manière similaire à l'index d'un livre, permettant au SGBDR de trouver rapidement les lignes pertinentes sans avoir à parcourir toute la table. Les types d'index courants incluent B-tree, Bitmap, Hash, et Full-Text.

```sql
-- Exemple de création d'index
CREATE INDEX idx_employee_lastname ON Employees (LastName);
CREATE UNIQUE INDEX uix_employee_email ON Employees (Email);
```

#### Comparaison des Implémentations (Indexation)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Types d'Index Principaux** | B-tree, Hash, GIN, GiST, SP-GiST, BRIN | B-tree, Hash (Memory engine), Full-Text | B-tree, Bitmap, Function-based, Domain | B-tree (Clustered, Nonclustered), Columnstore, XML | B-tree |
| **Index Clusterisés** | Non directement (peut être simulé avec `CLUSTER`) | Oui (InnoDB) | Oui (Index-Organized Tables) | Oui (un par table) | Non directement |
| **Index sur Expressions** | Oui (Functional Indexes) | Non directement (peut être simulé avec colonnes virtuelles) | Oui (Function-based Indexes) | Oui (Computed Columns) | Non directement |

### Gestion de la Concurrence

La gestion de la concurrence assure que plusieurs transactions accédant simultanément aux mêmes données le fassent de manière cohérente et isolée. Cela implique des mécanismes de verrouillage (locks) et de contrôle de concurrence multi-version (MVCC).

*   **Verrouillage (Locking)** : Mécanisme qui empêche les accès concurrents non désirés aux données. Les verrous peuvent être partagés (lecture) ou exclusifs (écriture) et s'appliquer à différents niveaux (ligne, page, table).
*   **MVCC (Multi-Version Concurrency Control)** : Permet aux lecteurs de ne pas bloquer les écrivains et vice-versa en fournissant à chaque transaction une 
vue cohérente des données, même si d'autres transactions modifient ces données. Chaque modification crée une nouvelle version de la ligne, et les transactions lisent la version appropriée en fonction de leur point de départ.

### Comportement des Requêtes

Le comportement des requêtes est la manière dont le SGBDR interprète, optimise et exécute les instructions SQL pour interagir avec les tables, colonnes et contraintes. Ce processus implique plusieurs étapes clés :

1.  **Parsing (Analyse Syntaxique)** : La requête SQL est analysée pour vérifier sa syntaxe et sa sémantique. Le SGBDR s'assure que la requête est grammaticalement correcte et que les objets (tables, colonnes) référencés existent et sont accessibles.
2.  **Optimisation** : L'optimiseur de requêtes, un composant crucial du SGBDR, génère un plan d'exécution optimal pour la requête. Il évalue différentes stratégies d'accès aux données (utilisation d'index, jointures, balayages de table) et choisit celle qui est estimée la plus efficace en termes de coût (temps CPU, I/O, mémoire).
3.  **Exécution** : Le plan d'exécution choisi est mis en œuvre. Le SGBDR récupère les données nécessaires, applique les filtres, effectue les jointures et les agrégations, et renvoie le jeu de résultats.

#### Cycle de Vie d'une Requête

*   **Connexion** : Un client établit une connexion avec le SGBDR.
*   **Envoi de la Requête** : Le client envoie une instruction SQL au serveur.
*   **Analyse et Vérification** : Le serveur analyse la requête, vérifie les permissions et l'existence des objets.
*   **Optimisation** : L'optimiseur génère le plan d'exécution.
*   **Exécution** : Le moteur d'exécution exécute le plan, accède aux données et applique les opérations.
*   **Retour des Résultats** : Les résultats sont renvoyés au client.
*   **Déconnexion** : Le client ferme la connexion.

#### Comparaison des Implémentations (Optimiseur de Requêtes)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Optimiseur** | Basé sur les coûts (Cost-Based Optimizer - CBO) | Basé sur les coûts (CBO) | Basé sur les coûts (CBO) | Basé sur les coûts (CBO) | Basé sur les coûts (CBO) |
| **Statistiques** | Collecte automatique et manuelle (`ANALYZE`) | Collecte automatique et manuelle (`ANALYZE TABLE`) | Collecte automatique et manuelle (`DBMS_STATS`) | Collecte automatique et manuelle (`UPDATE STATISTICS`) | Collecte manuelle (`ANALYZE`) |
| **Hints d'Optimisation** | Non supporté directement (mais des outils comme `pg_hint_plan` existent) | Supporté (via commentaires SQL) | Supporté (via commentaires SQL) | Supporté (via commentaires SQL) | Non supporté |
| **Plans d'Exécution** | `EXPLAIN`, `EXPLAIN ANALYZE` | `EXPLAIN` | `EXPLAIN PLAN FOR`, `DBMS_XPLAN` | `EXPLAIN`, `SET SHOWPLAN_ALL ON` | `EXPLAIN QUERY PLAN` |

```sql
-- Exemple de plan d'exécution (PostgreSQL)
EXPLAIN ANALYZE
SELECT E.FirstName, E.LastName, D.DepartmentName
FROM Employees_With_Constraints E
JOIN Departments D ON E.DepartmentID = D.DepartmentID
WHERE E.Salary > 50000 AND D.DepartmentName = 'Sales';

-- Exemple de plan d'exécution (MySQL)
EXPLAIN
SELECT E.FirstName, E.LastName, D.DepartmentName
FROM Employees_With_Constraints E
JOIN Departments D ON E.DepartmentID = D.DepartmentID
WHERE E.Salary > 50000 AND D.DepartmentName = 'Sales';
```

L'analyse des plans d'exécution est une compétence essentielle pour les administrateurs de bases de données et les développeurs afin de comprendre comment le SGBDR exécute les requêtes et d'identifier les goulots d'étranglement potentiels.

[1]: https://www.postgresql.org/docs/current/storage-filelayout.html "PostgreSQL Documentation: Database File Layout"
[2]: https://dev.mysql.com/doc/refman/8.0/en/innodb-storage-engine.html "MySQL Documentation: InnoDB Storage Engine"
[3]: https://docs.oracle.com/en/database/oracle/oracle-database/19/cncpt/physical-storage-structures.html "Oracle Database Concepts: Physical Storage Structures"
[4]: https://learn.microsoft.com/en-us/sql/relational-databases/indexes/clustered-and-nonclustered-indexes-described?view=sql-server-ver16 "SQL Server Documentation: Clustered and Nonclustered Indexes"
[5]: https://www.sqlite.org/howtocorrupt.html "SQLite Documentation: How To Corrupt An SQLite Database File"
[6]: https://www.postgresql.org/docs/current/indexes-types.html "PostgreSQL Documentation: Index Types"
[7]: https://dev.mysql.com/doc/refman/8.0/en/mysql-indexes.html "MySQL Documentation: MySQL Indexes"
[8]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/CREATE-INDEX.html "Oracle Database SQL Reference: CREATE INDEX"
[9]: https://learn.microsoft.com/en-us/sql/relational-databases/indexes/indexes?view=sql-server-ver16 "SQL Server Documentation: Indexes"
[10]: https://www.sqlite.org/lang_createindex.html "SQLite Documentation: CREATE INDEX"
[11]: https://www.postgresql.org/docs/current/mvcc-intro.html "PostgreSQL Documentation: Introduction to MVCC"
[12]: https://dev.mysql.com/doc/refman/8.0/en/innodb-multi-versioning.html "MySQL Documentation: InnoDB Multi-Versioning"
[13]: https://docs.oracle.com/en/database/oracle/oracle-database/19/cncpt/data-concurrency-and-consistency.html "Oracle Database Concepts: Data Concurrency and Consistency"
[14]: https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide?view=sql-server-ver16 "SQL Server Documentation: Transaction Locking and Row Versioning Guide"
[15]: https://www.sqlite.org/wal.html "SQLite Documentation: Write-Ahead Logging"
[16]: https://www.postgresql.org/docs/current/sql-explain.html "PostgreSQL Documentation: EXPLAIN"
[17]: https://dev.mysql.com/doc/refman/8.0/en/explain.html "MySQL Documentation: EXPLAIN Statement"
[18]: https://docs.oracle.com/en/database/oracle/oracle-database/19/tgsql/using-explain-plan.html "Oracle Database SQL Tuning Guide: Using EXPLAIN PLAN"
[19]: https://learn.microsoft.com/en-us/sql/relational-databases/performance/display-an-execution-plan?view=sql-server-ver16 "SQL Server Documentation: Display an Execution Plan"
[20]: https://www.sqlite.org/eqp.html "SQLite Documentation: EXPLAIN QUERY PLAN"

## Common Workflows

La gestion des tables, colonnes et contraintes est une tâche quotidienne pour les développeurs et les administrateurs de bases de données. Voici quelques flux de travail courants :

### Conception de Schéma

La conception d'un schéma de base de données est la première étape cruciale. Elle implique la modélisation des entités et de leurs relations, la définition des tables, des colonnes avec leurs types de données appropriés, et l'établissement des contraintes pour assurer l'intégrité des données. Ce processus est souvent itératif et peut nécessiter l'utilisation d'outils de modélisation entité-relation (ERD).

*   **Identification des Entités** : Déterminer les objets principaux du système (ex: Utilisateurs, Produits, Commandes).
*   **Définition des Attributs** : Pour chaque entité, identifier les propriétés pertinentes (ex: pour Utilisateurs: Nom, Email, DateInscription).
*   **Établissement des Relations** : Définir comment les entités sont liées entre elles (ex: un Utilisateur peut avoir plusieurs Commandes).
*   **Normalisation** : Appliquer les formes normales pour réduire la redondance et améliorer l'intégrité.
*   **Définition des Contraintes** : Spécifier les clés primaires, clés étrangères, contraintes d'unicité et de vérification.

### Modification de Schéma (DDL)

Les schémas de bases de données évoluent avec les besoins des applications. Les opérations de langage de définition de données (DDL) permettent de modifier la structure des tables et des contraintes.

```sql
-- Ajouter une nouvelle colonne
ALTER TABLE Employees ADD COLUMN PhoneNumber VARCHAR(20);

-- Modifier le type de données d'une colonne (syntaxe varie selon le SGBDR)
-- PostgreSQL
ALTER TABLE Employees ALTER COLUMN PhoneNumber TYPE VARCHAR(25);
-- MySQL
ALTER TABLE Employees MODIFY COLUMN PhoneNumber VARCHAR(25);
-- SQL Server
ALTER TABLE Employees ALTER COLUMN PhoneNumber VARCHAR(25);

-- Ajouter une contrainte NOT NULL
ALTER TABLE Employees ALTER COLUMN PhoneNumber SET NOT NULL;

-- Supprimer une colonne
ALTER TABLE Employees DROP COLUMN PhoneNumber;

-- Ajouter une contrainte UNIQUE
ALTER TABLE Employees ADD CONSTRAINT UQ_PhoneNumber UNIQUE (PhoneNumber);
```

#### Comparaison des Implémentations (DDL)

| Opération | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Renommer Colonne** | `ALTER TABLE ... RENAME COLUMN ... TO ...` | `ALTER TABLE ... CHANGE COLUMN ...` | `ALTER TABLE ... RENAME COLUMN ... TO ...` | `sp_rename` (procédure stockée) | `ALTER TABLE ... RENAME COLUMN ... TO ...` (depuis 3.25.0) |
| **Modifier Type Colonne** | `ALTER TABLE ... ALTER COLUMN ... TYPE ...` | `ALTER TABLE ... MODIFY COLUMN ...` | `ALTER TABLE ... MODIFY ...` | `ALTER TABLE ... ALTER COLUMN ...` | `ALTER TABLE ... ADD COLUMN ...` (puis recréer la table) |
| **Ajouter/Supprimer Contrainte** | `ALTER TABLE ... ADD CONSTRAINT ...`, `DROP CONSTRAINT ...` | `ALTER TABLE ... ADD CONSTRAINT ...`, `DROP CONSTRAINT ...` | `ALTER TABLE ... ADD CONSTRAINT ...`, `DROP CONSTRAINT ...` | `ALTER TABLE ... ADD CONSTRAINT ...`, `DROP CONSTRAINT ...` | `ALTER TABLE ... ADD COLUMN ...` (pour nouvelles contraintes) |

### Gestion des Données (DML)

Une fois le schéma défini, les opérations de langage de manipulation de données (DML) sont utilisées pour insérer, mettre à jour, supprimer et récupérer les données.

```sql
-- Insertion de données
INSERT INTO Employees (EmployeeID, FirstName, LastName, HireDate, DepartmentID)
VALUES (1, 'Jean', 'Dupont', '2020-01-15', 101);

-- Mise à jour de données
UPDATE Employees SET Salary = 60000 WHERE EmployeeID = 1;

-- Suppression de données
DELETE FROM Employees WHERE EmployeeID = 1;

-- Sélection de données
SELECT FirstName, LastName, Salary FROM Employees WHERE DepartmentID = 101;
```

## Best Practices

L'application de bonnes pratiques est essentielle pour concevoir des bases de données robustes, performantes et maintenables.

### Conception de Tables et Colonnes

*   **Nommage Clair et Cohérent** : Utilisez des noms descriptifs pour les tables et les colonnes (ex: `employees`, `first_name`). Suivez une convention de nommage (snake_case, camelCase) de manière cohérente.
*   **Types de Données Appropriés** : Choisissez le type de données le plus restrictif qui puisse contenir les données attendues. Cela optimise le stockage et les performances (ex: `SMALLINT` au lieu de `INT` si les valeurs sont petites).
*   **Éviter les Colonnes Polymorphes** : Ne stockez pas des données de types différents dans la même colonne en fonction d'une autre colonne (anti-pattern).
*   **Utiliser des Valeurs par Défaut** : Définissez des valeurs par défaut pour les colonnes lorsque cela est logique, afin de simplifier les insertions et de garantir la cohérence.
*   **Commentaires** : Ajoutez des commentaires aux tables et colonnes pour documenter leur objectif, surtout dans les bases de données complexes. (PostgreSQL, MySQL, Oracle, SQL Server supportent les commentaires).

### Gestion des Contraintes

*   **Définir des Clés Primaires** : Chaque table doit avoir une clé primaire pour garantir l'unicité des lignes et faciliter les jointures.
*   **Utiliser des Clés Étrangères** : Implémentez des clés étrangères pour maintenir l'intégrité référentielle et modéliser les relations entre les tables. Définissez des actions `ON DELETE` et `ON UPDATE` appropriées (CASCADE, SET NULL, RESTRICT).
*   **Contraintes UNIQUE pour l'Unicité** : Utilisez des contraintes `UNIQUE` pour les colonnes ou groupes de colonnes qui doivent être uniques mais ne sont pas la clé primaire.
*   **Contraintes CHECK pour la Validation** : Appliquez des contraintes `CHECK` pour valider les données au niveau de la base de données, plutôt que de vous fier uniquement à la logique applicative.
*   **Nommer les Contraintes** : Donnez des noms significatifs aux contraintes (ex: `FK_Employee_Department`, `UQ_Employee_Email`) pour faciliter leur gestion et leur identification.

### Indexation Stratégique

*   **Indexer les Clés Primaires et Étrangères** : Les clés primaires sont généralement indexées automatiquement. Assurez-vous que les clés étrangères sont également indexées pour optimiser les performances des jointures.
*   **Indexer les Colonnes Fréquemment Quériées** : Créez des index sur les colonnes utilisées dans les clauses `WHERE`, `ORDER BY`, `GROUP BY` et `JOIN`.
*   **Éviter l'Over-Indexation** : Trop d'index peuvent ralentir les opérations d'insertion, de mise à jour et de suppression. Analysez les plans d'exécution et les statistiques d'utilisation des index.
*   **Index Composites** : Pour les requêtes qui filtrent sur plusieurs colonnes, un index composite peut être plus efficace qu'un index séparé sur chaque colonne.

### Sécurité et Permissions

*   **Principe du Moindre Privilège** : Accordez aux utilisateurs et aux applications uniquement les permissions nécessaires pour effectuer leurs tâches.
*   **Revues Régulières des Permissions** : Vérifiez et ajustez régulièrement les permissions pour s'assurer qu'elles sont toujours appropriées.

[1]: https://www.postgresql.org/docs/current/ddl-alter.html "PostgreSQL Documentation: ALTER TABLE"
[2]: https://dev.mysql.com/doc/refman/8.0/en/alter-table.html "MySQL Documentation: ALTER TABLE Statement"
[3]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/ALTER-TABLE.html "Oracle Database SQL Reference: ALTER TABLE"
[4]: https://learn.microsoft.com/en-us/sql/t-sql/statements/alter-table-transact-sql?view=sql-server-ver16 "SQL Server Documentation: ALTER TABLE"
[5]: https://www.sqlite.org/lang_altertable.html "SQLite Documentation: ALTER TABLE"
[6]: https://www.postgresql.org/docs/current/sql-comments.html "PostgreSQL Documentation: COMMENT"
[7]: https://dev.mysql.com/doc/refman/8.0/en/comments.html "MySQL Documentation: Comments"
[8]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/COMMENT.html "Oracle Database SQL Reference: COMMENT"
[9]: https://learn.microsoft.com/en-us/sql/t-sql/statements/comment-transact-sql?view=sql-server-ver16 "SQL Server Documentation: Comments"
[10]: https://www.sqlite.org/lang_comment.html "SQLite Documentation: Comments"
## Common Mistakes

Éviter les erreurs courantes est aussi important que d'appliquer les meilleures pratiques. Ces erreurs peuvent entraîner des problèmes de performance, d'intégrité des données et de maintenabilité.

### Erreurs de Conception de Schéma

*   **Manque de Normalisation** : Ne pas normaliser suffisamment peut entraîner une redondance des données, des anomalies de mise à jour et une difficulté à maintenir la cohérence. Par exemple, stocker le nom du client dans la table des commandes alors qu'il existe déjà une table `Clients`.
*   **Sur-Normalisation** : À l'inverse, une normalisation excessive peut fragmenter les données en trop de tables, augmentant la complexité des jointures et potentiellement dégradant les performances pour certaines requêtes.
*   **Clés Primaires Inappropriées** : Utiliser des colonnes qui peuvent changer ou qui ne sont pas intrinsèquement uniques comme clés primaires (par exemple, un numéro de sécurité sociale qui peut être réutilisé ou modifié).
*   **Absence de Clés Étrangères** : Ne pas définir de clés étrangères compromet l'intégrité référentielle, permettant des 
lignes orphelines ou des références à des données inexistantes.
*   **Types de Données Inadéquats** : Choisir un type de données trop large (ex: `VARCHAR(255)` pour un code postal) gaspille de l'espace et peut réduire les performances. Choisir un type trop petit peut entraîner des erreurs de troncature ou de dépassement de capacité.

### Erreurs d'Implémentation des Contraintes

*   **Contraintes CHECK Ignorées** : Dans certains SGBDR (comme MySQL avant 8.0.16 ou SQLite avant 3.25.0), les contraintes `CHECK` étaient parsées mais ignorées. Il est crucial de vérifier le comportement spécifique de la version du SGBDR utilisée.
*   **Clés Étrangères Désactivées** : Dans SQLite, les clés étrangères sont désactivées par défaut. Oublier de les activer (`PRAGMA foreign_keys = ON;`) peut entraîner des violations d'intégrité référentielle silencieuses.
*   **Actions ON DELETE/ON UPDATE Inappropriées** : Choisir `ON DELETE CASCADE` sans une compréhension claire de ses implications peut entraîner la suppression involontaire de grandes quantités de données. `ON DELETE RESTRICT` ou `ON DELETE NO ACTION` sont souvent plus sûrs par défaut.

### Erreurs de Performance

*   **Manque d'Indexation** : Ne pas créer d'index sur les colonnes fréquemment utilisées dans les clauses `WHERE`, `JOIN`, `ORDER BY` ou `GROUP BY` peut entraîner des balayages de table complets coûteux.
*   **Over-Indexation** : Trop d'index peuvent ralentir les opérations DML (INSERT, UPDATE, DELETE) car chaque modification de données nécessite également la mise à jour des index.
*   **Utilisation Incorrecte des Index** : Des requêtes mal écrites peuvent empêcher l'optimiseur d'utiliser les index disponibles (par exemple, appliquer une fonction à une colonne indexée dans la clause `WHERE`).
*   **Requêtes N+1** : Effectuer une requête pour récupérer une liste d'éléments, puis N requêtes supplémentaires pour récupérer les détails de chaque élément, au lieu d'une seule requête jointe.

## Advanced Techniques

Au-delà des concepts de base, il existe des techniques avancées pour optimiser l'utilisation des tables, colonnes et contraintes, et pour résoudre des problèmes complexes.

### Tables Partitionnées

La **partitionnement de table** consiste à diviser une grande table logique en plusieurs tables physiques plus petites, appelées partitions. Cela peut améliorer les performances des requêtes (en réduisant la quantité de données à scanner), faciliter la maintenance (par exemple, suppression rapide de vieilles données) et améliorer l'évolutivité.

```sql
-- Exemple de partitionnement par plage (PostgreSQL)
CREATE TABLE sales (
    sale_id BIGINT,
    sale_date DATE,
    amount NUMERIC(10, 2)
) PARTITION BY RANGE (sale_date);

CREATE TABLE sales_q1_2023 PARTITION OF sales
    FOR VALUES FROM (
'2023-01-01'
) TO (
'2023-04-01'
);

CREATE TABLE sales_q2_2023 PARTITION OF sales
    FOR VALUES FROM (
'2023-04-01'
) TO (
'2023-07-01'
);
```

#### Comparaison des Implémentations (Partitionnement)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Types de Partitionnement** | Range, List, Hash | Range, List, Hash, Key | Range, List, Hash, Composite | Range, List, Hash | Non supporté |
| **Gestion des Partitions** | Déclaratif, attachement/détachement | `ALTER TABLE ... ADD/DROP PARTITION` | `ALTER TABLE ... ADD/DROP/MERGE/SPLIT PARTITION` | `ALTER TABLE ... SWITCH PARTITION` | N/A |

### Index sur Expressions (Functional Indexes)

Certains SGBDR permettent de créer des index sur le résultat d'une fonction ou d'une expression appliquée à une ou plusieurs colonnes. Cela est utile lorsque les requêtes filtrent fréquemment sur des valeurs calculées.

```sql
-- Exemple d'index sur expression (PostgreSQL)
CREATE INDEX idx_lower_email ON Employees (LOWER(Email));

-- Utilisation dans une requête
SELECT * FROM Employees WHERE LOWER(Email) = 'jean.dupont@example.com';
```

### Colonnes Virtuelles/Générées

Les **colonnes virtuelles** (ou générées) sont des colonnes dont les valeurs sont calculées à partir d'autres colonnes de la même table. Elles ne stockent pas de données physiques (sauf si elles sont `STORED`), mais peuvent être indexées et utilisées comme des colonnes normales.

```sql
-- Exemple de colonne générée (MySQL)
CREATE TABLE products_with_total (
    product_id INT PRIMARY KEY,
    price DECIMAL(10, 2),
    quantity INT,
    total_value DECIMAL(10, 2) AS (price * quantity) STORED
);
```

#### Comparaison des Implémentations (Colonnes Virtuelles/Générées)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Colonnes Générées** | Oui (depuis 12) | Oui (depuis 5.7) | Oui (Virtual Columns) | Oui (Computed Columns) | Non supporté |
| **Types de Génération** | `STORED` | `VIRTUAL`, `STORED` | `VIRTUAL` | `PERSISTED` | N/A |

### Contraintes Différables

Les contraintes sont généralement vérifiées immédiatement après chaque instruction DML. Cependant, certaines contraintes (notamment les clés étrangères et les contraintes `CHECK`) peuvent être déclarées comme **différables**, ce qui signifie que leur vérification peut être reportée à la fin de la transaction. Cela est utile pour les opérations complexes qui nécessitent de violer temporairement une contrainte.

```sql
-- Exemple de contrainte différable (PostgreSQL)
CREATE TABLE parents (
    parent_id INT PRIMARY KEY
);

CREATE TABLE children (
    child_id INT PRIMARY KEY,
    parent_id INT REFERENCES parents(parent_id) DEFERRABLE INITIALLY DEFERRED
);

BEGIN;
INSERT INTO children (child_id, parent_id) VALUES (1, 999); -- Temporairement invalide
INSERT INTO parents (parent_id) VALUES (999);
COMMIT; -- La contrainte est vérifiée ici
```

[1]: https://www.postgresql.org/docs/current/ddl-partitioning.html "PostgreSQL Documentation: Table Partitioning"
[2]: https://dev.mysql.com/doc/refman/8.0/en/partitioning.html "MySQL Documentation: Partitioning"
[3]: https://docs.oracle.com/en/database/oracle/oracle-database/19/admin/managing-partitions.html "Oracle Database Administrator's Guide: Managing Partitions"
[4]: https://learn.microsoft.com/en-us/sql/relational-databases/partitions/partitioned-tables-and-indexes?view=sql-server-ver16 "SQL Server Documentation: Partitioned Tables and Indexes"
[5]: https://www.postgresql.org/docs/current/indexes-functional.html "PostgreSQL Documentation: Indexes on Expressions"
[6]: https://dev.mysql.com/doc/refman/8.0/en/create-table-generated-columns.html "MySQL Documentation: CREATE TABLE ... Generated Columns"
[7]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/CREATE-TABLE.html#GUID-F9CE0CC0-5932-42C3-A486-40333710251E__GUID-4747043F-545B-4734-927F-69022662243A "Oracle Database SQL Reference: CREATE TABLE (Virtual Columns)"
[8]: https://learn.microsoft.com/en-us/sql/relational-databases/tables/specify-computed-columns-in-a-table?view=sql-server-ver16 "SQL Server Documentation: Specify Computed Columns in a Table"
[9]: https://www.postgresql.org/docs/current/sql-set-constraints.html "PostgreSQL Documentation: SET CONSTRAINTS"
## Real-World Examples

Les concepts de tables, colonnes et contraintes prennent tout leur sens lorsqu'ils sont appliqués à des scénarios réels. Voici quelques exemples concrets de modélisation et d'optimisation.

### Scénario 1: Système de Gestion de Bibliothèque

Considérons un système de gestion de bibliothèque où nous avons besoin de stocker des informations sur les livres, les auteurs et les emprunts.

```sql
-- Table des Auteurs
CREATE TABLE Authors (
    AuthorID INT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    BirthDate DATE,
    CONSTRAINT UQ_AuthorName UNIQUE (FirstName, LastName)
);

-- Table des Livres
CREATE TABLE Books (
    BookID INT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    Title VARCHAR(255) NOT NULL,
    PublicationYear INT CHECK (PublicationYear > 0),
    AuthorID INT NOT NULL,
    ISBN VARCHAR(13) UNIQUE NOT NULL,
    CONSTRAINT FK_Book_Author FOREIGN KEY (AuthorID) REFERENCES Authors(AuthorID)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Table des Membres de la Bibliothèque
CREATE TABLE Members (
    MemberID INT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Email VARCHAR(255) UNIQUE NOT NULL CHECK (Email LIKE '%@%.%'),
    RegistrationDate DATE DEFAULT CURRENT_DATE
);

-- Table des Emprunts
CREATE TABLE Loans (
    LoanID INT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    BookID INT NOT NULL,
    MemberID INT NOT NULL,
    LoanDate DATE DEFAULT CURRENT_DATE,
    ReturnDate DATE,
    CONSTRAINT FK_Loan_Book FOREIGN KEY (BookID) REFERENCES Books(BookID)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT FK_Loan_Member FOREIGN KEY (MemberID) REFERENCES Members(MemberID)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT CHK_ReturnDate CHECK (ReturnDate IS NULL OR ReturnDate >= LoanDate)
);

-- Index pour les recherches fréquentes
CREATE INDEX IDX_Book_Title ON Books (Title);
CREATE INDEX IDX_Member_Email ON Members (Email);
CREATE INDEX IDX_Loan_BookID ON Loans (BookID);
CREATE INDEX IDX_Loan_MemberID ON Loans (MemberID);
```

Cet exemple démontre l'utilisation de clés primaires auto-incrémentées, de contraintes `NOT NULL`, `UNIQUE`, `CHECK`, et de clés étrangères avec des actions `ON DELETE` et `ON UPDATE` pour maintenir l'intégrité des données. Les index sont ajoutés pour optimiser les recherches courantes.

### Scénario 2: Système de Suivi des Commandes E-commerce

Un système e-commerce nécessite de gérer les clients, les produits, les commandes et les articles de commande.

```sql
-- Table des Clients
CREATE TABLE Customers (
    CustomerID INT PRIMARY KEY AUTO_INCREMENT,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Email VARCHAR(255) UNIQUE NOT NULL,
    Address VARCHAR(255),
    City VARCHAR(100),
    Country VARCHAR(100)
) ENGINE=InnoDB;

-- Table des Produits
CREATE TABLE Products (
    ProductID INT PRIMARY KEY AUTO_INCREMENT,
    ProductName VARCHAR(255) NOT NULL,
    Description TEXT,
    Price DECIMAL(10, 2) NOT NULL CHECK (Price >= 0),
    StockQuantity INT NOT NULL CHECK (StockQuantity >= 0)
) ENGINE=InnoDB;

-- Table des Commandes
CREATE TABLE Orders (
    OrderID INT PRIMARY KEY AUTO_INCREMENT,
    CustomerID INT NOT NULL,
    OrderDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    TotalAmount DECIMAL(10, 2) NOT NULL CHECK (TotalAmount >= 0),
    OrderStatus ENUM('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled') DEFAULT 'Pending',
    CONSTRAINT FK_Order_Customer FOREIGN KEY (CustomerID) REFERENCES Customers(CustomerID)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Table des Articles de Commande
CREATE TABLE OrderItems (
    OrderItemID INT PRIMARY KEY AUTO_INCREMENT,
    OrderID INT NOT NULL,
    ProductID INT NOT NULL,
    Quantity INT NOT NULL CHECK (Quantity > 0),
    UnitPrice DECIMAL(10, 2) NOT NULL CHECK (UnitPrice >= 0),
    CONSTRAINT FK_OrderItem_Order FOREIGN KEY (OrderID) REFERENCES Orders(OrderID)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT FK_OrderItem_Product FOREIGN KEY (ProductID) REFERENCES Products(ProductID)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT UQ_OrderItem UNIQUE (OrderID, ProductID) -- Empêche les doublons pour un même produit dans une commande
) ENGINE=InnoDB;

-- Index pour les recherches et jointures fréquentes
CREATE INDEX IDX_Customer_Email ON Customers (Email);
CREATE INDEX IDX_Product_Name ON Products (ProductName);
CREATE INDEX IDX_Order_CustomerID ON Orders (CustomerID);
CREATE INDEX IDX_OrderItem_OrderID ON OrderItems (OrderID);
CREATE INDEX IDX_OrderItem_ProductID ON OrderItems (ProductID);
```

Cet exemple utilise des types de données spécifiques à MySQL (`ENUM`, `AUTO_INCREMENT` avec `ENGINE=InnoDB`) et des contraintes pour gérer un flux de commande typique. La contrainte `UQ_OrderItem` est un exemple d'unicité composite.

## Performance Considerations

La conception des tables, colonnes et contraintes a un impact majeur sur les performances d'une base de données. Une bonne conception peut réduire les temps de réponse des requêtes, optimiser l'utilisation des ressources et améliorer l'expérience utilisateur.

### Impact des Tables et Colonnes

*   **Taille des Lignes** : Des lignes plus petites (moins de colonnes, types de données plus compacts) réduisent la quantité de données à lire du disque et à transférer en mémoire, améliorant ainsi les performances I/O.
*   **Types de Données** : Utiliser le type de données le plus approprié et le plus petit possible pour chaque colonne. Par exemple, un `INT` au lieu d'un `BIGINT` si les valeurs ne dépassent pas la capacité d'un `INT`.
*   **NULL vs NOT NULL** : Les colonnes `NOT NULL` peuvent parfois être plus performantes car le SGBDR n'a pas besoin de gérer l'état `NULL`, ce qui peut simplifier l'optimisation des requêtes et le stockage.
*   **Colonnes LOB (Large Object)** : Le stockage de grandes quantités de texte ou de données binaires (BLOB/CLOB) directement dans la table peut dégrader les performances. Souvent, il est préférable de stocker ces données séparément et de ne conserver qu'une référence dans la table principale.

### Impact des Contraintes

*   **Clés Primaires** : L'existence d'une clé primaire (généralement indexée) est cruciale pour des recherches rapides et des jointures efficaces. Sans PK, les opérations de recherche peuvent devenir très lentes.
*   **Clés Étrangères** : Les clés étrangères, bien qu'essentielles pour l'intégrité, peuvent avoir un léger coût de performance lors des opérations DML (INSERT, UPDATE, DELETE) car le SGBDR doit vérifier la référence. Cependant, ce coût est généralement compensé par les bénéfices en termes d'intégrité et de simplification de la logique applicative. Il est crucial d'indexer les colonnes de clés étrangères pour accélérer les jointures.
*   **Contraintes UNIQUE** : Les contraintes `UNIQUE` nécessitent la création d'un index unique, ce qui ajoute un coût lors des insertions et mises à jour, mais accélère les recherches sur ces colonnes.
*   **Contraintes CHECK** : Les contraintes `CHECK` sont évaluées à chaque insertion ou mise à jour, ce qui peut ajouter une surcharge. Cependant, elles évitent des erreurs de données coûteuses à corriger ultérieurement.

### Stratégies d'Optimisation

*   **Indexation Appropriée** : L'indexation est la technique la plus puissante pour améliorer les performances des requêtes. Identifiez les requêtes lentes et les colonnes fréquemment utilisées dans les clauses `WHERE`, `JOIN`, `ORDER BY` et `GROUP BY` pour créer des index pertinents.
*   **Analyse des Plans d'Exécution** : Utilisez `EXPLAIN` (ou son équivalent) pour comprendre comment le SGBDR exécute vos requêtes et identifier les goulots d'étranglement. Cela permet d'ajuster les index ou de réécrire les requêtes.
*   **Partitionnement** : Pour les très grandes tables, le partitionnement peut améliorer les performances en réduisant la quantité de données à scanner pour une requête donnée, et en facilitant la gestion des données (archivage, suppression).
*   **Dénormalisation Stratégique** : Dans certains cas, une légère dénormalisation (introduire une certaine redondance) peut améliorer les performances de lecture pour des requêtes spécifiques, au détriment d'une complexité accrue pour les opérations DML et d'un risque d'anomalies. Cela doit être fait avec prudence et après une analyse approfondie.
*   **Optimisation des Requêtes** : Écrivez des requêtes efficaces. Évitez les `SELECT *`, utilisez des `JOIN` appropriés, et minimisez l'utilisation de fonctions sur les colonnes indexées dans les clauses `WHERE`.

[1]: https://www.postgresql.org/docs/current/populate.html "PostgreSQL Documentation: Populating a Database"
[2]: https://dev.mysql.com/doc/refman/8.0/en/insert.html "MySQL Documentation: INSERT Statement"
[3]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/INSERT.html "Oracle Database SQL Reference: INSERT Statement"
[4]: https://learn.microsoft.com/en-us/sql/t-sql/statements/insert-transact-sql?view=sql-server-ver16 "SQL Server Documentation: INSERT Statement"
[5]: https://www.sqlite.org/lang_insert.html "SQLite Documentation: INSERT Statement"
[6]: https://www.postgresql.org/docs/current/sql-update.html "PostgreSQL Documentation: UPDATE Statement"
[7]: https://dev.mysql.com/doc/refman/8.0/en/update.html "MySQL Documentation: UPDATE Statement"
[8]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/UPDATE.html "Oracle Database SQL Reference: UPDATE Statement"
[9]: https://learn.microsoft.com/en-us/sql/t-sql/statements/update-transact-sql?view=sql-server-ver16 "SQL Server Documentation: UPDATE Statement"
[10]: https://www.sqlite.org/lang_update.html "SQLite Documentation: UPDATE Statement"
[11]: https://www.postgresql.org/docs/current/sql-delete.html "PostgreSQL Documentation: DELETE Statement"
[12]: https://dev.mysql.com/doc/refman/8.0/en/delete.html "MySQL Documentation: DELETE Statement"
[13]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/DELETE.html "Oracle Database SQL Reference: DELETE Statement"
[14]: https://learn.microsoft.com/en-us/sql/t-sql/statements/delete-transact-sql?view=sql-server-ver16 "SQL Server Documentation: DELETE Statement"
[15]: https://www.sqlite.org/lang_delete.html "SQLite Documentation: DELETE Statement"
[16]: https://www.postgresql.org/docs/current/sql-select.html "PostgreSQL Documentation: SELECT Statement"
[17]: https://dev.mysql.com/doc/refman/8.0/en/select.html "MySQL Documentation: SELECT Statement"
[18]: https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/SELECT.html "Oracle Database SQL Reference: SELECT Statement"
[19]: https://learn.microsoft.com/en-us/sql/t-sql/queries/select-transact-sql?view=sql-server-ver16 "SQL Server Documentation: SELECT Statement"
[20]: https://www.sqlite.org/lang_select.html "SQLite Documentation: SELECT Statement"
## Scalability Considerations

L'évolutivité (scalability) est la capacité d'un système à gérer une charge de travail croissante. Pour les bases de données, cela signifie pouvoir gérer un volume de données plus important, un nombre accru d'utilisateurs concurrents et des requêtes plus complexes sans dégradation significative des performances. Les tables, colonnes et contraintes jouent un rôle crucial dans la conception d'une base de données évolutive.

### Stratégies d'Évolutivité

*   **Partitionnement** : Comme mentionné précédemment, le partitionnement horizontal (sharding) ou vertical des tables peut distribuer la charge de travail sur plusieurs disques ou serveurs, améliorant ainsi les performances et la gestion des grandes tables. Le choix de la clé de partitionnement est critique pour l'efficacité.
*   **Sharding** : Une forme de partitionnement horizontal où les données sont distribuées sur plusieurs instances de base de données distinctes. Chaque shard contient un sous-ensemble des données de la table. Cela permet une évolutivité massive, mais introduit une complexité de gestion et de requêtage.
*   **Réplication** : La création de copies de la base de données sur plusieurs serveurs. La réplication peut améliorer la disponibilité (en cas de défaillance d'un serveur) et l'évolutivité en lecture (en distribuant les requêtes de lecture sur les répliques). Les tables et leurs contraintes doivent être répliquées de manière cohérente.
*   **Dénormalisation Stratégique** : Pour les systèmes à forte charge de lecture, une dénormalisation contrôlée peut réduire le nombre de jointures nécessaires, améliorant ainsi les performances de lecture au détriment d'une complexité accrue pour les écritures et la maintenance de l'intégrité.

#### Comparaison des Implémentations (Évolutivité)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Réplication** | Streaming Replication, Logical Replication | Statement-based, Row-based, Group Replication | Data Guard, GoldenGate | Always On Availability Groups, Log Shipping | Non supporté directement (gestion manuelle des fichiers) |
| **Sharding** | Via extensions ou outils tiers | MySQL Cluster, outils tiers | Sharding natif (depuis 12c) | Outils tiers, applications | Non supporté |
| **Clustering** | PostgreSQL-XL, Citus Data | MySQL Cluster | Real Application Clusters (RAC) | Always On Failover Cluster Instances | Non supporté |

## Security Considerations

La sécurité des données est primordiale. Les tables, colonnes et contraintes sont au cœur de la protection des informations sensibles contre les accès non autorisés, les modifications malveillantes et les fuites de données.

### Menaces et Mesures de Protection

*   **Injections SQL** : Une des menaces les plus courantes. Les attaquants insèrent du code SQL malveillant dans les entrées utilisateur pour manipuler les requêtes. L'utilisation de requêtes paramétrées ou de procédures stockées est essentielle pour prévenir les injections SQL.

    ```sql
    -- Exemple d'injection SQL (vulnérable)
    -- user_input = 

    -- user_input = "' OR '1'='1"
    SELECT * FROM Users WHERE Username = 
'" + user_input + "' AND Password = 'password';

    -- Requête paramétrée (sécurisée)
    SELECT * FROM Users WHERE Username = ? AND Password = ?;
    ```

*   **Privilèges et Permissions** : Le principe du moindre privilège doit être appliqué. Les utilisateurs et les rôles ne devraient avoir que les permissions nécessaires pour accéder aux tables et colonnes spécifiques dont ils ont besoin. Par exemple, un utilisateur d'application ne devrait pas avoir de droits `DROP TABLE`.

    ```sql
    -- Accorder des permissions spécifiques
    GRANT SELECT, INSERT ON Employees TO app_user;
    GRANT UPDATE (Salary) ON Employees TO hr_manager;
    
    -- Révoquer des permissions
    REVOKE DELETE ON Employees FROM app_user;
    ```

*   **Chiffrement des Données** : Les données sensibles stockées dans les colonnes doivent être chiffrées, soit au niveau de la base de données (Transparent Data Encryption - TDE), soit au niveau de l'application. Cela protège les données en cas d'accès non autorisé aux fichiers de la base de données.
*   **Audit et Journalisation** : La journalisation des accès et des modifications aux tables et colonnes sensibles permet de détecter les activités suspectes et de répondre aux exigences de conformité.
*   **Contraintes de Sécurité** : Les contraintes `CHECK` peuvent être utilisées pour renforcer la sécurité en validant les données avant leur insertion, empêchant ainsi certains types d'attaques ou d'erreurs.

#### Comparaison des Implémentations (Sécurité)

| Caractéristique | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
|---|---|---|---|---|---|
| **Authentification** | SCRAM-SHA-256, GSSAPI, SSPI, Certificats | MySQL Native, LDAP, PAM, Kerberos | Oracle Native, LDAP, Kerberos, RADIUS | SQL Server, Windows, Azure AD | Fichier de base de données |
| **Autorisation (Rôles)** | Rôles granulaires, Row-Level Security (RLS) | Rôles, Column-Level Privileges | Rôles, Virtual Private Database (VPD) | Rôles, Row-Level Security (RLS) | Pas de gestion de rôles native |
| **Chiffrement au Repos** | Extensions (ex: pgcrypto), OS-level | InnoDB Data-at-Rest Encryption | Transparent Data Encryption (TDE) | Transparent Data Encryption (TDE) | OS-level |
| **Audit** | pgAudit, journaux | Audit Plugin, journaux | Unified Auditing | SQL Server Audit | Journaux d'application |

## Production Recommendations

Pour les environnements de production, la robustesse, la performance et la sécurité des tables, colonnes et contraintes sont primordiales. Voici des recommandations clés :

*   **Conception Robuste** : Investissez du temps dans une conception de schéma bien pensée, normalisée (mais pas excessivement), avec des clés primaires, clés étrangères et contraintes d'intégrité définies de manière appropriée. Utilisez des outils de modélisation pour visualiser et valider le schéma.
*   **Tests Approfondis** : Testez la performance et l'intégrité du schéma sous des charges de travail réalistes. Incluez des tests de stress pour les opérations DML et des tests de performance pour les requêtes critiques.
*   **Surveillance et Optimisation** : Surveillez régulièrement les performances de la base de données, en particulier les requêtes lentes. Utilisez les plans d'exécution pour identifier les goulots d'étranglement et ajustez les index ou la conception du schéma si nécessaire. Maintenez les statistiques de l'optimiseur à jour.
*   **Gestion des Changements de Schéma** : Mettez en place un processus rigoureux pour les modifications de schéma en production. Utilisez des outils de migration de base de données (comme Flyway ou Liquibase) pour gérer les versions du schéma et appliquer les changements de manière contrôlée et réversible.
*   **Sauvegardes et Récupération** : Assurez-vous d'avoir une stratégie de sauvegarde et de récupération fiable. Testez régulièrement la capacité à restaurer la base de données à partir des sauvegardes.
*   **Sécurité en Couches** : Implémentez une sécurité en couches, incluant l'authentification forte, la gestion granulaire des privilèges, la prévention des injections SQL, et le chiffrement des données sensibles.
*   **Documentation** : Maintenez une documentation à jour du schéma de la base de données, y compris les tables, colonnes, contraintes, index et leurs objectifs. Cela facilite la maintenance et l'intégration pour les nouvelles équipes.

## Official References

*   **PostgreSQL Documentation**:
    *   [PostgreSQL Documentation](https://www.postgresql.org/docs/current/)
    *   [PostgreSQL Documentation: CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html)
    *   [PostgreSQL Documentation: Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

*   **MySQL Documentation**:
    *   [MySQL 8.0 Reference Manual](https://dev.mysql.com/doc/refman/8.0/en/)
    *   [MySQL Documentation: CREATE TABLE Statement](https://dev.mysql.com/doc/refman/8.0/en/create-table.html)
    *   [MySQL Documentation: Constraint Types](https://dev.mysql.com/doc/refman/8.0/en/constraint-types.html)

*   **Oracle Database Documentation**:
    *   [Oracle Database 19c Documentation](https://docs.oracle.com/en/database/oracle/oracle-database/19/index.html)
    *   [Oracle Database SQL Reference: CREATE TABLE](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/CREATE-TABLE.html)
    *   [Oracle Database SQL Reference: Constraints](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/Constraints.html)

*   **SQL Server Documentation**:
    *   [SQL Server Documentation](https://learn.microsoft.com/en-us/sql/sql-server/?view=sql-server-ver16)
    *   [SQL Server Documentation: CREATE TABLE (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/statements/create-table-transact-sql?view=sql-server-ver16)
    *   [SQL Server Documentation: Primary Keys](https://learn.microsoft.com/en-us/sql/relational-databases/tables/create-primary-keys?view=sql-server-ver16)

*   **SQLite Documentation**:
    *   [SQLite Home Page](https://www.sqlite.org/index.html)
    *   [SQLite Documentation: CREATE TABLE](https://www.sqlite.org/lang_createtable.html)
    *   [SQLite Documentation: Foreign Key Support](https://www.sqlite.org/foreignkeys.html)

*   **ISO/ANSI SQL Standards**:
    *   [ISO/IEC 9075-1:2023 Information technology — Database languages — SQL — Part 1: Framework (SQL/Framework)](https://www.iso.org/standard/79893.html)
    *   [ISO/IEC 9075-2:2023 Information technology — Database languages — SQL — Part 2: Foundation (SQL/Foundation)](https://www.iso.org/standard/79894.html)
