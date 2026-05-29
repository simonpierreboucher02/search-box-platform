# DuckDB
## Window Functions and Advanced Analytics

### Overview

Les **fonctions de fenêtre** (window functions) et les capacités d'**analyse avancée** constituent des piliers essentiels pour l'exploration et la transformation de données complexes dans DuckDB. En tant que système de gestion de base de données OLAP (Online Analytical Processing) embarqué, DuckDB est conçu pour exécuter des requêtes analytiques lourdes avec une efficacité redoutable. Les fonctions de fenêtre permettent d'effectuer des calculs sur un sous-ensemble défini de lignes liées à la ligne courante, offrant ainsi la possibilité de réaliser des analyses contextuelles sans perdre la granularité des données individuelles [1].

Contrairement aux fonctions d'agrégation traditionnelles (comme `SUM` ou `AVG` avec `GROUP BY`) qui compressent les données en une seule valeur de résumé par groupe, les fonctions de fenêtre préservent les détails de chaque ligne tout en calculant des métriques telles que des moyennes mobiles, des totaux cumulés, des classements ou des comparaisons inter-lignes [2]. DuckDB implémente non seulement les standards SQL:2003 pour le fenêtrage, mais propose également des extensions modernes et des optimisations algorithmiques de pointe qui surpassent souvent les implémentations traditionnelles [3].

### Core Concepts

Le fonctionnement des fonctions de fenêtre repose sur la définition d'un contexte d'exécution spécifique pour chaque ligne, défini par la clause `OVER`. Cette clause détermine comment les données sont partitionnées, ordonnées et encadrées avant l'application de la fonction.

| Concept | Description | Rôle dans l'analyse |
| :--- | :--- | :--- |
| **Partitioning** (`PARTITION BY`) | Divise l'ensemble de résultats en groupes indépendants (partitions) sur lesquels la fonction de fenêtre est appliquée séparément. | Isole les calculs par catégorie (ex: par région, par produit) pour éviter que les données d'un groupe n'influencent un autre. |
| **Ordering** (`ORDER BY`) | Définit l'ordre logique des lignes au sein de chaque partition avant l'évaluation de la fonction. | Essentiel pour les fonctions sensibles à l'ordre comme les classements (`RANK()`) ou les valeurs cumulées. |
| **Framing** (`ROWS`, `RANGE`, `GROUPS`) | Spécifie une fenêtre glissante (un sous-ensemble de lignes) relative à la ligne courante au sein de la partition. | Permet de calculer des métriques locales comme des moyennes mobiles sur les $N$ jours précédents. |

DuckDB prend en charge une grande variété de fonctions, allant des fonctions de classement (`ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`) aux fonctions de décalage (`LAG()`, `LEAD()`), en passant par les fonctions d'agrégation classiques appliquées dans un contexte de fenêtre [1].

### Terminology

Pour maîtriser l'analyse avancée dans DuckDB, il est crucial de comprendre la terminologie spécifique associée au fenêtrage :

> **Window Frame** : Le sous-ensemble dynamique de lignes au sein d'une partition qui est utilisé pour calculer la valeur de la fonction pour la ligne courante. Il glisse ou s'étend au fur et à mesure que la requête progresse ligne par ligne.

> **Peers** : Lignes au sein d'une même partition qui partagent la même valeur pour l'expression définie dans la clause `ORDER BY`. La gestion des pairs est particulièrement importante lors de l'utilisation du fenêtrage par `RANGE` ou `GROUPS`.

> **Pipeline Breaker** : Un opérateur dans le plan d'exécution (comme le tri ou le fenêtrage) qui doit consommer l'intégralité de ses données d'entrée avant de pouvoir produire la moindre ligne de sortie. Les fonctions de fenêtre sont intrinsèquement des opérateurs bloquants [1].

> **QUALIFY** : Une clause SQL moderne supportée par DuckDB qui permet de filtrer les résultats d'une requête en se basant directement sur le résultat d'une fonction de fenêtre, évitant ainsi l'utilisation de sous-requêtes ou de Common Table Expressions (CTE) [4].

### Internal Architecture

L'architecture interne de DuckDB pour le traitement des fonctions de fenêtre est conçue pour minimiser l'empreinte mémoire et maximiser le débit d'exécution. Historiquement, le fenêtrage nécessitait un tri complet de la relation sur les clés de partition et d'ordre, une opération coûteuse en temps ($O(N \log N)$) et en mémoire [3].

Pour surmonter ces limitations, DuckDB implémente une stratégie de partitionnement basée sur le hachage. Les données sont d'abord divisées en petits morceaux (chunks) en utilisant un hachage en temps linéaire ($O(N)$). Bien que ces morceaux doivent toujours être triés pour gérer les collisions de hachage, la taille réduite de chaque partition accélère considérablement le processus de tri global. De plus, cette approche permet une extraction et un traitement hautement parallélisés des partitions [3].

DuckDB utilise également une exécution vectorisée. Au lieu de traiter les données ligne par ligne, le moteur traite des vecteurs de données (généralement des blocs de 2048 valeurs) en une seule opération. Cette approche tire parti des caches des processeurs modernes et des instructions SIMD (Single Instruction, Multiple Data), ce qui est particulièrement bénéfique pour l'évaluation rapide des expressions au sein des fenêtres [1].

### Query Execution Behavior

Lorsqu'une requête contenant des fonctions de fenêtre est soumise, l'optimiseur de DuckDB analyse le plan d'exécution pour identifier les opportunités de mutualisation. Si plusieurs fonctions de fenêtre partagent exactement les mêmes clauses `PARTITION BY` et `ORDER BY`, DuckDB regroupe ces calculs pour partager la même disposition des données en mémoire, évitant ainsi des tris redondants [3].

Le comportement d'exécution se déroule généralement en plusieurs phases :
1. **Matérialisation et Partitionnement** : Les données d'entrée sont lues et partitionnées via un hachage.
2. **Tri Local** : Chaque partition est triée selon la clause `ORDER BY`.
3. **Évaluation de la Fenêtre** : Le moteur parcourt les partitions triées. Pour chaque ligne, il détermine les limites du cadre (frame) et évalue la fonction.
4. **Projection** : Les résultats calculés sont projetés avec les colonnes d'origine.

Il est important de noter que les fonctions de fenêtre sont évaluées *après* les agrégations classiques (`GROUP BY`) et le filtrage `HAVING`, mais *avant* la clause `ORDER BY` finale de la requête.

### Storage Behavior

Au niveau du stockage et de la gestion de la mémoire, les fonctions de fenêtre sont parmi les opérateurs les plus exigeants en ressources dans SQL. Étant des opérateurs bloquants, elles nécessitent que l'intégralité de leur entrée soit mise en mémoire tampon (buffered) avant que le calcul ne puisse commencer [1].

Cependant, DuckDB gère intelligemment les situations où les données dépassent la capacité de la mémoire vive (RAM). Grâce à son support robuste pour les opérations "out-of-core" (plus grandes que la mémoire), DuckDB est capable de déverser (spill) temporairement les données sur le disque lors du tri et du partitionnement. Les algorithmes de tri externe de DuckDB ont été considérablement optimisés pour minimiser les entrées/sorties disque, permettant ainsi de traiter des volumes de données massifs sur des machines aux ressources limitées [3] [5].

### Performance Model

Le modèle de performance des fonctions de fenêtre dans DuckDB repose sur plusieurs innovations algorithmiques majeures. L'une des avancées les plus significatives est l'utilisation d'arbres de segments (Segment Trees) pour l'évaluation des agrégations sur des fenêtres glissantes.

| Approche | Complexité Temporelle | Description |
| :--- | :--- | :--- |
| **Naïve** | $O(N \times W)$ | Recalcule l'agrégation pour chaque ligne en parcourant toutes les $W$ lignes de la fenêtre. Très lent pour de grandes fenêtres. |
| **Segment Tree** | $O(N \log W)$ | Utilise une structure d'arbre pour pré-calculer des agrégats partiels. Permet des mises à jour et des requêtes rapides lorsque la fenêtre glisse [5]. |

DuckDB a intégré ces algorithmes avancés, ce qui a conduit à des améliorations de performance spectaculaires. Les benchmarks internes de DuckDB montrent que les performances des fonctions de fenêtre ont été multipliées par 25 au cours des dernières années, grâce à la vectorisation, au vol de travail (work stealing) pour le traitement multi-thread, et à une pré-allocation de mémoire plus efficace [5].

### Common Workflows

Les fonctions de fenêtre sont omniprésentes dans les flux de travail d'analyse de séries chronologiques, de finance et de comportement utilisateur. Voici des exemples concrets de leur utilisation dans DuckDB.

**1. Calcul d'une moyenne mobile (Moving Average)**
Ce flux de travail est classique pour lisser des données bruitées, comme des ventes quotidiennes ou des mesures de capteurs.

```sql
SELECT 
    date_mesure,
    valeur,
    AVG(valeur) OVER (
        ORDER BY date_mesure 
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS moyenne_mobile_7_jours
FROM mesures_capteurs;
```

**2. Identification du dernier événement par groupe (Last-in-Group)**
Bien qu'il soit possible d'utiliser `RANK()` pour trouver la dernière transaction d'un client, l'utilisation de `QUALIFY` avec `ROW_NUMBER()` offre une syntaxe élégante et performante.

```sql
SELECT 
    client_id,
    date_transaction,
    montant
FROM transactions
WINDOW w AS (PARTITION BY client_id ORDER BY date_transaction DESC)
QUALIFY ROW_NUMBER() OVER w = 1;
```

**3. Analyse des variations inter-périodes (Lead/Lag)**
Pour calculer la croissance d'une année sur l'autre ou d'un mois sur l'autre.

```sql
SELECT 
    mois,
    revenu,
    LAG(revenu, 1) OVER (ORDER BY mois) AS revenu_mois_precedent,
    revenu - LAG(revenu, 1) OVER (ORDER BY mois) AS difference_absolue,
    (revenu / LAG(revenu, 1) OVER (ORDER BY mois)) - 1 AS taux_croissance
FROM revenus_mensuels;
```

### Best Practices

Pour tirer le meilleur parti des fonctions de fenêtre dans DuckDB, plusieurs bonnes pratiques doivent être adoptées :

1. **Utiliser des fenêtres nommées (Named Windows)** : Si plusieurs fonctions de fenêtre dans la même requête partagent la même définition de partitionnement et d'ordre, déclarez-les une seule fois en utilisant la clause `WINDOW`. Cela améliore la lisibilité du code et garantit que l'optimiseur de DuckDB mutualise l'exécution [1].
2. **Préférer les jointures pour les requêtes "Last-in-Group" simples** : Bien que `ROW_NUMBER()` soit puissant, pour extraire simplement la dernière valeur d'un groupe, une auto-jointure avec une sous-requête d'agrégation (`MAX(date)`) peut parfois être plus rapide car elle évite le tri complet requis par l'opérateur de fenêtre [3].
3. **Restreindre le cadre de la fenêtre** : Spécifiez toujours explicitement les limites du cadre (`ROWS BETWEEN ...`) si vous n'avez pas besoin d'évaluer toute la partition. Le cadre par défaut (`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`) peut entraîner des calculs inutiles si vous ne souhaitez analyser que les lignes adjacentes.

### Common Mistakes

Les erreurs fréquentes lors de l'utilisation des fonctions de fenêtre incluent :

- **Oublier la clause `ORDER BY` dans les agrégations cumulées** : Si vous utilisez `SUM()` avec une clause `OVER()` sans `ORDER BY`, la fonction calculera la somme totale de la partition pour chaque ligne, au lieu d'un total cumulé (running total).
- **Confusion entre `ROWS` et `RANGE`** : `ROWS` compte le nombre physique de lignes, tandis que `RANGE` évalue la distance logique basée sur les valeurs de la colonne de tri. Utiliser `RANGE` avec des données contenant de nombreux doublons (peers) peut produire des résultats inattendus car tous les pairs sont inclus dans le cadre.
- **Filtrage incorrect** : Tenter de filtrer le résultat d'une fonction de fenêtre dans la clause `WHERE`. Les fonctions de fenêtre sont évaluées après le `WHERE`. Il faut utiliser une CTE, une sous-requête, ou préférentiellement la clause `QUALIFY` [4].

### Advanced Techniques

DuckDB propose des techniques avancées qui repoussent les limites de l'analyse SQL standard :

**1. Modificateurs d'agrégation dans les fenêtres**
DuckDB supporte l'utilisation de modificateurs tels que `FILTER` et `ORDER BY` à l'intérieur même des fonctions d'agrégation fenêtrées. Par exemple, pour concaténer une liste ordonnée d'éléments au sein d'une fenêtre :

```sql
SELECT 
    date_course,
    LIST(athlete ORDER BY athlete) OVER (
        PARTITION BY evenement 
        ORDER BY temps DESC
    ) AS classement_athletes
FROM resultats_sportifs;
```

**2. Exclusion de cadre (Frame Exclusion)**
La clause `EXCLUDE` permet d'exclure spécifiquement certaines lignes du cadre de la fenêtre, comme la ligne courante ou ses pairs. C'est extrêmement utile pour comparer une valeur à la moyenne de ses voisins sans inclure la valeur elle-même dans la moyenne [4].

```sql
SELECT
    date_mesure,
    valeur,
    AVG(valeur) OVER (
        ORDER BY date_mesure
        ROWS BETWEEN 3 PRECEDING AND 3 FOLLOWING
        EXCLUDE CURRENT ROW
    ) AS moyenne_voisins
FROM donnees_scientifiques;
```

**3. Interpolation de données manquantes**
DuckDB propose une fonction spécifique `FILL()` qui permet de remplacer les valeurs `NULL` par une interpolation linéaire basée sur les valeurs non nulles les plus proches, en utilisant la clause `ORDER BY` comme axe X [1].

### Real-world Examples

Dans le contexte de l'ingénierie des données moderne, DuckDB est souvent utilisé pour préparer des caractéristiques (features) pour des modèles d'apprentissage automatique. Par exemple, dans la détection de fraude financière, il est courant de calculer la fréquence et le montant cumulé des transactions d'un utilisateur sur les 24 dernières heures.

Grâce à l'intégration étroite de DuckDB avec Python et Apache Arrow, un Data Scientist peut charger un DataFrame Pandas massif, exécuter une requête SQL complexe utilisant des fonctions de fenêtre avec des cadres temporels (`RANGE BETWEEN INTERVAL 24 HOURS PRECEDING AND CURRENT ROW`), et récupérer les résultats sous forme de DataFrame Arrow sans copie de données (zero-copy), le tout en quelques secondes.

### Performance Considerations

Bien que DuckDB soit hautement optimisé, les fonctions de fenêtre restent intrinsèquement coûteuses. La performance dépend fortement de la cardinalité des clés de partitionnement. Un grand nombre de petites partitions est généralement traité plus rapidement qu'un petit nombre de très grandes partitions, car les petites partitions peuvent être triées entièrement dans le cache L1/L2 du processeur.

De plus, l'utilisation de modificateurs complexes comme `DISTINCT` à l'intérieur d'une fonction de fenêtre peut forcer DuckDB à abandonner ses algorithmes optimisés (comme les Segment Trees) au profit d'une évaluation naïve ligne par ligne, ce qui dégrade considérablement les performances [4].

### Scalability Considerations

La scalabilité des fonctions de fenêtre dans DuckDB est assurée par sa capacité à exécuter des opérations "out-of-core". Lorsque les partitions ou les tampons de tri dépassent la mémoire disponible, DuckDB gère gracieusement le déversement sur le disque. Cependant, la vitesse du stockage sous-jacent (idéalement des SSD NVMe) devient alors le goulot d'étranglement. Pour des charges de travail à très grande échelle, il est recommandé de pré-trier les données lors de l'ingestion (par exemple, en stockant les données dans des fichiers Parquet triés) pour réduire la charge de travail de l'opérateur de tri lors de l'exécution de la requête.

### Reliability Considerations

DuckDB est conçu pour être robuste. Lors de l'exécution de requêtes analytiques lourdes impliquant des fonctions de fenêtre sur des ensembles de données massifs, le système surveille l'utilisation de la mémoire pour éviter les erreurs de type "Out of Memory" (OOM) qui pourraient faire planter le processus hôte (comme un script Python ou Node.js). Le mécanisme de déversement sur disque garantit que la requête aboutira, même si cela prend plus de temps, assurant ainsi une grande fiabilité dans les environnements de production.

### Production Recommendations

Pour le déploiement en production de flux de travail analytiques utilisant DuckDB :
- **Surveiller l'utilisation du disque temporaire** : Assurez-vous que le répertoire temporaire de DuckDB dispose de suffisamment d'espace libre pour gérer le déversement sur disque lors de l'évaluation de grandes fenêtres.
- **Utiliser le format Parquet** : Lisez les données à partir de fichiers Parquet plutôt que CSV. DuckDB peut pousser les filtres (predicate pushdown) et ne lire que les colonnes nécessaires, réduisant ainsi la quantité de données envoyées à l'opérateur de fenêtre.
- **Mettre à jour régulièrement** : Le moteur de fenêtrage de DuckDB est un domaine de développement actif. Les versions récentes (comme la série 0.9.x et 1.0) ont apporté des améliorations de performance de l'ordre de 25x par rapport aux versions antérieures [5]. Maintenir DuckDB à jour est la méthode la plus simple pour bénéficier de ces optimisations gratuites.

### References

[1] DuckDB Documentation, "Window Functions", https://duckdb.org/docs/current/sql/functions/window_functions.html
[2] MotherDuck Blog, "Window Functions in Motherduck: An Analytical Approach", https://motherduck.com/blog/motherduck-window-functions-in-sql/
[3] DuckDB Blog, "Windowing in DuckDB", https://duckdb.org/2021/10/13/windowing.html
[4] DuckDB Blog, "Catching up with Windowing", https://duckdb.org/2025/02/10/window-catchup.html
[5] DuckDB Blog, "Benchmarking Ourselves over Time at DuckDB", https://duckdb.org/2024/06/26/benchmarks-over-time.html