# DuckDB
## DuckDB Architecture and Design Philosophy

### Introduction

DuckDB est un système de gestion de base de données (SGBD) relationnel et analytique, conçu spécifiquement pour les charges de travail OLAP (Online Analytical Processing). Contrairement aux bases de données traditionnelles orientées serveur, DuckDB se distingue par son architecture embarquée et son exécution en processus, ce qui lui confère une simplicité d'utilisation et des performances exceptionnelles pour l'analyse de données locales [1]. Son développement a débuté en 2018 par Mark Raasveldt et Hannes Mühleisen au Centrum Wiskunde & Informatica (CWI) aux Pays-Bas, avec pour objectif de créer un "SQLite pour l'analyse" [1].

### Caractéristiques Clés et Philosophie de Conception

La philosophie de conception de DuckDB repose sur plusieurs piliers fondamentaux qui expliquent sa rapidité et son efficacité :

*   **Simplicité et Intégration Embarquée** : DuckDB est conçu pour être simple à installer et à utiliser. Il n'a aucune dépendance externe et s'exécute entièrement au sein du processus hôte (par exemple, une application Python ou R). Cette approche élimine la surcharge réseau et simplifie considérablement le déploiement et la maintenance [1].
*   **Portabilité** : Grâce à l'absence de dépendances, DuckDB est extrêmement portable. Il peut être compilé pour divers systèmes d'exploitation (Linux, macOS, Windows) et architectures CPU (x86, ARM), et même fonctionner dans les navigateurs web via DuckDB-Wasm [1].
*   **Richesse Fonctionnelle** : DuckDB offre un support étendu pour les requêtes SQL complexes, incluant une vaste bibliothèque de fonctions et des fonctions de fenêtre. Il garantit les propriétés ACID grâce à son contrôle de concurrence multi-version (MVCC) optimisé pour les opérations en vrac [1].
*   **Rapidité pour l'OLAP** : DuckDB est optimisé pour les charges de travail analytiques. Il utilise un moteur d'exécution de requêtes **colonnaire-vectorisé** qui traite les données par lots (vecteurs) plutôt que ligne par ligne, réduisant ainsi la surcharge CPU et améliorant l'efficacité du cache [1, 2].
*   **Extensibilité** : Un mécanisme d'extension flexible permet d'ajouter de nouveaux types de données, fonctions, formats de fichiers et syntaxes SQL. De nombreuses fonctionnalités clés, comme le support des formats Parquet et JSON, sont implémentées comme des extensions [1].
*   **Gratuité et Open Source** : Publié sous la licence MIT, DuckDB est un projet open source géré par la DuckDB Foundation, encourageant les contributions de la communauté [1].
*   **Testé Rigoureusement** : DuckDB est soumis à des tests intensifs via l'intégration continue, avec des millions de requêtes provenant de suites de tests de SQLite, PostgreSQL et MonetDB, assurant ainsi sa stabilité et sa maturité [1].

### Architecture Interne et Fonctionnement Sous le Capot

L'architecture de DuckDB est spécifiquement conçue pour maximiser les performances sur les charges de travail analytiques. Les trois piliers architecturaux principaux sont le **stockage colonnaire**, le **moteur d'exécution vectorisé** et le **parallélisme piloté par les "morsels"** [2].

#### Stockage Colonnaire

DuckDB utilise un modèle de stockage colonnaire, où les données sont organisées par colonnes plutôt que par lignes. Cette approche présente des avantages significatifs pour l'OLAP :

*   **Compression Améliorée** : Les données d'une même colonne sont souvent de type similaire et présentent une faible cardinalité, ce qui permet des taux de compression élevés [2].
*   **Élagage de Colonnes (Column Pruning)** : Seules les colonnes nécessaires à une requête sont lues depuis le disque, réduisant ainsi les E/S et la quantité de données à traiter [2].
*   **Optimisation du Cache CPU** : Le traitement des colonnes permet de charger des blocs de données contigus dans le cache CPU, améliorant l'efficacité des opérations [2].

> "Le stockage colonnaire est un choix de conception critique pour les charges de travail analytiques. Contrairement aux bases de données traditionnelles basées sur les lignes, DuckDB stocke chaque colonne séparément." [2]

#### Moteur d'Exécution Vectorisé

Le moteur d'exécution de DuckDB est vectorisé, ce qui signifie qu'il traite les données par lots (vecteurs) de 1024 ou 2048 valeurs à la fois, au lieu de traiter chaque ligne individuellement. Cette méthode réduit considérablement la surcharge des appels de fonction et exploite pleinement les capacités des CPU modernes, notamment les instructions SIMD (Single Instruction, Multiple Data) [2].

| Caractéristique             | Exécution Tuple-par-Tuple (traditionnel) | Exécution Vectorisée (DuckDB)             |
| :-------------------------- | :--------------------------------------- | :---------------------------------------- |
| **Unité de Traitement**     | Une ligne à la fois                      | Un lot (vecteur) de valeurs à la fois     |
| **Efficacité CPU**          | Faible (surcharge par ligne)             | Élevée (réduction de la surcharge)        |
| **Utilisation du Cache**    | Moins efficace                           | Très efficace (données contiguës)         |
| **Parallélisation**         | Moins intrinsèque                        | Facilite le parallélisme                  |

#### Parallélisme Piloté par les Morsels (Morsel-Driven Parallelism)

DuckDB exploite les architectures multi-cœurs des CPU grâce à un modèle de parallélisme unique : le parallélisme piloté par les "morsels". Les données des colonnes sont divisées en petits "morsels", et un plan d'exécution est construit avec des opérateurs (scan, filtre, agrégat). Ces morsels sont ensuite distribués à tous les cœurs CPU disponibles, chacun exécutant une copie du plan sur le morsel qu'il reçoit. Cela permet à DuckDB de s'adapter automatiquement au nombre de cœurs et d'augmenter la vitesse des requêtes de manière quasi linéaire [2].

### Gestion Intelligente de la Mémoire

DuckDB intègre un **Buffer Manager** efficace qui gère la mémoire entre la RAM et le stockage sur disque. Il assure que les données fréquemment utilisées sont mises en cache en RAM et que les blocs de données moins utilisés sont remplacés selon une stratégie LRU (Least Recently Used). Cela réduit les lectures répétées depuis le disque et accélère les requêtes récurrentes, sans nécessiter de réglage manuel de la mémoire [2]. DuckDB peut également gérer des jeux de données plus grands que la RAM disponible en déversant temporairement des données sur le disque (out-of-memory processing) [2].

### Comportement lors de l'Exécution des Requêtes

Le processus d'exécution des requêtes dans DuckDB suit plusieurs étapes, bien que l'architecture interne soit optimisée pour la performance :

1.  **Parsing** : La chaîne de requête SQL est convertie en une structure abstraite (SQLStatement, QueryNode, ParsedExpression). À ce stade, le parser n'est pas conscient du catalogue et ne résout pas les types [3].
2.  **Binding** : Les noms de tables et de colonnes sont résolus par rapport au catalogue de la base de données. Les types de données sont vérifiés et les fonctions sont liées [3].
3.  **Optimisation** : Le plan de requête logique est optimisé pour améliorer l'efficacité. DuckDB utilise des techniques d'optimisation inspirées de recherches académiques, notamment pour l'optimisation de l'ordre des jointures et le déroulement des sous-requêtes [1].
4.  **Exécution** : Le plan de requête physique est exécuté par le moteur vectorisé. Les données sont traitées par "DataChunks" qui sont poussés à travers l'arbre des opérateurs [3].

### Comportement au Niveau du Stockage

DuckDB peut stocker les données dans son format natif (un fichier unique) ou interagir directement avec des formats de lakehouse comme Parquet. Il prend en charge les index secondaires pour accélérer les recherches ponctuelles [1]. L'intégration avec des formats externes comme Parquet est particulièrement efficace, car DuckDB peut lire uniquement les colonnes et les blocs de données nécessaires grâce aux métadonnées (zone maps) [2].

### Modèle de Performance

La performance de DuckDB est le résultat de choix de conception délibérés :

*   **Architecture In-Process** : Élimine les coûts de communication réseau et de sérialisation/désérialisation des données entre l'application et la base de données [2].
*   **Stockage Colonnaire** : Réduit les E/S et améliore la compression [2].
*   **Exécution Vectorisée** : Maximise l'utilisation du cache CPU et des instructions SIMD [2].
*   **Parallélisme Automatique** : Exploite tous les cœurs CPU disponibles sans configuration utilisateur [2].
*   **Zone Maps (Min/Max Indexes)** : Permet de sauter des blocs de données entiers lors du filtrage, réduisant ainsi les E/S [2].
*   **Intégration Zero-Copy** : Avec des bibliothèques comme Pandas ou Apache Arrow, DuckDB peut interroger les DataFrames directement en mémoire sans copier les données, ce qui est crucial pour la performance [2].

### Cas d'Usage et Flux de Travail Courants

DuckDB est idéal pour une variété de cas d'usage analytiques :

*   **Analyse de Logs In-Situ** : Analyser des fichiers de logs directement là où ils sont stockés, sans les déplacer [1].
*   **Analyse Axée sur la Confidentialité** : Traiter des données sensibles localement, garantissant que les informations ne quittent jamais le système de l'utilisateur [1].
*   **Edge Computing** : Traiter efficacement les données de capteurs sur des appareils périphériques [1].
*   **Prétraitement pour le Machine Learning** : Nettoyage et préparation rapides de données pour les pipelines d'apprentissage automatique [1].
*   **Accélération de la Science des Données** : Interroger directement les DataFrames Pandas ou Polars avec une intégration zero-copy, rendant la préparation et l'analyse des données plus efficaces [1].
*   **Prototypage Rapide** : Tester des schémas de base de données et des modèles de données complexes localement avant le déploiement [1].

#### Exemple de Code (Python avec Pandas)

```python
import duckdb
import pandas as pd

### Créer un DataFrame Pandas
my_df = pd.DataFrame({'col_a': [1, 2, 3], 'col_b': [4, 5, 6]})

### Interroger le DataFrame directement avec DuckDB SQL
result = duckdb.sql("SELECT col_a, col_b FROM my_df WHERE col_a > 1")
print(result.df())

### Charger un fichier Parquet et effectuer une agrégation
### Supposons que 'sales_records.parquet' existe
### SELECT product_category, SUM(sales_amount) FROM 'sales_records.parquet' GROUP BY product_category;
### Pour cet exemple, nous allons simuler un fichier Parquet
### import pyarrow.parquet as pq
### import pyarrow as pa
### table = pa.table({'product_category': ['Electronics', 'Books', 'Electronics'], 'sales_amount': [100, 50, 150]})
### pq.write_table(table, 'sales_records.parquet')

### result_parquet = duckdb.sql("SELECT product_category, SUM(sales_amount) FROM 'sales_records.parquet' GROUP BY product_category")
### print(result_parquet.df())
```

### Bonnes Pratiques et Erreurs Fréquentes

#### Bonnes Pratiques

*   **Utiliser le Stockage Colonnaire** : Privilégier les formats de fichiers colonnaires comme Parquet pour maximiser les performances [2].
*   **Exploiter l'Intégration Zero-Copy** : Utiliser les intégrations natives avec Pandas, Polars ou Apache Arrow pour éviter les copies de données inutiles [1, 2].
*   **Optimiser les Requêtes OLAP** : Concevoir des requêtes qui tirent parti de l'exécution vectorisée et du parallélisme, en se concentrant sur les agrégations et les jointures sur de grands ensembles de données [1].
*   **Gérer la Mémoire** : Bien que DuckDB gère la mémoire intelligemment, être conscient de la taille des données par rapport à la RAM est important pour les très grands jeux de données [2].

#### Erreurs Fréquentes

*   **Utilisation pour l'OLTP** : Tenter d'utiliser DuckDB comme une base de données transactionnelle (OLTP) pour des milliers de petites écritures/mises à jour par seconde. DuckDB n'est pas conçu pour cela et ses performances en souffriront [2].
*   **Ignorer les Capacités de Parallélisation** : Ne pas structurer les données ou les requêtes de manière à ce que DuckDB puisse exploiter tous les cœurs CPU disponibles [2].
*   **Copie Inutile de Données** : Copier des données entre des DataFrames et DuckDB alors que l'intégration zero-copy est disponible [2].

### Considérations de Performance et de Scalabilité

DuckDB excelle dans les scénarios où les données peuvent être traitées sur une seule machine, même si elles dépassent la RAM disponible (grâce au déversement sur disque). Cependant, il n'est pas conçu pour les entrepôts de données centralisés à haute concurrence ou les systèmes de streaming en temps réel [2]. Pour les charges de travail à l'échelle du pétaoctet ou nécessitant de nombreux utilisateurs simultanés, des solutions comme Google BigQuery, Snowflake ou Amazon Redshift sont plus appropriées [2].

### Recommandations pour la Mise en Production

DuckDB est idéal pour les applications embarquées, l'analyse de données locales, le prototypage rapide et les pipelines de données où la performance sur une seule machine est cruciale. Pour les déploiements en production, il est recommandé de l'utiliser dans des contextes où son architecture in-process et ses optimisations OLAP sont un avantage direct, comme les fonctions cloud sans serveur pour l'analyse de logs ou les applications d'analyse de données sur le poste client [1].

### Références Officielles

[1] DuckDB. (n.d.). *Why DuckDB*. Consulté le 29 mai 2026, de [https://duckdb.org/why_duckdb.html](https://duckdb.org/why_duckdb.html)
[2] UPP Technology. (2025, 4 août). *DuckDB Under the Hood: A Deep Dive into its Performance Architecture*. Consulté le 29 mai 2026, de [https://www.upp-technology.com/en/news/duckdb-under-the-hood-a-deep-dive-into-its-performance-architecture/](https://www.upp-technology.com/en/news/duckdb-under-the-hood-a-deep-dive-into-its-performance-architecture/)
[3] DuckDB. (n.d.). *Overview of DuckDB Internals*. Consulté le 29 mai 2026, de [https://duckdb.org/docs/current/internals/overview](https://duckdb.org/docs/current/internals/overview)
[4] MotherDuck. (n.d.). *What Is DuckDB? Introduction, Use Cases & Architecture | DuckDB in Action*. Consulté le 29 mai 2026, de [https://motherduck.com/duckdb-book-summary-chapter1/](https://motherduck.com/duckdb-book-summary-chapter1/)