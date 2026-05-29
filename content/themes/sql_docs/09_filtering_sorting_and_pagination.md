# SQL
## Filtering, Sorting, and Pagination

## Overview

Le filtrage, le tri et la pagination sont des opérations fondamentales dans la manipulation et la présentation des données au sein des systèmes de gestion de bases de données relationnelles (SGBDR). Ces mécanismes permettent aux utilisateurs de restreindre les ensembles de résultats à des critères spécifiques, d'organiser les données dans un ordre significatif et de diviser de grands ensembles de résultats en pages plus petites et gérables. L'importance de ces opérations réside non seulement dans leur capacité à améliorer l'expérience utilisateur en fournissant des données pertinentes et structurées, mais aussi dans leur rôle crucial pour l'optimisation des performances et la gestion des ressources système.

Historiquement, la clause `ORDER BY` a été l'une des premières fonctionnalités de SQL, bien qu'elle ait connu une évolution significative depuis les années 1980. Initialement, `ORDER BY` présentait des limitations, telles que la référence uniquement aux colonnes sélectionnées et l'absence de support direct pour les expressions ou le contrôle de l'ordre des valeurs `NULL` [1]. La norme ISO/IEC 9075-2:1999 a marqué un "big bang" dans l'évolution de SQL, levant plusieurs de ces restrictions, notamment en permettant l'utilisation de colonnes non sélectionnées et d'expressions arbitraires dans la clause `ORDER BY` [1]. La gestion de l'ordre des valeurs `NULL` a été standardisée en 2003 avec l'introduction de `NULLS FIRST` ou `NULLS LAST` [1].

La pagination, quant à elle, a été implémentée de diverses manières à travers les SGBDR. Alors que des clauses comme `LIMIT` et `OFFSET` sont devenues courantes dans des systèmes comme MySQL et PostgreSQL, elles n'étaient pas initialement standardisées par l'ISO/ANSI SQL [2]. La norme SQL a introduit la clause `FETCH FIRST` (souvent utilisée avec `OFFSET`) en 2008, offrant une version plus puissante de `LIMIT` ou `TOP` [1]. SQL Server, par exemple, a adopté la syntaxe `OFFSET ... ROWS FETCH NEXT ... ROWS ONLY` à partir de sa version 2012, qui est conforme à la norme ISO/ANSI SQL pour la pagination [3]. Cette standardisation progressive souligne l'importance croissante de la portabilité et de l'efficacité dans la gestion des grands ensembles de données.

Ces trois opérations, bien que distinctes, sont souvent utilisées conjointement pour construire des requêtes complexes et efficaces. Un filtrage précis réduit la quantité de données à traiter, un tri adéquat organise ces données pour une meilleure compréhension, et la pagination permet une consommation progressive des résultats, essentielle pour les applications web et les interfaces utilisateur.


## Core Concepts

### Filtrage (Filtering)

Le **filtrage** est le processus de sélection d'un sous-ensemble de lignes d'une table qui satisfont à une ou plusieurs conditions spécifiées. En SQL, cette opération est principalement réalisée à l'aide de la clause `WHERE` pour les lignes individuelles et de la clause `HAVING` pour les groupes de lignes. Le filtrage est essentiel pour réduire la quantité de données à traiter, ce qui améliore la pertinence des résultats et les performances des requêtes.

#### Clause `WHERE`
La clause `WHERE` est utilisée avec les instructions `SELECT`, `UPDATE` et `DELETE` pour spécifier les critères de sélection des lignes. Elle évalue une condition booléenne pour chaque ligne et n'inclut dans le résultat que les lignes pour lesquelles la condition est vraie.

**Exemple :**
```sql
SELECT nom, prenom, age
FROM utilisateurs
WHERE age > 30 AND ville = 'Paris';
```
Cet exemple sélectionne les noms, prénoms et âges des utilisateurs de plus de 30 ans résidant à Paris.

#### Clause `HAVING`
La clause `HAVING` est utilisée pour filtrer les résultats des fonctions d'agrégation (comme `COUNT`, `SUM`, `AVG`, `MAX`, `MIN`) après que les lignes ont été regroupées par la clause `GROUP BY`. Contrairement à `WHERE`, qui opère sur des lignes individuelles, `HAVING` opère sur des groupes de lignes.

**Exemple :**
```sql
SELECT ville, COUNT(id) AS nombre_utilisateurs
FROM utilisateurs
GROUP BY ville
HAVING COUNT(id) > 100;
```
Cette requête compte le nombre d'utilisateurs par ville et ne retourne que les villes ayant plus de 100 utilisateurs.

### Tri (Sorting)

Le **tri** est l'opération qui consiste à organiser les lignes d'un ensemble de résultats dans un ordre spécifique, basé sur les valeurs d'une ou plusieurs colonnes. En SQL, le tri est effectué à l'aide de la clause `ORDER BY`.

#### Clause `ORDER BY`
La clause `ORDER BY` spécifie l'ordre dans lequel les lignes de l'ensemble de résultats doivent être retournées. Le tri peut être effectué en ordre **ascendant** (`ASC`, par défaut) ou **descendant** (`DESC`). Il est possible de trier sur plusieurs colonnes, l'ordre des colonnes dans la clause `ORDER BY` déterminant la priorité du tri.

**Exemple :**
```sql
SELECT nom, prenom, age
FROM utilisateurs
ORDER BY age DESC, nom ASC;
```
Cette requête trie les utilisateurs par âge décroissant, puis par nom croissant pour les utilisateurs du même âge.

**Gestion des valeurs `NULL` :** Le comportement des valeurs `NULL` dans le tri peut varier selon les SGBDR. La norme SQL permet de spécifier `NULLS FIRST` ou `NULLS LAST` pour contrôler explicitement leur position. Par défaut, certains systèmes placent les `NULL` en premier (par exemple, PostgreSQL), tandis que d'autres les placent en dernier (par exemple, MySQL, SQL Server) [1].

**Exemple avec `NULLS FIRST` (PostgreSQL) :**
```sql
SELECT produit, prix
FROM articles
ORDER BY prix ASC NULLS FIRST;
```

### Pagination

La **pagination** est la technique utilisée pour diviser un grand ensemble de résultats en pages plus petites et gérables. Elle est cruciale pour l'expérience utilisateur dans les applications affichant de grandes quantités de données, car elle réduit la charge sur le client et le serveur. Les mécanismes de pagination les plus courants en SQL sont basés sur `LIMIT` et `OFFSET` ou `OFFSET` et `FETCH NEXT`.

#### `LIMIT` et `OFFSET` (MySQL, PostgreSQL, SQLite)
Ces clauses sont largement utilisées pour la pagination. `LIMIT` spécifie le nombre maximal de lignes à retourner, tandis que `OFFSET` indique le nombre de lignes à sauter depuis le début de l'ensemble de résultats.

**Exemple :**
```sql
SELECT id, nom
FROM produits
ORDER BY id
LIMIT 10 OFFSET 20;
```
Cette requête retourne 10 produits, en commençant après les 20 premiers (c'est-à-dire les produits 21 à 30).

**Différences :**
*   **MySQL** supporte une syntaxe abrégée `LIMIT offset, count` (par exemple, `LIMIT 20, 10` est équivalent à `LIMIT 10 OFFSET 20`).
*   **PostgreSQL** et **SQLite** utilisent `LIMIT count OFFSET offset`.

#### `OFFSET ... ROWS FETCH NEXT ... ROWS ONLY` (SQL Server 2012+, Oracle 12c+, PostgreSQL)
Cette syntaxe est la méthode standard ISO/ANSI SQL pour la pagination et est supportée par les versions plus récentes de plusieurs SGBDR. Elle nécessite obligatoirement une clause `ORDER BY`.

**Exemple :**
```sql
SELECT id, nom
FROM produits
ORDER BY id
OFFSET 20 ROWS
FETCH NEXT 10 ROWS ONLY;
```
Cette requête est fonctionnellement équivalente à l'exemple `LIMIT`/`OFFSET` précédent et retourne les produits 21 à 30.

#### `TOP` (SQL Server)
Avant SQL Server 2012, la clause `TOP` était utilisée pour limiter le nombre de lignes retournées. Elle ne permet pas directement de sauter des lignes, ce qui rend la pagination plus complexe, souvent en combinaison avec des sous-requêtes et `ROW_NUMBER()`.

**Exemple :**
```sql
SELECT TOP 10 id, nom
FROM produits
ORDER BY id;
```
Cette requête retourne les 10 premiers produits.

**Pagination avec `ROW_NUMBER()` (SQL Server < 2012) :**
```sql
WITH PagedProducts AS (
    SELECT
        id, nom,
        ROW_NUMBER() OVER (ORDER BY id) AS RowNum
    FROM produits
)
SELECT id, nom
FROM PagedProducts
WHERE RowNum BETWEEN 21 AND 30;
```
Cette approche utilise une fonction de fenêtre `ROW_NUMBER()` pour assigner un numéro de ligne à chaque enregistrement, permettant ensuite de filtrer par plage de numéros de ligne pour simuler `OFFSET` et `LIMIT`.

Ces concepts sont les piliers de la manipulation des données et sont souvent combinés pour créer des requêtes complexes et performantes qui répondent aux besoins spécifiques des applications.## Terminology

La compréhension précise de la terminologie est essentielle pour maîtriser les concepts de filtrage, de tri et de pagination en SQL. Cette section définit les termes clés utilisés dans ce domaine.

### Termes liés au Filtrage

*   **Filtrage (Filtering)** : Processus de sélection des lignes d'un ensemble de données qui satisfont à une ou plusieurs conditions spécifiées. L'objectif est de réduire la taille de l'ensemble de résultats à des données pertinentes.

*   **Clause `WHERE`** : Une clause SQL utilisée pour spécifier une condition de filtrage appliquée aux lignes individuelles d'une table avant toute opération de regroupement. Elle est utilisée avec les instructions `SELECT`, `UPDATE`, et `DELETE`.

*   **Clause `HAVING`** : Une clause SQL utilisée pour spécifier une condition de filtrage appliquée aux groupes de lignes, après que ces groupes ont été formés par une clause `GROUP BY`. Elle filtre les résultats des fonctions d'agrégation.

*   **Prédicat (Predicate)** : Une expression qui évalue à une valeur booléenne (VRAI, FAUX, ou INCONNU) et est utilisée dans les clauses `WHERE` ou `HAVING` pour définir les conditions de filtrage.

*   **Expression Booléenne** : Une expression qui produit un résultat de type booléen, souvent composée d'opérateurs de comparaison (`=`, `!=`, `>`, `<`, `>=`, `<=`), d'opérateurs logiques (`AND`, `OR`, `NOT`), et de fonctions.

### Termes liés au Tri

*   **Tri (Sorting)** : Processus d'organisation des lignes d'un ensemble de résultats dans un ordre séquentiel basé sur les valeurs d'une ou plusieurs colonnes. Le tri peut être ascendant ou descendant.

*   **Clause `ORDER BY`** : Une clause SQL utilisée pour spécifier l'ordre dans lequel les lignes de l'ensemble de résultats doivent être retournées. Elle peut inclure une ou plusieurs colonnes, avec des spécificateurs d'ordre ascendant ou descendant.

*   **Ascendant (`ASC`)** : Spécificateur de tri qui arrange les données du plus petit au plus grand (par exemple, A-Z, 0-9). C'est l'ordre de tri par défaut si aucun spécificateur n'est fourni.

*   **Descendant (`DESC`)** : Spécificateur de tri qui arrange les données du plus grand au plus petit (par exemple, Z-A, 9-0).

*   **Tri Déterministe** : Un tri est déterministe si l'ordre des lignes est toujours le même pour un ensemble de données donné, même si les valeurs des colonnes de tri sont identiques. Cela est généralement assuré en incluant une colonne unique (comme une clé primaire) dans la clause `ORDER BY` en tant que dernière colonne de tri.

*   **Tri Non-Déterministe** : Un tri est non-déterministe si l'ordre des lignes peut varier pour un ensemble de données donné lorsque les valeurs des colonnes de tri sont identiques et qu'aucune colonne unique n'est utilisée pour briser les égalités. Le SGBDR peut retourner les lignes dans un ordre arbitraire dans ce cas.

*   **`NULLS FIRST` / `NULLS LAST`** : Extensions de la clause `ORDER BY` (standardisées depuis SQL:2003) qui permettent de contrôler explicitement la position des valeurs `NULL` dans l'ordre de tri, soit au début (`NULLS FIRST`) soit à la fin (`NULLS LAST`) de l'ensemble de résultats [1].

### Termes liés à la Pagination

*   **Pagination** : Technique utilisée pour diviser un grand ensemble de résultats de requête en blocs plus petits, appelés "pages", afin de faciliter la navigation et de réduire la charge de traitement et de transfert de données.

*   **`LIMIT` (ou `TOP`)** : Une clause utilisée pour restreindre le nombre maximal de lignes retournées par une requête. `LIMIT` est courant dans MySQL, PostgreSQL et SQLite, tandis que `TOP` est spécifique à SQL Server.

*   **`OFFSET`** : Une clause utilisée pour spécifier le nombre de lignes à sauter depuis le début de l'ensemble de résultats avant de commencer à retourner les lignes. Elle est souvent utilisée en conjonction avec `LIMIT` ou `FETCH NEXT` pour la pagination.

*   **`FETCH NEXT ... ROWS ONLY`** : Une clause standard ISO/ANSI SQL (introduite en SQL:2008) utilisée avec `OFFSET ... ROWS` pour spécifier le nombre de lignes à retourner après avoir sauté un certain nombre de lignes. Elle est supportée par SQL Server (depuis 2012), Oracle (depuis 12c) et PostgreSQL.

*   **Pagination par Offset (Offset Pagination)** : Méthode de pagination qui utilise `OFFSET` et `LIMIT` (ou `FETCH NEXT`) pour récupérer des pages de données. Elle est simple à implémenter mais peut devenir inefficace pour les pages profondes sur de très grands ensembles de données, car le SGBDR doit toujours traiter les lignes ignorées.

*   **Pagination par Keyset (Keyset Pagination) ou Pagination par Curseur (Cursor Pagination)** : Une méthode de pagination plus performante pour les grands ensembles de données, qui utilise la valeur de la dernière ligne de la page précédente (un "curseur" ou "keyset") pour déterminer le point de départ de la page suivante. Cela évite de scanner les lignes déjà traitées, améliorant ainsi les performances pour les pages profondes. Elle est souvent implémentée en utilisant des conditions `WHERE` sur les colonnes de tri plutôt que `OFFSET`.## Relational Theory

La théorie relationnelle, introduite par Edgar F. Codd, est le fondement mathématique des bases de données relationnelles et, par extension, du langage SQL. Comprendre comment le filtrage, le tri et la pagination s'inscrivent dans ce cadre théorique est crucial pour une utilisation efficace et une conception optimisée.

### Le Modèle Relationnel et l'Absence d'Ordre

Au cœur du modèle relationnel se trouve le concept de **relation**, qui est mathématiquement défini comme un ensemble de n-uplets (tuples). Une propriété fondamentale des ensembles est qu'ils sont intrinsèquement **non ordonnés**. Cela signifie que, dans la théorie relationnelle pure, l'ordre dans lequel les tuples sont stockés ou récupérés n'a aucune signification sémantique. Chaque tuple est unique et l'ordre de ses attributs (colonnes) n'est pas non plus significatif, bien que dans les implémentations SQL, l'ordre des colonnes soit généralement fixe pour une table donnée [14].

Cette absence d'ordre inhérente au modèle relationnel a des implications directes sur le tri et la pagination. Une requête SQL sans clause `ORDER BY` ne garantit aucun ordre particulier pour les lignes retournées. Le SGBDR est libre de retourner les lignes dans l'ordre le plus efficace pour lui, qui peut varier d'une exécution à l'autre, en fonction des plans d'exécution, des index utilisés, de l'état du cache, etc.

### Filtrage et Algèbre Relationnelle : L'Opération de Sélection

Le filtrage en SQL, réalisé via les clauses `WHERE` et `HAVING`, correspond directement à l'opération de **sélection (σ)** en algèbre relationnelle. L'opération de sélection permet de choisir un sous-ensemble de tuples (lignes) d'une relation qui satisfont à un prédicat (une condition logique) donné. Le résultat est une nouvelle relation contenant uniquement les tuples qui vérifient la condition, tout en conservant la même arité (nombre de colonnes) que la relation originale.

**Exemple d'Algèbre Relationnelle :**
Soit une relation `Utilisateurs` avec les attributs (colonnes) `(ID, Nom, Age, Ville)`. L'opération de sélection pour trouver les utilisateurs de plus de 30 ans résidant à Paris serait :

```
σ_{Age > 30 AND Ville = 'Paris'}(Utilisateurs)
```

Cette opération est fondamentale car elle réduit la quantité de données pertinentes, ce qui est la première étape pour isoler l'information désirée. La clause `WHERE` en SQL est une implémentation directe de cette sélection au niveau des tuples, tandis que `HAVING` applique une sélection similaire mais sur des groupes de tuples après une agrégation.

### Tri et Algèbre Relationnelle : Une Opération de Présentation

Comme mentionné, l'algèbre relationnelle ne définit pas d'opérateur de tri, car l'ordre n'est pas une propriété des relations. La clause `ORDER BY` en SQL est donc une extension du modèle relationnel pur, introduite pour des raisons pratiques de présentation des données aux utilisateurs. Elle transforme un ensemble de tuples non ordonné en une séquence ordonnée de tuples, ce qui est essentiel pour la lisibilité et l'interprétation humaine des résultats.

Bien que non intrinsèque à la théorie relationnelle, le tri est une opération post-relationnelle cruciale. Il permet d'organiser les données selon des critères spécifiques, rendant les résultats plus significatifs pour l'analyse ou l'affichage. Sans `ORDER BY`, l'ordre des résultats est indéterminé et ne doit pas être supposé stable.

### Pagination : Une Application de l'Ordre et de la Restriction

La pagination n'a pas d'équivalent direct dans l'algèbre relationnelle pure, car elle repose sur la notion d'ordre et de "saut" ou "limitation" de tuples, concepts étrangers aux ensembles non ordonnés. Cependant, elle est construite sur les opérations de sélection et de tri. Pour paginer, il est impératif d'abord d'établir un ordre déterministe pour les résultats (via `ORDER BY`), puis de sélectionner un sous-ensemble de ces résultats ordonnés.

Les clauses `LIMIT`/`OFFSET` ou `OFFSET`/`FETCH NEXT` en SQL sont des mécanismes pour implémenter la pagination. Elles permettent de récupérer un nombre spécifique de lignes après avoir ignoré un certain nombre de lignes initiales. Ces opérations sont appliquées à l'ensemble de résultats *après* que le filtrage et le tri ont été effectués. La pagination est donc une préoccupation de la couche de présentation et d'efficacité des requêtes, plutôt qu'une opération fondamentale de manipulation de données au sens relationnel.

En résumé, le filtrage est une opération de sélection fondamentale de l'algèbre relationnelle, tandis que le tri et la pagination sont des opérations de présentation et d'optimisation qui s'appuient sur l'établissement d'un ordre, une notion ajoutée au modèle relationnel pur pour répondre aux besoins pratiques des applications.## Internal Database Mechanisms

Les opérations de filtrage, de tri et de pagination, bien que définies au niveau logique par SQL, sont exécutées par le moteur de base de données en utilisant divers mécanismes internes. La compréhension de ces mécanismes est essentielle pour optimiser les performances des requêtes.

### Stockage et Récupération des Données

Lorsqu'une requête est exécutée, le SGBDR doit accéder aux données stockées sur disque. Les données sont généralement organisées en blocs ou pages. Le filtrage implique la lecture de ces blocs pour identifier les lignes qui satisfont aux conditions spécifiées. Sans index, le moteur doit effectuer un **balayage complet de la table (full table scan)**, lisant chaque ligne pour évaluer le prédicat `WHERE` ou `HAVING`. Cette opération peut être très coûteuse en termes d'E/S disque pour les grandes tables.

### Indexation

Les **index** sont des structures de données spéciales qui améliorent la vitesse de récupération des données. Ils sont particulièrement cruciaux pour le filtrage et le tri. Un index sur une colonne permet au SGBDR de localiser rapidement les lignes pertinentes sans avoir à balayer toute la table.

*   **Filtrage (`WHERE`)** : Si une colonne utilisée dans la clause `WHERE` est indexée, le SGBDR peut utiliser l'index pour trouver directement les lignes qui correspondent aux critères de filtrage. Cela réduit considérablement le nombre de blocs de données à lire.

*   **Tri (`ORDER BY`)** : Si la clause `ORDER BY` utilise une ou plusieurs colonnes qui sont couvertes par un index, le SGBDR peut récupérer les données déjà triées à partir de l'index, évitant ainsi une opération de tri coûteuse en mémoire et en CPU. Si aucun index approprié n'existe, le moteur doit effectuer un **tri en mémoire (in-memory sort)** ou, si l'ensemble de données est trop grand, un **tri sur disque (disk sort)**, ce qui implique l'écriture et la lecture de données temporaires sur disque.

*   **Pagination (`LIMIT`/`OFFSET`, `OFFSET`/`FETCH NEXT`)** : L'efficacité de la pagination dépend fortement de l'indexation. Pour la pagination par `OFFSET`, le SGBDR doit toujours lire et ignorer les `OFFSET` premières lignes, même si elles ne sont pas retournées. Si un index couvre les colonnes de tri, cette opération peut être plus rapide car le moteur peut parcourir l'index plutôt que la table complète. Cependant, pour des `OFFSET` très grands, cette approche reste inefficace car le coût de lecture des lignes ignorées augmente linéairement avec l'offset. La **pagination par keyset** (ou curseur) est plus performante pour les pages profondes car elle utilise un index pour "sauter" directement au point de départ de la page désirée, en se basant sur la dernière valeur de la page précédente.

### Optimiseur de Requêtes

L'**optimiseur de requêtes** est un composant clé du SGBDR responsable de la détermination du plan d'exécution le plus efficace pour une requête donnée. Il analyse la requête, les statistiques des données et les index disponibles pour choisir la meilleure stratégie pour le filtrage, le tri et la pagination. L'optimiseur peut décider d'utiliser un index, d'effectuer un balayage de table, de trier les données, ou d'utiliser des algorithmes de hachage, entre autres. Son objectif est de minimiser le coût total de la requête en termes de temps CPU, d'E/S disque et de mémoire.

*   **Pushdown de Prédicats** : L'optimiseur tente de "pousser" les conditions de filtrage (`WHERE`) le plus tôt possible dans le plan d'exécution. Cela signifie que les données sont filtrées avant d'être jointes ou agrégées, réduisant ainsi la quantité de données à traiter à chaque étape. Cette optimisation est cruciale pour les performances.

*   **Choix du Plan de Tri** : Pour la clause `ORDER BY`, l'optimiseur évalue si un index existant peut satisfaire l'ordre requis. Si ce n'est pas le cas, il doit insérer une opération de tri explicite dans le plan. Le choix entre un tri en mémoire et un tri sur disque dépend de la taille estimée de l'ensemble de résultats et de la mémoire disponible.

*   **Optimisation de la Pagination** : L'optimiseur est conscient des clauses de pagination. Pour `OFFSET`/`FETCH NEXT`, il cherchera à utiliser des index pour accélérer le parcours des lignes à ignorer et à récupérer. Pour les versions plus anciennes de SQL Server utilisant `ROW_NUMBER()`, l'optimiseur doit gérer la fonction de fenêtre, ce qui peut avoir des implications sur les performances si elle n'est pas utilisée avec des index appropriés.

### Mémoire

La mémoire joue un rôle vital dans l'exécution des requêtes. Les opérations de tri, en particulier, peuvent être très gourmandes en mémoire. Si l'ensemble de données à trier est trop grand pour tenir en mémoire, le SGBDR doit recourir à des tris sur disque, ce qui dégrade considérablement les performances. De même, les opérations de hachage utilisées pour les jointures ou les agrégations peuvent consommer beaucoup de mémoire. Une gestion efficace de la mémoire par le SGBDR est donc essentielle pour des performances optimales des requêtes impliquant le filtrage, le tri et la pagination.## Query Behavior

Le comportement des requêtes SQL, en particulier en ce qui concerne le filtrage, le tri et la pagination, est intrinsèquement lié à l'ordre d'exécution logique des clauses SQL. Bien que l'ordre syntaxique dans lequel nous écrivons une requête puisse différer, le moteur de base de données suit une séquence d'opérations bien définie pour produire le résultat final. Comprendre ce cycle de vie est crucial pour écrire des requêtes efficaces et anticiper leur performance.

L'ordre d'exécution logique typique des clauses SQL est le suivant [6, 7, 8, 9] :

1.  **`FROM` / `JOIN`** : La première étape consiste à identifier les tables impliquées dans la requête et à les joindre si nécessaire. Cela crée un ensemble de résultats intermédiaire qui contient toutes les colonnes et lignes des tables spécifiées.

2.  **`WHERE`** : Après la formation de l'ensemble de résultats initial, la clause `WHERE` applique les conditions de filtrage aux lignes individuelles. Seules les lignes pour lesquelles le prédicat `WHERE` est vrai sont conservées pour les étapes suivantes. Cette étape réduit significativement le nombre de lignes à traiter, ce qui est fondamental pour l'efficacité du filtrage.

3.  **`GROUP BY`** : Si la requête inclut une clause `GROUP BY`, les lignes restantes sont regroupées en fonction des valeurs des colonnes spécifiées. Cela prépare l'ensemble de données pour les fonctions d'agrégation.

4.  **`HAVING`** : La clause `HAVING` applique des conditions de filtrage aux groupes créés par `GROUP BY`. Contrairement à `WHERE`, `HAVING` peut utiliser des fonctions d'agrégation dans ses conditions. Seuls les groupes qui satisfont au prédicat `HAVING` sont conservés.

5.  **`SELECT`** : À cette étape, les expressions de la clause `SELECT` sont évaluées. Cela inclut la sélection des colonnes, l'application de fonctions (y compris les fonctions d'agrégation si `GROUP BY` est présent) et la création de colonnes calculées. C'est ici que l'ensemble de résultats prend sa forme finale en termes de colonnes.

6.  **`DISTINCT`** : Si le mot-clé `DISTINCT` est utilisé dans la clause `SELECT`, les lignes dupliquées sont éliminées de l'ensemble de résultats.

7.  **`ORDER BY`** : Une fois l'ensemble de résultats finalisé en termes de contenu et de colonnes, la clause `ORDER BY` trie les lignes selon les critères spécifiés (ascendant ou descendant) sur une ou plusieurs colonnes. C'est à cette étape que l'ordre de présentation des données est établi. Sans `ORDER BY`, l'ordre des lignes est non déterministe.

8.  **`LIMIT` / `OFFSET` (ou `OFFSET` / `FETCH NEXT`)** : Enfin, les clauses de pagination sont appliquées à l'ensemble de résultats trié. `OFFSET` détermine le nombre de lignes à ignorer depuis le début de l'ensemble de résultats ordonné, et `LIMIT` (ou `FETCH NEXT`) spécifie le nombre maximal de lignes à retourner après l'offset. Ces opérations sont les dernières à être exécutées logiquement et sont cruciales pour la gestion des grands ensembles de données dans les applications.

Il est important de noter que cet ordre est un ordre *logique*. L'optimiseur de requêtes du SGBDR peut réorganiser l'exécution physique des opérations pour améliorer les performances, tant que le résultat final est le même que celui produit par l'ordre logique. Par exemple, l'optimiseur peut "pousser" les prédicats `WHERE` plus tôt dans le plan d'exécution pour réduire la quantité de données traitées le plus tôt possible.## Common Workflows

Le filtrage, le tri et la pagination sont des fonctionnalités omniprésentes dans de nombreuses applications et systèmes de gestion de données. Ils sont souvent combinés pour offrir une expérience utilisateur riche et performante. Cette section explore les flux de travail et cas d'usage typiques où ces concepts sont appliqués.

### 1. Affichage de Données dans les Applications Web et Mobiles

C'est l'un des cas d'utilisation les plus courants. Les applications web et mobiles affichent souvent de grandes listes d'éléments (produits, articles, utilisateurs, commandes) qui doivent être gérées efficacement. Les utilisateurs s'attendent à pouvoir :

*   **Filtrer** les données : Rechercher des produits par catégorie, prix, disponibilité, ou des utilisateurs par rôle, statut, etc. Cela se traduit par l'utilisation de clauses `WHERE` complexes dans les requêtes SQL.
*   **Trier** les données : Afficher les produits par prix croissant/décroissant, par date d'ajout, par popularité, ou les utilisateurs par nom, date d'inscription. La clause `ORDER BY` est essentielle ici.
*   **Paginer** les données : Naviguer à travers les résultats page par page pour éviter de charger toutes les données en une seule fois, ce qui améliorerait les performances et l'expérience utilisateur. Les clauses `LIMIT`/`OFFSET` ou `OFFSET`/`FETCH NEXT` sont utilisées pour cela.

**Exemple de Requête Combinée pour une Application Web :**
Supposons une application de commerce électronique affichant des produits. L'utilisateur souhaite voir les produits de la catégorie 'Électronique', triés par prix décroissant, et consulter la deuxième page (10 produits par page).

```sql
SELECT id, nom_produit, prix, categorie
FROM produits
WHERE categorie = 'Électronique'
ORDER BY prix DESC
LIMIT 10 OFFSET 10; -- Pour la deuxième page (sauter les 10 premiers, prendre les 10 suivants)
```

### 2. Génération de Rapports et d'Analyses

Les systèmes de reporting et les outils d'analyse de données s'appuient fortement sur ces trois opérations pour extraire des informations significatives. Les analystes peuvent avoir besoin de :

*   **Filtrer** les données par période, région, type de client, ou tout autre critère pertinent pour le rapport.
*   **Trier** les résultats pour identifier les tendances, les meilleurs/pires performeurs, ou pour organiser les données de manière logique pour la présentation.
*   **Paginer** les rapports volumineux pour les rendre consultables et imprimables, ou pour les exporter par lots.

**Exemple de Requête pour un Rapport :**
Un rapport mensuel des ventes pourrait nécessiter de filtrer les ventes d'un mois spécifique, de les trier par montant de vente et de les paginer pour une revue.

```sql
SELECT date_vente, produit, montant_vente, region
FROM ventes
WHERE date_vente BETWEEN '2026-05-01' AND '2026-05-31'
ORDER BY montant_vente DESC
OFFSET 0 ROWS FETCH NEXT 50 ROWS ONLY; -- Première page de 50 ventes
```

### 3. Conception d'API RESTful

Les API RESTful modernes intègrent souvent des paramètres de requête pour le filtrage, le tri et la pagination, permettant aux clients de contrôler la manière dont les données sont récupérées. Par exemple, une API pour `/api/utilisateurs` pourrait accepter des paramètres comme :

*   `?role=admin` (filtrage)
*   `?sort_by=nom&order=asc` (tri)
*   `?page=2&page_size=20` (pagination)

Le serveur API traduirait ensuite ces paramètres en clauses SQL appropriées pour interroger la base de données. Cela permet une grande flexibilité pour les consommateurs de l'API sans exposer la logique de base de données sous-jacente.

### 4. Recherche et Exploration de Données

Les outils d'exploration de données et les interfaces d'administration de bases de données utilisent également ces techniques. Les développeurs et les administrateurs peuvent filtrer les journaux d'erreurs par date et type, trier les tables par taille ou date de modification, et paginer les résultats des requêtes d'audit pour une analyse approfondie.

Ces flux de travail démontrent l'importance fondamentale du filtrage, du tri et de la pagination en SQL, non seulement pour la présentation des données, mais aussi pour l'efficacité opérationnelle et l'interactivité des applications.## Best Practices

L'application de bonnes pratiques est essentielle pour garantir l'efficacité, la performance et la maintenabilité des requêtes SQL impliquant le filtrage, le tri et la pagination. Ces pratiques visent à optimiser l'utilisation des ressources de la base de données et à fournir des résultats cohérents et rapides.

### 1. Optimisation du Filtrage

*   **Utiliser des Index Appropriés** : Créez des index sur les colonnes fréquemment utilisées dans les clauses `WHERE` et `JOIN`. Un index bien choisi peut transformer un balayage complet de table (full table scan) en une recherche rapide, réduisant considérablement le temps d'exécution de la requête [15].
    *   **Index Composites** : Pour les requêtes avec plusieurs conditions dans la clause `WHERE`, envisagez des index composites (multi-colonnes). L'ordre des colonnes dans l'index composite est crucial et doit correspondre à l'ordre des colonnes dans la clause `WHERE` pour une efficacité maximale.
*   **Éviter les Fonctions sur les Colonnes Indexées** : Appliquer une fonction à une colonne indexée dans une clause `WHERE` (par exemple, `WHERE YEAR(date_col) = 2026`) peut empêcher le SGBDR d'utiliser l'index, forçant un balayage de table. Préférez manipuler la valeur de comparaison (par exemple, `WHERE date_col BETWEEN '2026-01-01' AND '2026-12-31'`).
*   **Utiliser des Opérateurs de Comparaison Efficaces** : Les opérateurs d'égalité (`=`) et les opérateurs de plage (`BETWEEN`, `>`, `<`, `>=`, `<=`) sont généralement plus efficaces avec les index que les opérateurs de correspondance de motifs (`LIKE '%pattern%'`) qui commencent par un joker.
*   **Filtrer le Plus Tôt Possible** : Les prédicats `WHERE` doivent être aussi restrictifs que possible pour réduire la quantité de données traitées par les étapes ultérieures de la requête. L'optimiseur de requêtes tente généralement de le faire, mais une conception de requête claire aide.

### 2. Optimisation du Tri

*   **Toujours Utiliser un `ORDER BY` Déterministe** : Lorsque vous utilisez `ORDER BY`, surtout en combinaison avec la pagination, assurez-vous que l'ordre est déterministe. Cela signifie qu'en cas d'égalité sur les colonnes de tri principales, une colonne unique (comme la clé primaire) doit être incluse comme dernière colonne de tri pour garantir un ordre cohérent et reproductible des résultats [16].
    ```sql
    SELECT id, nom, date_creation
    FROM articles
    ORDER BY date_creation DESC, id ASC; -- id assure un tri déterministe
    ```
*   **Indexer les Colonnes de Tri** : Créez des index sur les colonnes utilisées dans la clause `ORDER BY`. Un index qui correspond à l'ordre de tri peut éviter une opération de tri coûteuse en mémoire ou sur disque. Pour les index composites, l'ordre des colonnes dans l'index doit correspondre à l'ordre de tri.
*   **Éviter le Tri Inutile** : Ne triez les résultats que si cela est absolument nécessaire pour la présentation ou la logique métier. Chaque opération de tri a un coût en ressources.
*   **Gérer les `NULL` Explicitement** : Utilisez `NULLS FIRST` ou `NULLS LAST` si le comportement par défaut des valeurs `NULL` dans le tri n'est pas celui désiré et si votre SGBDR le supporte. Cela rend la requête plus explicite et portable.

### 3. Optimisation de la Pagination

*   **Préférer la Pagination par Keyset (Cursor Pagination) pour les Grands Ensembles de Données** : Pour les applications qui nécessitent de naviguer profondément dans de très grands ensembles de données, la pagination par `OFFSET` devient inefficace car le SGBDR doit lire et ignorer toutes les lignes précédentes. La pagination par keyset, qui utilise la valeur de la dernière ligne de la page précédente pour filtrer la page suivante, est bien plus performante [17].
    **Exemple de Pagination par Keyset :**
    ```sql
    -- Première page
    SELECT id, nom, date_creation
    FROM articles
    ORDER BY date_creation DESC, id ASC
    LIMIT 10;

    -- Page suivante, en supposant que la dernière ligne de la page précédente était (id=123, date_creation='2026-01-15')
    SELECT id, nom, date_creation
    FROM articles
    WHERE (date_creation < '2026-01-15') OR (date_creation = '2026-01-15' AND id < 123)
    ORDER BY date_creation DESC, id ASC
    LIMIT 10;
    ```
    Cette approche nécessite un index sur `(date_creation, id)`.
*   **Utiliser `OFFSET ... ROWS FETCH NEXT ... ROWS ONLY` (Standard SQL)** : Lorsque la pagination par `OFFSET` est acceptable (pour des ensembles de données plus petits ou des pages peu profondes), utilisez la syntaxe standard `OFFSET ... ROWS FETCH NEXT ... ROWS ONLY` pour une meilleure portabilité entre les SGBDR modernes.
*   **Éviter `SELECT *` avec Pagination** : Ne sélectionnez que les colonnes dont vous avez réellement besoin. Cela réduit la quantité de données transférées et traitées, ce qui est particulièrement important pour la pagination.
*   **Combiner Filtrage, Tri et Pagination Côté Serveur** : Effectuez toujours ces opérations au niveau de la base de données plutôt que dans la couche applicative. La base de données est optimisée pour ces tâches et cela réduit la charge de transfert de données vers l'application [18].

En suivant ces bonnes pratiques, les développeurs peuvent créer des requêtes SQL qui non seulement fournissent les résultats corrects, mais le font également de manière performante et efficace, même avec des volumes de données importants.## Common Mistakes

Lors de l'implémentation du filtrage, du tri et de la pagination en SQL, certaines erreurs et anti-patterns sont fréquemment rencontrés. Les éviter est crucial pour la performance, la fiabilité et la maintenabilité des applications.

### 1. Erreurs de Filtrage

*   **Utiliser `SELECT *` avec des conditions `WHERE`** : Bien que le filtrage réduise le nombre de lignes, `SELECT *` sélectionne toutes les colonnes, y compris celles qui ne sont pas nécessaires. Cela augmente la charge d'E/S et de réseau, surtout si la table contient de nombreuses colonnes larges. **Meilleure pratique :** Ne sélectionnez que les colonnes dont vous avez réellement besoin.

*   **Appliquer des fonctions sur des colonnes indexées dans `WHERE`** : Comme mentionné dans les bonnes pratiques, l'utilisation de fonctions sur une colonne dans la clause `WHERE` (par exemple, `WHERE SUBSTRING(col, 1, 3) = 'ABC'`) empêche l'optimiseur d'utiliser un index sur cette colonne, forçant un balayage de table. **Meilleure pratique :** Manipulez la valeur de comparaison plutôt que la colonne indexée (par exemple, `WHERE col LIKE 'ABC%'`).

*   **Utiliser `LIKE '%pattern%'` sans index de texte intégral** : Les recherches `LIKE` avec un joker au début (`%`) ne peuvent pas utiliser d'index standard et entraînent un balayage complet de la table. **Meilleure pratique :** Si des recherches de texte intégral sont nécessaires, utilisez des index de texte intégral ou des solutions de recherche dédiées (comme Elasticsearch).

*   **`NOT IN` avec des `NULL`** : L'opérateur `NOT IN` peut produire des résultats inattendus si la sous-requête ou la liste contient des valeurs `NULL`. Si une seule valeur `NULL` est présente, la condition `NOT IN` retournera toujours `UNKNOWN`, ce qui exclura toutes les lignes du résultat. **Meilleure pratique :** Utilisez `NOT EXISTS` ou assurez-vous que la sous-requête ne retourne pas de `NULL` [19].

### 2. Erreurs de Tri

*   **Oublier un `ORDER BY` déterministe** : Ne pas inclure une colonne unique (comme la clé primaire) dans la clause `ORDER BY` lorsque les colonnes de tri principales peuvent avoir des valeurs identiques peut entraîner un ordre de résultats incohérent entre les exécutions de requêtes. **Meilleure pratique :** Toujours ajouter une colonne unique (généralement la clé primaire) comme dernière colonne de tri pour garantir un ordre déterministe.

*   **Trier sur des colonnes non indexées dans de grandes tables** : Si la clause `ORDER BY` est appliquée à des colonnes sans index approprié sur une grande table, le SGBDR devra effectuer un tri coûteux en mémoire ou sur disque, ce qui dégrade les performances. **Meilleure pratique :** Créez des index sur les colonnes fréquemment utilisées pour le tri.

*   **Trier côté application plutôt que côté base de données** : Récupérer un grand ensemble de données non triées de la base de données et le trier ensuite dans l'application est inefficace. Cela consomme des ressources réseau et applicatives inutilement. **Meilleure pratique :** Laissez la base de données gérer le tri, car elle est optimisée pour cela.

### 3. Erreurs de Pagination

*   **Pagination par `OFFSET` pour des pages profondes sur de grands ensembles de données** : C'est l'un des anti-patterns les plus courants. Avec `OFFSET N ROWS`, le SGBDR doit lire et ignorer les `N` premières lignes avant de commencer à récupérer les lignes désirées. Pour de grandes valeurs de `N`, cela devient extrêmement lent et gourmand en ressources. **Meilleure pratique :** Utilisez la pagination par keyset (cursor pagination) pour les grands ensembles de données et les pages profondes.

*   **Oublier la clause `ORDER BY` avec la pagination** : Sans une clause `ORDER BY`, l'ordre des lignes est non déterministe. Appliquer `LIMIT`/`OFFSET` ou `OFFSET`/`FETCH NEXT` à un ensemble de résultats non ordonné produira des pages incohérentes et imprévisibles. **Meilleure pratique :** Toujours inclure une clause `ORDER BY` déterministe avec la pagination.

*   **Sélectionner des colonnes inutiles** : Comme pour le filtrage, sélectionner `SELECT *` avec la pagination augmente la quantité de données transférées et traitées, ce qui est particulièrement préjudiciable lorsque l'on ne veut qu'un petit sous-ensemble de lignes. **Meilleure pratique :** Ne sélectionnez que les colonnes nécessaires.

*   **Compter le nombre total de lignes pour chaque requête paginée** : Effectuer un `COUNT(*)` séparé pour obtenir le nombre total de pages peut être coûteux, surtout sur de grandes tables. Si le nombre exact n'est pas strictement nécessaire, envisagez des approches alternatives (par exemple, estimer le nombre, ou ne pas l'afficher après une certaine limite). **Meilleure pratique :** Évaluez si le nombre total de lignes est réellement indispensable pour chaque requête paginée. Si oui, assurez-vous que le `COUNT(*)` est optimisé (par exemple, avec des index ou des tables de résumé).

En évitant ces erreurs courantes, les développeurs peuvent améliorer considérablement la performance, la robustesse et l'expérience utilisateur de leurs applications basées sur SQL.## Advanced Techniques

Au-delà des utilisations basiques, le filtrage, le tri et la pagination peuvent être mis en œuvre à l'aide de techniques plus avancées pour répondre à des exigences complexes ou pour optimiser les performances dans des scénarios spécifiques.

### 1. Techniques de Filtrage Avancées

*   **Filtrage Dynamique avec `CASE` ou Logique Conditionnelle** : Pour des requêtes où les critères de filtrage peuvent varier considérablement en fonction des entrées utilisateur ou de la logique métier, il est possible d'utiliser des expressions `CASE` ou une logique conditionnelle pour construire dynamiquement la clause `WHERE`.

    **Exemple avec `CASE` :**
    ```sql
    SELECT nom, prenom, statut
    FROM utilisateurs
    WHERE
        CASE
            WHEN :statut_filtre IS NULL THEN 1 -- Pas de filtre sur le statut
            WHEN statut = :statut_filtre THEN 1
            ELSE 0
        END = 1;
    ```
    Cette approche permet de rendre un paramètre de filtre optionnel. Si `:statut_filtre` est `NULL`, toutes les lignes sont incluses pour cette condition.

*   **Utilisation de Fonctions de Fenêtre pour le Filtrage** : Les fonctions de fenêtre peuvent être utilisées pour des filtrages basés sur des agrégations ou des classements au sein de groupes, avant d'appliquer un filtre final.

    **Exemple avec `ROW_NUMBER()` et `QUALIFY` (Teradata, ou CTE pour d'autres SGBDR) :**
    ```sql
    -- Exemple conceptuel, la syntaxe peut varier
    SELECT departement, nom_employe, salaire
    FROM employes
    QUALIFY ROW_NUMBER() OVER (PARTITION BY departement ORDER BY salaire DESC) <= 3;
    ```
    Cette requête sélectionne les 3 employés les mieux payés par département. En SQL standard, cela se ferait avec une CTE et une clause `WHERE` externe.

### 2. Techniques de Tri Avancées

*   **Tri par Expressions ou Fonctions** : `ORDER BY` peut trier sur des expressions complexes ou des résultats de fonctions, offrant une grande flexibilité.

    **Exemple :**
    ```sql
    SELECT nom_produit, prix, stock
    FROM produits
    ORDER BY (prix * stock) DESC; -- Trier par valeur totale du stock
    ```

*   **Tri Personnalisé avec `CASE`** : Pour des ordres de tri non alphabétiques ou numériques, un `CASE` statement peut définir un ordre personnalisé.

    **Exemple :**
    ```sql
    SELECT nom_tache, priorite
    FROM taches
    ORDER BY
        CASE priorite
            WHEN 'Urgent' THEN 1
            WHEN 'Haute' THEN 2
            WHEN 'Moyenne' THEN 3
            WHEN 'Basse' THEN 4
            ELSE 5
        END;
    ```

*   **Tri sur des Données `JSON` ou `XML`** : Avec l'évolution des types de données, il est possible de trier sur des éléments spécifiques au sein de documents JSON ou XML stockés dans des colonnes, souvent en utilisant des fonctions spécifiques au SGBDR pour extraire les valeurs.

    **Exemple (PostgreSQL avec JSONB) :**
    ```sql
    SELECT id, donnees_json->>
'nom'
 AS nom_client
    FROM commandes
    ORDER BY (donnees_json->>
'nom'
) ASC;
    ```

### 3. Techniques de Pagination Avancées

*   **Pagination par Keyset (Cursor Pagination)** : Déjà abordée dans les bonnes pratiques, cette technique est la plus performante pour les grands ensembles de données et les pages profondes. Elle repose sur l'utilisation des valeurs de la dernière ligne de la page précédente pour construire la condition `WHERE` de la page suivante, en évitant l'inefficacité de `OFFSET`.

    **Exemple détaillé de Keyset Pagination :**
    Pour une table `articles` avec `(id INT, date_creation TIMESTAMP, titre TEXT)`, triée par `date_creation DESC, id ASC`.

    *   **Première page (pas de curseur) :**
        ```sql
        SELECT id, date_creation, titre
        FROM articles
        ORDER BY date_creation DESC, id ASC
        LIMIT 10;
        ```

    *   **Page suivante (avec curseur `last_date_creation` et `last_id` de la page précédente) :**
        ```sql
        SELECT id, date_creation, titre
        FROM articles
        WHERE (date_creation < :last_date_creation)
           OR (date_creation = :last_date_creation AND id < :last_id)
        ORDER BY date_creation DESC, id ASC
        LIMIT 10;
        ```
    Cette méthode nécessite un index sur `(date_creation, id)` pour être efficace.

*   **Pagination avec Fonctions de Fenêtre (`ROW_NUMBER()`, `NTILE()`)** : Pour des besoins de pagination plus complexes, notamment pour afficher le numéro de page ou pour des scénarios où le `OFFSET` est géré par l'application, les fonctions de fenêtre peuvent être utiles.

    **Exemple avec `ROW_NUMBER()` pour la pagination (standard et portable) :**
    ```sql
    WITH PagedResults AS (
        SELECT
            id, nom, date_creation,
            ROW_NUMBER() OVER (ORDER BY date_creation DESC, id ASC) AS rn
        FROM articles
        WHERE categorie = 'Actualite'
    )
    SELECT id, nom, date_creation
    FROM PagedResults
    WHERE rn BETWEEN (:page_numero - 1) * :taille_page + 1 AND :page_numero * :taille_page;
    ```
    Cette approche est flexible mais peut être moins performante que la pagination par keyset pour des pages très profondes, car elle numérote toutes les lignes avant de filtrer.

*   **Pagination avec `LATERAL JOIN` (PostgreSQL) ou `APPLY` (SQL Server)** : Pour des scénarios où la pagination doit être appliquée à des sous-ensembles de données ou en combinaison avec des jointures complexes, ces constructions peuvent offrir des solutions élégantes et performantes.

Ces techniques avancées permettent de gérer des cas d'usage plus complexes et d'optimiser les performances là où les approches simples atteignent leurs limites.## Real-World Examples

Les concepts de filtrage, de tri et de pagination sont omniprésents dans les applications modernes et les systèmes de gestion de données. Cette section présente des scénarios concrets et des exemples de production pour illustrer leur application pratique.

### 1. Tableau de Bord d'Administration (Filtrage, Tri, Pagination)

Un cas d'usage très courant est un tableau de bord d'administration affichant une liste d'utilisateurs, de commandes, de produits, ou d'autres entités. Les administrateurs ont besoin de capacités robustes pour naviguer et analyser ces données.

**Scénario :** Un administrateur souhaite consulter les 50 dernières commandes "en attente" passées par des clients de "France", triées par date de commande décroissante, et naviguer entre les pages de résultats.

**Exemple SQL (PostgreSQL/MySQL/SQLite) :**
```sql
SELECT
    c.commande_id,
    c.date_commande,
    c.statut,
    c.montant_total,
    u.nom_utilisateur,
    u.pays
FROM
    commandes c
JOIN
    utilisateurs u ON c.utilisateur_id = u.utilisateur_id
WHERE
    c.statut = 'en attente' AND u.pays = 'France'
ORDER BY
    c.date_commande DESC, c.commande_id DESC -- Ajout de commande_id pour un tri déterministe
LIMIT 50 OFFSET 0; -- Première page
```

Pour la page suivante, l'administrateur augmenterait la valeur de `OFFSET` (par exemple, `OFFSET 50` pour la deuxième page, `OFFSET 100` pour la troisième, etc.).

**Exemple SQL (SQL Server 2012+ / Oracle 12c+) :**
```sql
SELECT
    c.commande_id,
    c.date_commande,
    c.statut,
    c.montant_total,
    u.nom_utilisateur,
    u.pays
FROM
    commandes c
JOIN
    utilisateurs u ON c.utilisateur_id = u.utilisateur_id
WHERE
    c.statut = 'en attente' AND u.pays = 'France'
ORDER BY
    c.date_commande DESC, c.commande_id DESC
OFFSET 0 ROWS FETCH NEXT 50 ROWS ONLY; -- Première page
```

### 2. Moteur de Recherche de Produits (Filtrage, Tri, Pagination, Keyset Pagination)

Les sites de commerce électronique gèrent des millions de produits. Les utilisateurs recherchent des produits spécifiques, les trient selon divers critères et naviguent à travers de nombreuses pages de résultats.

**Scénario :** Un utilisateur recherche des "smartphones" dont le prix est compris entre 500 et 1000 euros, triés par popularité (nombre de ventes) décroissante, puis par prix croissant. Pour une navigation fluide sur des milliers de résultats, la pagination par keyset est préférée.

**Exemple SQL (Keyset Pagination) :**
Supposons une table `produits` avec `(produit_id INT, nom VARCHAR, prix DECIMAL, ventes INT, categorie VARCHAR)`. Nous voulons trier par `ventes DESC, prix ASC, produit_id ASC`.

*   **Première page (10 produits) :**
    ```sql
    SELECT
        produit_id, nom, prix, ventes
    FROM
        produits
    WHERE
        categorie = 'smartphone' AND prix BETWEEN 500 AND 1000
    ORDER BY
        ventes DESC, prix ASC, produit_id ASC
    LIMIT 10;
    ```

*   **Page suivante (en supposant que la dernière ligne de la page précédente était `(produit_id=105, ventes=1500, prix=750.00)`) :**
    ```sql
    SELECT
        produit_id, nom, prix, ventes
    FROM
        produits
    WHERE
        categorie = 'smartphone' AND prix BETWEEN 500 AND 1000
        AND (
            (ventes < 1500)
            OR (ventes = 1500 AND prix > 750.00)
            OR (ventes = 1500 AND prix = 750.00 AND produit_id > 105)
        )
    ORDER BY
        ventes DESC, prix ASC, produit_id ASC
    LIMIT 10;
    ```
    Cette approche garantit que le SGBDR peut utiliser un index sur `(ventes, prix, produit_id)` pour trouver rapidement le point de départ de la page suivante, évitant ainsi le balayage coûteux des lignes ignorées par `OFFSET`.

### 3. Rapports Financiers (Filtrage, Tri, Agrégation)

Les applications financières nécessitent souvent des rapports agrégés avec des filtres complexes et des tris spécifiques.

**Scénario :** Générer un rapport des transactions bancaires pour un client donné sur le dernier trimestre, regroupées par type de transaction, et triées par le montant total de chaque type de transaction.

**Exemple SQL :**
```sql
SELECT
    type_transaction,
    COUNT(transaction_id) AS nombre_transactions,
    SUM(montant) AS montant_total_type
FROM
    transactions
WHERE
    client_id = 12345
    AND date_transaction BETWEEN '2026-01-01' AND '2026-03-31'
GROUP BY
    type_transaction
HAVING
    SUM(montant) > 1000 -- Filtrer les types de transactions avec un montant total supérieur à 1000
ORDER BY
    montant_total_type DESC;
```

Ces exemples illustrent comment le filtrage, le tri et la pagination sont combinés dans des scénarios réels pour répondre aux besoins fonctionnels et de performance des applications.## Performance Considerations

Les opérations de filtrage, de tri et de pagination ont un impact significatif sur les performances des bases de données et l'utilisation des ressources. Une mauvaise implémentation peut entraîner des requêtes lentes, une consommation excessive de CPU et de mémoire, et une dégradation générale de la réactivité du système. Comprendre ces considérations est crucial pour concevoir des applications performantes.

### 1. Impact du Filtrage sur la Performance

Le filtrage, via les clauses `WHERE` et `HAVING`, est la première ligne de défense contre le traitement de données inutiles. Son impact sur la performance est principalement lié à la capacité du SGBDR à localiser rapidement les lignes pertinentes.

*   **Utilisation des Index** : L'impact le plus important provient de l'utilisation ou non d'index. Si une colonne filtrée est indexée, le SGBDR peut utiliser l'index pour accéder directement aux blocs de données contenant les lignes correspondantes, réduisant ainsi considérablement les E/S disque. Sans index, un balayage complet de la table est nécessaire, ce qui est très coûteux pour les grandes tables [20].
*   **Sélectivité des Prédicats** : Un prédicat de filtre est d'autant plus performant qu'il est sélectif, c'est-à-dire qu'il réduit drastiquement le nombre de lignes à traiter. Des filtres peu sélectifs (par exemple, `WHERE statut = 'actif'` si 90% des lignes sont actives) peuvent ne pas bénéficier pleinement des index ou nécessiter un balayage plus large.
*   **Fonctions sur Colonnes Indexées** : L'application de fonctions sur des colonnes dans la clause `WHERE` (par exemple, `WHERE DATE(date_col) = '2026-01-01'`) peut rendre les index inutilisables, forçant le SGBDR à évaluer la fonction pour chaque ligne, ce qui est très inefficace.

### 2. Impact du Tri sur la Performance

Le tri est une opération coûteuse en ressources, surtout pour de grands ensembles de données.

*   **Opérations de Tri en Mémoire et sur Disque** : Si un index approprié n'existe pas pour la clause `ORDER BY`, le SGBDR doit effectuer un tri explicite. Si l'ensemble de données à trier tient en mémoire, le tri est relativement rapide. Cependant, si l'ensemble est trop grand, le SGBDR doit écrire des données temporaires sur disque (tri sur disque), ce qui entraîne des E/S supplémentaires et une dégradation significative des performances [21].
*   **Nombre de Colonnes de Tri** : Trier sur un grand nombre de colonnes augmente la complexité de l'opération de tri et la quantité de mémoire nécessaire.
*   **Type de Données des Colonnes de Tri** : Trier sur des colonnes de type texte de grande taille (par exemple, `VARCHAR(MAX)`) est plus coûteux que de trier sur des types numériques ou de petites chaînes, car la comparaison des valeurs est plus complexe et la quantité de données à manipuler est plus grande [22].
*   **Index de Couverture** : Un index qui couvre toutes les colonnes nécessaires pour le tri et la sélection (index de couverture) peut permettre au SGBDR de récupérer toutes les données directement de l'index sans accéder à la table, ce qui est très performant.

### 3. Impact de la Pagination sur la Performance

La pagination, en particulier la pagination par `OFFSET`, est une source fréquente de problèmes de performance pour les grands ensembles de données.

*   **Coût de `OFFSET`** : L'utilisation de `OFFSET N ROWS` (ou `OFFSET N` avec `LIMIT`) signifie que le SGBDR doit lire et ignorer les `N` premières lignes de l'ensemble de résultats *avant* de récupérer les lignes de la page demandée. Pour des `N` élevés (pages profondes), cela devient extrêmement inefficace car le coût de lecture des lignes ignorées augmente linéairement avec l'offset. Le SGBDR doit toujours effectuer le filtrage et le tri sur l'ensemble complet des données, puis jeter la majorité des résultats [23, 24].
*   **Pagination par Keyset (Cursor Pagination)** : Cette technique est nettement plus performante pour les pages profondes. Au lieu de sauter des lignes, elle utilise les valeurs de la dernière ligne de la page précédente comme point de départ pour la page suivante. Cela permet au SGBDR d'utiliser un index pour "chercher" directement le point de départ de la page, évitant ainsi le coût de lecture des lignes ignorées. L'efficacité est quasi constante quelle que soit la profondeur de la page [25].
*   **`COUNT(*)` pour le Nombre Total de Pages** : Obtenir le nombre total de lignes pour afficher le nombre de pages (par exemple, "Page 1 de 100") nécessite souvent une requête `COUNT(*)` séparée. Cette opération peut être très coûteuse, surtout sur de grandes tables sans index approprié. Il est parfois préférable d'estimer le nombre total ou de ne pas l'afficher après un certain seuil.
*   **`SELECT *` avec Pagination** : Sélectionner toutes les colonnes (`SELECT *`) avec la pagination augmente la quantité de données transférées et traitées, même si seules quelques lignes sont retournées. Il est préférable de ne sélectionner que les colonnes nécessaires.

En résumé, une planification minutieuse de l'indexation, une écriture de requêtes optimisée et le choix de la bonne stratégie de pagination (notamment la pagination par keyset pour les grands ensembles de données) sont essentiels pour garantir des performances optimales dans les applications SQL.## Scalability Considerations

L'évolutivité (scalability) est une préoccupation majeure pour toute application gérant de grands volumes de données ou un nombre élevé d'utilisateurs. Le filtrage, le tri et la pagination, bien que fondamentaux, peuvent devenir des goulots d'étranglement majeurs si les considérations d'évolutivité ne sont pas prises en compte dès la conception. Cette section explore l'impact de ces opérations sur l'évolutivité et les stratégies pour y faire face.

### 1. Impact sur l'Évolutivité

*   **Charge sur la Base de Données** : Des requêtes de filtrage, de tri et de pagination mal optimisées peuvent entraîner une charge CPU et I/O excessive sur le serveur de base de données. Chaque requête peut nécessiter un balayage de table complet, un tri coûteux en mémoire, ou le parcours de millions de lignes pour la pagination par `OFFSET`, ce qui limite le nombre de requêtes simultanées que le système peut gérer.
*   **Latence Accrue** : À mesure que le volume de données augmente, la latence des requêtes non optimisées s'accroît, impactant directement l'expérience utilisateur et la réactivité de l'application.
*   **Contention des Ressources** : Des opérations lourdes peuvent monopoliser les ressources (verrous, mémoire, CPU), créant des contentions et ralentissant d'autres requêtes ou processus.

### 2. Stratégies d'Évolutivité

Pour assurer l'évolutivité des opérations de filtrage, de tri et de pagination, plusieurs stratégies peuvent être mises en œuvre :

#### a. Optimisation des Requêtes et Indexation

C'est la première et la plus fondamentale étape. Une indexation appropriée des colonnes utilisées dans les clauses `WHERE` et `ORDER BY` est cruciale. Des index bien conçus réduisent la quantité de données à lire et le coût des opérations de tri, permettant au SGBDR de gérer un plus grand nombre de requêtes simultanées. L'utilisation de la **pagination par keyset** est également une stratégie d'optimisation majeure pour l'évolutivité, car elle maintient une performance constante quelle que soit la profondeur de la page, contrairement à la pagination par `OFFSET` qui se dégrade linéairement [25].

#### b. Partitionnement (Partitioning)

Le **partitionnement** consiste à diviser une grande table logique en plusieurs tables physiques plus petites, appelées partitions. Chaque partition peut être gérée indépendamment, ce qui peut améliorer les performances et la maintenabilité.

*   **Filtrage** : Si les critères de filtrage correspondent à la clé de partitionnement (par exemple, filtrer par date sur une table partitionnée par mois), le SGBDR peut n'interroger que les partitions pertinentes, réduisant ainsi considérablement la quantité de données à balayer.
*   **Tri et Pagination** : Le tri et la pagination peuvent bénéficier du partitionnement en réduisant la taille de l'ensemble de données sur lequel ces opérations sont effectuées. Cependant, si une requête doit trier ou paginer sur des données couvrant plusieurs partitions, le SGBDR peut devoir combiner les résultats de plusieurs partitions, ce qui peut annuler certains avantages.

#### c. Sharding (Partitionnement Horizontal)

Le **sharding** va au-delà du partitionnement en distribuant les données d'une table sur plusieurs serveurs de base de données distincts (appelés shards). Chaque shard contient un sous-ensemble des données et peut fonctionner de manière autonome. Le sharding est une stratégie d'évolutivité horizontale qui permet de gérer des volumes de données et des charges de requêtes bien au-delà des capacités d'un seul serveur.

*   **Filtrage** : Les requêtes de filtrage peuvent être dirigées vers le shard approprié en fonction de la clé de sharding, réduisant ainsi la charge sur les autres shards.
*   **Tri et Pagination** : Le tri et la pagination deviennent plus complexes avec le sharding. Si une requête de tri ou de pagination doit agréger des résultats de plusieurs shards, elle nécessite une coordination entre les shards et une fusion des résultats, ce qui peut introduire une latence et une complexité significatives. La conception de la clé de sharding est cruciale pour minimiser les requêtes inter-shards.

#### d. Réplication (Replication)

La **réplication** consiste à maintenir des copies identiques des données sur plusieurs serveurs. Elle est principalement utilisée pour améliorer la disponibilité, la tolérance aux pannes et l'évolutivité en lecture.

*   **Évolutivité en Lecture** : En distribuant les requêtes de lecture (qui incluent le filtrage, le tri et la pagination) sur plusieurs répliques, la charge sur le serveur principal (master) est réduite, permettant de gérer un plus grand nombre de requêtes simultanées. Les applications peuvent diriger les requêtes de lecture vers les répliques et les requêtes d'écriture vers le master.
*   **Tri et Pagination** : Les répliques peuvent traiter indépendamment les opérations de tri et de pagination, augmentant ainsi la capacité globale du système à servir ces requêtes.

#### e. Caching

Le **caching** des résultats de requêtes (ou de parties de résultats) peut considérablement améliorer l'évolutivité en réduisant la nécessité d'interroger la base de données pour des données fréquemment demandées. Les résultats paginés, filtrés et triés peuvent être mis en cache au niveau de l'application ou d'un service de cache dédié.

En combinant ces stratégies, il est possible de construire des systèmes de base de données qui peuvent évoluer pour gérer des volumes de données massifs et des charges de requêtes élevées, tout en maintenant des performances acceptables pour le filtrage, le tri et la pagination.## Security Considerations

La sécurité est un aspect primordial dans toute application interagissant avec une base de données. Le filtrage, le tri et la pagination, bien que fonctionnels, peuvent introduire des vulnérabilités s'ils ne sont pas implémentés avec soin. Cette section aborde les principales considérations de sécurité liées à ces opérations.

### 1. Injections SQL

L'**injection SQL** est l'une des vulnérabilités les plus critiques et les plus courantes dans les applications web. Elle se produit lorsqu'un attaquant insère du code SQL malveillant dans une entrée utilisateur qui est ensuite exécutée par la base de données. Les opérations de filtrage, de tri et de pagination sont particulièrement vulnérables car elles impliquent souvent l'utilisation de paramètres fournis par l'utilisateur pour construire dynamiquement des requêtes.

*   **Filtrage (`WHERE`)** : Si les valeurs utilisées dans la clause `WHERE` proviennent directement d'une entrée utilisateur sans validation ni échappement approprié, un attaquant peut injecter des conditions supplémentaires, des opérateurs logiques (`OR 1=1`), ou même des commandes de manipulation de données (`DROP TABLE`).
    **Exemple de vulnérabilité :**
    ```sql
    -- Requête vulnérable si user_input = "' OR 1=1 --"
    SELECT * FROM produits WHERE categorie = '" + user_input + "';
    ```
*   **Tri (`ORDER BY`)** : Bien que moins courantes, les injections SQL peuvent également affecter la clause `ORDER BY`. Si le nom de la colonne de tri ou l'ordre (ASC/DESC) est directement construit à partir d'une entrée utilisateur, un attaquant pourrait injecter des clauses supplémentaires ou des fonctions arbitraires.
    **Exemple de vulnérabilité :**
    ```sql
    -- Requête vulnérable si sort_column = "prix DESC, (SELECT pg_sleep(10))"
    SELECT * FROM produits ORDER BY " + sort_column + ";
    ```
*   **Pagination (`LIMIT`/`OFFSET`)** : Les valeurs numériques pour `LIMIT` et `OFFSET` sont généralement moins sujettes aux injections SQL directes, mais une manipulation malveillante pourrait entraîner des attaques par déni de service en demandant des pages extrêmement profondes ou des limites très élevées, épuisant ainsi les ressources du serveur.

**Prévention des Injections SQL :**
La méthode la plus efficace pour prévenir les injections SQL est l'utilisation de **requêtes paramétrées (prepared statements)** ou d'**ORM (Object-Relational Mappers)**. Ces mécanismes séparent le code SQL des données, garantissant que les entrées utilisateur sont traitées comme des valeurs littérales et non comme du code exécutable. Pour les noms de colonnes ou les ordres de tri dynamiques, une validation stricte par liste blanche est indispensable.

### 2. Gestion des Privilèges

Le principe du **moindre privilège** est fondamental en sécurité des bases de données. Les utilisateurs et les applications ne devraient avoir que les permissions minimales nécessaires pour effectuer leurs tâches.

*   **Filtrage** : Assurez-vous que les utilisateurs ne peuvent accéder qu'aux données pour lesquelles ils ont des autorisations. Cela peut être appliqué au niveau de l'application (filtrage des données avant affichage) ou au niveau de la base de données via des vues, des fonctions de sécurité au niveau des lignes (Row-Level Security - RLS) ou des politiques d'accès.
*   **Tri et Pagination** : Les privilèges doivent être configurés de manière à empêcher les utilisateurs non autorisés d'accéder à des informations sensibles via des manipulations de tri ou de pagination qui pourraient révéler des données normalement cachées.

### 3. Chiffrement des Données

Le chiffrement protège les données contre l'accès non autorisé, que ce soit au repos (données stockées sur disque) ou en transit (données échangées entre l'application et la base de données).

*   **Chiffrement au Repos (Encryption at Rest)** : Protège les données stockées sur le disque de la base de données. Même si un attaquant accède physiquement aux fichiers de la base de données, les données restent illisibles sans la clé de déchiffrement. Cela inclut le chiffrement transparent des données (Transparent Data Encryption - TDE) offert par de nombreux SGBDR.
*   **Chiffrement en Transit (Encryption in Transit)** : Utilise des protocoles comme SSL/TLS pour sécuriser la communication entre l'application et la base de données. Cela empêche les écoutes clandestines et la falsification des données pendant leur transfert. Toutes les connexions aux bases de données devraient utiliser SSL/TLS.
*   **Chiffrement au Niveau des Colonnes** : Pour les données extrêmement sensibles, un chiffrement au niveau des colonnes peut être implémenté, où des colonnes spécifiques sont chiffrées avant d'être stockées dans la base de données. Cela peut avoir un impact sur la capacité à filtrer ou trier directement sur ces colonnes, nécessitant un déchiffrement préalable ou des techniques de recherche chiffrée.## Production Recommendations

Pour les environnements de production, où la performance, la fiabilité et la sécurité sont primordiales, des recommandations spécifiques doivent être suivies lors de l'implémentation du filtrage, du tri et de la pagination en SQL.

### 1. Prioriser la Performance et l'Évolutivité

*   **Indexation Stratégique** : Assurez-vous que toutes les colonnes utilisées dans les clauses `WHERE`, `JOIN`, et `ORDER BY` sont correctement indexées. Utilisez des index composites lorsque plusieurs colonnes sont fréquemment utilisées ensemble. Surveillez l'utilisation des index et ajustez-les en fonction des plans d'exécution réels des requêtes [20, 21].
*   **Pagination par Keyset (Cursor Pagination)** : Pour les tables volumineuses et les applications nécessitant une navigation profonde dans les résultats, la pagination par keyset est fortement recommandée. Évitez la pagination par `OFFSET` pour les pages profondes, car elle entraîne une dégradation linéaire des performances [25, 26].
*   **Éviter `SELECT *`** : Ne sélectionnez que les colonnes strictement nécessaires. Cela réduit la charge réseau, la consommation de mémoire et le temps de traitement de la base de données, ce qui est crucial en production [20].
*   **Optimisation des Requêtes** : Analysez régulièrement les plans d'exécution des requêtes les plus critiques. Utilisez des outils de monitoring de performance pour identifier les goulots d'étranglement et optimiser les requêtes lentes. Évitez les fonctions sur les colonnes indexées dans les clauses `WHERE`.
*   **Gestion du `COUNT(*)`** : Si le nombre total de lignes est nécessaire pour l'interface utilisateur, évaluez l'impact d'un `COUNT(*)` sur les performances. Pour les très grandes tables, envisagez des solutions alternatives comme l'estimation du nombre, le caching du résultat du `COUNT`, ou l'affichage d'un indicateur "plus de X résultats" plutôt qu'un nombre exact.

### 2. Sécurité Robuste

*   **Prévention des Injections SQL** : Utilisez systématiquement des requêtes paramétrées (prepared statements) ou des ORM pour toutes les requêtes qui incluent des entrées utilisateur. Ne construisez jamais de requêtes SQL par concaténation de chaînes avec des données non validées [27].
*   **Validation des Entrées** : Validez et nettoyez toutes les entrées utilisateur, même si des requêtes paramétrées sont utilisées. Cela inclut la validation des types de données, des plages de valeurs et des formats pour les paramètres de filtrage, de tri et de pagination.
*   **Principe du Moindre Privilège** : Configurez les utilisateurs de la base de données et les rôles d'application avec le minimum de privilèges requis pour effectuer leurs tâches. N'accordez jamais de privilèges excessifs (par exemple, `GRANT ALL ON *.*`) [28].
*   **Chiffrement** : Assurez-vous que les données sensibles sont chiffrées au repos (TDE) et en transit (SSL/TLS) pour protéger contre les accès non autorisés et les écoutes clandestines [29].

### 3. Maintenabilité et Surveillance

*   **Surveillance des Performances** : Mettez en place une surveillance continue des performances de la base de données, en particulier pour les requêtes de filtrage, de tri et de pagination. Surveillez les temps d'exécution, l'utilisation du CPU, les E/S disque et la mémoire. Des alertes doivent être configurées pour les dégradations de performance.
*   **Tests de Charge** : Effectuez des tests de charge réguliers pour simuler des scénarios de production et identifier les points de défaillance potentiels ou les goulots d'étranglement sous une charge élevée.
*   **Documentation** : Documentez les stratégies d'indexation, les requêtes complexes et les décisions de conception relatives au filtrage, au tri et à la pagination pour faciliter la maintenance et le dépannage.
*   **Mises à Jour et Patchs** : Maintenez le SGBDR et les systèmes d'exploitation à jour avec les derniers patchs de sécurité et mises à jour de performance.

En adhérant à ces recommandations, les systèmes de base de données peuvent offrir des performances optimales et une sécurité robuste, même face à des charges de travail importantes et des volumes de données croissants en production.## Official References


## Official References

[1]: https://modern-sql.com/blog/2026-05/order-by-history "SQL's ORDER BY Has Come a Long Way - Modern SQL"
[2]: https://www.reddit.com/r/SQL/comments/pt359p/is_limit_offset_standardized/ "Is LIMIT OFFSET standardized? : r/SQL"
[3]: https://stackoverflow.com/questions/2135418/equivalent-of-limit-and-offset-for-sql-server "Equivalent of LIMIT and OFFSET for SQL Server? - Stack Overflow"
[4]: https://www.secoda.co/learn/understanding-limit-and-offset-in-sql "Understanding LIMIT and OFFSET in SQL - Secoda"
[5]: https://www.dbvis.com/thetable/sql-offset-skipping-rows-in-a-query/ "SQL OFFSET: Skipping Rows in a Query - DbVisualizer"
[6]: https://builtin.com/data-science/sql-order-of-execution "SQL Order of Execution: Understanding How Queries Run - BuiltIn"
[7]: https://medium.com/@bragadeeshs/decoding-the-sql-query-lifecycle-the-order-of-execution-revealed-b6c01d5be5eb "Decoding the SQL Query Lifecycle: The Order of Execution Revealed - Medium"
[8]: https://www.datacamp.com/tutorial/sql-order-of-execution "SQL Order of Execution: Understanding How Queries Run - DataCamp"
[9]: https://www.facebook.com/20playtesters/posts/how-does-sql-execution-order-work-and-why-is-it-so-importanta-sql-query-executes/122129571782372708/ "How does SQL execution order work, and why is it so important? - Facebook"
[10]: https://www.geeksforgeeks.org/dbms/introduction-of-relational-algebra-in-dbms/ "Introduction to Relational Algebra in DBMS - GeeksforGeeks"
[11]: https://en.wikipedia.org/wiki/Relational_algebra "Relational algebra - Wikipedia"
[12]: https://runestone.academy/ns/books/published/practical_db/PART3_RELATIONAL_DATABASE_THEORY/02-relational-algebra/relational-algebra.html "3.2. Relational algebra — A Practical Introduction to Databases"
[13]: https://cs186berkeley.net/notes/note6/ "Relational Algebra - Database Systems (UC Berkeley)"
[14]: https://stackoverflow.com/questions/12362422/do-the-columns-in-a-table-in-a-rmdb-have-order "Do the "columns" in a table in a RMDB have order? - Stack Overflow"
[15]: https://www.secoda.co/learn/best-practices-of-data-filtering-using-the-where-clause-in-sql "Best Practices of Data Filtering using the WHERE clause in SQL - Secoda"
[16]: https://www.bennadel.com/blog/3197-always-use-a-deterministic-order-by-when-using-limit-and-offset-in-mysql.htm "Always Use A Deterministic ORDER BY When Using LIMIT And OFFSET In MySQL - Ben Nadel"
[17]: https://medium.com/swlh/sql-pagination-you-are-probably-doing-it-wrong-d0f2719cc166 "SQL — Pagination, You Are Probably Doing It Wrong - Medium"
[18]: https://stackoverflow.com/questions/5432962/where-to-do-pagination-filtering-in-the-database-or-in-the-code "Where to do pagination/filtering? In the database or in the code? - Stack Overflow"
[19]: https://datamethods.substack.com/p/sql-anti-patterns-you-should-avoid "SQL Anti-Patterns You Should Avoid - Data Methods"
[20]: https://www.datacamp.com/blog/sql-query-optimization "SQL Query Optimization: 15 Techniques for Better Performance - DataCamp"
[21]: https://www.pingcap.com/article/mastering-sql-order-by-for-beginners/ "Mastering SQL ORDER BY for Beginners - TiDB"
[22]: https://www.red-gate.com/simple-talk/databases/sql-server/t-sql-programming-sql-server/pagination-and-ordering-by-large-values/ "SQL Server Pagination Performance: Sorting by Large Text Columns - Redgate"
[23]: https://cedardb.com/blog/pagination/ "Offset Considered Harmful or: The Surprising Complexity of Pagination in SQL - CedarDB"
[24]: https://www.reddit.com/r/programming/comments/1gv1mqy/offset_considered_harmful_or_the_surprising/ "Offset Considered Harmful or: The Surprising Complexity of Pagination in SQL : r/programming"
[25]: https://oneuptime.com/blog/post/2026-02-02-keyset-pagination/view "How to Implement Keyset Pagination for Large Datasets - OneUptime"
[26]: https://dev.to/edriso/build-a-real-pagination-system-step-by-step-learn-the-math-the-tradeoffs-and-how-sharding-fits-50eg "Offset Pagination Step by Step (with Sharding) - DEV Community"
[27]: https://learn.microsoft.com/en-us/sql/relational-databases/security/sql-server-security-best-practices?view=azuresql "SQL Server Security Best Practices - Microsoft Learn"
[28]: https://www.computer.org/publications/tech-news/trends/everything-you-need-to-know-about-sql-server-security "Everything You Need to Know about SQL Server Security - Computer.org"
[29]: https://www.sqlshack.com/security-considerations-for-your-azure-sql-databases/ "Security considerations for your Azure SQL Databases - SQLShack"
