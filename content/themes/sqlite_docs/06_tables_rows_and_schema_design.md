# SQLite
## Tables, Rows, and Schema Design

### Overview
La conception de schémas dans SQLite repose sur des mécanismes de stockage physiques très spécifiques qui diffèrent des SGBDR traditionnels. Bien que SQLite supporte la syntaxe SQL standard pour la création de tables, la structure interne des lignes et l'utilisation de clés primaires spéciales ont un impact direct sur l'espace disque et les performances des requêtes [1] [2].

### Core Concepts and Terminology
* **rowid** : Un entier signé de 64 bits généré automatiquement par SQLite pour identifier de manière unique chaque ligne dans une table standard [1] [3]. Par défaut, toutes les tables SQLite sont des tables "rowid" [1].
* **INTEGER PRIMARY KEY** : Si une colonne est déclarée exactement avec ce type, elle devient un alias direct du `rowid` physique, permettant des recherches extrêmement rapides [1] [3].
* **WITHOUT ROWID** : Une option de table moderne qui supprime le `rowid` automatique et stocke les données directement indexées par la clé primaire définie par l'utilisateur, optimisant l'espace et les performances pour certaines structures [1] [4].
* **Record Format (Format d'enregistrement)** : La manière dont SQLite sérialise les valeurs d'une ligne en un seul bloc binaire pour le stocker dans une page B-Tree [1].

### Table Types and Row Storage

#### Tables standards (Tables "rowid")
Dans une table SQLite par défaut, les données sont organisées sous forme de **Table B-Tree** [1] [5]. La clé de recherche dans cet arbre est le `rowid` [3].
* Si vous définissez une colonne comme `INTEGER PRIMARY KEY`, SQLite n'alloue pas d'espace disque supplémentaire pour cette colonne. Au lieu de cela, elle sert d'alias pour le `rowid` physique [1].
* Les recherches basées sur le `rowid` (ou la colonne `INTEGER PRIMARY KEY`) s'effectuent par recherche dichotomique directe dans le B-Tree de la table, ce qui est l'opération de recherche la plus rapide possible dans SQLite (complexité $O(\log N)$) [3].
* **AUTOINCREMENT** : Par défaut, SQLite réutilise les valeurs de `rowid` des lignes supprimées pour les nouvelles insertions si le compteur atteint sa valeur maximale. L'utilisation du mot-clé `AUTOINCREMENT` force SQLite à utiliser un algorithme strict qui garantit que chaque nouveau `rowid` est strictement supérieur à tous les `rowid` ayant jamais existé dans cette table (en stockant l'état dans une table système cachée `sqlite_sequence`) [1].

#### Tables WITHOUT ROWID
Introduites pour optimiser les performances, les tables `WITHOUT ROWID` modifient le modèle de stockage [1] [4]. Elles sont déclarées en ajoutant `WITHOUT ROWID` à la fin de l'instruction `CREATE TABLE` :

```sql
CREATE TABLE user_sessions(
    session_id TEXT PRIMARY KEY,
    user_id INTEGER,
    login_time TEXT
) WITHOUT ROWID;
```

Dans une table `WITHOUT ROWID` :
* Les données sont stockées sous forme d'**Index B-Tree** [1] [5]. La clé de l'arbre est la clé primaire définie par l'utilisateur (ici `session_id`) [4].
* Il n'y a pas de `rowid` caché. Cela permet d'économiser 8 octets par ligne et d'éviter une étape de recherche dichotomique supplémentaire (lookup) lors des recherches par clé primaire [4].
* Elles sont particulièrement recommandées pour les tables d'association (jointures many-to-many) ou les tables dont la clé primaire naturelle est une chaîne de caractères ou une clé composite [1] [4].

### Le Format d'Enregistrement (Record Format)
SQLite utilise un format de sérialisation hautement compact pour stocker les lignes de données sur le disque [1]. Chaque enregistrement se compose d'un en-tête et d'un corps de données.
* **L'en-tête** contient une liste de "types de série" (Serial Types) codés sous forme de nombres entiers variables (varints) [1]. Ces codes indiquent le type et la longueur physique de chaque colonne stockée dans le corps de données.
* **Le corps** contient les valeurs physiques brutes collées les unes après les autres sans aucun espace vide [1].

Cette conception permet à SQLite de ne consommer presque aucun espace disque inutile pour les valeurs nulles ou les petits entiers (par exemple, la valeur entière `0` ou `1` ne consomme aucun octet dans le corps de données, car son état est entièrement codé dans le type de série de l'en-tête) [1].

### Best Practices and Schema Design
* **Toujours définir un alias `rowid`** : Sauf cas spécifique nécessitant une table `WITHOUT ROWID`, déclarez toujours votre clé primaire numérique sous la forme exacte `id INTEGER PRIMARY KEY` [1] [3]. Évitez les variantes comme `id INT PRIMARY KEY` ou `id BIGINT PRIMARY KEY`, qui créent un index secondaire supplémentaire et dégradent les performances.
* **Éviter `AUTOINCREMENT` sauf nécessité absolue** : L'utilisation de `AUTOINCREMENT` ajoute une surcharge de performance à chaque insertion car SQLite doit lire et mettre à jour la table système `sqlite_sequence` [1]. Dans 99 % des cas, le comportement par défaut de génération automatique de `rowid` séquentiel non réutilisé immédiatement est amplement suffisant.
* **Utiliser `WITHOUT ROWID` pour les tables composites** : Pour les tables de liaison (ex: `CREATE TABLE user_roles (user_id INT, role_id INT, PRIMARY KEY(user_id, role_id))`), l'utilisation de `WITHOUT ROWID` est idéale car elle élimine le `rowid` inutile et stocke les données de manière groupée par la clé composite [4].

### Common Mistakes
* **Abuser de `WITHOUT ROWID`** : Croire que les tables `WITHOUT ROWID` sont toujours plus rapides. Pour les tables contenant de grandes lignes de données ou fréquemment accédées via des index secondaires, les tables `WITHOUT ROWID` peuvent en réalité consommer plus de mémoire et s'avérer plus lentes que les tables standard.
* **Ignorer la table `sqlite_sequence`** : Tenter de modifier manuellement la table `sqlite_sequence` pour réinitialiser les compteurs d'auto-incrémentation sans comprendre les impacts sur l'intégrité référentielle des données existantes.

### References
[1] Database File Format. https://sqlite.org/fileformat.html  
[2] Appropriate Uses For SQLite. https://sqlite.org/whentouse.html  
[3] Query Planning (Searching). https://sqlite.org/queryplanner.html  
[4] WITHOUT ROWID Tables. https://sqlite.org/withoutrowid.html  
[5] Exploring SQLite's Internals. https://www.bswanson.dev/blog/exploring-sqlite-internals/
