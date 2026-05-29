# DuckDB
## SQL Support and Language Features

### Overview

DuckDB est un système de gestion de base de données relationnelle (SGBDR) conçu spécifiquement pour les charges de travail analytiques (OLAP). Au cœur de son architecture réside un moteur d'exécution vectorisé qui traite les données par blocs (chunks) plutôt que ligne par ligne, offrant ainsi des performances exceptionnelles. Pour interagir avec ce moteur puissant, DuckDB propose un support SQL extrêmement riche et complet, qui va bien au-delà des fonctionnalités de base. Le dialecte SQL de DuckDB s'inspire fortement de PostgreSQL, garantissant ainsi une courbe d'apprentissage minimale pour les utilisateurs familiers avec ce standard de l'industrie [1].

Cependant, DuckDB ne se contente pas de reproduire le standard SQL. Il introduit un ensemble de fonctionnalités avancées et de "sucre syntaxique" (syntactic sugar) affectueusement appelé **Friendly SQL**. Ces ajouts visent à rendre l'écriture de requêtes analytiques complexes plus concise, plus lisible et moins sujette aux erreurs, répondant ainsi aux besoins spécifiques des ingénieurs de données et des data scientists [2].

### Core concepts

Le support SQL de DuckDB repose sur plusieurs concepts fondamentaux qui définissent son approche de l'interrogation et de la manipulation des données :

**Compatibilité PostgreSQL** : DuckDB a fait le choix stratégique d'adopter un dialecte SQL très proche de celui de PostgreSQL. Cela inclut la syntaxe des requêtes, les types de données standard, et une grande partie des fonctions intégrées. Cette compatibilité facilite la migration des requêtes existantes et l'utilisation d'outils compatibles avec PostgreSQL [1].

**Friendly SQL** : Il s'agit d'un ensemble d'extensions syntaxiques propres à DuckDB, conçues pour simplifier les opérations courantes. Par exemple, la possibilité d'omettre la clause `SELECT` avec la syntaxe `FROM-first`, ou l'utilisation de `GROUP BY ALL` pour éviter de répéter les colonnes de regroupement [2].

**Intégration transparente des formats de données** : Le SQL de DuckDB permet d'interroger directement des fichiers externes (CSV, Parquet, JSON) comme s'il s'agissait de tables internes, sans nécessiter d'étape d'ingestion préalable. Cette capacité est fondamentale pour les flux de travail modernes basés sur les data lakes [1].

**Types de données complexes** : Au-delà des types scalaires classiques (entiers, chaînes de caractères, dates), DuckDB supporte nativement des types de données complexes tels que les listes (`LIST`), les structures (`STRUCT`) et les dictionnaires (`MAP`), essentiels pour traiter des données semi-structurées comme le JSON [1].

### Terminology

Pour bien comprendre les fonctionnalités linguistiques de DuckDB, il est important de définir certains termes clés :

> **Dialecte SQL** : Variante spécifique du langage SQL implémentée par un système de base de données particulier. Le dialecte de DuckDB est fortement inspiré de celui de PostgreSQL.

> **Friendly SQL** : Terme générique désignant les extensions syntaxiques de DuckDB visant à rendre le code SQL plus concis et plus facile à écrire (ex: `SELECT * EXCLUDE`).

> **Fonctions d'agrégation** : Fonctions qui calculent une valeur unique à partir d'un ensemble de valeurs (ex: `SUM`, `AVG`, `COUNT`). DuckDB propose des fonctions d'agrégation avancées, notamment pour les statistiques et les types complexes.

> **Fonctions de fenêtrage (Window Functions)** : Fonctions qui effectuent un calcul sur un ensemble de lignes liées à la ligne courante. DuckDB offre un support complet et optimisé pour ces fonctions, cruciales en analyse de données.

> **Common Table Expressions (CTE)** : Requêtes nommées temporaires définies à l'aide de la clause `WITH`, permettant de structurer et de simplifier les requêtes complexes.

### Internal architecture

L'architecture interne de DuckDB joue un rôle crucial dans la manière dont les requêtes SQL sont traitées et exécutées. Le processus de traitement d'une requête SQL dans DuckDB comprend plusieurs étapes clés :

1.  **Analyseur (Parser)** : DuckDB utilise un analyseur syntaxique basé sur le parseur de PostgreSQL, ce qui garantit une excellente compatibilité. L'analyseur transforme la chaîne de caractères SQL en un arbre syntaxique abstrait (Abstract Syntax Tree - AST).
2.  **Planificateur (Planner) et Lieur (Binder)** : L'AST est ensuite converti en un plan logique. Le lieur résout les noms de tables et de colonnes, vérifie les types de données et s'assure de la validité sémantique de la requête.
3.  **Optimiseur (Optimizer)** : C'est une étape critique. L'optimiseur de DuckDB applique de nombreuses règles heuristiques et basées sur les coûts pour transformer le plan logique en un plan d'exécution physique optimal. Cela inclut la réorganisation des jointures, la poussée des filtres (filter pushdown) et l'élimination des sous-requêtes inutiles.
4.  **Moteur d'exécution (Execution Engine)** : Le plan physique est exécuté par le moteur vectorisé de DuckDB. Contrairement aux moteurs traditionnels (Volcano model) qui traitent une ligne à la fois, DuckDB traite des vecteurs de données (généralement 2048 valeurs par vecteur). Cette approche maximise l'utilisation du cache du processeur et permet l'utilisation d'instructions SIMD (Single Instruction, Multiple Data), ce qui accélère considérablement l'exécution des requêtes analytiques.

### Query execution behavior

Le comportement de DuckDB lors de l'exécution des requêtes est fortement influencé par son moteur vectorisé. Lorsqu'une requête SQL est soumise, DuckDB ne génère pas de code machine à la volée (JIT compilation), mais utilise plutôt un ensemble d'opérateurs pré-compilés hautement optimisés qui traitent les données par lots (chunks).

Cette approche vectorisée est particulièrement efficace pour les requêtes analytiques qui impliquent des balayages complets de tables (full table scans), des agrégations complexes et des jointures sur de grands volumes de données. Le moteur est conçu pour minimiser les branchements conditionnels dans les boucles internes, ce qui permet aux processeurs modernes d'exécuter les instructions de manière très efficace.

De plus, DuckDB intègre des mécanismes d'exécution parallèle sophistiqués. Les requêtes sont automatiquement divisées en tâches plus petites qui sont réparties sur les différents cœurs du processeur, permettant une utilisation optimale des ressources matérielles disponibles.

### Storage behavior

Bien que ce document se concentre sur le SQL, il est important de noter que les fonctionnalités linguistiques de DuckDB sont étroitement liées à son modèle de stockage. DuckDB utilise un format de stockage en colonnes (columnar storage). Cela signifie que les valeurs d'une même colonne sont stockées de manière contiguë sur le disque et en mémoire.

Ce modèle de stockage a un impact direct sur les performances des requêtes SQL :
-   **Projection efficace** : Les requêtes qui ne sélectionnent qu'un sous-ensemble de colonnes (ex: `SELECT col1, col2 FROM table`) ne lisent que les données nécessaires depuis le disque, réduisant considérablement les entrées/sorties (I/O).
-   **Compression optimale** : Les données d'une même colonne ayant souvent des types et des valeurs similaires, elles peuvent être compressées très efficacement (ex: Run-Length Encoding, Dictionary encoding).
-   **Évaluation rapide des filtres** : Les clauses `WHERE` peuvent être évaluées directement sur les données compressées ou en utilisant des index légers (Zone Maps), permettant d'ignorer rapidement de grands blocs de données non pertinents.

### Performance model

Le modèle de performance du support SQL de DuckDB repose sur la synergie entre son dialecte expressif et son moteur d'exécution vectorisé. Les fonctionnalités du **Friendly SQL** ne sont pas seulement des raccourcis syntaxiques ; elles permettent souvent à l'optimiseur de mieux comprendre l'intention de l'utilisateur et de générer des plans d'exécution plus efficaces.

Par exemple, l'utilisation de `SELECT * EXCLUDE (col_inutile)` est non seulement plus rapide à écrire que d'énumérer toutes les autres colonnes, mais elle garantit également que l'optimiseur sait exactement quelles colonnes doivent être lues depuis le stockage en colonnes, optimisant ainsi les I/O.

De même, le support natif de l'interrogation de fichiers Parquet (`SELECT * FROM 'data.parquet'`) tire parti des métadonnées du format Parquet pour effectuer un "filter pushdown" et un "projection pushdown" très agressifs, minimisant la quantité de données transférées en mémoire.

### Common workflows

Voici quelques exemples de flux de travail courants illustrant la puissance et la concision du SQL de DuckDB.

**1. Interrogation directe de fichiers externes (CSV/Parquet)**

DuckDB permet d'analyser des données sans les charger préalablement dans une table interne.

```sql
-- Interrogation directe d'un fichier Parquet avec agrégation
SELECT 
    category, 
    SUM(sales) AS total_sales
FROM 'sales_data.parquet'
WHERE year = 2023
GROUP BY category
ORDER BY total_sales DESC;
```

**2. Utilisation du Friendly SQL pour simplifier les requêtes**

Le Friendly SQL réduit considérablement la verbosité des requêtes analytiques.

```sql
-- Utilisation de FROM-first, GROUP BY ALL et SELECT * EXCLUDE
FROM 'employee_data.csv'
SELECT 
    * EXCLUDE (social_security_number, home_address),
    salary * 1.10 AS projected_salary
WHERE department = 'Engineering'
GROUP BY ALL;
```

**3. Manipulation de données semi-structurées (JSON)**

DuckDB excelle dans l'extraction et la transformation de données JSON complexes.

```sql
-- Extraction de champs spécifiques d'une colonne JSON
SELECT 
    user_id,
    json_extract_string(event_data, '$.event_type') AS event_type,
    CAST(json_extract_string(event_data, '$.timestamp') AS TIMESTAMP) AS event_time
FROM user_events
WHERE json_extract_string(event_data, '$.status') = 'success';
```

### Best practices

Pour tirer le meilleur parti du support SQL de DuckDB, il est recommandé de suivre certaines bonnes pratiques :

| Pratique | Description | Avantage |
| :--- | :--- | :--- |
| **Utiliser le Friendly SQL** | Adopter `GROUP BY ALL`, `ORDER BY ALL`, `SELECT * EXCLUDE/REPLACE`. | Rend le code plus lisible, plus facile à maintenir et moins sujet aux erreurs lors des modifications de schéma. |
| **Privilégier les CTE (`WITH`)** | Décomposer les requêtes complexes en étapes logiques nommées. | Améliore considérablement la lisibilité et permet à l'optimiseur de mieux structurer le plan d'exécution. |
| **Exploiter les fonctions de fenêtrage** | Utiliser `OVER (PARTITION BY ... ORDER BY ...)` pour les calculs analytiques (moyennes mobiles, classements). | Plus performant et plus expressif que les auto-jointures complexes. |
| **Filtrer tôt (Predicate Pushdown)** | Placer les clauses `WHERE` le plus près possible de la source de données, en particulier lors de la lecture de fichiers Parquet. | Réduit drastiquement la quantité de données lues et traitées par le moteur. |

### Common mistakes

Certaines erreurs courantes peuvent dégrader les performances ou produire des résultats inattendus :

-   **Ignorer les types de données stricts** : Bien que DuckDB soit flexible, s'appuyer sur des conversions de types implicites (implicit casts) dans les clauses de jointure ou de filtrage peut empêcher l'utilisation d'index ou ralentir l'exécution. Il est préférable d'utiliser des types explicites.
-   **Utiliser `SELECT *` en production** : Dans un système orienté colonnes, sélectionner toutes les colonnes alors que seules quelques-unes sont nécessaires force le moteur à lire des données inutiles depuis le disque, ce qui dégrade les performances I/O.
-   **Négliger l'ordre des jointures** : Bien que l'optimiseur de DuckDB soit performant, des requêtes impliquant de très nombreuses jointures complexes peuvent parfois le mettre en difficulté. Structurer la requête logiquement à l'aide de CTE peut aider l'optimiseur.

### Advanced techniques

DuckDB propose des fonctionnalités SQL avancées pour les utilisateurs expérimentés :

**Macros SQL** : DuckDB permet de définir des macros (fonctions paramétrées) en SQL pur, ce qui est très utile pour encapsuler une logique métier complexe et la réutiliser dans plusieurs requêtes.

```sql
CREATE MACRO calculate_discount(price, rate) AS price * (1 - rate);
SELECT calculate_discount(100, 0.20);
```

**Fonctions Lambda (Fonctions d'ordre supérieur)** : Pour la manipulation de listes, DuckDB supporte les fonctions lambda, permettant d'appliquer des transformations complexes sur les éléments d'une liste directement en SQL.

```sql
-- Filtrer une liste pour ne garder que les valeurs supérieures à 10
SELECT list_filter([5, 12, 8, 15], x -> x > 10);
```

**ASOF Joins** : DuckDB supporte les jointures "As Of", particulièrement utiles pour l'analyse de séries temporelles, permettant de joindre des enregistrements en fonction de la proximité temporelle la plus proche, plutôt que d'une correspondance exacte.

### Real-world examples

Dans le contexte de l'ingénierie des données moderne, DuckDB est souvent utilisé comme moteur de transformation au sein de pipelines de données (par exemple, avec dbt). Son support SQL avancé permet de nettoyer, d'agréger et de modéliser des données brutes provenant de data lakes (S3, GCS) avec une grande efficacité.

Un autre cas d'usage fréquent est l'analyse exploratoire de données (EDA) par les data scientists. Grâce à son intégration étroite avec Python (via l'API DB-API ou l'intégration avec Pandas/Polars), les utilisateurs peuvent exécuter des requêtes SQL complexes sur des DataFrames en mémoire, combinant ainsi la puissance expressive du SQL avec l'écosystème analytique de Python.

### Performance considerations

Les performances du SQL dans DuckDB sont intrinsèquement liées à la nature vectorisée du moteur. Pour maximiser ces performances, il est crucial de formuler les requêtes de manière à ce que le moteur puisse traiter de grands lots de données sans interruption. L'utilisation de fonctions intégrées vectorisées est toujours préférable à l'écriture de boucles complexes ou de fonctions définies par l'utilisateur (UDF) scalaires non optimisées.

### Scalability considerations

DuckDB est conçu comme une base de données "in-process" (embarquée), ce qui signifie qu'il s'exécute dans le même processus que l'application hôte (ex: un script Python). Sa scalabilité est donc principalement verticale (scale-up) : il tire parti de l'ajout de cœurs de processeur et de mémoire vive sur une seule machine. Il n'est pas conçu pour une scalabilité horizontale (scale-out) sur un cluster de machines comme le feraient des systèmes distribués (ex: Snowflake, BigQuery). Cependant, sur une machine moderne puissante, DuckDB peut traiter des téraoctets de données avec une efficacité redoutable.

### Reliability considerations

DuckDB offre des garanties ACID (Atomicité, Cohérence, Isolation, Durabilité) complètes pour les transactions. Son implémentation du contrôle de concurrence multiversion (MVCC) est spécifiquement optimisée pour les charges de travail analytiques, permettant des lectures concurrentes sans blocage tout en gérant les insertions en masse (bulk inserts) de manière fiable.

### Production recommendations

Pour une utilisation en production du SQL de DuckDB :
1.  **Versionnage du code SQL** : Traitez vos requêtes SQL et vos macros comme du code source, en les versionnant dans un système comme Git.
2.  **Tests automatisés** : Mettez en place des tests pour valider la logique de vos requêtes SQL complexes, en utilisant des jeux de données de test restreints.
3.  **Surveillance des performances** : Utilisez la commande `EXPLAIN ANALYZE` pour profiler les requêtes lentes et comprendre les goulots d'étranglement dans le plan d'exécution.
4.  **Gestion de la mémoire** : Configurez correctement les limites de mémoire de DuckDB (`PRAGMA memory_limit`) pour éviter que le processus ne consomme toute la mémoire disponible du système hôte.

### Official references

*   [1] DuckDB SQL Introduction: https://duckdb.org/docs/current/sql/introduction.html
*   [2] DuckDB Friendly SQL: https://duckdb.org/docs/lts/sql/dialect/friendly_sql.html
*   [3] DuckDB Documentation Overview: https://duckdb.org/docs/current/