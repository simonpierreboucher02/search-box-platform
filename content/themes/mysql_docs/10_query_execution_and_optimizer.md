# MySQL
## Query Execution and Optimizer

### Overview
L'optimiseur de requêtes est le moteur d'intelligence de MySQL [1]. Son rôle est de traduire une requête déclarative SQL en un plan d'exécution physique optimal, en déterminant la manière la plus rapide d'accéder aux données (utilisation d'index, ordre des jointures, algorithmes de traitement) [2]. Comprendre le fonctionnement de l'optimiseur basé sur les coûts (Cost-Based Optimizer - CBO) et savoir interpréter un plan d'exécution à l'aide de l'outil `EXPLAIN` est indispensable pour diagnostiquer et corriger les requêtes lentes en production [2].

### Core Concepts and Terminology
*   **Cost-Based Optimizer (CBO) :** L'optimiseur de MySQL calcule le coût d'exécution estimé de différents plans d'accès physiques et sélectionne celui qui présente le coût le plus bas (mesuré principalement en termes d'opérations d'I/O disque et de cycles CPU) [1].
*   **Plan d'exécution (Execution Plan) :** La séquence d'opérations physiques choisie par l'optimiseur pour résoudre une requête SQL [2].
*   **EXPLAIN :** L'instruction SQL permettant de visualiser le plan d'exécution estimé par l'optimiseur sans exécuter réellement la requête [3].
*   **EXPLAIN ANALYZE :** Une fonctionnalité puissante (introduite dans MySQL 8.0) qui exécute réellement la requête tout en mesurant les temps d'exécution réels et le nombre de lignes traitées à chaque étape du plan [4].

| Type d'Accès (Join Type) | Performance | Description |
| :--- | :--- | :--- |
| **`system` / `const`** | Ultra-rapide | La table ne contient qu'une seule ligne correspondante (ex. recherche par clé primaire) [1]. |
| **`eq_ref`** | Très rapide | Utilisé lors des jointures où une seule ligne est lue pour chaque combinaison (clé primaire/unique) [1]. |
| **`ref`** | Rapide | Recherche de lignes correspondant à une valeur d'index non unique [1]. |
| **`range`** | Bon | Balayage d'une plage de valeurs d'index (ex. `BETWEEN`, `>`, `<`) [1]. |
| **`index`** | Lent | Balayage complet de l'arbre d'index (Full Index Scan - plus rapide qu'un scan de table complet car l'index est plus petit). |
| **`ALL`** | Très lent | Balayage complet de la table physique (Full Table Scan - à éviter absolument en production) [1]. |

### Internal Architecture & Optimizer Pipeline
Le cycle de traitement d'une requête au sein de l'optimiseur suit un pipeline rigoureux :
1.  **Logical Transformation :** L'optimiseur réécrit la requête de manière équivalente mais plus efficace (par exemple, en simplifiant les expressions constantes ou en transformant des sous-requêtes en jointures) [1].
2.  **Cost Estimation :** L'optimiseur évalue le coût des différents chemins d'accès physiques à l'aide des statistiques stockées dans le dictionnaire de données. Ces statistiques incluent le nombre de lignes par table, la taille moyenne des lignes et la cardinalité des index (le nombre de valeurs uniques d'un index) [1].
3.  **Join Optimization :** Pour les requêtes impliquant plusieurs tables, l'optimiseur évalue l'ordre optimal de jointure (Join Ordering) pour minimiser la taille des ensembles de données intermédiaires. MySQL utilise principalement l'algorithme de jointure par boucles imbriquées (Nested-Loop Join) et, depuis MySQL 8.0.18, l'algorithme de jointure de hachage (Hash Join) pour les requêtes de jointure sans index applicable [1].

### Common Workflows
*   **Workflow d'analyse d'une requête lente :**
    1.  Identifier la requête lente via le Slow Query Log ou la Performance Schema [5].
    2.  Exécuter un `EXPLAIN` simple pour analyser le type d'accès (`type`) et le nombre de lignes estimées (`rows`) [3].
    3.  Exécuter un `EXPLAIN ANALYZE` pour comparer les estimations de l'optimiseur avec les temps d'exécution physiques réels [4].
    4.  Créer ou ajuster les index nécessaires, puis ré-analyser la requête.

### Best Practices & Production Recommendations
*   **Maintenir les statistiques à jour :** L'optimiseur prend de mauvaises décisions si ses statistiques sont obsolètes. Exécutez régulièrement `ANALYZE TABLE` sur les tables subissant de fortes variations de données pour rafraîchir les métadonnées.
*   **Privilégier les jointures indexées :** S'assurer que les colonnes de jointure (ex. `ON a.user_id = b.user_id`) possèdent un index sur les deux tables pour permettre des accès de type `eq_ref` ou `ref` [1].
*   **Utiliser `EXPLAIN ANALYZE` en priorité :** Contrairement au `EXPLAIN` classique qui n'affiche que des estimations, `EXPLAIN ANALYZE` donne la réalité physique du terrain, ce qui est indispensable pour identifier les opérations de tri sur disque (`Using filesort`) ou d'écriture temporaire.

### Common Mistakes to Avoid
*   **Abuser des Query Hints (Force Index, Ignore Index) :** Forcer l'utilisation d'un index via `FORCE INDEX` de manière permanente. Bien que cela puisse résoudre un problème immédiat, cela empêche l'optimiseur d'adapter son plan d'exécution si les données de la table évoluent de manière significative à l'avenir.
*   **Ignorer l'avertissement `Using filesort` ou `Using temporary` :** Ces mentions dans la colonne `Extra` de l'EXPLAIN indiquent que MySQL doit trier les données ou créer des tables intermédiaires sur le disque, ce qui détruit les performances des requêtes à forte volumétrie [3].

### Advanced Techniques
*   **Optimizer Histograms :** MySQL 8.0 introduit les histogrammes de données pour les colonnes non indexées. Contrairement aux statistiques d'index classiques, les histogrammes permettent à l'optimiseur de connaître précisément la distribution des données au sein d'une colonne (par exemple, la répartition des âges des utilisateurs), améliorant ainsi considérablement l'estimation du coût pour les requêtes sans index [1].

### Performance, Reliability, and Security Considerations
*   **Performance :** L'utilisation de jointures de hachage (Hash Joins) dans MySQL 8.0 accélère considérablement les requêtes de reporting complexes en évitant les scans imbriqués inefficaces lorsque des index manquent.
*   **Fiabilité :** Des requêtes mal optimisées peuvent saturer le processeur (CPU) du serveur MySQL et provoquer des pannes par déni de service (OOM-killer ou blocage complet des threads).
*   **Sécurité :** Empêcher les utilisateurs de soumettre des requêtes SQL ad-hoc complexes non contrôlées en production en limitant l'accès aux interfaces de requêtage direct.

### Real-World Example
Analyse d'une requête lente à l'aide de `EXPLAIN ANALYZE` :

```sql
-- Exécution de l'analyse réelle
EXPLAIN ANALYZE
SELECT c.company_name, COUNT(o.order_id) as total_orders
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
WHERE o.status = 'completed'
GROUP BY c.customer_id, c.company_name;

-- Résultat type affiché :
-- -> Table scan on c  (cost=120.50 rows=1000) (actual time=0.045..1.230 rows=1000 loops=1)
-- -> Filter: (o.status = 'completed')  (actual time=0.015..0.450 rows=450 loops=1000)
-- -> Index lookup on o using fk_orders_customer_id (customer_id=c.customer_id) (actual time=0.005..0.012 rows=12 loops=1000)
```

### References
1. [JusDB - MySQL Architecture Explained (2026)](https://www.jusdb.com/blog/mysql-architecture-deep-dive-from-query-execution-to-physical-storage)
2. [Oracle - Understanding the Query Execution Plan](https://dev.mysql.com/doc/refman/en/execution-plan-information.html)
3. [Devart - MySQL EXPLAIN plan: Analyze Query and Performance](https://www.devart.com/dbforge/mysql/studio/explain-plan.html)
4. [DataCamp - MySQL Query Execution Plans Performance Optimization](https://www.datacamp.com/doc/mysql/mysql-query-execution-plans)
5. [OneUptime - How to Find Slow Queries Using Performance Schema](https://oneuptime.com/blog/post/2026-03-31-mysql-find-slow-queries-performance-schema/view)
