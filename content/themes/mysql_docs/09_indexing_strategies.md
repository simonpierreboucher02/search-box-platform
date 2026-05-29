# MySQL
## Indexing Strategies

### Overview
L'indexation est le levier d'optimisation le plus puissant et le plus critique pour garantir des temps de réponse rapides dans MySQL [1]. Sans index approprié, MySQL doit lire l'intégralité d'une table sur le disque (Full Table Scan) pour identifier les lignes correspondant à une clause `WHERE`. À l'inverse, une stratégie d'indexation mal conçue (par exemple, un excès d'index redondants) ralentit considérablement les opérations d'écriture (`INSERT`, `UPDATE`, `DELETE`) en raison du coût de maintenance des structures d'arbre B-Tree physiques [1].

### Core Concepts and Terminology
*   **Index B-Tree (B+Tree) :** La structure d'index par défaut dans MySQL. Les données sont organisées de manière équilibrée et triée, permettant des recherches rapides en $O(\log N)$, ainsi que des balayages de plages (range scans) efficaces grâce aux liaisons physiques entre les pages feuilles [1].
*   **Clustered Index (Index regroupé) :** L'index primaire d'InnoDB. Les lignes de données physiques de la table sont directement stockées dans les pages feuilles de la clé primaire [1].
*   **Secondary Index (Index secondaire) :** Tout index autre que la clé primaire. Les pages feuilles d'un index secondaire stockent la valeur de la clé primaire correspondante plutôt qu'un pointeur physique direct vers la ligne [1].
*   **Composite Index (Index composite) :** Un index créé sur plusieurs colonnes d'une même table. L'ordre des colonnes dans la déclaration de l'index est d'une importance capitale [2].
*   **Covering Index (Index de couverture) :** Un index qui contient toutes les données requises par une requête SQL, permettant à MySQL de renvoyer le résultat sans avoir à effectuer de recherche supplémentaire dans l'index clustered principal [1].

| Type d'Index | Structure Physique | Avantage Principal | Limite / Coût |
| :--- | :--- | :--- | :--- |
| **`PRIMARY KEY`** | Clustered B+Tree | Accès ultra-rapide aux données complètes [1]. | Une seule clé primaire par table. |
| **`SECONDARY KEY`** | Non-clustered B+Tree | Accès rapide via des critères de recherche secondaires [1]. | Nécessite un double lookup (Index -> PK -> Données) [1]. |
| **`COMPOSITE KEY`** | Multi-column B+Tree | Optimise les requêtes avec des filtres multiples [2]. | Doit respecter la règle du préfixe le plus à gauche [1]. |
| **`FULLTEXT`** | Inverted Index | Recherche linguistique complexe dans du texte libre. | Supporté uniquement par InnoDB et MyISAM [1]. |

### Internal Architecture & Storage Behavior
La structure B+Tree d'InnoDB est optimisée pour les pages de 16 Ko :
1.  **Le double lookup d'InnoDB :** Lorsqu'une requête utilise un index secondaire pour trouver une ligne, InnoDB parcourt d'abord l'arbre de l'index secondaire pour obtenir la valeur de la clé primaire. Il doit ensuite parcourir l'index clustered principal à l'aide de cette clé primaire pour récupérer les données de la ligne. Ce comportement souligne l'importance des index de couverture (covering indexes) pour éviter cette seconde étape coûteuse [1].
2.  **La règle du préfixe le plus à gauche (Leftmost Prefix Rule) :** Un index composite sur `(colonne_a, colonne_b, colonne_c)` peut être utilisé pour accélérer les recherches filtrant sur `(colonne_a)`, `(colonne_a, colonne_b)` ou `(colonne_a, colonne_b, colonne_c)`. En revanche, il sera totalement inutile pour des requêtes filtrant uniquement sur `(colonne_b)` ou `(colonne_b, colonne_c)` [1].

### Common Workflows
*   **Workflow de création d'un index composite optimal :**
    1.  Analyser les requêtes lentes les plus fréquentes.
    2.  Identifier les colonnes utilisées dans les clauses d'égalité (`=`) et les placer en premier dans l'index.
    3.  Placer ensuite les colonnes utilisées pour les plages de valeurs (`>`, `<`, `BETWEEN`) ou les tris (`ORDER BY`).
    4.  Valider l'utilisation effective de l'index via `EXPLAIN`.

### Best Practices & Production Recommendations
*   **Favoriser l'indexation de couverture (Covering Index) :** Si une requête fréquente ne demande que deux colonnes (ex. `SELECT email, status FROM users WHERE email = ?`), créez un index composite sur `(email, status)` au lieu de `(email)` uniquement. La requête sera résolue directement en mémoire sans accès disque à la table [1].
*   **Limiter le nombre d'index par table :** Éviter de créer un index sur chaque colonne individuelle d'une table par défaut. Chaque index supplémentaire ralentit les écritures et augmente la fragmentation physique.
*   **Indexation de préfixe pour les chaînes longues :** Pour indexer des colonnes de texte de type `VARCHAR(255)` contenant des valeurs longues, spécifiez une longueur de préfixe (ex. `INDEX (ma_colonne(10))`) pour économiser de l'espace disque et mémoire tout en conservant une excellente sélectivité.

### Common Mistakes to Avoid
*   **Indexer des colonnes à faible sélectivité :** Créer un index classique B-Tree sur une colonne contenant des données peu diversifiées (par exemple, une colonne `is_active` contenant 99% de valeurs `TRUE`). L'optimiseur de requêtes de MySQL ignorera systématiquement cet index au profit d'un scan de table complet [1].
*   **Ignorer l'impact de l'ordre des colonnes dans un index composite :** Placer une colonne de plage de valeurs avant une colonne d'égalité dans un index composite, ce qui empêche MySQL d'utiliser la totalité de l'index pour filtrer les lignes.

### Advanced Techniques
*   **Adaptive Hash Index (AHI) :** InnoDB surveille automatiquement les requêtes de recherche sur les index B-Tree. S'il détecte que certaines pages d'index sont accédées de manière répétitive et intensive, il construit automatiquement un index de hachage en mémoire par-dessus les pages B-Tree physiques pour permettre des recherches directes en $O(1)$ [1].

### Performance, Reliability, and Security Considerations
*   **Performance :** Exécuter régulièrement `ANALYZE TABLE` pour mettre à jour les statistiques de distribution des clés d'index, permettant à l'optimiseur de faire les bons choix de plans d'exécution.
*   **Fiabilité :** Surveiller la fragmentation des index physiques. Si une table subit de nombreuses suppressions et modifications, utilisez `OPTIMIZE TABLE` pour reconstruire la table et compacter les index B-Tree.
*   **Sécurité :** Restreindre la création d'index à l'environnement de staging et utiliser des outils de migration de schéma en ligne (comme `gh-ost` ou `pt-online-schema-change`) pour appliquer des index sur de grandes tables de production sans bloquer les écritures.

### Real-World Example
Création et analyse de l'utilisation d'un index composite pour optimiser une requête complexe :

```sql
-- Requête lente fréquente :
-- SELECT user_id, order_date FROM orders WHERE status = 'completed' AND order_date > '2026-01-01' ORDER BY order_date;

-- Création de l'index composite optimal (égalité d'abord, plage ensuite)
CREATE INDEX idx_orders_status_date ON orders (status, order_date);

-- Vérification de l'utilisation de l'index
EXPLAIN SELECT user_id, order_date FROM orders WHERE status = 'completed' AND order_date > '2026-01-01' ORDER BY order_date;

-- L'analyse de l'EXPLAIN doit afficher :
-- key: idx_orders_status_date
-- type: range
-- Extra: Using index (Indique un index de couverture optimal)
```

### References
1. [Severalnines - An Overview of MySQL Database Indexing](https://severalnines.com/blog/overview-mysql-database-indexing/)
2. [SesameDisk - B-Tree, Hash, and Composite Index Strategies](https://sesamedisk.com/database-indexing-b-tree-hash-composite-strategies/)
