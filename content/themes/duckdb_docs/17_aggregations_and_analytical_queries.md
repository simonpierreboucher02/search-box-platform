# DuckDB
## Aggregations and Analytical Queries

### Overview
DuckDB est un système de gestion de base de données analytique embarqué, conçu pour des charges de travail OLAP (Online Analytical Processing). Sa capacité à exécuter des requêtes complexes, y compris des agrégations et des fonctions analytiques, avec une grande efficacité, en fait un outil de choix pour l'analyse de données locales. Les agrégations et les requêtes analytiques sont fondamentales pour transformer des données brutes en informations exploitables, permettant des analyses statistiques, des calculs de tendances et des comparaisons au sein de sous-ensembles de données [1].

### Core Concepts
Les **agrégations** (ou fonctions d'agrégation) sont des opérations qui transforment un ensemble de valeurs (généralement une colonne) en une seule valeur récapitulative. Elles sont souvent utilisées avec la clause `GROUP BY` pour regrouper les lignes ayant des caractéristiques communes et appliquer l'agrégation à chaque groupe. Les fonctions d'agrégation courantes incluent `SUM`, `AVG`, `COUNT`, `MIN`, `MAX`, etc.

Les **fonctions analytiques** (ou fonctions de fenêtre) sont une extension puissante des fonctions d'agrégation. Contrairement aux agrégations traditionnelles qui réduisent le nombre de lignes, les fonctions analytiques calculent une valeur pour chaque ligne en se basant sur un ensemble de lignes
 connexe, appelé « fenêtre ». Ces fonctions sont essentielles pour des calculs tels que les moyennes mobiles, les classements ou les cumuls, sans réduire le nombre de lignes du jeu de résultats [2].

### Terminology

| Terme | Définition |
|---|---|
| **Fonction d'agrégation** | Opération qui calcule une valeur unique à partir d'un ensemble de valeurs. |
| **Fonction de fenêtre** | Fonction qui effectue un calcul sur un ensemble de lignes liées à la ligne actuelle, sans regrouper les lignes. |
| **Partition** | Sous-ensemble de lignes sur lequel une fonction de fenêtre opère, défini par la clause `PARTITION BY`. |
| **Cadre de fenêtre (Window Frame)** | L'ensemble des lignes au sein d'une partition sur lesquelles la fonction de fenêtre est appliquée, défini par `ROWS` ou `RANGE`. |
| **OLAP (Online Analytical Processing)** | Catégorie de systèmes logiciels qui permettent aux utilisateurs d'analyser des données de base de données sous plusieurs dimensions. |
| **Moteur vectorisé** | Architecture de moteur de base de données qui traite les données par blocs de colonnes (vecteurs) plutôt que ligne par ligne, optimisant ainsi les performances pour les charges de travail analytiques. |

### Internal Architecture
DuckDB est conçu comme une base de données colonne-orientée, ce qui est intrinsèquement avantageux pour les charges de travail analytiques impliquant des agrégations. Son **moteur vectorisé** traite les données en blocs (vecteurs) de colonnes, ce qui permet une utilisation efficace du cache CPU et des instructions SIMD (Single Instruction, Multiple Data). Pour les agrégations, DuckDB utilise des **tables de hachage agrégées** entièrement parallélisées qui peuvent gérer efficacement des millions de groupes [3].

Les fonctions de fenêtre sont des opérateurs bloquants, ce qui signifie qu'elles nécessitent de mettre en mémoire tampon l'intégralité de leur entrée avant de pouvoir commencer le calcul. DuckDB optimise cela en utilisant un schéma de partitionnement qui divise les partitions en plus petits morceaux (chunks), ce qui réduit la taille des tris nécessaires et permet un traitement parallèle. Le tri, une opération coûteuse, est également optimisé pour gérer des partitions plus grandes que la mémoire disponible en utilisant le débordement sur disque (spilling to disk) [4].

### Query Execution Behavior
Lors de l'exécution de requêtes impliquant des agrégations et des fonctions analytiques, DuckDB suit un processus optimisé :

1.  **Analyse et Optimisation** : La requête SQL est d'abord analysée et transformée en un plan de requête logique, puis optimisée en un plan physique. L'optimiseur de DuckDB est conscient des spécificités des agrégations et des fonctions de fenêtre, cherchant à réutiliser les calculs et à minimiser les opérations coûteuses comme les tris.
2.  **Exécution Vectorisée** : Le moteur exécute le plan de requête en traitant les données par vecteurs. Pour les agrégations, cela signifie que les fonctions sont appliquées à des blocs entiers de données, réduisant la surcharge par ligne.
3.  **Gestion des Fonctions de Fenêtre** : Les fonctions de fenêtre sont exécutées après les clauses `FROM`, `WHERE`, `GROUP BY` et `HAVING`. Elles opèrent sur le jeu de résultats intermédiaire. DuckDB identifie les fonctions de fenêtre qui partagent la même clause `PARTITION BY` et `ORDER BY` pour optimiser le partage de la disposition des données et éviter les calculs redondants [4].
4.  **Débordement sur Disque (Spilling to Disk)** : Si les données nécessaires pour une agrégation ou une fonction de fenêtre dépassent la mémoire disponible, DuckDB utilise intelligemment le disque pour stocker temporairement les données, évitant ainsi les erreurs de mémoire insuffisante et permettant le traitement de grands ensembles de données [5].

### Storage Behavior
DuckDB est une base de données colonne-orientée, ce qui signifie que les données sont stockées par colonnes plutôt que par lignes. Cette approche est particulièrement efficace pour les requêtes analytiques car elle permet de lire uniquement les colonnes nécessaires pour une agrégation ou une fonction de fenêtre, minimisant ainsi les E/S disque. Les données sont organisées en **groupes de lignes (row groups)**, et au sein de chaque groupe, les colonnes sont stockées de manière contiguë. Cela améliore la compression des données et l'efficacité du traitement vectorisé.

### Performance Model
La performance de DuckDB pour les agrégations et les requêtes analytiques repose sur plusieurs piliers :

*   **Traitement Vectorisé** : Le traitement des données par blocs réduit la surcharge d'exécution et maximise l'utilisation du cache CPU.
*   **Stockage en Colonnes** : Minimise les E/S disque en ne lisant que les colonnes pertinentes.
*   **Parallélisation** : Les agrégations et les fonctions de fenêtre sont conçues pour être exécutées en parallèle sur plusieurs cœurs CPU, exploitant pleinement les architectures matérielles modernes.
*   **Optimisation des Fonctions de Fenêtre** : Réutilisation des tris et des partitions, et gestion efficace de la mémoire pour les opérateurs bloquants.
*   **Intégration Zero-Copy** : Avec des formats comme Apache Arrow et Parquet, DuckDB peut lire les données directement sans copie coûteuse, ce qui est crucial pour les pipelines de données analytiques [6].

### Common Workflows

Voici des exemples de cas d'usage courants avec DuckDB pour les agrégations et les requêtes analytiques, illustrés avec du code SQL et Python.

#### Agrégations Simples

Calculer le total des ventes par région :

```sql
SELECT region, SUM(amount) AS total_sales
FROM sales
GROUP BY region;
```

En Python avec DuckDB :

```python
import duckdb
import pandas as pd

### Créer une connexion in-memory
con = duckdb.connect(database=":memory:", read_only=False)

### Charger des données d'exemple dans un DataFrame Pandas
sales_data = pd.DataFrame({
    'region': ['North', 'South', 'North', 'East', 'South', 'West'],
    'amount': [100, 150, 200, 50, 120, 300]
})

### Enregistrer le DataFrame comme une vue temporaire dans DuckDB
con.execute("CREATE OR REPLACE VIEW sales AS SELECT * FROM sales_data")

### Exécuter la requête d'agrégation
result = con.execute("SELECT region, SUM(amount) AS total_sales FROM sales GROUP BY region").fetchdf()
print(result)

con.close()
```

#### Fonctions de Fenêtre pour les Moyennes Mobiles

Calculer la moyenne mobile sur 7 jours des ventes pour chaque produit :

```sql
SELECT
    product_id,
    sale_date,
    amount,
    AVG(amount) OVER (
        PARTITION BY product_id
        ORDER BY sale_date
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS seven_day_moving_avg
FROM daily_sales;
```

En Python avec DuckDB :

```python
import duckdb
import pandas as pd

con = duckdb.connect(database=":memory:", read_only=False)

daily_sales_data = pd.DataFrame({
    'product_id': [1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2],
    'sale_date': pd.to_datetime([
        '2023-01-01', '2023-01-02', '2023-01-03', '2023-01-04', '2023-01-05', '2023-01-06', '2023-01-07',
        '2023-01-01', '2023-01-02', '2023-01-03', '2023-01-04', '2023-01-05', '2023-01-06', '2023-01-07'
    ]),
    'amount': [10, 12, 15, 11, 13, 16, 14, 20, 22, 25, 21, 23, 26, 24]
})

con.execute("CREATE OR REPLACE VIEW daily_sales AS SELECT * FROM daily_sales_data")

result = con.execute("""
SELECT
    product_id,
    sale_date,
    amount,
    AVG(amount) OVER (
        PARTITION BY product_id
        ORDER BY sale_date
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS seven_day_moving_avg
FROM daily_sales
""").fetchdf()
print(result)

con.close()
```

#### Classement (Ranking)

Classer les produits par ventes au sein de chaque catégorie :

```sql
SELECT
    category,
    product_name,
    sales,
    RANK() OVER (
        PARTITION BY category
        ORDER BY sales DESC
    ) as rank_in_category
FROM product_sales;
```

### Best Practices

*   **Utiliser `PARTITION BY` judicieusement** : Définir des partitions appropriées pour les fonctions de fenêtre est crucial pour la performance. Des partitions trop grandes peuvent entraîner des besoins en mémoire importants.
*   **Optimiser la clause `ORDER BY`** : Le tri est une opération coûteuse. Assurez-vous que la clause `ORDER BY` est aussi spécifique que possible et qu'elle correspond aux besoins de l'analyse.
*   **Éviter les fonctions de fenêtre coûteuses si une alternative existe** : Comme mentionné dans la section sur l'architecture interne, certaines tâches peuvent être accomplies plus efficacement avec des jointures ou des agrégations traditionnelles plutôt qu'avec des fonctions de fenêtre, surtout si elles nécessitent la matérialisation de l'intégralité de la table [4].
*   **Profiter du stockage en colonnes** : Concevez vos requêtes pour ne sélectionner que les colonnes nécessaires, minimisant ainsi les E/S.
*   **Utiliser `WINDOW` clause pour la réutilisation** : Si plusieurs fonctions de fenêtre utilisent la même spécification de fenêtre (`PARTITION BY`, `ORDER BY`, `FRAME`), définissez une clause `WINDOW` nommée pour améliorer la lisibilité et potentiellement l'optimisation [7].

### Common Mistakes

*   **Oublier la clause `ORDER BY` dans les fonctions de fenêtre** : Pour de nombreuses fonctions de fenêtre (comme `ROW_NUMBER`, `LAG`, `LEAD`), l'ordre des lignes est crucial. L'omission de `ORDER BY` peut entraîner des résultats non déterministes ou incorrects.
*   **Cadres de fenêtre incorrects** : Une mauvaise définition du cadre de fenêtre (`ROWS BETWEEN ... AND ...` ou `RANGE BETWEEN ... AND ...`) peut conduire à des calculs erronés, notamment pour les moyennes mobiles ou les cumuls.
*   **Ignorer l'impact mémoire des fonctions de fenêtre** : Les fonctions de fenêtre sont des opérateurs bloquants et peuvent consommer beaucoup de mémoire. Pour de très grands ensembles de données, cela peut entraîner des problèmes de performance ou des erreurs si DuckDB ne peut pas déborder sur disque efficacement.
*   **Utiliser des fonctions de fenêtre quand une agrégation simple suffit** : Si le but est de réduire le nombre de lignes (par exemple, obtenir la somme totale par groupe), une simple agrégation avec `GROUP BY` est plus efficace qu'une fonction de fenêtre.

### Advanced Techniques

*   **Agrégations de liste (List Aggregations)** : DuckDB prend en charge les agrégations de liste (`list` ou `array_agg`) qui peuvent collecter toutes les valeurs d'un groupe dans une liste, ce qui est utile pour des analyses plus complexes ou la préparation de données pour des modèles ML.
*   **Fonctions de fenêtre personnalisées** : Bien que DuckDB offre un riche ensemble de fonctions de fenêtre intégrées, il est possible d'étendre ses capacités avec des fonctions définies par l'utilisateur (UDFs) si des calculs très spécifiques sont nécessaires.
*   **Optimisation des requêtes complexes** : Pour les requêtes analytiques très complexes, l'utilisation de Common Table Expressions (CTEs) peut améliorer la lisibilité et permettre à l'optimiseur de DuckDB de mieux décomposer et optimiser les étapes intermédiaires.

### Real-world Examples

*   **Analyse de séries temporelles** : Calculer des indicateurs de performance clés (KPIs) tels que les ventes cumulées sur 30 jours, les variations d'une période à l'autre (`LAG`, `LEAD`), ou les valeurs maximales/minimales glissantes pour détecter des anomalies.
*   **Segmentation client** : Classer les clients en fonction de leur comportement d'achat (`RANK`, `NTILE`) ou identifier les clients les plus récents/fréquents.
*   **Détection de fraude** : Utiliser des fonctions de fenêtre pour identifier des schémas inhabituels dans les transactions, comme des montants anormalement élevés ou des fréquences d'achat suspectes dans un court laps de temps.

### Performance Considerations

*   **Taille des données** : Plus les données sont volumineuses, plus l'impact des tris et des opérations de fenêtre sur la mémoire et le CPU est important. DuckDB gère bien le débordement sur disque, mais cela reste plus lent que le traitement en mémoire.
*   **Cardinalité des partitions** : Un grand nombre de petites partitions est généralement plus efficace qu'un petit nombre de très grandes partitions, car cela permet une meilleure parallélisation.
*   **Complexité du cadre de fenêtre** : Les cadres de fenêtre complexes (par exemple, `RANGE BETWEEN INTERVAL ...`) peuvent être plus coûteux à évaluer que les cadres basés sur `ROWS`.

### Scalability Considerations

DuckDB est une base de données embarquée, ce qui signifie qu'elle est conçue pour s'exécuter localement. Sa scalabilité se manifeste par sa capacité à gérer des ensembles de données de plusieurs téraoctets sur une seule machine, en utilisant efficacement les ressources disponibles (CPU, RAM, SSD). Pour des besoins de scalabilité distribuée, DuckDB est souvent utilisé comme un composant dans une architecture plus large, où il traite des sous-ensembles de données localement, ou en conjonction avec des systèmes de stockage distribués comme S3 ou HDFS via ses capacités de lecture directe de Parquet/CSV [8].

### Reliability Considerations

DuckDB est conçu pour être robuste et fiable dans un environnement embarqué. Il utilise un modèle de transaction ACID (Atomicité, Cohérence, Isolation, Durabilité) pour garantir l'intégrité des données. Pour les charges de travail analytiques, cela signifie que même en cas de panne, les données agrégées ou les résultats des fonctions de fenêtre sont cohérents et corrects. La persistance des données est assurée par le stockage sur disque, et les mécanismes de récupération garantissent que la base de données peut être restaurée à un état cohérent après un arrêt inattendu.

### Production Recommendations

*   **Utiliser la version stable de DuckDB** : Toujours privilégier les versions stables pour les déploiements en production afin de bénéficier des dernières optimisations et corrections de bugs.
*   **Surveiller l'utilisation des ressources** : Garder un œil sur l'utilisation de la mémoire et du CPU, surtout pour les requêtes analytiques intensives, afin d'ajuster les ressources si nécessaire.
*   **Pré-calculer les agrégations complexes** : Pour les rapports ou tableaux de bord fréquemment consultés, il peut être judicieux de pré-calculer certaines agrégations ou résultats de fonctions de fenêtre et de les stocker dans des tables matérialisées pour des performances optimales.
*   **Intégration avec des outils d'orchestration** : Dans un environnement de production, DuckDB peut être intégré dans des pipelines de données orchestrés par des outils comme Apache Airflow ou Prefect, où il exécute des tâches analytiques spécifiques.

### Official References

[1] DuckDB. (n.d.). *Why DuckDB*. Consulté sur [https://duckdb.org/why_duckdb.html](https://duckdb.org/why_duckdb.html)
[2] DuckDB. (n.d.). *Window Functions*. Consulté sur [https://duckdb.org/docs/current/sql/functions/window_functions.html](https://duckdb.org/docs/current/sql/functions/window_functions.html)
[3] DuckDB. (2022, March 7). *Parallel Grouped Aggregation in DuckDB*. Consulté sur [https://duckdb.org/2022/03/07/aggregate-hashtable.html](https://duckdb.org/2022/03/07/aggregate-hashtable.html)
[4] DuckDB. (2021, October 13). *Windowing in DuckDB*. Consulté sur [https://duckdb.org/2021/10/13/windowing.html](https://duckdb.org/2021/10/13/windowing.html)
[5] Next Decision. (n.d.). *DuckDB*. Consulté sur [https://www.next-decision.fr/solutions/data-ai/bases-de-donnees/duckdb](https://www.next-decision.fr/solutions/data-ai/bases-de-donnees/duckdb)
[6] DataCamp. (n.d.). *Introduction à DuckDB : Un guide pour l'analyse des données*. Consulté sur [https://www.datacamp.com/fr/blog/an-introduction-to-duckdb-what-is-it-and-why-should-you-use-it](https://www.datacamp.com/fr/blog/an-introduction-to-duckdb-what-is-it-and-why-should-you-use-it)
[7] DuckDB. (n.d.). *WINDOW Clause*. Consulté sur [https://duckdb.org/docs/lts/sql/query_syntax/window.html](https://duckdb.org/docs/lts/sql/query_syntax/window.html)
[8] Pracdata.io. (2024, September 14). *DuckDB Beyond the Hype*. Consulté sur [https://www.pracdata.io/p/duckdb-beyond-the-hype](https://www.pracdata.io/p/duckdb-beyond-the-hype)