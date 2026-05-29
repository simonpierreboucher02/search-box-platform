# SQL
## Joins and Relationship Queries

### Overview
Les **jointures** (joins) et les **requêtes relationnelles** sont des opérations fondamentales en SQL, permettant de combiner des lignes provenant de deux ou plusieurs tables basées sur une colonne liée entre elles. Elles sont au cœur de la puissance des bases de données relationnelles, qui stockent les données de manière normalisée pour réduire la redondance et améliorer l'intégrité. L'histoire des jointures est intrinsèquement liée au développement du modèle relationnel par Edgar F. Codd dans les années 1970, où la capacité à reconstituer des informations dispersées à travers différentes relations était une pierre angulaire. Les standards ISO/ANSI SQL définissent précisément le comportement des différents types de jointures, assurant une certaine portabilité entre les systèmes de gestion de bases de données relationnelles (SGBDR), bien que des variations syntaxiques et comportementales existent.

### Core Concepts
Le concept central des jointures est la combinaison logique de données. Lorsqu'une base de données est normalisée, les informations sont réparties dans plusieurs tables pour éviter la duplication. Par exemple, une table `Commandes` pourrait contenir un `client_id`, tandis que les détails du client se trouvent dans une table `Clients`. Une jointure permet de lier ces deux tables en utilisant `client_id` pour récupérer les informations du client associées à chaque commande. Les types de jointures les plus courants sont `INNER JOIN`, `LEFT JOIN` (ou `LEFT OUTER JOIN`), `RIGHT JOIN` (ou `RIGHT OUTER JOIN`), et `FULL JOIN` (ou `FULL OUTER JOIN`). Le `CROSS JOIN` et le `SELF JOIN` sont également des concepts importants.

### Terminology
*   **Table source (Driving Table)** : La première table spécifiée dans la clause `FROM` ou la table à partir de laquelle la jointure est initiée.
*   **Table jointe (Joined Table)** : La table qui est combinée avec la table source.
*   **Condition de jointure (Join Condition)** : La clause `ON` ou `USING` qui spécifie la logique de correspondance entre les colonnes des tables.
*   **Clé étrangère (Foreign Key)** : Une colonne (ou un ensemble de colonnes) dans une table qui fait référence à la clé primaire d'une autre table, établissant ainsi une relation.
*   **Clé primaire (Primary Key)** : Une colonne (ou un ensemble de colonnes) qui identifie de manière unique chaque ligne d'une table.
*   **Cardinalité** : Décrit la nature numérique de la relation entre deux entités (un-à-un, un-à-plusieurs, plusieurs-à-plusieurs).

### Relational Theory
Les jointures sont une implémentation de l'opération de **produit cartésien** suivie d'une **sélection** et d'une **projection** dans l'algèbre relationnelle. Le produit cartésien combine chaque ligne de la première table avec chaque ligne de la seconde table. La condition de jointure agit ensuite comme un filtre (sélection) sur ce produit cartésien, ne retenant que les lignes qui satisfont la condition. Enfin, les colonnes sélectionnées sont projetées. Les jointures sont essentielles pour maintenir l'intégrité référentielle et pour la dénormalisation des données à la volée pour les requêtes.

### Internal Database Mechanisms
Les SGBDR utilisent diverses stratégies pour exécuter les jointures, qui ont un impact significatif sur les performances. Les mécanismes internes incluent :

*   **Nested Loop Join (NLJ)** : Pour chaque ligne de la table externe, le SGBDR parcourt la table interne pour trouver les correspondances. Efficace pour de petites tables ou lorsque l'une des tables est très petite et indexée sur la colonne de jointure.
*   **Hash Join** : Construit une table de hachage à partir de la plus petite des deux tables (la 
table de construction) en utilisant la clé de jointure. Ensuite, il parcourt la deuxième table (la table de sonde) et recherche les correspondances dans la table de hachage. Très efficace pour les grandes tables non indexées.
*   **Merge Join (Sort-Merge Join)** : Trie les deux tables sur leurs clés de jointure respectives, puis les fusionne en parcourant les listes triées. Efficace pour les grandes tables déjà triées ou lorsque les données peuvent être triées efficacement.
*   **Index Nested Loop Join** : Une variante du NLJ où la table interne est accédée via un index sur la colonne de jointure, ce qui accélère la recherche.

L'optimiseur de requêtes de chaque SGBDR choisit l'algorithme de jointure le plus approprié en fonction des statistiques des tables, des index disponibles et des ressources système.

### Query Behavior
Le comportement des requêtes de jointure dépend du type de jointure utilisé :

*   **`INNER JOIN`** : Retourne uniquement les lignes où il y a une correspondance dans les deux tables. C'est le type de jointure le plus restrictif.
*   **`LEFT JOIN` (ou `LEFT OUTER JOIN`)** : Retourne toutes les lignes de la table de gauche (première table dans la clause `FROM`) et les lignes correspondantes de la table de droite. Si aucune correspondance n'est trouvée dans la table de droite, les colonnes de la table de droite contiendront des valeurs `NULL`.
*   **`RIGHT JOIN` (ou `RIGHT OUTER JOIN`)** : Similaire au `LEFT JOIN`, mais retourne toutes les lignes de la table de droite et les lignes correspondantes de la table de gauche. Les colonnes de la table de gauche seront `NULL` si aucune correspondance n'est trouvée.
*   **`FULL JOIN` (ou `FULL OUTER JOIN`)** : Retourne toutes les lignes lorsqu'il y a une correspondance dans l'une des tables. Si aucune correspondance n'est trouvée, les colonnes de la table non correspondante contiendront `NULL`.
*   **`CROSS JOIN`** : Retourne le produit cartésien des deux tables, c'est-à-dire chaque ligne de la première table est combinée avec chaque ligne de la seconde table. Il n'y a pas de condition `ON` pour un `CROSS JOIN`.
*   **`SELF JOIN`** : Une jointure d'une table avec elle-même. Utile pour comparer des lignes au sein de la même table, par exemple pour trouver des employés qui rapportent au même manager.

### Common Workflows
Les jointures sont utilisées dans une multitude de scénarios :

*   **Récupération de données liées** : Afficher les détails des commandes avec les informations du client.
    ```sql
    SELECT c.nom_client, o.date_commande, o.montant
    FROM Clients c
    INNER JOIN Commandes o ON c.client_id = o.client_id;
    ```
*   **Rapports complexes** : Combiner des données de ventes, de produits et de clients pour des analyses de performance.
*   **Filtrage de données** : Utiliser une jointure pour filtrer des lignes d'une table en fonction de l'existence ou de l'absence de correspondances dans une autre table (par exemple, trouver des clients sans commande).
    ```sql
    SELECT c.nom_client
    FROM Clients c
    LEFT JOIN Commandes o ON c.client_id = o.client_id
    WHERE o.commande_id IS NULL;
    ```
*   **Hiérarchies** : Utiliser des `SELF JOIN` pour explorer des structures hiérarchiques comme les organigrammes.
    ```sql
    SELECT e.nom AS Employe, m.nom AS Manager
    FROM Employes e
    LEFT JOIN Employes m ON e.manager_id = m.employe_id;
    ```

### Best Practices
*   **Utiliser des alias de table** : Rend les requêtes plus lisibles et évite les ambiguïtés, surtout avec plusieurs jointures.
*   **Spécifier explicitement le type de jointure** : Toujours utiliser `INNER JOIN`, `LEFT JOIN`, etc., plutôt que la syntaxe implicite de la clause `WHERE` pour les jointures (qui est dépréciée et moins lisible).
*   **Indexer les colonnes de jointure** : Les clés primaires et étrangères impliquées dans les jointures doivent être indexées pour des performances optimales.
*   **Utiliser `ON` plutôt que `USING`** : `ON` est plus flexible et permet de spécifier des conditions de jointure plus complexes ou de joindre des colonnes avec des noms différents. `USING` est utile lorsque les colonnes de jointure ont le même nom dans les deux tables.
*   **Limiter les colonnes sélectionnées** : Ne sélectionner que les colonnes nécessaires pour réduire la charge réseau et mémoire.
*   **Comprendre la cardinalité** : Savoir si une jointure va multiplier le nombre de lignes (par exemple, une commande peut avoir plusieurs articles) est crucial pour éviter des résultats inattendus.

### Common Mistakes
*   **Oublier la condition de jointure** : Conduit à un `CROSS JOIN` involontaire, résultant en un très grand nombre de lignes et des problèmes de performance.
*   **Utiliser `WHERE` pour filtrer les jointures externes** : Filtrer une colonne de la table de droite dans un `LEFT JOIN` avec une clause `WHERE` peut transformer la jointure externe en une jointure interne, car les lignes `NULL` seraient éliminées. Utiliser `ON` pour les conditions de jointure et `WHERE` pour le filtrage des résultats finaux.
*   **Jointures sur des types de données incompatibles** : Peut entraîner des erreurs ou des performances médiocres en raison de conversions implicites.
*   **Trop de jointures** : Un nombre excessif de jointures peut complexifier la requête et dégrader les performances. Parfois, la dénormalisation ou les vues matérialisées peuvent être des alternatives.

### Advanced Techniques
*   **Jointures anti-semi** : Utiliser `NOT EXISTS` ou `NOT IN` avec des sous-requêtes corrélées, ou un `LEFT JOIN` avec `WHERE colonne_jointe IS NULL` pour trouver des lignes qui n'ont pas de correspondance dans une autre table.
*   **Jointures semi** : Utiliser `EXISTS` ou `IN` avec des sous-requêtes pour trouver des lignes qui ont au moins une correspondance dans une autre table.
*   **Jointures latérales (`LATERAL JOIN` ou `APPLY`)** : Permettent de joindre une table à une fonction ou une sous-requête qui dépend des colonnes de la table de gauche. Très puissant pour des cas d'usage complexes (PostgreSQL, Oracle, SQL Server).
*   **Common Table Expressions (CTE) avec jointures** : Utiliser des CTE pour décomposer des requêtes complexes en étapes plus petites et plus lisibles, souvent combinées avec des jointures.

### Real-World Examples
*   **Système de e-commerce** : Afficher l'historique des commandes d'un client, y compris les articles commandés et les détails du produit.
*   **Gestion des ressources humaines** : Lister les employés et leurs départements, ou les employés et leurs managers.
*   **Analyse de logs** : Corréler les événements de différentes tables de logs pour diagnostiquer des problèmes.

### Performance Considerations
*   **Indexation** : Essentielle pour accélérer les jointures, en particulier pour les `INNER JOIN` et `LEFT JOIN` sur de grandes tables.
*   **Ordre des tables dans la jointure** : L'optimiseur de requêtes tente de déterminer le meilleur ordre, mais pour les `LEFT JOIN` et `RIGHT JOIN`, l'ordre est sémantiquement important. Pour les `INNER JOIN`, l'ordre peut influencer le plan d'exécution.
*   **Statistiques à jour** : Les optimiseurs de requêtes s'appuient sur des statistiques précises pour choisir les meilleurs plans d'exécution. Des statistiques obsolètes peuvent entraîner des plans sous-optimaux.
*   **Taille des données** : Joindre de très grandes tables peut être coûteux. La pagination et le filtrage précoce des données peuvent aider.
*   **Matérialisation des vues** : Pour les jointures complexes et fréquemment utilisées, une vue matérialisée peut pré-calculer le résultat, améliorant ainsi les performances des requêtes subséquentes.

### Scalability Considerations
*   **Partitionnement** : Diviser une grande table en partitions plus petites peut améliorer les performances des jointures en réduisant la quantité de données à scanner.
*   **Sharding** : Distribuer les données sur plusieurs serveurs peut être nécessaire pour des bases de données très volumineuses. Les jointures entre shards peuvent être complexes et nécessitent des stratégies spécifiques (par exemple, jointures distribuées ou dénormalisation).
*   **Réplication** : Utiliser des réplicas en lecture seule pour décharger la base de données principale des requêtes de jointure intensives.
*   **Dénormalisation** : Dans certains cas, pour des raisons de performance et de scalabilité, il peut être judicieux de dénormaliser certaines données, c'est-à-dire de dupliquer des informations pour éviter des jointures coûteuses, en particulier dans les systèmes OLAP ou les entrepôts de données.

### Security Considerations
*   **Injection SQL** : Les jointures peuvent être vulnérables aux injections SQL si les entrées utilisateur ne sont pas correctement assainies, surtout si les conditions de jointure sont construites dynamiquement.
*   **Privilèges** : S'assurer que les utilisateurs n'ont que les privilèges nécessaires pour accéder aux tables impliquées dans les jointures. Une jointure peut involontairement exposer des données sensibles si les privilèges ne sont pas gérés finement.
*   **Chiffrement** : Le chiffrement des données au repos et en transit est crucial, surtout lorsque des jointures combinent des informations sensibles.

### Production Recommendations
*   **Surveillance des performances** : Surveiller régulièrement les plans d'exécution des requêtes de jointure et les performances pour identifier les goulots d'étranglement.
*   **Tests de charge** : Tester les requêtes de jointure sous charge pour s'assurer qu'elles se comportent bien en production.
*   **Maintenance des index et des statistiques** : S'assurer que les index sont régulièrement reconstruits/réorganisés et que les statistiques sont à jour.
*   **Utilisation de vues** : Créer des vues pour encapsuler des jointures complexes, ce qui simplifie les requêtes des applications et permet de masquer la complexité du schéma sous-jacent.
*   **Documentation** : Documenter les jointures critiques et leurs impacts sur les performances.

### Official References
*   **PostgreSQL Documentation** : [PostgreSQL Joins](https://www.postgresql.org/docs/current/queries-joins.html)
*   **MySQL Documentation** : [MySQL Join Syntax](https://dev.mysql.com/doc/refman/8.0/en/join.html)
*   **SQL Server Documentation** : [FROM clause plus JOIN, APPLY, PIVOT (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/queries/from-clause-transact-sql?view=sql-server-ver16)
*   **Oracle Documentation** : [SQL Join Conditions](https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/SQL-Join-Conditions.html)
*   **SQLite Documentation** : [JOIN](https://www.sqlite.org/lang_join.html)
*   **ISO/ANSI SQL Standard** : Bien que le standard ne soit pas librement accessible, les documentations des SGBDR ci-dessus s'y réfèrent et en implémentent les principes. Des livres comme 
« SQL Fundamentals » de Chris Fehily ou « SQL and Relational Theory » de C.J. Date sont d'excellentes ressources pour comprendre les fondements théoriques et pratiques du standard.

### Différences entre moteurs de bases de données

| Caractéristique / Moteur | PostgreSQL | MySQL | Oracle | SQL Server | SQLite |
| :----------------------- | :--------- | :---- | :----- | :--------- | :----- |
| **Syntaxe `FULL OUTER JOIN`** | Supporté | Non supporté nativement (émulable avec `UNION ALL` de `LEFT JOIN` et `RIGHT JOIN`) | Supporté | Supporté | Non supporté nativement (émulable) |
| **`LATERAL JOIN` / `APPLY`** | `LATERAL JOIN` supporté | Non supporté | `LATERAL` (12c+) / `CROSS APPLY` / `OUTER APPLY` | `CROSS APPLY` / `OUTER APPLY` supporté | Non supporté |
| **Optimiseur de requêtes** | Très sophistiqué, basé sur les coûts, utilise des statistiques détaillées. | Basé sur les coûts, peut être moins performant sur des requêtes très complexes. | Très avancé, utilise des plans d'exécution complexes et des hints. | Très sophistiqué, utilise des plans d'exécution et des hints. | Simple, optimisé pour les environnements embarqués, moins de flexibilité. |
| **Indexation pour les jointures** | B-tree, Hash, GiST, GIN, SP-GiST, BRIN. Utilise efficacement les index pour les jointures. | B-tree, Hash (pour les Memory tables). Peut avoir des limitations avec certains types de jointures. | B-tree, Bitmap, Function-based, Domain. Très performant avec une grande variété d'index. | B-tree, Columnstore, Clustered/Non-clustered. Optimisé pour les jointures avec index. | B-tree. Efficace pour les petites et moyennes bases de données. |
| **Gestion des `NULL` dans les jointures** | Comportement standard SQL. | Comportement standard SQL. | Comportement standard SQL. | Comportement standard SQL. | Comportement standard SQL. |
| **`USING` clause** | Supporté | Supporté | Supporté | Non supporté (utiliser `ON` avec des alias) | Supporté |
| **Hints d'optimiseur** | Moins d'importance, l'optimiseur est généralement très bon. Possibilité d'utiliser des `SET` pour influencer. | Supporté, mais à utiliser avec prudence. | Très utilisés pour forcer des plans d'exécution spécifiques. | Très utilisés pour forcer des plans d'exécution spécifiques. | Non applicable, l'optimiseur est simple. |

**PostgreSQL** excelle par la richesse de ses fonctionnalités et la robustesse de son optimiseur, offrant un support complet pour la plupart des types de jointures avancées, y compris `LATERAL JOIN`. Il est souvent préféré pour les applications nécessitant une grande intégrité des données et des requêtes complexes.

**MySQL** est très populaire pour les applications web en raison de sa simplicité et de ses performances sur des charges de travail plus simples. Son manque de support natif pour `FULL OUTER JOIN` et `LATERAL JOIN` peut nécessiter des contournements pour des scénarios plus complexes.

**Oracle** est un SGBDR d'entreprise avec un optimiseur de requêtes extrêmement puissant et de nombreuses fonctionnalités avancées pour la gestion des jointures et des performances, y compris des hints d'optimiseur très granulaires.

**SQL Server** offre également un optimiseur sophistiqué et un support étendu pour les jointures, y compris les opérateurs `APPLY`, ce qui le rend adapté aux environnements d'entreprise Microsoft.

**SQLite** est un moteur de base de données embarqué, léger et sans serveur. Il est excellent pour les applications locales ou les tests, mais ses capacités d'optimisation de jointure sont plus limitées par rapport aux SGBDR de niveau entreprise, et il ne supporte pas nativement `FULL OUTER JOIN` ou `LATERAL JOIN`.

En résumé, bien que les concepts fondamentaux des jointures soient universels en SQL, les implémentations spécifiques, les optimisations et les fonctionnalités avancées peuvent varier considérablement entre les différents moteurs de bases de données. Il est crucial de comprendre ces différences lors de la conception et de l'optimisation des requêtes pour des environnements spécifiques.
