# SQLite
## Indexes and Indexing Strategies

### Overview
Les index sont des structures de données indispensables pour éviter les balayages complets de tables (full table scans) et garantir des performances de recherche optimales, en particulier lorsque le volume de données augmente [1]. SQLite implémente plusieurs types d'index basés sur des structures B-Tree hautement optimisées et propose des fonctionnalités d'indexation avancées [1] [2].

### Core Concepts and Terminology
* **Index B-Tree** : La structure physique sous-jacente d'un index SQLite. Contrairement au B-Tree d'une table (qui stocke les lignes de données associées aux clés), un index B-Tree ne contient que les clés d'index suivies du `rowid` de la ligne correspondante dans la table principale [2] [3].
* **Multi-Column Index (Index composite)** : Un index créé sur plusieurs colonnes d'une même table. L'ordre des colonnes dans la déclaration de l'index est critique pour son efficacité [1] [2].
* **Covering Index (Index couvrant)** : Un index qui contient toutes les colonnes requises par une requête (à la fois pour les critères de recherche et pour les colonnes retournées), permettant à SQLite de répondre à la requête sans jamais lire la table principale [1] [2].
* **Partial Index (Index partiel)** : Un index créé sur un sous-ensemble de lignes d'une table défini par une clause conditionnelle `WHERE`, ce qui réduit considérablement l'espace disque consommé [1] [4].
* **Index on Expressions (Index sur expressions)** : Un index créé sur le résultat d'une fonction ou d'un calcul appliqué à une ou plusieurs colonnes [1] [5].

### Index Types and Strategies

#### Multi-Column Indexes (Index composites)
Lors de la création d'un index composite comme `CREATE INDEX idx_user_status ON users(status, registration_date);`, SQLite trie logiquement l'index d'abord par `status`, puis par `registration_date` [2].
* Cet index est extrêmement efficace pour les requêtes filtrant sur les deux colonnes ou uniquement sur la première colonne (`status`) [2].
* En revanche, cet index est inutile pour une requête filtrant uniquement sur la deuxième colonne (`registration_date`), car SQLite ne peut pas effectuer de recherche dichotomique si le premier critère est manquant [2].

#### Covering Indexes (Index couvrants)
Considérons la requête suivante :
```sql
SELECT email FROM users WHERE username = 'alice';
```
Si vous créez l'index suivant :
```sql
CREATE INDEX idx_users_cover ON users(username, email);
```
Cet index contient à la fois la clé de recherche (`username`) et la donnée demandée (`email`). SQLite va effectuer une recherche dichotomique dans l'index `idx_users_cover` pour trouver `'alice'`, extraire directement la valeur de `email` stockée dans l'index, et retourner le résultat [2]. Il évite ainsi d'avoir à effectuer une seconde recherche dichotomique dans la table principale pour lire la ligne utilisateur, divisant le coût d'E/S par deux [2].

#### Partial Indexes (Index partiels)
Si votre application effectue fréquemment des recherches sur des lignes spécifiques (par exemple, les tâches non terminées), vous pouvez créer un index partiel [4] :
```sql
CREATE INDEX idx_pending_tasks ON tasks(due_date) WHERE status = 'pending';
```
Cet index ne contiendra que les entrées des tâches dont le statut est `'pending'`. Il est beaucoup plus petit sur le disque, plus rapide à mettre à jour lors des insertions et des modifications, et tout aussi efficace pour les requêtes filtrant sur ce critère [4].

#### Indexes on Expressions (Index sur expressions)
Utile pour indexer des recherches insensibles à la casse ou des calculs complexes [5] :
```sql
CREATE INDEX idx_users_lower_email ON users(lower(email));
```
La requête `SELECT * FROM users WHERE lower(email) = 'bob@example.com';` utilisera cet index de manière optimale [5].

### Query Execution Behavior with Indexes
Lorsqu'un index est utilisé, l'exécution se déroule en deux étapes principales (sauf si l'index est couvrant) [2] :
1. **Recherche dans l'index** : SQLite effectue une recherche dichotomique dans le B-Tree de l'index pour localiser la clé et extraire le `rowid` associé (complexité $O(\log N)$) [2].
2. **Recherche dans la table (Lookup)** : SQLite utilise le `rowid` extrait pour effectuer une seconde recherche dichotomique dans le B-Tree de la table principale afin de lire les colonnes de données manquantes (complexité $O(\log N)$) [2].

### Best Practices and Indexing Strategies
* **Indexation sélective** : N'indexez pas les colonnes à faible sélectivité (par exemple, une colonne booléenne ou une colonne de genre), car le Query Planner préférera généralement effectuer un balayage complet de la table plutôt que de subir le coût des allers-retours entre l'index et la table principale [2].
* **L'ordre des colonnes importe** : Dans les index composites, placez toujours les colonnes utilisées avec des égalités de stricte précision en premier, et les colonnes utilisées pour des plages de valeurs (comme les dates ou les inégalités) ou pour le tri (`ORDER BY`) en dernier [2].
* **Nettoyer les index inutilisés** : Chaque index ralentit les opérations d'écriture (`INSERT`, `UPDATE`, `DELETE`) car SQLite doit maintenir la cohérence de l'ensemble des index de la table lors de chaque modification. Utilisez l'utilitaire `sqlite3_analyzer` pour identifier la taille et l'utilisation de vos index.

### Common Mistakes
* **Créer des index redondants** : Créer un index sur `(col1)` et un autre index sur `(col1, col2)`. L'index composite rend le premier index totalement redondant et inutile, tout en gaspillant de l'espace disque et du temps CPU lors des écritures.
* **Ignorer les index sur les clés étrangères** : Définir des clés étrangères sans créer d'index sur les colonnes correspondantes. Bien que SQLite valide les contraintes, les jointures ou les suppressions en cascade sur ces tables provoqueront des balayages complets de tables extrêmement lents si les clés étrangères ne sont pas indexées.

### References
[1] SQLite Documentation (Indexes). https://sqlite.org/docs.html  
[2] Query Planning (Lookup by Index). https://sqlite.org/queryplanner.html  
[3] Exploring SQLite's Internals (B-trees). https://www.bswanson.dev/blog/exploring-sqlite-internals/  
[4] Partial Indexes. https://sqlite.org/partialindex.html  
[5] Indexes On Expressions. https://sqlite.org/expridx.html
