# SQL
## Common Table Expressions (CTEs)

### Overview
Les Common Table Expressions (CTEs), introduites dans la norme **ANSI SQL:1999** (également connue sous le nom de SQL3) et popularisées avec **SQL:2003**, représentent une fonctionnalité puissante et élégante du langage SQL. Elles permettent de définir un jeu de résultats temporaire et nommé qui peut être référencé au sein d'une seule instruction `SELECT`, `INSERT`, `UPDATE`, `DELETE` ou `MERGE`. Conceptuellement, une CTE agit comme une vue temporaire, mais sa portée est limitée à la requête dans laquelle elle est définie, ce qui la rend particulièrement utile pour décomposer des requêtes complexes en blocs logiques plus petits et plus gérables.

Avant l'avènement des CTEs, les développeurs SQL s'appuyaient souvent sur des sous-requêtes imbriquées ou des vues dérivées (tables dérivées) pour atteindre des objectifs similaires. Bien que fonctionnelles, ces approches pouvaient rapidement rendre les requêtes difficiles à lire, à comprendre et à maintenir, surtout lorsqu'elles devenaient profondément imbriquées. Les CTEs ont été conçues pour améliorer la **lisibilité** et la **maintenabilité** du code SQL en offrant une structure plus claire et une sémantique plus intuitive pour les calculs intermédiaires.

Leur adoption généralisée par les principaux systèmes de gestion de bases de données relationnelles (SGBDR) tels que **PostgreSQL**, **MySQL** (à partir de la version 8.0), **SQL Server**, **Oracle** et **SQLite** témoigne de leur valeur. Elles sont devenues un outil indispensable pour les professionnels des bases de données, facilitant la gestion des requêtes récursives, la simplification des jointures complexes et l'organisation du code SQL pour une meilleure compréhension et optimisation.

### Core Concepts

Au cœur des CTEs se trouve la clause `WITH`, qui précède l'instruction SQL principale. La syntaxe de base d'une CTE est la suivante :

```sql
WITH nom_cte (colonne1, colonne2, ...)
AS
(
    -- Définition de la requête de la CTE
    SELECT colonne1, colonne2, ...
    FROM table
    WHERE condition
)
-- Utilisation de la CTE dans la requête principale
SELECT T.colonne1, T.colonne2
FROM nom_cte AS T
WHERE T.colonne1 > valeur;
```

Une CTE peut être pensée comme une table temporaire ou une vue qui n'existe que pendant l'exécution de la requête. Elle n'est pas stockée physiquement dans la base de données et est recréée à chaque exécution de la requête. Les concepts clés incluent :

*   **Nommage Temporaire** : Chaque CTE est nommée, ce qui permet de la référencer facilement dans la requête principale ou d'autres CTEs au sein de la même clause `WITH`.
*   **Portée Limitée** : La portée d'une CTE est strictement limitée à l'instruction SQL qui la suit immédiatement. Elle ne peut pas être référencée par d'autres requêtes en dehors de cette instruction.
*   **Lisibilité Améliorée** : En décomposant une requête complexe en étapes logiques nommées, les CTEs améliorent considérablement la lisibilité et la compréhension du code.
*   **Réutilisabilité** : Une CTE peut être référencée plusieurs fois dans la requête principale ou dans d'autres CTEs définies dans la même clause `WITH`, évitant ainsi la répétition de code.
*   **CTEs Récursives** : Une des fonctionnalités les plus puissantes des CTEs est leur capacité à être récursives, permettant de traiter des structures hiérarchiques ou graphiques (par exemple, des organigrammes, des chemins dans un réseau).

**Exemple simple de CTE :**

Considérons une table `Employes` avec les colonnes `ID`, `Nom`, `DepartementID`, et `Salaire`. Nous voulons trouver les employés qui gagnent plus que le salaire moyen de leur département.

**Sans CTE (en utilisant une sous-requête) :**

```sql
SELECT e.Nom, e.Salaire, e.DepartementID
FROM Employes e
WHERE e.Salaire > (
    SELECT AVG(e2.Salaire)
    FROM Employes e2
    WHERE e2.DepartementID = e.DepartementID
);
```

**Avec CTE :**

```sql
WITH SalaireMoyenDepartement AS (
    SELECT DepartementID, AVG(Salaire) AS SalaireMoyen
    FROM Employes
    GROUP BY DepartementID
)
SELECT e.Nom, e.Salaire, e.DepartementID
FROM Employes e
JOIN SalaireMoyenDepartement smd ON e.DepartementID = smd.DepartementID
WHERE e.Salaire > smd.SalaireMoyen;
```

Dans cet exemple, la version avec CTE est plus claire car elle sépare logiquement le calcul du salaire moyen par département de la sélection finale des employés. La CTE `SalaireMoyenDepartement` est définie une fois et utilisée ensuite, ce qui rend la requête plus modulaire.
### Terminology

Pour une compréhension approfondie des CTEs, il est essentiel de maîtriser la terminologie associée :

*   **Common Table Expression (CTE)** : Un jeu de résultats temporaire et nommé, défini par une instruction `WITH`, qui peut être référencé au sein d'une seule instruction SQL (SELECT, INSERT, UPDATE, DELETE, MERGE).

    > "A common table expression (CTE) can be thought of as a temporary named result set that you can reference within a SELECT, INSERT, UPDATE, or DELETE statement." [1]

*   **Clause `WITH`** : La clause SQL qui introduit et définit une ou plusieurs CTEs. Elle précède la requête principale qui utilise ces CTEs.

*   **CTE Récursive** : Une CTE qui fait référence à elle-même. Elle est utilisée pour interroger des données hiérarchiques ou graphiques, comme les structures arborescentes ou les chemins dans un graphe. Une CTE récursive se compose généralement d'une partie d'ancrage (non récursive) et d'une partie récursive, unies par un opérateur `UNION ALL` ou `UNION`.

*   **Partie d'Ancrage (Anchor Member)** : La première partie d'une CTE récursive qui établit le jeu de résultats initial. Elle est exécutée une seule fois et ne fait pas référence à la CTE elle-même.

*   **Partie Récursive (Recursive Member)** : La deuxième partie d'une CTE récursive qui fait référence à la CTE elle-même. Elle est exécutée de manière itérative, traitant les résultats de l'itération précédente jusqu'à ce qu'aucun nouveau résultat ne soit généré ou qu'une condition de terminaison soit atteinte.

*   **Requête Principale (Outer Query)** : L'instruction SQL finale (SELECT, INSERT, UPDATE, DELETE, MERGE) qui utilise la ou les CTEs définies dans la clause `WITH`.

*   **Sous-requête (Subquery)** : Une requête imbriquée dans une autre requête. Les CTEs sont souvent utilisées comme une alternative plus lisible aux sous-requêtes complexes.

*   **Vue Dérivée (Derived Table)** : Un jeu de résultats temporaire créé par une sous-requête dans la clause `FROM` d'une requête. Les CTEs offrent une syntaxe plus claire que les vues dérivées pour des scénarios similaires.

[1] Microsoft Docs. *WITH common_table_expression (Transact-SQL)*. [https://learn.microsoft.com/en-us/sql/t-sql/queries/with-common-table-expression-transact-sql?view=sql-server-ver17](https://learn.microsoft.com/en-us/sql/t-sql/queries/with-common-table-expression-transact-sql?view=sql-server-ver17)
### Relational Theory

Les Common Table Expressions s'inscrivent naturellement dans le cadre de la **théorie relationnelle**, le fondement mathématique des bases de données relationnelles. En essence, une CTE est une expression relationnelle qui définit une relation (une table) temporaire. Cette relation est le résultat d'une opération sur d'autres relations, et elle peut ensuite être utilisée comme opérande dans d'autres expressions relationnelles.

Dans la théorie relationnelle, toutes les opérations (sélection, projection, jointure, union, etc.) prennent une ou plusieurs relations en entrée et produisent une nouvelle relation en sortie. Les CTEs adhèrent parfaitement à ce principe. Elles permettent de nommer le résultat d'une sous-requête complexe, transformant ainsi une expression relationnelle intermédiaire en une entité nommée qui peut être manipulée ultérieurement. Cela favorise une approche plus **déclarative** et **compositionnelle** de l'écriture des requêtes.

Considérons l'algèbre relationnelle, où une requête est une séquence d'opérations. Une CTE peut être vue comme une étape intermédiaire dans cette séquence, où le résultat d'une sous-expression est matérialisé logiquement (bien que pas nécessairement physiquement) et nommé pour être réutilisé. Cela aide à maintenir la **clarté sémantique** de la requête, car chaque CTE représente une étape logique distincte dans la transformation des données.

Par exemple, si nous avons une CTE `A` qui est le résultat d'une opération `Op1(R)` et une CTE `B` qui est le résultat d'une opération `Op2(A)`, puis une requête finale `Op3(B)`. Cette structure est directement transposable en algèbre relationnelle : `Op3(Op2(Op1(R)))`. Les CTEs ne modifient pas les principes fondamentaux de la théorie relationnelle, mais elles offrent une syntaxe plus lisible et plus gérable pour exprimer des compositions complexes d'opérations relationnelles.

Elles renforcent également le concept de **fermeture relationnelle**, où le résultat de toute opération relationnelle est lui-même une relation, permettant ainsi d'enchaîner les opérations. Les CTEs encapsulent ce concept en fournissant un moyen de nommer ces relations intermédiaires, ce qui est particulièrement utile pour les requêtes récursives où la relation est définie en termes d'elle-même, nécessitant une approche itérative pour atteindre un point fixe.
### Internal Database Mechanisms

La manière dont les Common Table Expressions sont traitées en interne par les SGBDR est cruciale pour comprendre leur performance et leur comportement. Contrairement aux tables temporaires physiques, les CTEs sont des constructions logiques qui n'existent que pendant l'exécution d'une seule instruction. Leur traitement dépend fortement de l'optimiseur de requêtes de chaque moteur.

#### Optimiseur de Requêtes et Matérialisation

Le rôle de l'**optimiseur de requêtes** est de déterminer le plan d'exécution le plus efficace pour une requête donnée. Pour les CTEs, l'optimiseur a deux stratégies principales :

1.  **Inlining (ou Fusion)** : L'optimiseur peut choisir de traiter la CTE comme une simple macro textuelle, en l'intégrant directement dans la requête principale. Dans ce cas, la CTE n'est pas matérialisée (c'est-à-dire que son résultat n'est pas stocké temporairement), et l'optimiseur peut appliquer des optimisations globales à l'ensemble de la requête. C'est le comportement par défaut dans de nombreux SGBDR, notamment pour les CTEs non récursives.
2.  **Matérialisation** : L'optimiseur peut décider de calculer le résultat de la CTE une seule fois et de le stocker temporairement en mémoire ou sur disque. Ce résultat matérialisé est ensuite utilisé chaque fois que la CTE est référencée dans la requête principale. La matérialisation est souvent utilisée pour les CTEs récursives ou lorsque la CTE est référencée plusieurs fois et que son calcul est coûteux.

La décision de matérialiser ou d'inliner est prise par l'optimiseur en fonction de divers facteurs, tels que la complexité de la CTE, le nombre de fois où elle est référencée, la taille estimée du jeu de résultats et les statistiques disponibles.

#### Comportement Spécifique aux Moteurs

Les principaux SGBDR implémentent les CTEs avec des nuances :

*   **PostgreSQL** :
    *   Par défaut, PostgreSQL traite les CTEs comme des **optimisation barriers** (barrières d'optimisation), ce qui signifie qu'elles sont généralement matérialisées. Cela peut empêcher certaines optimisations globales mais assure que la CTE est calculée une seule fois. [2]
    *   Cependant, l'optimiseur peut parfois inliner des CTEs simples s'il détermine que cela est plus efficace. [3]
    *   La clause `MATERIALIZED` ou `NOT MATERIALIZED` peut être utilisée explicitement pour influencer le comportement de l'optimiseur à partir de PostgreSQL 12. `WITH ... AS MATERIALIZED (...)` force la matérialisation, tandis que `WITH ... AS NOT MATERIALIZED (...)` encourage l'inlining. [4]
    *   PostgreSQL 17 apporte des améliorations significatives aux plans de requête pour les CTEs matérialisées. [5]

*   **MySQL** :
    *   Les CTEs ont été introduites dans MySQL 8.0. Avant cela, les utilisateurs devaient s'appuyer sur des vues dérivées ou des tables temporaires. [6]
    *   MySQL 8.0 a amélioré les performances des CTEs, et l'optimiseur est capable de les inliner ou de les matérialiser selon le contexte. [7]
    *   Pour les CTEs récursives, MySQL les matérialise toujours pour gérer l'itération.

*   **SQL Server** :
    *   SQL Server supporte les CTEs depuis SQL Server 2005. [8]
    *   L'optimiseur de SQL Server est généralement très performant pour inliner les CTEs non récursives, les traitant comme des vues logiques. [9]
    *   Les CTEs récursives sont toujours matérialisées, et SQL Server utilise un algorithme itératif pour les résoudre.

*   **Oracle** :
    *   Oracle implémente les CTEs via la clause `WITH` (également appelée sous-requête de factorisation). [10]
    *   Par défaut, Oracle tente d'inliner les CTEs. Cependant, l'indice `/*+ MATERIALIZE */` peut être utilisé pour forcer la matérialisation d'une CTE, ce qui peut être bénéfique si la CTE est complexe et référencée plusieurs fois. [11]
    *   L'indice `/*+ INLINE */` peut être utilisé pour forcer l'inlining.

*   **SQLite** :
    *   SQLite supporte les CTEs, y compris les CTEs récursives. [12]
    *   Étant un moteur embarqué léger, SQLite gère les CTEs de manière efficace, souvent en les matérialisant en mémoire pour les requêtes complexes ou récursives, mais il peut aussi les inliner pour des cas plus simples.

#### Indexation et Verrous

Étant donné que les CTEs sont des jeux de résultats temporaires et non des objets de base de données persistants, elles n'ont pas d'index propres et ne sont pas directement soumises à des verrous au niveau de la CTE elle-même. Cependant, les requêtes qui définissent la CTE et la requête principale qui l'utilise interagissent avec les tables sous-jacentes, et ce sont ces interactions qui déclenchent l'utilisation des index existants et l'application des mécanismes de verrouillage habituels du SGBDR.

Si une CTE est matérialisée, le SGBDR peut créer une structure temporaire (souvent en mémoire ou dans un espace temporaire sur disque) pour stocker ses résultats. Cette structure temporaire peut être optimisée pour l'accès, mais elle ne bénéficie pas des index persistants des tables d'origine. Les verrous sont appliqués sur les tables source pendant l'exécution de la requête de la CTE et de la requête principale, garantissant l'intégrité des données.

#### Mémoire et Stockage Temporaire

La matérialisation des CTEs peut consommer de la **mémoire** ou de l'**espace disque temporaire** (tempdb dans SQL Server, tablespace temporaire dans Oracle, etc.), surtout si le jeu de résultats de la CTE est volumineux. Une gestion efficace de ces ressources est essentielle pour éviter les problèmes de performance. Les SGBDR allouent dynamiquement ces ressources et les libèrent une fois la requête terminée.

[2] PostgreSQL Documentation. *WITH Queries (Common Table Expressions)*. [https://www.postgresql.org/docs/current/queries-with.html](https://www.postgresql.org/docs/current/queries-with.html)
[3] Stack Overflow. *CTE optimisations - postgresql*. [https://stackoverflow.com/questions/20403792/cte-optimisations](https://stackoverflow.com/questions/20403792/cte-optimisations)
[4] PostgreSQL Documentation. *WITH Queries (Common Table Expressions)*. [https://www.postgresql.org/docs/current/queries-with.html](https://www.postgresql.org/docs/current/queries-with.html)
[5] pganalyze. *Waiting for Postgres 17: Better Query Plans for Materialized CTE Scans*. [https://pganalyze.com/blog/5mins-postgres-17-materialized-cte-scans](https://pganalyze.com/blog/5mins-postgres-17-materialized-cte-scans)
[6] MySQL Documentation. *MySQL 8.0: Improved performance with CTE*. [https://dev.mysql.com/blog-archive/mysql-8-0-improved-performance-with-cte/](https://dev.mysql.com/blog-archive/mysql-8-0-improved-performance-with-cte/)
[7] MySQL Documentation. *MySQL 8.0: Improved performance with CTE*. [https://dev.mysql.com/blog-archive/mysql-8-0-improved-performance-with-cte/](https://dev.mysql.com/blog-archive/mysql-8-0-improved-performance-with-cte/)
[8] SQL Shack. *SQL Server Common Table Expressions (CTE)*. [https://www.sqlshack.com/sql-server-common-table-expressions-cte/](https://www.sqlshack.com/sql-server-common-table-expressions-cte/)
[9] SQLServerCentral. *Common Table Expression Misunderstandings*. [https://www.sqlservercentral.com/editorials/common-table-expression-misunderstandings](https://www.sqlservercentral.com/editorials/common-table-expression-misunderstandings)
[10] Oracle Documentation. *SQL WITH Clause (Subquery Factoring)*. [https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlqr/WITH-clause.html](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlqr/WITH-clause.html)
[11] Oracle Documentation. *SQL WITH Clause (Subquery Factoring)*. [https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlqr/WITH-clause.html](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlqr/WITH-clause.html)
[12] SQLite Documentation. *WITH Clause*. [https://www.sqlite.org/lang_with.html](https://www.sqlite.org/lang_with.html)
pousser des prédicats dans la CTE matérialisée.
4.  **Exécution** : Le plan d'exécution choisi est mis en œuvre. Si la CTE est matérialisée, son résultat est d'abord calculé et stocké. Ensuite, la requête principale est exécutée en utilisant ce résultat temporaire.

#### Comportement des CTEs Récursives

Les CTEs récursives ont un comportement d'exécution distinct. Elles sont résolues de manière itérative :

1.  **Partie d'Ancrage** : La requête de la partie d'ancrage est exécutée une seule fois pour produire le jeu de résultats initial.
2.  **Partie Récursive** : La requête de la partie récursive est exécutée de manière répétée. À chaque itération, elle opère sur le jeu de résultats produit par l'itération précédente (ou la partie d'ancrage pour la première itération). Les nouveaux enregistrements générés sont ajoutés au jeu de résultats global de la CTE.
3.  **Condition de Terminaison** : Le processus itératif se poursuit jusqu'à ce qu'une itération ne produise plus de nouveaux enregistrements, ou qu'une condition de terminaison explicite (par exemple, une profondeur maximale) soit atteinte. Il est crucial de s'assurer qu'une CTE récursive a une condition de terminaison pour éviter des boucles infinies.

**Exemple de CTE Récursive (Hiérarchie d'Employés) :**

```sql
WITH RECURSIVE EmployeHierarchy AS (
    -- Partie d'ancrage: Sélectionne le PDG (celui qui n'a pas de manager)
    SELECT ID, Nom, ManagerID, 0 AS Niveau
    FROM Employes
    WHERE ManagerID IS NULL

    UNION ALL

    -- Partie récursive: Jointure avec la CTE elle-même pour trouver les subordonnés
    SELECT e.ID, e.Nom, e.ManagerID, eh.Niveau + 1 AS Niveau
    FROM Employes e
    JOIN EmployeHierarchy eh ON e.ManagerID = eh.ID
)
SELECT ID, Nom, ManagerID, Niveau
FROM EmployeHierarchy
ORDER BY Niveau, Nom;
```

Ce type de requête est idéal pour naviguer dans des structures arborescentes comme les organigrammes, les catégories de produits ou les chemins de dépendance. Le mot-clé `RECURSIVE` est obligatoire dans la plupart des SGBDR (PostgreSQL, MySQL, SQLite) pour indiquer une CTE récursive, tandis que SQL Server et Oracle le déduisent de la référence interne à la CTE.

#### Différences de Comportement

Bien que le concept général soit le même, les SGBDR peuvent présenter des différences subtiles dans le comportement des CTEs :

*   **Détection de Cycle** : Certains SGBDR (comme SQL Server et Oracle) offrent des mécanismes intégrés pour détecter et gérer les cycles dans les CTEs récursives, ce qui est crucial pour éviter les boucles infinies dans les données cycliques. PostgreSQL et MySQL nécessitent une gestion manuelle des cycles via des colonnes de chemin ou des compteurs d'itération.
*   **Ordre d'Évaluation** : Pour les CTEs non récursives, l'ordre dans lequel elles sont définies dans la clause `WITH` n'affecte généralement pas le résultat final, car l'optimiseur peut les réorganiser. Cependant, pour les CTEs récursives, l'ordre de la partie d'ancrage et de la partie récursive est fondamental.
*   **Matérialisation par Défaut** : Comme mentionné précédemment, PostgreSQL a tendance à matérialiser les CTEs par défaut, tandis que d'autres SGBDR comme SQL Server et Oracle ont une propension plus forte à les inliner si cela est jugé plus performant. Ces comportements par défaut peuvent être influencés par des indices d'optimiseur ou des mots-clés spécifiques (`MATERIALIZED` / `NOT MATERIALIZED` dans PostgreSQL).

Comprendre ces nuances est essentiel pour écrire des requêtes CTEs performantes et robustes sur différentes plateformes de bases de données.
### Common Workflows

Les Common Table Expressions (CTEs) sont des outils polyvalents qui simplifient de nombreux flux de travail SQL complexes. Voici quelques-uns des cas d'usage les plus courants et efficaces :

#### 1. Simplification de Requêtes Complexes

Le cas d'usage le plus fondamental des CTEs est de décomposer une requête monolithique en étapes logiques plus petites et plus lisibles. Chaque CTE peut encapsuler une partie spécifique de la logique métier, rendant la requête globale plus facile à comprendre, à déboguer et à maintenir.

**Exemple : Calcul des ventes totales par région et par mois**

```sql
WITH VentesMensuelles AS (
    SELECT
        DATE_TRUNC('month', DateCommande) AS Mois,
        RegionID,
        SUM(Montant) AS TotalVentes
    FROM Commandes
    GROUP BY 1, 2
),
ClassementRegions AS (
    SELECT
        Mois,
        RegionID,
        TotalVentes,
        RANK() OVER (PARTITION BY Mois ORDER BY TotalVentes DESC) AS Rang
    FROM VentesMensuelles
)
SELECT
    Mois,
    RegionID,
    TotalVentes
FROM ClassementRegions
WHERE Rang <= 3
ORDER BY Mois, Rang;
```

Dans cet exemple, `VentesMensuelles` calcule les ventes agrégées, puis `ClassementRegions` utilise ces résultats pour classer les régions, avant que la requête finale ne sélectionne les trois meilleures régions par mois. Chaque étape est claire et distincte.

#### 2. Traitement de Données Hiérarchiques ou Graphiques (CTEs Récursives)

Les CTEs récursives sont la solution standard pour interroger des données organisées de manière hiérarchique (arborescences) ou sous forme de graphes. Cela inclut les organigrammes, les structures de catégories de produits, les chemins de dépendance, ou les réseaux sociaux.

**Exemple : Trouver tous les subordonnés d'un employé donné**

```sql
WITH RECURSIVE Subordonnes AS (
    -- Ancre: L'employé initial
    SELECT ID, Nom, ManagerID, 0 AS Niveau
    FROM Employes
    WHERE ID = 101 -- ID de l'employé dont on veut trouver les subordonnés

    UNION ALL

    -- Récursif: Trouver les subordonnés directs des subordonnés déjà trouvés
    SELECT e.ID, e.Nom, e.ManagerID, s.Niveau + 1 AS Niveau
    FROM Employes e
    JOIN Subordonnes s ON e.ManagerID = s.ID
)
SELECT ID, Nom, ManagerID, Niveau
FROM Subordonnes;
```

Ce type de requête est extrêmement puissant pour naviguer dans des relations parent-enfant de profondeur arbitraire.

#### 3. Référence Multiple à un Même Jeu de Résultats

Lorsqu'un même jeu de résultats intermédiaire doit être utilisé plusieurs fois dans une requête plus large, une CTE permet de le définir une seule fois, améliorant ainsi la lisibilité et potentiellement la performance (si la CTE est matérialisée par l'optimiseur).

**Exemple : Comparer les ventes d'un produit avec la moyenne et le total**

```sql
WITH VentesProduit AS (
    SELECT
        ProduitID,
        SUM(Montant) AS TotalVentesProduit
    FROM LigneCommandes
    WHERE ProduitID = 123
    GROUP BY ProduitID
),
StatistiquesGlobales AS (
    SELECT
        AVG(Montant) AS MoyenneVentesGlobales,
        SUM(Montant) AS TotalVentesGlobales
    FROM LigneCommandes
)
SELECT
    vp.ProduitID,
    vp.TotalVentesProduit,
    sg.MoyenneVentesGlobales,
    sg.TotalVentesGlobales,
    (vp.TotalVentesProduit - sg.MoyenneVentesGlobales) AS DifferenceMoyenne
FROM VentesProduit vp, StatistiquesGlobales sg;
```

Ici, `VentesProduit` et `StatistiquesGlobales` sont calculées une fois et utilisées dans la requête finale.

#### 4. Pagination Avancée

Les CTEs, souvent en combinaison avec des fonctions de fenêtrage, sont idéales pour implémenter des logiques de pagination complexes, comme la récupération de la N-ième page de résultats ou la gestion des décalages.

**Exemple : Récupérer la deuxième page de 10 enregistrements**

```sql
WITH ArticlesClasse AS (
    SELECT
        ID, Titre, DatePublication,
        ROW_NUMBER() OVER (ORDER BY DatePublication DESC) AS RangLigne
    FROM Articles
)
SELECT ID, Titre, DatePublication
FROM ArticlesClasse
WHERE RangLigne BETWEEN 11 AND 20;
```

#### 5. Opérations de Modification de Données (INSERT, UPDATE, DELETE, MERGE)

Les CTEs ne sont pas limitées aux requêtes `SELECT`. Elles peuvent être utilisées pour préparer les données avant une opération de modification, ce qui est particulièrement utile pour des logiques complexes.

**Exemple : Mettre à jour les salaires des employés d'un département spécifique**

```sql
WITH EmployesADeplacer AS (
    SELECT ID
    FROM Employes
    WHERE DepartementID = 5
)
UPDATE Employes
SET Salaire = Salaire * 1.10
WHERE ID IN (SELECT ID FROM EmployesADeplacer);
```

Bien que cet exemple puisse être réalisé avec une sous-requête, la CTE améliore la clarté si la logique de sélection des employés devient plus complexe.

Ces flux de travail démontrent la flexibilité et la puissance des CTEs pour structurer et résoudre des problèmes SQL variés, allant de la simple amélioration de la lisibilité à la gestion de structures de données complexes.
### Best Practices

L'utilisation efficace des Common Table Expressions (CTEs) va au-delà de la simple connaissance de leur syntaxe. Adopter les meilleures pratiques permet d'écrire des requêtes plus lisibles, maintenables et performantes.

#### 1. Améliorer la Lisibilité et la Maintenabilité

*   **Décomposer les Requêtes Complexes** : Utilisez les CTEs pour diviser une logique complexe en étapes logiques plus petites et nommées. Chaque CTE doit idéalement avoir une seule responsabilité claire. Cela transforme une longue requête monolithique en une séquence d'opérations plus faciles à suivre.
*   **Nommage Significatif** : Donnez aux CTEs et à leurs colonnes des noms descriptifs qui reflètent leur objectif ou le contenu des données qu'elles produisent. Évitez les noms génériques comme `cte1`, `temp_data`, etc.
*   **Indentation et Formatage** : Appliquez une indentation cohérente et un formatage clair pour rendre la structure de la clause `WITH` et des CTEs individuelles facile à lire. Traitez chaque CTE comme une sous-requête indépendante pour le formatage.

#### 2. Optimisation des Performances

*   **Comprendre la Matérialisation** : Soyez conscient que les CTEs ne sont pas toujours matérialisées (stockées temporairement). Dans de nombreux SGBDR, l'optimiseur peut choisir de les inliner. Si une CTE est référencée plusieurs fois et que son calcul est coûteux, la matérialisation peut améliorer les performances. Inversement, si elle est référencée une seule fois, l'inlining est souvent plus efficace.
    *   **PostgreSQL** : Utilisez `MATERIALIZED` ou `NOT MATERIALIZED` explicitement si vous avez des exigences de performance spécifiques et que le comportement par défaut de l'optimiseur ne convient pas.
    *   **Oracle** : Utilisez l'indice `/*+ MATERIALIZE */` pour forcer la matérialisation si nécessaire.
*   **Filtrage Précoce** : Appliquez les conditions de filtrage (clauses `WHERE`) le plus tôt possible dans la définition de la CTE pour réduire la quantité de données traitées à chaque étape. Cela permet à l'optimiseur de travailler sur des ensembles de données plus petits.
*   **Éviter les Calculs Répétés** : Si un calcul coûteux est nécessaire plusieurs fois, encapsulez-le dans une CTE pour qu'il ne soit exécuté qu'une seule fois. Cela est particulièrement vrai pour les fonctions agrégées ou les fonctions de fenêtrage.

#### 3. Gestion des CTEs Récursives

*   **Assurer une Condition de Terminaison** : Pour les CTEs récursives, il est impératif d'avoir une condition de terminaison claire dans la partie récursive pour éviter les boucles infinies et les erreurs de dépassement de pile. Cela se fait généralement via une clause `WHERE` qui limite la profondeur ou une condition qui arrête l'itération lorsque plus aucun nouvel enregistrement n'est trouvé.
*   **Détection de Cycle** : Pour les SGBDR qui ne gèrent pas la détection de cycle automatiquement (comme PostgreSQL et MySQL), implémentez des mécanismes pour détecter et gérer les cycles dans vos données hiérarchiques. Cela peut impliquer l'utilisation d'une colonne de chemin (`path`) ou d'un compteur d'itération pour éviter de revisiter les mêmes nœuds.

#### 4. Quand Utiliser et Quand Éviter

*   **Utiliser les CTEs pour** :
    *   Simplifier des requêtes complexes en étapes logiques.
    *   Traiter des données hiérarchiques ou graphiques (récursivité).
    *   Référencer un même jeu de résultats intermédiaire plusieurs fois.
    *   Améliorer la lisibilité par rapport aux sous-requêtes imbriquées ou aux vues dérivées complexes.
    *   Effectuer des opérations de modification de données basées sur des logiques intermédiaires complexes.
*   **Éviter les CTEs si** :
    *   La requête est simple et ne bénéficie pas d'une décomposition.
    *   Vous avez besoin d'un objet persistant qui peut être indexé ou référencé par d'autres requêtes (utilisez une vue ou une table temporaire).
    *   La CTE est utilisée une seule fois et ne contient pas de logique complexe qui justifierait une encapsulation séparée (une sous-requête peut être suffisante).

En suivant ces pratiques, les développeurs peuvent exploiter pleinement la puissance des CTEs pour écrire du code SQL plus robuste, plus clair et plus performant.
### Common Mistakes

Bien que les CTEs soient un outil puissant, leur mauvaise utilisation peut entraîner des problèmes de performance, de lisibilité ou des erreurs logiques. Voici quelques erreurs courantes et comment les éviter :

#### 1. Abuser des CTEs pour des Requêtes Simples

**Erreur :** Utiliser une CTE pour une requête très simple qui ne nécessite pas de décomposition ou de réutilisation.

```sql
WITH EmployesActifs AS (
    SELECT ID, Nom
    FROM Employes
    WHERE Statut = 'Actif'
)
SELECT ID, Nom
FROM EmployesActifs;
```

**Correction :** Pour une requête aussi simple, une sous-requête directe ou même une simple clause `WHERE` est plus appropriée et plus concise.

```sql
SELECT ID, Nom
FROM Employes
WHERE Statut = 'Actif';
```

**Raison :** Bien que l'impact sur les performances soit souvent minime pour des requêtes très simples, l'utilisation excessive de CTEs peut rendre le code inutilement verbeux et masquer la logique essentielle.

#### 2. Oublier la Condition de Terminaison dans les CTEs Récursives

**Erreur :** Créer une CTE récursive sans une condition de terminaison adéquate, ce qui conduit à une boucle infinie et à une erreur de dépassement de pile ou à une consommation excessive de ressources.

```sql
WITH RECURSIVE BoucleInfinie AS (
    SELECT 1 AS Num
    UNION ALL
    SELECT Num + 1
    FROM BoucleInfinie
)
SELECT Num FROM BoucleInfinie;
```

**Correction :** Toujours inclure une clause `WHERE` dans la partie récursive pour définir une condition d'arrêt.

```sql
WITH RECURSIVE Compteur AS (
    SELECT 1 AS Num
    UNION ALL
    SELECT Num + 1
    FROM Compteur
    WHERE Num < 100 -- Condition de terminaison
)
SELECT Num FROM Compteur;
```

**Raison :** Les CTEs récursives doivent toujours avoir une base (partie d'ancrage) et une étape récursive qui progresse vers une condition d'arrêt. Sans cela, la requête ne se terminera jamais.

#### 3. Attendre une Amélioration Automatique des Performances

**Erreur :** Supposer que l'utilisation d'une CTE améliorera automatiquement les performances par rapport à une sous-requête ou une vue dérivée équivalente.

**Correction :** Comprendre que l'optimiseur de requêtes peut traiter les CTEs de différentes manières (inlining vs. matérialisation). Les CTEs sont principalement un outil de lisibilité et de structuration. Les gains de performance sont secondaires et dépendent de l'optimiseur et du scénario.

**Raison :** Dans de nombreux cas, l'optimiseur peut transformer une CTE en une sous-requête équivalente. La performance dépendra alors de la complexité de la logique et de la capacité de l'optimiseur à trouver un plan efficace. Il est crucial d'analyser le plan d'exécution (`EXPLAIN` ou `EXPLAIN ANALYZE`) pour comprendre le comportement réel.

#### 4. Mauvaise Gestion de la Matérialisation

**Erreur :** Ne pas tenir compte du comportement de matérialisation par défaut du SGBDR, ce qui peut entraîner des calculs répétés ou une consommation excessive de mémoire.

**Correction :** Pour les CTEs coûteuses référencées plusieurs fois, envisagez de forcer la matérialisation si le SGBDR le permet et si l'analyse du plan d'exécution le justifie. Pour les CTEs simples référencées une seule fois, assurez-vous qu'elles sont inlinées si possible.

**Raison :** Si une CTE coûteuse est inlinée et référencée plusieurs fois, son calcul peut être répété, ce qui dégrade les performances. Inversement, matérialiser une CTE volumineuse peut consommer beaucoup de mémoire ou d'espace disque temporaire.

#### 5. Ignorer les Différences entre SGBDR

**Erreur :** Appliquer les mêmes hypothèses de comportement des CTEs (notamment en termes de récursivité et de matérialisation) à tous les SGBDR sans vérifier leur implémentation spécifique.

**Correction :** Se familiariser avec les nuances d'implémentation des CTEs dans chaque SGBDR utilisé (PostgreSQL, MySQL, SQL Server, Oracle, SQLite). Par exemple, la gestion des cycles dans les CTEs récursives varie.

**Raison :** Les comportements par défaut et les fonctionnalités spécifiques (comme `MATERIALIZED` dans PostgreSQL ou les indices d'optimiseur dans Oracle) peuvent avoir un impact significatif sur la performance et la correction logique des requêtes. Une approche 
uniforme peut conduire à des surprises.
### Advanced Techniques

Au-delà des utilisations de base, les CTEs offrent des possibilités avancées pour résoudre des problèmes SQL complexes et optimiser la logique des requêtes.

#### 1. CTEs Multiples dans une Seule Clause `WITH`

Il est possible de définir plusieurs CTEs au sein d'une même clause `WITH`, et chaque CTE peut faire référence aux CTEs précédemment définies dans la même clause. Cela permet de construire des logiques complexes étape par étape.

**Exemple : Calculer les ventes par catégorie, puis les ventes totales, puis le pourcentage par catégorie**

```sql
WITH VentesParCategorie AS (
    SELECT
        c.NomCategorie,
        SUM(lc.Montant) AS TotalVentes
    FROM Categories c
    JOIN Produits p ON c.ID = p.CategorieID
    JOIN LigneCommandes lc ON p.ID = lc.ProduitID
    GROUP BY c.NomCategorie
),
TotalGlobalVentes AS (
    SELECT SUM(TotalVentes) AS GrandTotal
    FROM VentesParCategorie
)
SELECT
    vpc.NomCategorie,
    vpc.TotalVentes,
    tgv.GrandTotal,
    (vpc.TotalVentes * 100.0 / tgv.GrandTotal) AS PourcentageVentes
FROM VentesParCategorie vpc, TotalGlobalVentes tgv;
```

Dans cet exemple, `TotalGlobalVentes` utilise le résultat de `VentesParCategorie`.

#### 2. CTEs Récursives pour les Chemins les Plus Courts ou les Plus Longs

Les CTEs récursives peuvent être adaptées pour trouver des chemins spécifiques dans des graphes, comme le chemin le plus court ou le plus long entre deux nœuds.

**Exemple : Trouver le chemin le plus court dans un réseau de transport**

Supposons une table `Routes` avec `Depart`, `Arrivee`, `Distance`.

```sql
WITH RECURSIVE Chemins AS (
    -- Ancre: Départ de la ville A
    SELECT
        Depart AS VilleActuelle,
        Arrivee AS ProchaineVille,
        Distance AS DistanceTotale,
        CAST(Depart || ' -> ' || Arrivee AS TEXT) AS Chemin,
        1 AS NombreTroncons
    FROM Routes
    WHERE Depart = 'A'

    UNION ALL

    -- Récursif: Explorer les routes à partir de la prochaine ville
    SELECT
        c.VilleActuelle,
        r.Arrivee,
        c.DistanceTotale + r.Distance,
        CAST(c.Chemin || ' -> ' || r.Arrivee AS TEXT),
        c.NombreTroncons + 1
    FROM Chemins c
    JOIN Routes r ON c.ProchaineVille = r.Depart
    WHERE c.Chemin NOT LIKE '%' || r.Arrivee || '%'
)
SELECT *
FROM Chemins
WHERE ProchaineVille = 'Z' -- Ville d'arrivée désirée
ORDER BY DistanceTotale
LIMIT 1;
```

La condition `c.Chemin NOT LIKE '%' || r.Arrivee || '%'` est cruciale pour éviter les cycles et trouver des chemins simples.

#### 3. Utilisation des CTEs avec des Fonctions de Fenêtrage

Les CTEs se combinent très bien avec les fonctions de fenêtrage pour des analyses complexes, comme le calcul de moyennes mobiles, de classements ou de totaux cumulés.

**Exemple : Calculer le classement des employés par département et leur salaire cumulé**

```sql
WITH ClassementEmployes AS (
    SELECT
        ID, Nom, DepartementID, Salaire,
        RANK() OVER (PARTITION BY DepartementID ORDER BY Salaire DESC) AS RangDepartement,
        SUM(Salaire) OVER (PARTITION BY DepartementID ORDER BY Salaire DESC) AS SalaireCumuleDepartement
    FROM Employes
)
SELECT *
FROM ClassementEmployes
WHERE RangDepartement <= 3;
```

#### 4. CTEs pour la Génération de Séries de Données

Les CTEs récursives peuvent être utilisées pour générer des séries de nombres, de dates ou d'autres séquences, ce qui est utile pour les rapports ou les analyses où des données manquantes doivent être complétées.

**Exemple : Générer une série de dates pour un mois**

```sql
WITH RECURSIVE DatesMois AS (
    -- Ancre: Première date du mois
    SELECT CAST('2026-05-01' AS DATE) AS Jour

    UNION ALL

    -- Récursif: Ajouter un jour jusqu'à la fin du mois
    SELECT (Jour + INTERVAL '1 DAY')
    FROM DatesMois
    WHERE Jour < CAST('2026-05-31' AS DATE)
)
SELECT Jour
FROM DatesMois;
```

Ces techniques avancées démontrent la flexibilité et la puissance des CTEs pour aborder des problèmes de modélisation et d'analyse de données qui seraient autrement très difficiles ou inefficaces à résoudre avec des approches SQL traditionnelles.
### Real-World Examples

Les Common Table Expressions (CTEs) sont largement utilisées dans des scénarios de production pour résoudre des problèmes complexes de manière élégante et efficace. Voici quelques exemples concrets illustrant leur application dans le monde réel.

#### 1. Analyse de Cohortes et Rétention Client

Dans le domaine de l'analyse de données, les CTEs sont inestimables pour les analyses de cohortes, où l'on suit le comportement de groupes d'utilisateurs (cohortes) sur une période donnée. Par exemple, pour calculer la rétention client.

**Scénario :** Identifier la rétention des clients qui se sont inscrits le même mois, sur les mois suivants.

```sql
WITH InscriptionsMensuelles AS (
    SELECT
        CustomerID,
        DATE_TRUNC('month', SignupDate) AS CohorteMois
    FROM Customers
),
ActiviteMensuelle AS (
    SELECT
        CustomerID,
        DATE_TRUNC('month', ActivityDate) AS MoisActivite
    FROM CustomerActivities
    GROUP BY CustomerID, DATE_TRUNC('month', ActivityDate)
)
SELECT
    im.CohorteMois,
    am.MoisActivite,
    COUNT(DISTINCT im.CustomerID) AS ClientsCohorte,
    COUNT(DISTINCT CASE WHEN im.CohorteMois = am.MoisActivite THEN im.CustomerID ELSE NULL END) AS ClientsActifsMoisInscription,
    COUNT(DISTINCT CASE WHEN im.CohorteMois < am.MoisActivite THEN im.CustomerID ELSE NULL END) AS ClientsRetenus
FROM InscriptionsMensuelles im
LEFT JOIN ActiviteMensuelle am ON im.CustomerID = am.CustomerID
GROUP BY im.CohorteMois, am.MoisActivite
ORDER BY im.CohorteMois, am.MoisActivite;
```

Cette requête utilise deux CTEs pour d'abord identifier le mois d'inscription de chaque client (`InscriptionsMensuelles`), puis l'activité mensuelle de chaque client (`ActiviteMensuelle`). La requête finale joint ces informations pour calculer la rétention. La décomposition en CTEs rend cette analyse complexe beaucoup plus gérable.

#### 2. Optimisation de Requêtes de Rapports Financiers

Les rapports financiers impliquent souvent des calculs agrégés sur de grandes quantités de données, avec des besoins de consolidation et de comparaison. Les CTEs peuvent simplifier ces requêtes.

**Scénario :** Calculer le solde courant d'un compte bancaire sur une série de transactions.

```sql
WITH TransactionsOrdonnees AS (
    SELECT
        TransactionID,
        AccountID,
        TransactionDate,
        Amount,
        ROW_NUMBER() OVER (PARTITION BY AccountID ORDER BY TransactionDate, TransactionID) AS rn
    FROM Transactions
),
SoldesCourants AS (
    SELECT
        TransactionID,
        AccountID,
        TransactionDate,
        Amount,
        SUM(Amount) OVER (PARTITION BY AccountID ORDER BY rn) AS SoldeCourant
    FROM TransactionsOrdonnees
)
SELECT *
FROM SoldesCourants
ORDER BY AccountID, TransactionDate;
```

Ici, `TransactionsOrdonnees` assure un ordre stable pour le calcul du solde, puis `SoldesCourants` utilise une fonction de fenêtre (`SUM(...) OVER (...)`) pour calculer le solde cumulé. Sans CTEs, cette logique serait plus difficile à exprimer et à maintenir.

#### 3. Gestion des Arbres de Catégories de Produits

De nombreux systèmes de commerce électronique ou de gestion de contenu utilisent des structures de catégories hiérarchiques. Les CTEs récursives sont parfaites pour naviguer dans ces arbres.

**Scénario :** Lister tous les produits appartenant à une catégorie donnée et à toutes ses sous-catégories.

```sql
WITH RECURSIVE CategorieDescendants AS (
    -- Ancre: La catégorie de départ
    SELECT
        CategoryID,
        CategoryName,
        ParentCategoryID
    FROM Categories
    WHERE CategoryID = 100 -- ID de la catégorie parente

    UNION ALL

    -- Récursif: Trouver les enfants des catégories déjà trouvées
    SELECT
        c.CategoryID,
        c.CategoryName,
        c.ParentCategoryID
    FROM Categories c
    JOIN CategorieDescendants cd ON c.ParentCategoryID = cd.CategoryID
)
SELECT
    p.ProductID,
    p.ProductName,
    cd.CategoryName
FROM Products p
JOIN CategorieDescendants cd ON p.CategoryID = cd.CategoryID
ORDER BY cd.CategoryName, p.ProductName;
```

Cette CTE récursive `CategorieDescendants` construit l'ensemble de toutes les sous-catégories à partir d'une catégorie parente. La requête finale joint ce résultat avec la table `Products` pour obtenir tous les produits pertinents. C'est un exemple classique de la puissance des CTEs pour les données hiérarchiques.

#### 4. Détection de Fraude ou d'Anomalies

Les CTEs peuvent aider à identifier des motifs suspects dans les données transactionnelles, en préparant des agrégations ou des séquences d'événements pour une analyse ultérieure.

**Scénario :** Identifier les clients ayant effectué plus de 5 transactions en moins de 10 minutes.

```sql
WITH TransactionsRapides AS (
    SELECT
        CustomerID,
        TransactionTime,
        LAG(TransactionTime, 4) OVER (PARTITION BY CustomerID ORDER BY TransactionTime) AS Previous5thTransactionTime
    FROM Transactions
)
SELECT DISTINCT CustomerID
FROM TransactionsRapides
WHERE TransactionTime - Previous5thTransactionTime <= INTERVAL '10 minute'
AND Previous5thTransactionTime IS NOT NULL;
```

Ici, la CTE `TransactionsRapides` utilise la fonction de fenêtre `LAG` pour récupérer l'heure de la 5ème transaction précédente pour chaque client. La requête externe filtre ensuite les clients où l'intervalle entre la transaction actuelle et la 5ème précédente est inférieur ou égal à 10 minutes. Cet exemple montre comment les CTEs peuvent structurer des analyses temporelles complexes.

Ces exemples démontrent que les CTEs ne sont pas seulement un concept académique, mais un outil pratique et puissant pour les développeurs et analystes SQL confrontés à des défis de données réels.
### Performance Considerations

Les Common Table Expressions (CTEs) sont souvent perçues comme un moyen d'améliorer la performance des requêtes SQL, mais leur impact réel est plus nuancé et dépend fortement de l'optimiseur de requêtes du SGBDR, de la complexité de la CTE et de la manière dont elle est utilisée. Il est crucial de comprendre que les CTEs sont avant tout un outil de **lisibilité et de structuration du code**, et non une garantie d'amélioration des performances.

#### CTEs vs. Sous-requêtes vs. Vues Dérivées

En théorie, une CTE, une sous-requête et une vue dérivée (table dérivée) qui expriment la même logique devraient avoir des performances similaires, car l'optimiseur de requêtes est censé les traiter de manière équivalente. [13] Cependant, en pratique, des différences peuvent apparaître :

*   **Optimiseur de Requêtes** : L'optimiseur peut parfois avoir plus de difficultés à optimiser des sous-requêtes profondément imbriquées que des CTEs bien structurées. Les CTEs peuvent fournir à l'optimiseur une meilleure visibilité sur les étapes intermédiaires de la logique, ce qui peut potentiellement conduire à de meilleurs plans d'exécution. [14]
*   **Lisibilité et Maintenance** : L'avantage principal des CTEs réside dans leur capacité à rendre les requêtes complexes plus lisibles et maintenables, ce qui réduit le risque d'erreurs et facilite l'optimisation manuelle si nécessaire. Une requête plus claire est souvent plus facile à optimiser. [15]

#### Impact de la Matérialisation et de l'Inlining

Le facteur le plus significatif influençant la performance des CTEs est la décision de l'optimiseur de les **matérialiser** ou de les **inliner** :

*   **Inlining (Fusion)** : Lorsque l'optimiseur inlinera une CTE, il intègre la logique de la CTE directement dans la requête principale. Cela permet à l'optimiseur d'appliquer des optimisations globales à l'ensemble de la requête, comme la poussée de prédicats (predicate pushdown) ou la réorganisation des jointures. Dans ce cas, la CTE n'ajoute pas de surcoût de performance et peut même en améliorer en permettant de meilleures optimisations. C'est le comportement par défaut pour les CTEs non récursives dans SQL Server et Oracle, et souvent aussi dans MySQL. [16]
*   **Matérialisation** : Lorsque l'optimiseur matérialise une CTE, il calcule son jeu de résultats une seule fois et le stocke temporairement (en mémoire ou sur disque). Ce résultat est ensuite réutilisé chaque fois que la CTE est référencée. La matérialisation est bénéfique lorsque :
    *   La CTE est complexe et son calcul est coûteux.
    *   La CTE est référencée plusieurs fois dans la requête principale ou par d'autres CTEs.
    *   Le jeu de résultats de la CTE est relativement petit.
    *   Elle est nécessaire pour les CTEs récursives. [17]

    Cependant, la matérialisation peut introduire un surcoût si le jeu de résultats est très grand, car il faut du temps et des ressources pour le stocker et le lire. PostgreSQL matérialise les CTEs par défaut, ce qui peut parfois entraîner des performances sous-optimales si la CTE n'est référencée qu'une seule fois et que l'inlining aurait été plus efficace. [18]

#### CTEs vs. Tables Temporaires

La comparaison entre CTEs et tables temporaires est fréquente. Les différences clés en termes de performance sont :

| Caractéristique       | Common Table Expression (CTE)                               | Table Temporaire                                            |
| :-------------------- | :---------------------------------------------------------- | :---------------------------------------------------------- |
| **Persistance**       | Logique, existe uniquement pour la durée de la requête.     | Physique, stockée dans `tempdb` (SQL Server) ou équivalent. |
| **Indexation**        | Pas d'index propres (utilise ceux des tables sous-jacentes). | Peut être indexée pour améliorer les performances.          |
| **Réutilisation**     | Dans la même requête ou d'autres CTEs de la même clause `WITH`. | Peut être référencée par plusieurs requêtes ou sessions (selon le type). |
| **Optimisation**      | L'optimiseur peut inliner ou matérialiser.                  | L'optimiseur traite comme une table physique.               |
| **Coût d'E/S**        | Généralement faible si inlinée, peut augmenter si matérialisée sur disque. | Peut impliquer des E/S disque significatives.              |
| **Cas d'Usage Idéal** | Requêtes complexes nécessitant une meilleure lisibilité, récursivité, calculs intermédiaires réutilisés dans une seule requête. | Jeux de données volumineux, réutilisation entre requêtes, indexation nécessaire, stockage persistant requis. |

*   **Avantages des CTEs** : Pour des jeux de données plus petits ou des requêtes à usage unique, les CTEs sont souvent plus efficaces car elles peuvent rester en mémoire et éviter les E/S disque associées aux tables temporaires. [19]
*   **Avantages des Tables Temporaires** : Pour des jeux de données très volumineux ou lorsque des index sont nécessaires sur les données intermédiaires, les tables temporaires peuvent offrir de meilleures performances car elles peuvent être indexées et optimisées comme des tables régulières. [20]

#### Conseils d'Optimisation

1.  **Analyser les Plans d'Exécution** : Utilisez `EXPLAIN` (PostgreSQL, MySQL, SQLite) ou `EXPLAIN PLAN` (Oracle) ou `SHOW ACTUAL PLAN` (SQL Server) pour comprendre comment l'optimiseur traite vos CTEs. Cela révélera si elles sont inlinées ou matérialisées et quel est l'impact sur le plan global. [21]
2.  **Filtrer Tôt** : Appliquez les clauses `WHERE` et les filtres le plus tôt possible dans la définition de la CTE pour réduire la quantité de données traitées. [22]
3.  **Éviter les Calculs Répétés** : Si un calcul coûteux est effectué plusieurs fois, une CTE matérialisée peut garantir qu'il n'est exécuté qu'une seule fois.
4.  **Utiliser les Indices d'Optimiseur** : Dans certains SGBDR (PostgreSQL, Oracle), vous pouvez utiliser des indices ou des mots-clés (`MATERIALIZED`, `NOT MATERIALIZED`, `/*+ MATERIALIZE */`) pour guider l'optimiseur si son comportement par défaut n'est pas optimal. [23]

En résumé, les CTEs sont un outil puissant pour la structuration et la lisibilité du code. Leur impact sur la performance doit être évalué au cas par cas, en analysant les plans d'exécution et en comprenant les mécanismes internes du SGBDR utilisé.

[13] Stack Overflow. *Is there a performance difference between CTE , Sub-Query , Temporary Table or Table Variable?*. [https://stackoverflow.com/questions/11169550/is-there-a-performance-difference-between-cte-sub-query-temporary-table-or-ta](https://stackoverflow.com/questions/11169550/is-there-a-performance-difference-between-cte-sub-query-temporary-table-or-ta)
[14] SQLServerCentral. *Common Table Expression Misunderstandings*. [https://www.sqlservercentral.com/editorials/common-table-expression-misunderstandings](https://www.sqlservercentral.com/editorials/common-table-expression-misunderstandings)
[15] LinkedIn. *SQL CTE vs. Subquery: This Debate Ain't Over Yet!*. [https://www.linkedin.com/advice/1/how-does-cte-performance-compare-subqueries-cxvqf](https://www.linkedin.com/advice/1/how-does-cte-performance-compare-subqueries-cxvqf)
[16] KDnuggets. *SQL CTE vs. Subquery: This Debate Ain't Over Yet!*. [https://www.kdnuggets.com/sql-cte-vs-subquery-this-debate-aint-over-yet](https://www.kdnuggets.com/sql-cte-vs-subquery-this-debate-aint-over-yet)
[17] Microsoft Q&A. *Performance between CTE vs Temp table*. [https://learn.microsoft.com/en-au/answers/questions/2200373/performance-between-cte-vs-temp-table](https://learn.microsoft.com/en-au/answers/questions/2200373/performance-between-cte-vs-temp-table)
[18] Reddit. *Am confused, are using CTE's to improve performance a ...*. [https://www.reddit.com/r/PostgreSQL/comments/ehrsft/am_confused_are_using_ctes_to_improve_performance/](https://www.reddit.com/r/PostgreSQL/comments/ehrsft/am_confused_are_using_ctes_to_improve_performance/)
[19] Medium. *Comparing Speed of MS SQL Query: CTE vs Making a Temporary Table*. [https://stevesohcot.medium.com/comparing-speed-of-ms-sql-query-cte-vs-making-a-temporary-table-a87c55ca7de1](https://stevesohcot.medium.com/comparing-speed-of-ms-sql-query-cte-vs-making-a-temporary-table-a87c55ca7de1)
[20] LearnSQL.com. *CTE vs. Temporary Table: What's the Difference?*. [https://learnsql.com/blog/cte-vs-temp-table-in-sql/](https://learnsql.com/blog/cte-vs-temp-table-in-sql/)
[21] Stack Overflow. *Performance difference using CTE and subquery*. [https://dba.stackexchange.com/questions/330984/performance-difference-using-cte-and-subquery](https://dba.stackoverflow.com/questions/330984/performance-difference-using-cte-and-subquery)
[22] SQLShack. *Why is my CTE so slow?*. [https://www.sqlshack.com/why-is-my-cte-so-slow/](https://www.sqlshack.com/why-is-my-cte-so-slow/)
[23] PostgreSQL Documentation. *WITH Queries (Common Table Expressions)*. [https://www.postgresql.org/docs/current/queries-with.html](https://www.postgresql.org/docs/current/queries-with.html)
### Scalability Considerations

Les considérations d'évolutivité sont primordiales dans la conception de systèmes de bases de données modernes. Bien que les Common Table Expressions (CTEs) soient des constructions logiques au sein d'une seule requête, leur utilisation peut avoir des implications sur la manière dont une base de données évolue, notamment en ce qui concerne le **partitionnement**, le **sharding** et la **réplication**.

#### Impact sur le Partitionnement

Le **partitionnement** consiste à diviser une grande table logique en plusieurs tables physiques plus petites, appelées partitions. L'objectif est d'améliorer les performances des requêtes en réduisant la quantité de données à scanner et de faciliter la gestion des données (archivage, suppression).

*   **CTEs et Partitionnement** : Les CTEs opèrent sur les données sous-jacentes, qu'elles soient partitionnées ou non. L'optimiseur de requêtes est généralement capable de tirer parti du partitionnement même lorsque des CTEs sont utilisées. Si une CTE filtre les données de manière à ne concerner qu'une ou quelques partitions, l'optimiseur peut effectuer une **élimination de partition** (partition pruning), ce qui réduit considérablement le volume de données à traiter. [24]
*   **Conception de CTEs pour le Partitionnement** : Pour maximiser les avantages du partitionnement, il est recommandé d'inclure les colonnes de partitionnement dans les clauses `WHERE` des CTEs, si cela est pertinent pour la logique métier. Cela aide l'optimiseur à identifier les partitions pertinentes plus tôt dans le processus d'exécution.

#### Impact sur le Sharding

Le **sharding** est une technique de mise à l'échelle horizontale qui consiste à distribuer les données d'une base de données sur plusieurs serveurs (ou 
shards) distincts. Chaque shard contient un sous-ensemble unique des données et fonctionne comme une base de données indépendante. Le sharding est généralement mis en œuvre au niveau de l'application ou via des intergiciels (middleware).

*   **CTEs et Sharding** : Les CTEs, étant des constructions au niveau de la requête, n'ont pas d'impact direct sur la stratégie de sharding elle-même. Cependant, la manière dont les requêtes avec CTEs sont exécutées dans un environnement sharding est importante :
    *   **Requêtes Intra-Shard** : Si une requête avec CTE peut être entièrement exécutée sur un seul shard (c'est-à-dire que toutes les données nécessaires sont présentes sur ce shard), alors la CTE fonctionnera comme dans une base de données non shardée. L'optimiseur du shard traitera la CTE de manière habituelle.
    *   **Requêtes Inter-Shard** : Les requêtes qui nécessitent des données provenant de plusieurs shards sont beaucoup plus complexes. Dans ce cas, le moteur de sharding doit agréger les résultats de chaque shard, ce qui peut annuler les avantages de performance des CTEs ou nécessiter des logiques d'agrégation supplémentaires. Les CTEs récursives, en particulier, peuvent être très difficiles à exécuter efficacement sur des données shardées si la récursion traverse les limites des shards.
*   **Conception pour le Sharding** : Lors de la conception de schémas pour le sharding, il est préférable de s'assurer que les requêtes critiques, en particulier celles utilisant des CTEs, peuvent être exécutées sur un seul shard. Cela implique souvent de choisir une clé de sharding appropriée qui regroupe les données fréquemment accédées ensemble.

#### Impact sur la Réplication

La **réplication** est le processus de copie et de maintenance d'objets de base de données (tables, vues, etc.) dans plusieurs bases de données pour améliorer la disponibilité, la tolérance aux pannes et les performances de lecture. Il existe différentes formes de réplication (synchrone, asynchrone, logique, physique).

*   **CTEs et Réplication** : Les CTEs, étant des constructions temporaires au niveau de la requête, n'affectent pas directement les mécanismes de réplication. Les requêtes contenant des CTEs sont exécutées sur la base de données primaire (pour les écritures) ou sur les réplicas (pour les lectures, si la réplication permet des lectures sur les réplicas). Le moteur de base de données sur chaque instance (primaire ou réplica) traitera la CTE de la même manière.
*   **Cohérence des Données** : L'utilisation de CTEs dans des requêtes exécutées sur des réplicas en lecture seule ne pose généralement pas de problème, à condition que les données sous-jacentes soient cohérentes entre la primaire et les réplicas. Les CTEs ne modifient pas les données et ne créent pas d'objets persistants qui devraient être répliqués.

En résumé, les CTEs sont principalement des outils de logique de requête et leur impact sur l'évolutivité est indirect. Elles interagissent avec les stratégies de partitionnement, de sharding et de réplication en fonction de la manière dont les données sous-jacentes sont organisées et accédées. Une conception réfléchie de la base de données et des requêtes est essentielle pour garantir l'évolutivité, que des CTEs soient utilisées ou non.

[24] Medium. *Optimizing PostgreSQL Performance with CTE, Partitioning and Indexing*. [https://medium.com/tech-prescient/optimizing-postgresql-performance-with-cte-partitioning-and-indexing-08f8540662df](https://medium.com/tech-prescient/optimizing-postgresql-performance-with-cte-partitioning-and-indexing-08f8540662df)
### Security Considerations

Les Common Table Expressions (CTEs) sont des constructions logiques qui facilitent l'écriture et la structuration de requêtes SQL complexes. Il est important de noter que les CTEs elles-mêmes n'introduisent pas de vulnérabilités de sécurité spécifiques qui ne seraient pas déjà présentes dans les requêtes SQL traditionnelles. Les principes fondamentaux de la sécurité des bases de données s'appliquent de la même manière aux requêtes utilisant des CTEs.

#### 1. Injection SQL

La principale préoccupation en matière de sécurité pour toute application interagissant avec une base de données est l'**injection SQL**. Une injection SQL se produit lorsqu'un attaquant insère du code SQL malveillant dans une entrée utilisateur, que l'application exécute ensuite, compromettant potentiellement la base de données. [25]

*   **CTEs et Injection SQL** : Les CTEs ne rendent pas une application plus ou moins vulnérable aux injections SQL. La vulnérabilité réside dans la manière dont l'application construit ses requêtes et gère les entrées utilisateur. Si une application concatène directement des entrées utilisateur non validées dans une requête SQL (qu'elle contienne des CTEs ou non), elle est susceptible à l'injection SQL.
*   **Prévention** : Les méthodes de prévention standard s'appliquent :
    *   **Requêtes Paramétrées (Prepared Statements)** : Utilisez toujours des requêtes paramétrées ou des procédures stockées pour toutes les interactions avec la base de données. Cela garantit que les entrées utilisateur sont traitées comme des données et non comme du code exécutable. [26]
    *   **Validation des Entrées** : Validez et nettoyez toutes les entrées utilisateur côté application pour vous assurer qu'elles respectent les formats et les types de données attendus.
    *   **Échappement des Caractères Spéciaux** : Si les requêtes paramétrées ne peuvent pas être utilisées (ce qui est rare et déconseillé), échappez correctement tous les caractères spéciaux dans les entrées utilisateur.

#### 2. Gestion des Privilèges

Les CTEs opèrent dans le contexte des privilèges de l'utilisateur qui exécute la requête. Elles n'accordent pas de privilèges supplémentaires et ne contournent pas les restrictions de sécurité existantes.

*   **Principe du Moindre Privilège** : Assurez-vous que les utilisateurs et les applications n'ont que les privilèges minimaux nécessaires pour effectuer leurs tâches. Si une CTE tente d'accéder à des tables ou des colonnes pour lesquelles l'utilisateur n'a pas les autorisations nécessaires, la requête échouera, comme toute autre requête SQL. [27]
*   **Vues et Procédures Stockées** : Pour des raisons de sécurité et de simplification des privilèges, il est souvent préférable d'encapsuler des logiques complexes (y compris celles utilisant des CTEs) dans des vues ou des procédures stockées. Les privilèges peuvent ensuite être accordés sur ces vues ou procédures, plutôt que directement sur les tables sous-jacentes, offrant un contrôle d'accès plus granulaire.

#### 3. Chiffrement des Données

Le chiffrement des données (au repos ou en transit) est une mesure de sécurité essentielle qui protège les informations sensibles contre l'accès non autorisé. Les CTEs n'ont aucun impact direct sur le chiffrement des données.

*   **Chiffrement au Repos** : Les données stockées dans les tables sous-jacentes à une CTE doivent être chiffrées conformément aux politiques de sécurité de l'organisation. Cela inclut le chiffrement au niveau de la base de données (TDE - Transparent Data Encryption), au niveau des colonnes, ou au niveau du système de fichiers.
*   **Chiffrement en Transit** : Les communications entre l'application et la base de données doivent être chiffrées (par exemple, via SSL/TLS) pour empêcher l'interception des données, y compris les requêtes contenant des CTEs et leurs résultats.

En conclusion, la sécurité des requêtes SQL utilisant des CTEs repose sur l'application rigoureuse des meilleures pratiques de sécurité SQL générales. Les CTEs sont un outil de développement, et non une fonctionnalité de sécurité, et elles doivent être utilisées dans un environnement où les vulnérabilités courantes sont déjà atténuées.

[25] PortSwigger. *What is SQL Injection? Tutorial & Examples*. [https://portswigger.net/web-security/sql-injection](https://portswigger.net/web-security/sql-injection)
[26] OWASP. *SQL Injection Prevention Cheat Sheet*. [https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
[27] Oracle. *Database Security Guide*. [https://docs.oracle.com/en/database/oracle/oracle-database/19/dbseg/introduction-to-database-security.html](https://docs.oracle.com/en/database/oracle/oracle-database/19/dbseg/introduction-to-database-security.html)
### Production Recommendations

L'utilisation des Common Table Expressions (CTEs) en environnement de production nécessite une approche réfléchie pour garantir la stabilité, la performance et la maintenabilité des systèmes. Voici des recommandations clés pour les déploiements en production :

#### 1. Tests Rigoureux et Validation

*   **Tests Unitaires et d'Intégration** : Intégrez les requêtes utilisant des CTEs dans votre suite de tests. Assurez-vous que les CTEs produisent les résultats attendus pour divers scénarios de données, y compris les cas limites et les volumes importants.
*   **Validation des Plans d'Exécution** : Avant le déploiement en production, examinez attentivement les plans d'exécution des requêtes complexes utilisant des CTEs. Utilisez `EXPLAIN ANALYZE` (PostgreSQL), `EXPLAIN` (MySQL, SQLite), ou les outils d'analyse de plan d'exécution de SQL Server/Oracle pour identifier les goulots d'étranglement potentiels et confirmer que l'optimiseur prend des décisions efficaces (inlining vs. matérialisation).
*   **Tests de Charge et de Performance** : Soumettez les requêtes à des tests de charge pour évaluer leur comportement sous des contraintes de trafic et de données similaires à celles de la production. Mesurez les temps de réponse et l'utilisation des ressources (CPU, mémoire, I/O).

#### 2. Surveillance et Alertes

*   **Surveillance des Performances** : Mettez en place une surveillance continue des performances des requêtes clés utilisant des CTEs. Suivez des métriques telles que le temps d'exécution, l'utilisation des ressources et le nombre de lignes traitées.
*   **Alertes Proactives** : Configurez des alertes pour détecter les dégradations de performance inattendues ou les erreurs d'exécution des requêtes. Cela permet une intervention rapide en cas de problème.

#### 3. Gestion du Code et Documentation

*   **Contrôle de Version** : Toutes les requêtes SQL, y compris celles avec des CTEs, doivent être gérées sous un système de contrôle de version (Git, etc.). Cela facilite le suivi des modifications, les revues de code et les retours en arrière si nécessaire.
*   **Documentation Interne** : Documentez l'objectif de chaque CTE, les hypothèses sous-jacentes et les décisions de conception (par exemple, pourquoi une CTE récursive a été choisie plutôt qu'une autre approche). Une bonne documentation est essentielle pour la maintenabilité à long terme, surtout pour les équipes qui évoluent.
*   **Commentaires dans le Code** : Utilisez des commentaires clairs et concis dans le code SQL pour expliquer les parties complexes des CTEs, en particulier les logiques métier spécifiques ou les conditions de terminaison des CTEs récursives.

#### 4. Optimisation Continue

*   **Révision Périodique** : Les requêtes avec CTEs doivent être révisées périodiquement, surtout après des mises à jour de la base de données ou des changements significatifs dans le schéma ou le volume de données. Les optimisations qui étaient valides à un moment donné peuvent ne plus l'être.
*   **Indexation** : Assurez-vous que les tables sous-jacentes aux CTEs sont correctement indexées. Bien que les CTEs n'aient pas d'index propres, elles bénéficient grandement des index sur les colonnes utilisées dans leurs clauses `WHERE`, `JOIN` et `ORDER BY`.
*   **Mise à Jour des Statistiques** : Maintenez les statistiques de la base de données à jour. Des statistiques précises sont cruciales pour que l'optimiseur de requêtes puisse prendre les meilleures décisions concernant l'inlining ou la matérialisation des CTEs.

#### 5. Sécurité

*   **Principes de Sécurité Appliqués** : Continuez à appliquer toutes les meilleures pratiques de sécurité SQL, telles que l'utilisation de requêtes paramétrées, le principe du moindre privilège et la validation des entrées utilisateur. Les CTEs ne doivent pas être perçues comme une couche de sécurité supplémentaire ou une exemption aux règles de sécurité existantes.

En suivant ces recommandations, les organisations peuvent tirer pleinement parti des avantages des CTEs tout en minimisant les risques potentiels en environnement de production.
### Official References

Pour une compréhension complète et à jour des Common Table Expressions, il est essentiel de consulter les documentations officielles des systèmes de gestion de bases de données relationnelles (SGBDR) et les standards SQL.

*   **ISO/ANSI SQL Standard** :
    *   Les CTEs ont été introduites dans **SQL:1999** (également connu sous le nom de SQL3) et formalisées dans **SQL:2003**. Les documents de standardisation sont généralement payants et difficiles d'accès publiquement, mais les implémentations des SGBDR s'y réfèrent. Une bonne ressource pour comprendre l'historique est la documentation de SGBDR qui mentionne la conformité ANSI/ISO.

*   **PostgreSQL** :
    *   [WITH Queries (Common Table Expressions)](https://www.postgresql.org/docs/current/queries-with.html)

*   **MySQL** :
    *   [WITH (Common Table Expressions)](https://dev.mysql.com/doc/refman/8.0/en/with.html)

*   **SQL Server** :
    *   [WITH common_table_expression (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/queries/with-common-table-expression-transact-sql?view=sql-server-ver17)

*   **Oracle** :
    *   [SQL WITH Clause (Subquery Factoring)](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlqr/WITH-clause.html)

*   **SQLite** :
    *   [WITH Clause](https://www.sqlite.org/lang_with.html)
