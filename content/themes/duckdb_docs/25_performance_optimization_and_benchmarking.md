# DuckDB
## Performance Optimization and Benchmarking

DuckDB est un système de gestion de base de données analytique (OLAP) embarqué, conçu pour l'analyse de données en temps réel directement au sein de l'application hôte. Sa philosophie de conception met l'accent sur la performance et l'efficacité pour les charges de travail analytiques, en tirant parti des architectures matérielles modernes. L'optimisation des performances et le benchmarking sont des aspects cruciaux pour comprendre comment DuckDB atteint sa rapidité remarquable et comment maximiser son potentiel dans divers scénarios d'utilisation.

DuckDB se distingue par son exécution de requêtes vectorisée et son stockage en colonnes, qui sont des piliers fondamentaux de ses capacités de performance. Il est optimisé pour les requêtes analytiques qui impliquent souvent la lecture de grandes quantités de données et l'exécution d'opérations complexes comme les agrégations et les jointures. Le benchmarking régulier par l'équipe de développement de DuckDB, ainsi que par la communauté, démontre une amélioration continue de ses performances au fil du temps, le rendant compétitif, voire supérieur, à des systèmes distribués pour des jeux de données de taille moyenne à grande sur une seule machine [1].

## 2. Concepts fondamentaux

Les performances de DuckDB reposent sur plusieurs concepts fondamentaux qui exploitent les caractéristiques des architectures matérielles contemporaines :

*   **Stockage en colonnes (Columnar Storage)** : Contrairement aux bases de données orientées lignes (OLTP) qui stockent les données ligne par ligne, DuckDB organise les données colonne par colonne. Cette approche est idéale pour les charges de travail analytiques car les requêtes OLAP accèdent généralement à un sous-ensemble de colonnes sur de nombreuses lignes. Le stockage en colonnes permet une meilleure compression des données (les valeurs d'une même colonne sont souvent de même type et ont des motifs similaires) et une lecture sélective des colonnes (seules les colonnes nécessaires à la requête sont lues depuis le disque), réduisant ainsi les E/S [2].

*   **Exécution vectorisée (Vectorized Execution)** : DuckDB ne traite pas les données ligne par ligne, mais par lots (vecteurs) de plusieurs milliers de valeurs (typiquement 1024 ou 2048). Les opérations sont appliquées à ces vecteurs entiers, ce qui réduit la surcharge de l'interprétation du code par valeur et améliore l'efficacité du cache CPU. Cette approche maximise le débit d'instructions du CPU et permet aux compilateurs modernes d'utiliser des instructions SIMD (Single Instruction, Multiple Data) pour un traitement parallèle au niveau du CPU [3].

*   **Parallélisme piloté par les morsels (Morsel-Driven Parallelism)** : DuckDB est conçu pour exploiter automatiquement tous les cœurs CPU disponibles. Les requêtes sont décomposées en petites unités de travail appelées 
"morsels" (morceaux). Ces morsels sont distribués dynamiquement aux threads d'exécution, permettant un équilibrage de charge efficace et une utilisation optimale des ressources multicœurs [4].

*   **Intégration Zero-Copy** : DuckDB peut interagir avec des formats de données en mémoire comme Apache Arrow sans copier les données. Cela élimine les goulots d'étranglement liés à la sérialisation et à la désérialisation, accélérant considérablement les transferts de données entre DuckDB et d'autres outils de l'écosystème de la science des données (comme Pandas ou Polars) [5].

## 3. Terminologie

*   **OLAP (Online Analytical Processing)** : Catégorie de systèmes logiciels qui permet aux utilisateurs d'analyser rapidement des informations provenant de multiples systèmes de bases de données en même temps. DuckDB est un système OLAP.
*   **OLTP (Online Transaction Processing)** : Catégorie de systèmes logiciels qui gère les applications orientées transactions. Les bases de données OLTP sont optimisées pour les insertions, mises à jour et suppressions rapides de petites quantités de données.
*   **Vectorisation** : Technique d'exécution de requêtes où les opérations sont appliquées à des tableaux (vecteurs) de données plutôt qu'à des valeurs individuelles, améliorant l'efficacité du CPU.
*   **Morsel** : Petite unité de travail dans le modèle d'exécution parallèle de DuckDB, permettant une distribution dynamique des tâches entre les threads.
*   **Predicate Pushdown** : Optimisation où les filtres (prédicats) d'une requête sont appliqués le plus tôt possible dans le plan d'exécution, souvent au niveau du stockage, pour réduire la quantité de données lues et traitées.
*   **Zone Maps (Min-Max Indexes)** : Métadonnées stockées avec les blocs de données qui enregistrent les valeurs minimales et maximales pour chaque colonne. Elles permettent à DuckDB de sauter des blocs entiers de données si les valeurs recherchées ne se trouvent pas dans la plage min-max du bloc.
*   **Spilling** : Processus par lequel une base de données écrit temporairement des données sur le disque lorsque la mémoire vive (RAM) est insuffisante pour terminer une opération (comme un tri ou une jointure volumineuse).

## 4. Architecture interne

L'architecture interne de DuckDB est conçue pour minimiser les surcharges et maximiser le débit des données.

### 4.1. Moteur d'exécution

Le moteur d'exécution de DuckDB est écrit en C++11, sans dépendances externes, ce qui garantit un contrôle total sur les chemins de code critiques pour les performances. Il utilise un modèle d'exécution "push-based" (basé sur la poussée) depuis la version 0.3.1, où les données sont poussées à travers le plan d'exécution plutôt que tirées, ce qui améliore l'efficacité du pipeline et réduit les surcharges d'appels de fonctions [6].

### 4.2. Gestionnaire de mémoire (Buffer Manager)

Le Buffer Manager de DuckDB est un composant essentiel pour les performances, en particulier pour les jeux de données plus grands que la mémoire (out-of-core). Il gère intelligemment la mémoire vive en mettant en cache les blocs de données fréquemment utilisés et en utilisant une stratégie LRU (Least Recently Used) pour évincer les blocs moins utilisés. Cela permet à DuckDB de traiter des requêtes sur des jeux de données massifs en gérant efficacement les E/S disque et en minimisant les lectures redondantes [7].

### 4.3. Optimiseur de requêtes

L'optimiseur de requêtes de DuckDB applique de nombreuses transformations pour améliorer les performances. Il réorganise les jointures, applique le *predicate pushdown*, et utilise des statistiques sur les données pour choisir les algorithmes d'exécution les plus efficaces (par exemple, choisir entre un *hash join* et un *merge join*).

## 5. Comportement lors de l'exécution des requêtes

Lorsqu'une requête est soumise à DuckDB, elle passe par plusieurs phases :

1.  **Analyse (Parsing)** : La requête SQL est convertie en un arbre syntaxique abstrait (AST).
2.  **Planification logique** : L'AST est transformé en un plan logique, qui représente les opérations relationnelles à effectuer.
3.  **Optimisation** : L'optimiseur applique des règles heuristiques et basées sur les coûts pour améliorer le plan logique.
4.  **Planification physique** : Le plan logique optimisé est converti en un plan physique, qui spécifie les algorithmes exacts à utiliser (par exemple, quel type de jointure).
5.  **Exécution** : Le moteur d'exécution traite le plan physique en utilisant le parallélisme piloté par les morsels et l'exécution vectorisée.

DuckDB excelle dans l'exécution de requêtes complexes impliquant des agrégations (GROUP BY), des jointures (JOIN) et des fonctions de fenêtrage (Window Functions). Les optimisations récentes ont considérablement amélioré les performances de ces opérations, avec des gains de vitesse allant jusqu'à 25x pour les fonctions de fenêtrage au cours des dernières années [8].

## 6. Comportement au niveau du stockage

DuckDB utilise son propre format de stockage persistant, optimisé pour les lectures analytiques. Les données sont divisées en groupes de lignes (Row Groups), et à l'intérieur de chaque groupe, les données sont stockées en colonnes.

*   **Compression** : DuckDB applique automatiquement des algorithmes de compression légers (comme le dictionnaire, RLE, ou bit-packing) aux colonnes, réduisant l'empreinte de stockage et les E/S disque.
*   **Zone Maps** : Pour chaque colonne dans un groupe de lignes, DuckDB maintient des statistiques min-max. Lors de l'exécution d'une requête avec un filtre (WHERE), DuckDB vérifie ces Zone Maps. Si la condition du filtre se situe en dehors de la plage min-max d'un groupe de lignes, ce groupe entier est ignoré, ce qui accélère considérablement les requêtes sur des données triées ou semi-triées [9].
*   **MVCC (Multi-Version Concurrency Control)** : DuckDB utilise MVCC pour gérer la concurrence. Bien qu'il soit optimisé pour les lectures, il permet des insertions et des mises à jour en vrac (bulk) efficaces sans bloquer les requêtes de lecture en cours.

## 7. Modèle de performance

Le modèle de performance de DuckDB repose sur l'exploitation maximale de la bande passante mémoire et des capacités de calcul du CPU.

*   **Efficacité du cache L1/L2** : La taille des vecteurs (1024-2048 éléments) est choisie pour s'adapter aux caches L1/L2 des CPU modernes. Cela garantit que les données nécessaires aux opérations vectorisées sont rapidement accessibles au CPU, évitant les coûteux accès à la mémoire principale (RAM).
*   **Réduction des E/S** : Le stockage en colonnes, la compression et les Zone Maps travaillent de concert pour minimiser la quantité de données lues depuis le disque, qui est souvent le goulot d'étranglement dans les systèmes de bases de données.
*   **Scalabilité multicœur** : Le parallélisme piloté par les morsels permet à DuckDB de s'adapter presque linéairement au nombre de cœurs CPU disponibles, transformant la puissance de calcul brute en vitesse de requête.

## 8. Flux de travail classiques et exemples

### 8.1. Analyse de fichiers Parquet

DuckDB est exceptionnellement rapide pour interroger des fichiers Parquet directement, sans nécessiter d'importation préalable.

```sql
-- Requête directe sur un fichier Parquet avec filtrage et agrégation
SELECT 
    product_category, 
    SUM(sales_amount) AS total_sales
FROM read_parquet('sales_data.parquet')
WHERE order_date >= '2023-01-01'
GROUP BY product_category
ORDER BY total_sales DESC;
```

### 8.2. Intégration avec Python et Pandas

DuckDB peut interroger des DataFrames Pandas sans copier les données (Zero-Copy), offrant une alternative SQL rapide aux opérations Pandas complexes.

```python
import duckdb
import pandas as pd

### Création d'un DataFrame Pandas
df_sales = pd.DataFrame({
    'id': range(1000000),
    'category': ['A', 'B', 'C', 'D'] * 250000,
    'amount': [10.5, 20.0, 15.2, 8.9] * 250000
})

### Requête SQL directe sur le DataFrame via DuckDB
result = duckdb.sql("""
    SELECT category, SUM(amount) AS total
    FROM df_sales
    GROUP BY category
""").df() # Retourne un nouveau DataFrame Pandas

print(result)
```

## 9. Bonnes pratiques

Pour maximiser les performances de DuckDB, plusieurs bonnes pratiques doivent être suivies :

1.  **Utiliser des formats de données optimisés** : Privilégiez Parquet ou Apache Arrow pour le stockage et l'échange de données. Évitez les fichiers CSV pour les requêtes répétées sur de grands volumes de données, car leur analyse est coûteuse en CPU [10].
2.  **Pousser les filtres vers le bas (Predicate Pushdown)** : Appliquez les clauses `WHERE` le plus tôt possible dans vos requêtes pour réduire la quantité de données traitées par les opérations ultérieures (comme les jointures ou les agrégations).
3.  **Trier les données pour les jointures** : Si vous effectuez fréquemment des jointures sur des colonnes spécifiques, trier les données sur ces colonnes lors de la création des fichiers Parquet ou des tables DuckDB peut permettre à l'optimiseur d'utiliser des *merge joins* beaucoup plus rapides que les *hash joins*.
4.  **Limiter les résultats tôt** : Utilisez la clause `LIMIT` lors de l'exploration des données pour éviter de traiter des tables entières inutilement.
5.  **Utiliser le stockage persistant pour les données réutilisées** : Si vous interrogez les mêmes données plusieurs fois, chargez-les dans une table DuckDB persistante ou en mémoire plutôt que de lire les fichiers bruts à chaque fois.

## 10. Erreurs fréquentes

*   **Utiliser DuckDB pour des charges de travail OLTP** : DuckDB n'est pas conçu pour gérer des milliers de petites transactions (insertions/mises à jour/suppressions) par seconde. Son architecture en colonnes et son MVCC sont optimisés pour les lectures analytiques et les insertions en vrac.
*   **Ignorer les types de données** : L'utilisation de types de données inappropriés (par exemple, utiliser des chaînes de caractères pour des identifiants numériques) peut augmenter l'empreinte mémoire et ralentir les requêtes.
*   **Ne pas utiliser les threads** : Bien que DuckDB utilise automatiquement plusieurs threads, s'assurer que la configuration matérielle et l'environnement d'exécution permettent l'utilisation de tous les cœurs disponibles est crucial pour les performances.

## 11. Techniques avancées

*   **Réglage du nombre de threads** : Bien que DuckDB gère automatiquement le parallélisme, vous pouvez forcer le nombre de threads utilisés avec la commande `PRAGMA threads=N;`. Cela peut être utile dans des environnements partagés pour limiter l'utilisation des ressources de DuckDB.
*   **Analyse des plans d'exécution** : Utilisez la commande `EXPLAIN` ou `EXPLAIN ANALYZE` pour comprendre comment DuckDB exécute une requête. Cela permet d'identifier les goulots d'étranglement, comme des analyses complètes de tables (full table scans) inattendues ou des jointures coûteuses.

```sql
-- Analyser le plan d'exécution d'une requête
EXPLAIN ANALYZE 
SELECT category, COUNT(*) 
FROM 'large_dataset.parquet' 
GROUP BY category;
```

## 12. Exemples du monde réel

DuckDB est de plus en plus utilisé dans les architectures de données modernes :

*   **Gold Layer dans les Data Lakehouses** : DuckDB est utilisé pour interroger rapidement les données raffinées (Gold Layer) stockées au format Parquet sur des stockages objets (S3, GCS), offrant des performances interactives sans nécessiter de cluster de calcul coûteux.
*   **Analyse de données locale** : Les data scientists utilisent DuckDB dans des notebooks Jupyter pour analyser des jeux de données de plusieurs gigaoctets sur leurs ordinateurs portables, dépassant les limites de mémoire de Pandas.
*   **Agents IA locaux** : DuckDB sert de mémoire analytique rapide pour les agents IA locaux, leur permettant d'interroger et de synthétiser rapidement de grandes quantités de données structurées pour répondre aux requêtes des utilisateurs.

## 13. Considérations de performance

Les performances de DuckDB sont fortement influencées par le matériel sous-jacent :

*   **Stockage (SSD/NVMe)** : DuckDB est conçu pour tirer parti des disques SSD et NVMe rapides. L'utilisation de disques durs traditionnels (HDD) dégradera considérablement les performances, en particulier pour les requêtes qui nécessitent de lire de grandes quantités de données depuis le disque ou lors du *spilling* [11].
*   **Mémoire (RAM)** : Bien que DuckDB puisse traiter des jeux de données plus grands que la mémoire, disposer de suffisamment de RAM pour mettre en cache les données fréquemment consultées (via le Buffer Manager) améliorera considérablement les temps de réponse pour les requêtes répétées.

## 14. Considérations de scalabilité

DuckDB est conçu pour "scale up" (évoluer verticalement) plutôt que "scale out" (évoluer horizontalement). Il tire parti de l'augmentation du nombre de cœurs CPU et de la quantité de RAM sur une seule machine. Des benchmarks récents montrent que DuckDB peut gérer des jeux de données massifs (comme le benchmark TPC-H à l'échelle 100 000) sur des machines uniques puissantes, en utilisant efficacement le *spilling* sur disque lorsque la mémoire est épuisée [12]. Cependant, il n'est pas conçu pour être distribué sur un cluster de machines.

## 15. Considérations de fiabilité

DuckDB garantit les propriétés ACID (Atomicité, Cohérence, Isolation, Durabilité) pour les transactions. Il utilise un mécanisme de journalisation (Write-Ahead Log - WAL) pour assurer la durabilité des données en cas de panne du système. Cependant, étant une base de données embarquée, la fiabilité globale dépend également de la stabilité de l'application hôte dans laquelle DuckDB s'exécute.

## 16. Recommandations pour la mise en production

*   **Connexions persistantes** : DuckDB fonctionne mieux lorsque la même connexion à la base de données est réutilisée. Se déconnecter et se reconnecter à chaque requête entraîne une surcharge qui peut dégrader les performances [13].
*   **Insertions en vrac (Bulk Inserts)** : Pour charger des données, utilisez l'instruction `COPY` ou l'API d'insertion en vrac (Appender) plutôt que des instructions `INSERT` individuelles.
*   **Surveillance des ressources** : Dans les environnements de production, surveillez l'utilisation du CPU, de la mémoire et des E/S disque de l'application hôte pour vous assurer que DuckDB dispose des ressources nécessaires pour fonctionner de manière optimale.

## 17. Références officielles

[1] DuckDB Blog: Benchmarking Ourselves over Time at DuckDB. https://duckdb.org/2024/06/26/benchmarks-over-time.html
[2] DuckDB Documentation: Performance Guide - Overview. https://duckdb.org/docs/current/guides/performance/overview.html
[3] Endjin Blog: DuckDB in Depth: How It Works and What Makes It Fast. https://endjin.com/blog/duckdb-in-depth-how-it-works-what-makes-it-fast
[4] UPP Technology: DuckDB Under the Hood: A Deep Dive into its Performance Architecture. https://www.upp-technology.com/en/news/duckdb-under-the-hood-a-deep-dive-into-its-performance-architecture/
[5] DuckDB Documentation: Python API - Conversion between DuckDB and Python. https://duckdb.org/docs/current/clients/python/conversion
[6] DuckDB Blog: Benchmarks over Time. https://duckdb.org/2024/06/26/benchmarks-over-time.html
[7] UPP Technology: DuckDB Under the Hood. https://www.upp-technology.com/en/news/duckdb-under-the-hood-a-deep-dive-into-its-performance-architecture/
[8] DuckDB Blog: Benchmarks over Time. https://duckdb.org/2024/06/26/benchmarks-over-time.html
[9] Endjin Blog: DuckDB in Depth. https://endjin.com/blog/duckdb-in-depth-how-it-works-what-makes-it-fast
[10] Medium: Top 10 DuckDB Performance Tricks Every Data Engineer Should Know. https://medium.com/@connect.hashblock/top-10-duckdb-performance-tricks-every-data-engineer-should-know-91369c67bbe6
[11] DuckDB Documentation: Performance Guide - Environment. https://duckdb.org/docs/current/guides/performance/environment.html
[12] DuckDB Blog: Adoption Metrics and Benchmark Results for DuckDB v1.4 LTS. https://duckdb.org/2025/10/09/benchmark-results-14-lts.html
[13] DuckDB Documentation: Performance Guide - Tuning Workloads. https://duckdb.org/docs/current/guides/performance/how_to_tune_workloads.html