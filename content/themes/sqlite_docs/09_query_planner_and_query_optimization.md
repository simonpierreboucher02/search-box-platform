# SQLite
## Query Planner and Query Optimization

### Overview
Le planificateur de requêtes (Query Planner) de SQLite est le composant d'intelligence artificielle interne chargé de déterminer la méthode la plus rapide et la plus efficace pour exécuter une instruction SQL donnée [1]. Comme SQL est un langage déclaratif (on indique *quoi* chercher et non *comment* le chercher), le Query Planner analyse la requête, examine les index disponibles et choisit un algorithme parmi des milliers de possibilités [1].

### Core Concepts and Terminology
* **Query Planner (Planificateur de requêtes)** : Le sous-système du générateur de code qui conçoit le plan d'exécution de la requête [1].
* **Next Generation Query Planner (NGQP)** : Le moteur de planification moderne de SQLite (introduit en version 3.8.0) qui utilise des algorithmes avancés pour éviter les pires choix de planification et optimiser les requêtes complexes [1].
* **ANALYZE** : Une commande SQL qui parcourt la base de données pour collecter des données statistiques sur la distribution des clés dans les index, stockant ces informations dans des tables système (`sqlite_stat1`, etc.) pour aider le Query Planner à faire de meilleurs choix [1] [2].
* **EXPLAIN QUERY PLAN** : Un préfixe d'instruction SQL qui demande à SQLite de retourner une description textuelle lisible du plan d'exécution choisi (indiquant par exemple s'il utilise un index ou effectue un balayage complet) [1] [2].

### Query Planner Behavior and Optimization Algorithms

#### Comment le Query Planner choisit un plan
Le Query Planner évalue le coût estimé de différents plans d'exécution en se basant sur les index disponibles et les statistiques de la base de données [1].
* **Recherche de plages (Range Search)** : Si une clause `WHERE` contient des critères comme `col >= 10 AND col <= 20`, le planificateur vérifie s'il existe un index sur `col` pour effectuer une recherche par plage [1].
* **Ordre des jointures (Join Ordering)** : Lors d'une jointure entre plusieurs tables, l'ordre dans lequel les tables sont lues a un impact gigantesque sur les performances. Le Query Planner tente de lire en premier la table qui restreindra le plus le nombre de lignes intermédiaires, en s'appuyant sur les statistiques collectées par `ANALYZE` [1].
* **Tri par index (Sorting by Index)** : Si une requête contient une clause `ORDER BY`, le Query Planner vérifie s'il existe un index trié de manière compatible avec cette clause. Si c'est le cas, il peut lire les données directement depuis l'index dans le bon ordre, évitant ainsi une opération de tri en mémoire extrêmement coûteuse (appelée "temp b-tree sort") [1].

#### L'importance de la commande `ANALYZE`
Sans statistiques, le Query Planner doit deviner la sélectivité des index. Il suppose par défaut qu'un index réduit l'espace de recherche de manière standard.
* La commande `ANALYZE` génère des statistiques réelles [1]. Par exemple, elle permet d'indiquer au Query Planner que dans la table `users`, la colonne `country` contient 95 % de valeurs `'US'`, mais seulement 0.1 % de valeurs `'FR'`.
* Grâce à cela, pour une recherche sur `country = 'FR'`, le Query Planner choisira d'utiliser l'index sur `country`. Pour une recherche sur `country = 'US'`, il préférera effectuer un balayage complet de la table car l'utilisation de l'index provoquerait trop d'allers-retours disques inefficaces [1].

### Best Practices and Query Optimization
* **Utiliser `EXPLAIN QUERY PLAN` systématiquement** : Avant de mettre en production une requête complexe ou critique, exécutez-la avec le préfixe `EXPLAIN QUERY PLAN` dans le CLI [1] [2]. Recherchez la mention `SCAN TABLE` (qui indique un balayage complet potentiellement lent) et tentez de la remplacer par `SEARCH TABLE ... USING INDEX` en créant des index appropriés [1].
* **Exécuter `PRAGMA optimize`** : La méthode moderne recommandée pour maintenir les statistiques à jour n'est pas de lancer `ANALYZE` manuellement, mais d'exécuter la commande `PRAGMA optimize;` juste avant de fermer chaque connexion à la base de données (ou périodiquement dans un thread d'arrière-plan) [2]. Cette commande analyse l'historique des requêtes récentes et ne lance des analyses ciblées que sur les index qui en ont réellement besoin, s'exécutant ainsi presque instantanément [2].
* **Utiliser l'opérateur de forçage d'index `INDEXED BY` avec parcimonie** : SQLite permet de forcer l'utilisation d'un index spécifique via `SELECT * FROM table INDEXED BY mon_index WHERE ...`. Évitez absolument cette pratique en production. Si la distribution de vos données change, l'index forcé peut devenir catastrophique pour les performances. Faites confiance au Query Planner et fournissez-lui de bonnes statistiques via `ANALYZE` plutôt que de lui imposer des choix rigides.

### Common Mistakes
* **Oublier d'exécuter `ANALYZE` sur les grandes bases de données** : Laisser une base de données de plusieurs gigaoctets sans aucune statistique. Le Query Planner peut alors faire des choix de plans d'exécution catastrophiques pour les jointures complexes.
* **Croire que l'ordre des tables dans la clause `FROM` dicte l'exécution** : Contrairement à certains moteurs anciens, l'ordre dans lequel vous écrivez les tables dans vos clauses `JOIN` n'a aucune influence sur SQLite. Le Query Planner réorganise dynamiquement l'ordre de lecture pour maximiser l'efficacité [1].

### References
[1] Query Planning. https://sqlite.org/queryplanner.html  
[2] Pragma statements supported by SQLite. https://sqlite.org/pragma.html
