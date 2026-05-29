# MySQL
## Functions and Advanced SQL Features

### Overview
Le langage SQL de MySQL a considérablement évolué avec la publication de la version 8.0, introduisant des fonctionnalités analytiques modernes et puissantes qui étaient auparavant réservées aux bases de données d'entreprise haut de gamme [1]. L'intégration des fonctions de fenêtrage (Window Functions) et des expressions de table communes (Common Table Expressions - CTE) permet d'écrire des requêtes analytiques et hiérarchiques complexes de manière beaucoup plus lisible, élégante et performante, éliminant ainsi le besoin de recourir à des sous-requêtes imbriquées inefficaces ou à des traitements fastidieux au niveau applicatif [1].

### Core Concepts and Terminology
*   **Window Functions (Fonctions de fenêtrage) :** Permettent d'effectuer des calculs sur un ensemble de lignes associées à la ligne courante (une "fenêtre"), sans regrouper les lignes dans une seule ligne de sortie (contrairement à une clause `GROUP BY` classique) [1].
*   **Common Table Expressions (CTE) :** Définissent un jeu de résultats temporaire nommé qui peut être référencé au sein d'une instruction `SELECT`, `INSERT`, `UPDATE` ou `DELETE`. Les CTE agissent comme des tables temporaires lisibles uniquement pendant la durée d'exécution de la requête [1].
*   **Recursive CTE (CTE récursive) :** Une CTE qui se référence elle-même, indispensable pour parcourir des structures de données hiérarchiques ou arborescentes (comme des organigrammes ou des catégories de produits imbriquées) [1].

| Fonctionnalité | Syntaxe Clé | Objectif Principal | Avantage par rapport à l'ancien SQL |
| :--- | :--- | :--- | :--- |
| **`Window Function`** | `OVER (PARTITION BY ... ORDER BY ...)` | Calculer des totaux cumulés, des moyennes mobiles ou des classements [1]. | Évite les auto-jointures complexes et lentes. |
| **`Non-Recursive CTE`** | `WITH nom_cte AS (SELECT ...)` | Structurer et modulariser les requêtes complexes [1]. | Remplace avantageusement les sous-requêtes imbriquées illisibles. |
| **`Recursive CTE`** | `WITH RECURSIVE nom_cte AS (...)` | Parcourir des hiérarchies de données complexes [1]. | Évite de devoir faire de multiples requêtes séquentielles applicatives. |

### Internal Architecture & Execution Behavior
L'introduction de ces fonctionnalités avancées a nécessité des modifications importantes au sein du moteur d'exécution de MySQL :
1.  **Exécution des Window Functions :** Contrairement aux agrégations classiques qui réduisent le nombre de lignes, les fonctions de fenêtrage conservent l'identité de chaque ligne. MySQL exécute d'abord les filtres de la clause `WHERE`, puis trie les données en mémoire (ou sur disque via un `filesort` si la mémoire est insuffisante) selon la clause `PARTITION BY` et `ORDER BY` de la fenêtre avant d'appliquer la fonction de calcul, d'où l'importance de dimensionner correctement le buffer de tri `sort_buffer_size`.
2.  **Matérialisation des CTE :** Par défaut, MySQL tente de fusionner la définition de la CTE avec la requête principale pour optimiser l'accès aux index. Si la fusion est impossible, MySQL matérialise le résultat de la CTE dans une table temporaire interne en mémoire (ou sur disque si le volume dépasse `tmp_table_size`).

### Common Workflows
*   **Workflow d'analyse de données avec Window Functions :**
    Calculer le classement des ventes de produits par catégorie :
    ```sql
    SELECT 
        category,
        product_name,
        sales_amount,
        RANK() OVER (PARTITION BY category ORDER BY sales_amount DESC) as sales_rank
    FROM product_sales;
    ```

### Best Practices & Production Recommendations
*   **Utiliser les CTE pour la lisibilité et la maintenance du code :** Remplacer les sous-requêtes imbriquées complexes par des CTE bien nommées. Cela facilite grandement la lecture, le débogage et la maintenance du code SQL par les équipes de développement.
*   **Optimiser la mémoire pour les calculs de fenêtrage :** Les fonctions de fenêtrage effectuant des opérations de tri intensives en mémoire, assurez-vous d'ajuster le paramètre `sort_buffer_size` si vous observez des écritures de fichiers temporaires lors de l'analyse de ces requêtes via `EXPLAIN`.
*   **Limiter la profondeur des CTE récursives :** Pour éviter les boucles infinies ou la saturation de la mémoire lors de l'exécution de CTE récursives mal écrites, configurez la variable de sécurité `cte_max_recursion_depth` (par défaut 1000) à une valeur adaptée à vos hiérarchies réelles.

### Common Mistakes to Avoid
*   **Tenter d'utiliser des Window Functions dans la clause `WHERE` :** Écrire une requête comme `SELECT * FROM table WHERE RANK() OVER (...) = 1`. Les fonctions de fenêtrage s'exécutant après la phase de filtrage de la clause `WHERE`, cela générera une erreur de syntaxe. Utilisez une CTE ou une sous-requête pour filtrer sur le résultat d'une fonction de fenêtrage.
*   **Oublier la condition d'arrêt dans une CTE récursive :** Omettre ou mal écrire la condition d'arrêt (Anchor Member vs Recursive Member) dans une CTE récursive, ce qui peut bloquer le thread du serveur MySQL dans une boucle infinie jusqu'au dépassement de la limite de récursion ou de la mémoire.

### Advanced Techniques
*   **Calcul de moyennes mobiles (Frame Specification) :** Vous pouvez définir précisément les limites physiques de la fenêtre de calcul à l'aide de la clause `ROWS` ou `RANGE`. Par exemple, pour calculer une moyenne mobile des ventes sur les 3 derniers jours glissants :
    ```sql
    SELECT 
        sale_date,
        daily_amount,
        AVG(sales_amount) OVER (
            ORDER BY sale_date 
            ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
        ) as rolling_average_3days
    FROM sales;
    ```

### Performance, Reliability, and Security Considerations
*   **Performance :** Bien que très puissantes, les fonctions de fenêtrage exécutées sur des millions de lignes sans indexation de support sur les colonnes de partitionnement peuvent être extrêmement gourmandes en ressources CPU et mémoire.
*   **Fiabilité :** L'utilisation de CTE récursives permet de garantir que le parcours d'arborescences de données complexes s'effectue de manière parfaitement cohérente au sein d'une seule transaction SQL.
*   **Sécurité :** Restreindre l'accès aux fonctionnalités analytiques avancées gourmandes en ressources aux seuls utilisateurs ou répliques de lecture dédiés au reporting (Read Replicas) pour éviter d'impacter les performances du serveur transactionnel principal (Master).

### Real-World Example
Utilisation d'une CTE récursive pour reconstruire et parcourir une hiérarchie complète de catégories de produits (structure arborescente parent-enfant) :

```sql
WITH RECURSIVE category_path AS (
    -- Étape 1 : Membre d'ancrage (les catégories racines sans parent)
    SELECT category_id, name, CAST(name AS CHAR(255)) as path, 1 as level
    FROM categories
    WHERE parent_id IS NULL
    
    UNION ALL
    
    -- Étape 2 : Membre récursif (jointure de la table avec la CTE elle-même)
    SELECT c.category_id, c.name, CONCAT(cp.path, ' > ', c.name), cp.level + 1
    FROM categories c
    JOIN category_path cp ON c.parent_id = cp.category_id
)
SELECT category_id, path, level 
FROM category_path 
ORDER BY path;
```

### References
1. [JusDB - MySQL Architecture Explained (2026)](https://www.jusdb.com/blog/mysql-architecture-deep-dive-from-query-execution-to-physical-storage)
