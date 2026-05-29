# DuckDB
## Data Types and Schema Design

### Overview

DuckDB, en tant que système de gestion de base de données analytique embarqué et orienté colonne, met un accent particulier sur l'efficacité du traitement des données. La **conception des types de données** et du **schéma** est fondamentale pour optimiser les performances et l'utilisation des ressources. Contrairement aux bases de données transactionnelles (OLTP) où la normalisation est souvent privilégiée, DuckDB, optimisé pour les charges de travail analytiques (OLAP), bénéficie grandement d'une sélection judicieuse des types de données et d'une structure de schéma adaptée à l'analyse de grands volumes de données [1].

Une compréhension approfondie des types de données disponibles et des principes de conception de schéma permet aux utilisateurs de DuckDB de maximiser la vitesse d'exécution des requêtes, de minimiser l'empreinte mémoire et disque, et d'assurer l'intégrité des données. DuckDB est un système fortement typé, ce qui signifie que chaque colonne possède un type unique et constant sur toute sa longueur, garantissant ainsi la cohérence et l'efficacité du traitement [2].

### Core Concepts

Les concepts fondamentaux des types de données et de la conception de schémas dans DuckDB reposent sur plusieurs piliers essentiels à son architecture OLAP. Premièrement, la **typisation forte** (strongly typed) assure que chaque colonne d'une table est associée à un type de données spécifique, ce qui permet à DuckDB d'appliquer des optimisations de stockage et de traitement très efficaces. Deuxièmement, la distinction entre les **types de données généraux** (General-Purpose Data Types) et les **types imbriqués/composites** (Nested / Composite Types) offre une flexibilité pour modéliser des données de complexité variable [2].

Les types de données généraux incluent les numériques, les chaînes de caractères, les booléens, les dates et heures, tandis que les types imbriqués comme `ARRAY`, `LIST`, `MAP`, `STRUCT` et `UNION` permettent de représenter des structures de données plus complexes directement au sein des colonnes. Cette capacité à gérer des structures imbriquées est particulièrement avantageuse pour l'intégration avec des formats de données modernes comme JSON ou Parquet, réduisant ainsi la nécessité de dénormaliser les données avant l'ingestion [1].

La **conception de schéma** dans DuckDB ne se limite pas à la simple définition des colonnes et de leurs types. Elle englobe également l'application de **contraintes** (bien que leur impact sur les performances doive être considéré), l'organisation des objets de la base de données en **schémas logiques** (namespaces), et la prise en compte des implications de performance liées au choix des types de données. Une conception de schéma efficace dans DuckDB vise à aligner la structure des données avec les modèles d'accès aux requêtes analytiques, en tirant parti de son architecture orientée colonne et de ses optimisations internes [3].

### Terminology

Pour une compréhension approfondie des types de données et de la conception de schémas dans DuckDB, il est essentiel de maîtriser la terminologie spécifique. Voici un glossaire des termes clés :

> **Type de Données (Data Type)** : Attribut qui spécifie le type d'informations qu'une colonne peut contenir (par exemple, entier, texte, date). DuckDB est un système fortement typé, ce qui signifie que chaque colonne a un type défini et constant [2].

> **Schéma (Schema)** : Dans DuckDB, un schéma est un conteneur logique pour organiser les objets de la base de données tels que les tables et les vues. Le schéma par défaut est `main` [4].

> **Type Général (General-Purpose Type)** : Catégorie de types de données fondamentaux comme les entiers, les flottants, les booléens, les chaînes de caractères, les dates et les horodatages [1].

> **Type Imbriqué/Composite (Nested / Composite Type)** : Types de données permettant de stocker des structures complexes au sein d'une seule colonne, tels que les tableaux (`ARRAY`), les listes (`LIST`), les mappages (`MAP`), les structures (`STRUCT`) et les unions (`UNION`) [1].

> **Contrainte (Constraint)** : Règle appliquée à une colonne ou à un ensemble de colonnes pour limiter les valeurs qui peuvent être stockées, garantissant ainsi l'intégrité des données (par exemple, `PRIMARY KEY`, `NOT NULL`) [3].

> **Vectorisation (Vectorization)** : Technique d'exécution de requêtes où les opérations sont appliquées à des blocs de données (vecteurs) plutôt qu'à des lignes individuelles, améliorant considérablement les performances analytiques [5].

> **Stockage en Colonnes (Columnar Storage)** : Méthode de stockage des données où les valeurs de chaque colonne sont stockées contiguës, optimisant l'accès pour les requêtes analytiques qui ne nécessitent qu'un sous-ensemble de colonnes [5].

#### Types de Données Généraux

DuckDB prend en charge une large gamme de types de données généraux, chacun adapté à des besoins spécifiques. Le choix approprié de ces types est crucial pour l'efficacité du stockage et de l'exécution des requêtes [1].

| Nom du Type | Alias | Description |
| :---------- | :---- | :---------- |
| **BIGINT** | INT8, LONG | Entier signé de huit octets. |
| **BIT** | BITSTRING | Chaîne de 1 et de 0. |
| **BLOB** | BYTEA, BINARY, VARBINARY | Données binaires de longueur variable. |
| **BIGNUM** | | Entier de longueur variable, pour des nombres très grands. |
| **BOOLEAN** | BOOL, LOGICAL | Booléen logique (vrai / faux). |
| **DATE** | | Date calendaire (année, mois, jour). |
| **DECIMAL(prec, scale)** | NUMERIC(prec, scale) | Nombre à virgule fixe avec une précision et une échelle données. |
| **DOUBLE** | FLOAT8 | Nombre à virgule flottante double précision (8 octets). |
| **FLOAT** | FLOAT4, REAL | Nombre à virgule flottante simple précision (4 octets). |
| **HUGEINT** | | Entier signé de seize octets. |
| **INTEGER** | INT4, INT, SIGNED | Entier signé de quatre octets. |
| **INTERVAL** | | Delta de date/heure. |
| **JSON** | | Objet JSON (via l'extension `json`). |
| **SMALLINT** | INT2, SHORT | Entier signé de deux octets. |
| **TIME** | | Heure du jour (sans fuseau horaire). |
| **TIMESTAMP WITH TIME ZONE** | TIMESTAMPTZ | Combinaison de date et d'heure avec fuseau horaire. |
| **TIMESTAMP** | DATETIME | Combinaison de date et d'heure. |
| **TINYINT** | INT1 | Entier signé d'un octet. |
| **UBIGINT** | | Entier non signé de huit octets. |
| **UHUGEINT** | | Entier non signé de seize octets. |
| **UINTEGER** | | Entier non signé de quatre octets. |
| **USMALLINT** | | Entier non signé de deux octets. |
| **UTINYINT** | | Entier non signé d'un octet. |
| **UUID** | | Type de données UUID. |
| **VARCHAR** | CHAR, BPCHAR, TEXT, STRING | Chaîne de caractères de longueur variable. |

#### Types de Données Imbriqués/Composites

DuckDB excelle dans la gestion des données semi-structurées grâce à ses types imbriqués. Ces types permettent de modéliser des hiérarchies de données complexes directement dans les colonnes, ce qui est particulièrement utile pour l'intégration avec des formats comme Parquet ou JSON [1].

| Nom du Type | Description | Règles d'utilisation en colonne | Exemple de construction | Exemple de DDL/CREATE |
| :---------- | :---------- | :------------------------------ | :--------------------- | :-------------------- |
| **ARRAY** | Séquence ordonnée et de longueur fixe de valeurs du même type. | Chaque ligne doit avoir le même type de données et le même nombre d'éléments. | `[1, 2, 3]` | `INTEGER[3]` |
| **LIST** | Séquence ordonnée de valeurs du même type, de longueur variable. | Chaque ligne doit avoir le même type de données, mais peut avoir un nombre d'éléments différent. | `[1, 2, 3]` | `INTEGER[]` |
| **MAP** | Dictionnaire de paires clé-valeur, où les clés et les valeurs peuvent être de types différents. | Les lignes peuvent avoir des clés différentes. Les clés sont sensibles à la casse. | `map([1, 2], ['a', 'b'])` | `MAP(INTEGER, VARCHAR)` |
| **STRUCT** | Dictionnaire de valeurs nommées, où chaque clé est une chaîne et les valeurs peuvent être de types différents. | Chaque ligne doit avoir les mêmes clés. Les clés sont insensibles à la casse. | `{'i': 42, 'j': 'a'}` | `STRUCT(i INTEGER, j VARCHAR)` |
| **UNION** | Union de plusieurs types de données alternatifs, stockant l'un d'eux à la fois. | Les lignes peuvent être définies sur différents types membres de l'union. | `union_value(num := 2)` | `UNION(num INTEGER, text VARCHAR)` |
| **VARIANT** | Type semi-structuré où chaque valeur est autonome avec ses propres informations de type. | Chaque ligne peut contenir une valeur d'un type différent. | `42::VARIANT` | `VARIANT` |

Les types imbriqués peuvent être arbitrairement imbriqués à n'importe quelle profondeur, tant que les règles de type sont respectées. Par exemple, il est possible d'avoir un `STRUCT` contenant des `LIST` ou une `LIST` d' `UNION` [1].

### Internal Architecture

L'architecture interne de DuckDB est spécifiquement conçue pour l'analyse de données OLAP, ce qui influence directement la manière dont les types de données et les schémas sont gérés. Au cœur de cette architecture se trouve un **moteur d'exécution vectorisé et en colonne** [5]. Cela signifie que DuckDB traite les données par blocs de colonnes (vecteurs) plutôt que ligne par ligne, ce qui est particulièrement efficace pour les opérations analytiques qui accèdent à un sous-ensemble de colonnes sur de nombreuses lignes.

Le choix des types de données a un impact direct sur cette architecture. Des types de données compacts et de largeur fixe (comme `INTEGER` ou `DATE`) permettent une meilleure compression et un traitement plus rapide au sein des vecteurs. Les types de données de longueur variable (comme `VARCHAR` ou `BLOB`) nécessitent une gestion plus complexe de la mémoire et peuvent réduire l'efficacité de la vectorisation si leur utilisation n'est pas optimisée. DuckDB utilise des techniques de compression comme le *bit-packing* pour les petites valeurs, même stockées dans des types plus grands, mais la consommation de mémoire en cours de traitement reste influencée par le type choisi [3].

L'intégration de DuckDB avec des formats de données externes comme **Apache Arrow** et **Parquet** est également un aspect clé de son architecture. Ces formats sont intrinsèquement orientés colonne et supportent des types de données complexes, ce qui permet à DuckDB d'effectuer des lectures 
et des traitements **zero-copy** avec ces sources, tirant parti de leurs métadonnées de schéma pour une ingestion et une exécution de requêtes efficaces [6].

### Query Execution Behavior

Le comportement d'exécution des requêtes dans DuckDB est intrinsèquement lié à la nature des types de données et à la conception du schéma. Grâce à son moteur vectorisé, DuckDB charge des blocs de données en mémoire et applique des opérations sur ces blocs. Le choix des types de données influence directement la taille de ces blocs et la rapidité avec laquelle les opérations peuvent être exécutées.

Les types de données numériques de largeur fixe, par exemple, permettent des calculs arithmétiques et des comparaisons extrêmement rapides. En revanche, les opérations sur des chaînes de caractères (`VARCHAR`) ou des types imbriqués peuvent être plus coûteuses en raison de leur nature de longueur variable et de la complexité de leur structure. DuckDB optimise ces opérations en utilisant des algorithmes spécialisés et en tirant parti des capacités SIMD (Single Instruction, Multiple Data) des processeurs [5].

La conception du schéma, notamment l'utilisation de contraintes, peut également affecter l'exécution des requêtes. Bien que DuckDB supporte les contraintes comme `PRIMARY KEY` et `FOREIGN KEY`, leur objectif principal est l'intégrité des données. Pour les charges de travail analytiques, l'indexation (qui peut être implicite via les clés primaires) peut accélérer les jointures et les filtres, mais doit être utilisée judicieusement car elle ajoute un coût à l'ingestion et à la modification des données [3].

### Storage Behavior

Le comportement de stockage de DuckDB est un pilier de ses performances analytiques. En tant que base de données orientée colonne, DuckDB stocke les données de chaque colonne de manière contiguë sur le disque. Cette approche est hautement optimisée pour les requêtes analytiques qui accèdent souvent à un petit nombre de colonnes sur un grand nombre de lignes, minimisant ainsi les E/S disque [5].

Le choix des types de données a un impact significatif sur le stockage physique. Les types de données plus petits et de largeur fixe occupent moins d'espace disque et de mémoire. DuckDB applique également diverses techniques de compression adaptées aux types de données. Par exemple, les entiers peuvent bénéficier du *bit-packing*, tandis que les chaînes de caractères peuvent être compressées différemment. L'utilisation de types de données appropriés permet de réduire la taille des fichiers de base de données et d'améliorer les performances d'E/S [3].

Les types imbriqués sont stockés de manière à permettre un accès efficace aux éléments individuels sans avoir à désérialiser l'intégralité de la structure. Cela est crucial pour les performances lors de l'interrogation de données semi-structurées. DuckDB gère également le **MVCC (Multi-Version Concurrency Control)** de manière optimisée pour les opérations en vrac, ce qui garantit la cohérence des données tout en permettant des lectures concurrentes efficaces [7].

### Performance Model

Le modèle de performance de DuckDB repose sur plusieurs principes fondamentaux qui sont directement influencés par le choix des types de données et la conception du schéma :

1.  **Traitement Vectorisé et en Colonnes** : En traitant les données par blocs de colonnes, DuckDB minimise les accès mémoire et maximise l'utilisation du cache CPU. Des types de données homogènes et compacts dans une colonne permettent des opérations vectorisées plus efficaces [5].
2.  **Compression Efficace** : La nature orientée colonne et la connaissance des types de données permettent à DuckDB d'appliquer des algorithmes de compression très efficaces. Moins de données à lire du disque signifie des E/S plus rapides et une meilleure utilisation de la bande passante mémoire [3].
3.  **Minimisation des Copies de Données (Zero-Copy)** : L'intégration avec des formats comme Parquet et Apache Arrow permet à DuckDB de lire les données directement dans des structures mémoire compatibles avec son moteur d'exécution, évitant ainsi des copies coûteuses et améliorant la performance [6].
4.  **Optimisation du Compilateur de Requêtes** : DuckDB utilise un compilateur de requêtes qui génère du code machine optimisé pour les opérations spécifiques aux types de données. Cela réduit la surcharge d'interprétation et permet une exécution plus rapide [5].
5.  **Gestion de la Mémoire** : Une sélection judicieuse des types de données réduit l'empreinte mémoire des tables, ce qui permet à DuckDB de garder plus de données en mémoire et de réduire la nécessité de paginer vers le disque. Pour les environnements contraints en mémoire, l'utilisation de types plus petits (`TINYINT` au lieu de `INTEGER`) peut avoir un impact significatif [3].

En résumé, un schéma bien conçu avec des types de données appropriés est essentiel pour exploiter pleinement le modèle de performance de DuckDB, en réduisant la consommation de ressources et en accélérant l'exécution des requêtes analytiques.

### Common Workflows

La gestion des types de données et la conception de schémas sont au cœur de nombreux flux de travail courants avec DuckDB, qu'il s'agisse d'ingestion de données, de transformation ou d'analyse. Voici quelques exemples pratiques illustrant l'utilisation des types de données et la création de schémas.

#### 1. Création de Table avec Types de Données Spécifiques

Lors de la création de tables, il est crucial de définir les types de données les plus appropriés pour chaque colonne afin d'optimiser le stockage et les performances. Cet exemple montre comment créer une table pour stocker des données de capteurs.

```sql
CREATE TABLE sensor_data (
    sensor_id INTEGER PRIMARY KEY, -- Identifiant unique du capteur
    timestamp TIMESTAMP,           -- Horodatage de la mesure
    temperature DECIMAL(5, 2),     -- Température avec 2 décimales
    humidity TINYINT,              -- Humidité en pourcentage (0-100)
    location VARCHAR,              -- Localisation du capteur
    readings LIST<DOUBLE>          -- Liste des lectures brutes (type imbriqué)
);
```

Dans cet exemple, `INTEGER` est utilisé pour l'ID, `TIMESTAMP` pour la date et l'heure, `DECIMAL(5,2)` pour une température précise, `TINYINT` pour l'humidité afin d'économiser de l'espace, et `VARCHAR` pour la localisation. Le type `LIST<DOUBLE>` illustre l'utilisation d'un type imbriqué pour stocker plusieurs lectures dans une seule cellule, ce qui est efficace pour les données semi-structurées.

#### 2. Ingestion de Données depuis un Fichier Parquet avec Détection Automatique

DuckDB excelle dans l'ingestion de données depuis des formats de fichiers colonnaires comme Parquet. Il peut souvent déduire les types de données et le schéma automatiquement, mais il est bon de comprendre comment cela fonctionne.

```python
import duckdb
import pandas as pd

### Créer un DataFrame Pandas pour l'exemple
data = {
    'id': [1, 2, 3],
    'name': ['Alice', 'Bob', 'Charlie'],
    'age': [30, 24, 35],
    'is_active': [True, False, True],
    'tags': [['python', 'sql'], ['data'], []] # Colonne avec type LIST
}
df = pd.DataFrame(data)

### Écrire le DataFrame dans un fichier Parquet
df.to_parquet('users.parquet', index=False)

### Connecter à DuckDB
con = duckdb.connect(database=':memory:', read_only=False)

### Lire le fichier Parquet directement. DuckDB déduit le schéma.
### On peut inspecter le schéma déduit avec DESCRIBE
con.execute("CREATE TABLE users AS SELECT * FROM 'users.parquet';")
print(con.execute("DESCRIBE users;").fetchdf())

### Exemple de requête sur la table créée
print(con.execute("SELECT name, age FROM users WHERE 'python' = ANY(tags);").fetchdf())

con.close()
```

DuckDB déduit automatiquement les types de données (`BIGINT`, `VARCHAR`, `BIGINT`, `BOOLEAN`, `LIST<VARCHAR>`) à partir du fichier Parquet. Cela simplifie l'ingestion, mais une vérification du schéma déduit est toujours une bonne pratique pour s'assurer qu'il correspond aux attentes et aux optimisations souhaitées.

#### 3. Modification de Schéma (ALTER TABLE)

Les schémas peuvent évoluer. DuckDB supporte les opérations `ALTER TABLE` pour modifier la structure des tables existantes, comme l'ajout de colonnes ou la modification de types (avec certaines restrictions).

```sql
-- Ajouter une nouvelle colonne
ALTER TABLE sensor_data ADD COLUMN status VARCHAR DEFAULT 'operational';

-- Modifier le type d'une colonne (si compatible, ex: SMALLINT vers INTEGER)
-- ATTENTION: La modification de type peut échouer si les données existantes ne sont pas compatibles.
-- ALTER TABLE sensor_data ALTER COLUMN humidity TYPE INTEGER;

-- Renommer une colonne
ALTER TABLE sensor_data RENAME COLUMN location TO sensor_location;
```

Ces opérations permettent d'adapter le schéma aux besoins changeants sans avoir à recréer entièrement la table, bien qu'il soit important de planifier ces changements, surtout pour les tables volumineuses.

### Best Practices

Une conception de schéma efficace et un choix judicieux des types de données sont primordiaux pour exploiter pleinement les capacités de DuckDB. Voici les meilleures pratiques à adopter :

1.  **Choisir le Type de Données le Plus Restrictif** : Utilisez le type de données le plus petit et le plus précis qui peut contenir vos données. Par exemple, utilisez `TINYINT` pour des valeurs entre -128 et 127 plutôt que `INTEGER` si le domaine de valeurs le permet. Cela réduit l'empreinte mémoire et disque, et améliore les performances de traitement [3].
2.  **Éviter les Chaînes de Caractères pour les Valeurs Numériques** : Ne représentez jamais des valeurs numériques (comme des identifiants ou des codes) sous forme de chaînes de caractères (`VARCHAR`) si vous comptez effectuer des opérations numériques ou des jointures sur celles-ci. Les opérations sur les chaînes sont plus lentes et consomment plus de ressources [3].
3.  **Utiliser les Types de Date/Heure Appropriés** : Pour les données temporelles, privilégiez `DATE`, `TIME`, `TIMESTAMP` ou `TIMESTAMP WITH TIME ZONE` plutôt que `VARCHAR`. Ces types sont optimisés pour les opérations temporelles et permettent des comparaisons et des agrégations efficaces [3].
4.  **Exploiter les Types Imbriqués pour les Données Semi-Structurées** : Pour les données qui ont une structure interne (listes, objets JSON), utilisez les types `LIST`, `STRUCT`, `MAP` ou `UNION`. Cela permet de stocker les données de manière native et d'éviter une dénormalisation excessive ou l'utilisation de `VARCHAR` pour stocker du JSON brut, ce qui simplifie les requêtes et améliore les performances [1].
5.  **Minimiser l'Utilisation des Contraintes Non Essentielles** : Bien que DuckDB supporte les contraintes (`PRIMARY KEY`, `FOREIGN KEY`), elles sont principalement destinées à l'intégrité des données. Pour les charges de travail purement analytiques où l'intégrité est gérée en amont, leur utilisation peut ajouter une surcharge sans bénéfice significatif en performance [3].
6.  **Aligner le Schéma avec les Modèles d'Accès aux Requêtes** : Concevez votre schéma en fonction des requêtes analytiques les plus fréquentes. Si certaines colonnes sont souvent utilisées ensemble, envisagez de les regrouper. Si des colonnes sont rarement utilisées, assurez-vous qu'elles n'impactent pas négativement les performances des requêtes courantes.
7.  **Utiliser `CREATE SCHEMA` pour l'Organisation** : Pour les projets plus importants, utilisez la commande `CREATE SCHEMA` pour organiser vos tables et vues en groupes logiques. Cela améliore la maintenabilité et la clarté du modèle de données [4].

### Common Mistakes

Ignorer les principes de conception de schéma et de choix de types de données peut entraîner des problèmes de performance et de gestion des ressources dans DuckDB. Voici les erreurs courantes à éviter :

| Erreur Courante | Impact sur la Performance | Meilleure Pratique / Correction |
| :-------------- | :------------------------ | :------------------------------ |
| **Utiliser `VARCHAR` pour tout** | Augmentation significative de l'espace de stockage et de la mémoire, ralentissement des opérations de filtrage, jointure et agrégation. | Choisir le type de données le plus spécifique et le plus restrictif (`INTEGER`, `DATE`, `DECIMAL`, etc.) [3]. |
| **Ignorer les types numériques non signés** | Utilisation de types signés (`INTEGER`) pour des valeurs qui sont toujours positives, gaspillant potentiellement de l'espace et de la mémoire. | Utiliser `UINTEGER`, `UBIGINT`, etc., lorsque les valeurs sont garanties positives. |
| **Négliger les types imbriqués** | Stocker des données semi-structurées comme des chaînes JSON, nécessitant un parsing coûteux à chaque requête. | Utiliser `LIST`, `STRUCT`, `MAP` pour modéliser les données complexes de manière native [1]. |
| **Définir des contraintes excessives** | Surcharge lors de l'ingestion de données et des modifications, sans bénéfice tangible pour les requêtes analytiques. | N'utiliser les contraintes que lorsque l'intégrité des données est une exigence critique et non gérée en amont [3]. |
| **Ne pas optimiser les types pour la mémoire** | Dans les environnements contraints en mémoire, l'utilisation de types trop larges peut entraîner des erreurs de mémoire insuffisante. | Réduire la taille des types de données autant que possible pour les colonnes volumineuses [3]. |
| **Mauvaise gestion de la sensibilité à la casse** | Des erreurs inattendues ou des résultats incorrects lors de l'interrogation de `MAP` ou `STRUCT` si la sensibilité à la casse n'est pas comprise. | Se rappeler que les clés de `MAP` sont sensibles à la casse, tandis que celles de `STRUCT` et `UNION` sont insensibles [1]. |

### Advanced Techniques

DuckDB offre plusieurs techniques avancées pour optimiser l'utilisation des types de données et la conception de schémas, permettant aux utilisateurs expérimentés de pousser encore plus loin les performances et la flexibilité.

1.  **Utilisation des Types `UNION` et `VARIANT` pour la Flexibilité Schématique** :
    Les types `UNION` et `VARIANT` sont particulièrement utiles pour gérer des données dont le schéma est évolutif ou hétérogène. `UNION` permet à une colonne de stocker des valeurs de plusieurs types prédéfinis, tandis que `VARIANT` offre une flexibilité maximale en permettant à chaque valeur d'avoir son propre type. Cela est puissant pour l'ingestion de données semi-structurées sans nécessiter une transformation rigide en amont. Cependant, l'accès aux données `VARIANT` peut être moins performant que les types fortement typés, car il nécessite une inspection du type à l'exécution [1].

    ```sql
    -- Exemple d'utilisation de UNION
    CREATE TABLE mixed_data (
        id INTEGER,
        value UNION(int_val INTEGER, str_val VARCHAR, bool_val BOOLEAN)
    );

    INSERT INTO mixed_data VALUES (1, union_value(int_val := 42));
    INSERT INTO mixed_data VALUES (2, union_value(str_val := 'hello'));
    INSERT INTO mixed_data VALUES (3, union_value(bool_val := TRUE));

    SELECT id, value.int_val, value.str_val, value.bool_val FROM mixed_data;
    ```

2.  **Optimisation des Types Imbriqués pour les Données JSON** :
    Bien que DuckDB supporte un type `JSON` via une extension, l'utilisation de `STRUCT` et `LIST` peut souvent être plus performante pour des structures JSON connues et répétitives. En décomposant le JSON en types imbriqués natifs de DuckDB, on peut bénéficier des optimisations vectorisées et du stockage en colonnes pour un accès plus rapide aux champs spécifiques, évitant le coût du parsing JSON à chaque requête.

    ```sql
    -- Stockage de données JSON optimisé avec STRUCT et LIST
    CREATE TABLE products (
        product_id INTEGER,
        details STRUCT(name VARCHAR, price DECIMAL(10, 2), tags LIST<VARCHAR>)
    );

    INSERT INTO products VALUES (1, {'name': 'Laptop', 'price': 1200.00, 'tags': ['electronics', 'computer']});
    INSERT INTO products VALUES (2, {'name': 'Mouse', 'price': 25.50, 'tags': ['electronics']});

    SELECT product_id, details.name, details.price FROM products WHERE 'electronics' = ANY(details.tags);
    ```

3.  **Gestion des Contraintes et Index pour les Petites Tables de Dimension** :
    Pour les tables de dimension plus petites qui sont fréquemment jointes, l'utilisation de `PRIMARY KEY` et d'index peut améliorer les performances des jointures. Bien que DuckDB soit optimisé pour les scans complets, les index peuvent offrir un avantage pour des lookups spécifiques ou des jointures sur des colonnes à faible cardinalité [3].

    ```sql
    CREATE TABLE categories (
        category_id INTEGER PRIMARY KEY,
        category_name VARCHAR UNIQUE
    );

    INSERT INTO categories VALUES (1, 'Electronics');
    INSERT INTO categories VALUES (2, 'Books');
    ```

4.  **Typecasting et Cohérence des Données** :
    DuckDB permet le *typecasting* implicite et explicite entre de nombreux types. Comprendre les règles de conversion est crucial pour éviter les erreurs et garantir la cohérence des données. Le *typecasting* explicite (`CAST(expression AS type)`) est recommandé pour la clarté et pour forcer des conversions spécifiques, surtout lors de l'ingestion de données provenant de sources hétérogènes [1].

    ```sql
    SELECT CAST('2023-01-01' AS DATE) AS my_date;
    SELECT '123'::INTEGER + 1 AS result;
    ```

Ces techniques avancées, lorsqu'elles sont appliquées judicieusement, peuvent débloquer des niveaux de performance et de flexibilité supplémentaires dans vos applications DuckDB.

### Real-World Examples

Les types de données et la conception de schémas de DuckDB trouvent des applications concrètes dans divers scénarios du monde réel, en particulier dans les domaines de l'analyse de données, de l'ingénierie des données et des architectures d'agents locaux.

1.  **Analyse de Logs et de Données d'Événements** :
    Dans les systèmes de surveillance et d'observabilité, les logs et les événements sont souvent générés en grand volume avec des structures semi-structurées (JSON). DuckDB peut ingérer ces données directement depuis des fichiers Parquet ou CSV, en utilisant des types `STRUCT` et `LIST` pour représenter les champs imbriqués. Par exemple, une table de logs pourrait avoir une colonne `event_details STRUCT(level VARCHAR, message VARCHAR, user_id INTEGER, tags LIST<VARCHAR>)`.

    ```sql
    -- Exemple de table de logs
    CREATE TABLE application_logs (
        log_time TIMESTAMP,
        service_name VARCHAR,
        event_details STRUCT(level VARCHAR, message VARCHAR, user_id INTEGER, tags LIST<VARCHAR>)
    );

    -- Ingestion de données de log (exemple simplifié)
    INSERT INTO application_logs VALUES (
        '2023-05-29 10:00:00',
        'auth_service',
        {'level': 'INFO', 'message': 'User login successful', 'user_id': 123, 'tags': ['security', 'login']}
    );

    SELECT service_name, event_details.message FROM application_logs WHERE event_details.level = 'ERROR';
    ```

2.  **Traitement de Données Financières** :
    Les données financières nécessitent une grande précision. L'utilisation du type `DECIMAL(prec, scale)` est essentielle pour éviter les erreurs d'arrondi inhérentes aux types à virgule flottante (`FLOAT`, `DOUBLE`). Pour les séries temporelles de transactions, des colonnes `TIMESTAMP` et `DECIMAL` sont couramment utilisées.

    ```sql
    -- Exemple de table de transactions financières
    CREATE TABLE financial_transactions (
        transaction_id UUID,
        transaction_time TIMESTAMP,
        amount DECIMAL(18, 4),
        currency VARCHAR(3),
        sender_account VARCHAR,
        receiver_account VARCHAR
    );

    -- Calcul du solde total
    SELECT SUM(amount) FROM financial_transactions WHERE currency = 'USD';
    ```

3.  **Analyse de Données Géospatiales (avec extension)** :
    Bien que non natif dans le noyau, DuckDB peut être étendu pour gérer des types de données géospatiales (par exemple, via l'extension `spatial`). La conception de schémas inclurait alors des colonnes pour les coordonnées (`DOUBLE`), des identifiants géométriques (`INTEGER` ou `UUID`), et potentiellement des types `BLOB` pour stocker des représentations binaires de géométries.

4.  **Architectures IA et Agents Locaux** :
    Dans les architectures d'IA et d'agents locaux, DuckDB est souvent utilisé comme base de données embarquée pour stocker des embeddings vectoriels, des métadonnées de modèles, ou des historiques d'interactions. Les types `LIST<FLOAT>` ou `ARRAY<FLOAT>` peuvent être utilisés pour stocker des vecteurs d'embeddings, tandis que `STRUCT` peut contenir des métadonnées complexes sur les modèles ou les requêtes des agents.

    ```sql
    -- Exemple de stockage d'embeddings pour la recherche sémantique
    CREATE TABLE document_embeddings (
        document_id INTEGER PRIMARY KEY,
        text_content VARCHAR,
        embedding LIST<FLOAT> -- Vecteur d'embedding de dimension N
    );

    -- Insertion d'un document avec son embedding (exemple simplifié)
    INSERT INTO document_embeddings VALUES (
        1,
        'DuckDB est une base de données analytique rapide.',
        [0.1, 0.2, 0.3, ..., 0.N] -- Représentation vectorielle du texte
    );

    -- Recherche de documents similaires (nécessiterait une fonction de similarité vectorielle)
    -- SELECT document_id FROM document_embeddings ORDER BY vector_similarity(embedding, [query_embedding]) DESC LIMIT 5;
    ```

Ces exemples démontrent la polyvalence de DuckDB et l'importance d'une conception de schéma réfléchie pour répondre aux exigences de performance et de fonctionnalité des applications modernes.

### Performance Considerations

Les considérations de performance dans DuckDB sont intimement liées au choix des types de données et à la conception du schéma. Pour maximiser les performances, il est essentiel de garder à l'esprit les points suivants :

1.  **Impact des Types de Données sur la Mémoire et le CPU** : Les types de données plus petits et de largeur fixe (par exemple, `TINYINT`, `SMALLINT`, `INTEGER`) consomment moins de mémoire et permettent des opérations CPU plus rapides grâce à une meilleure utilisation du cache et des instructions vectorielles. Les types de longueur variable (`VARCHAR`, `BLOB`) ou les types imbriqués (`LIST`, `STRUCT`) peuvent entraîner une surcharge si leur utilisation n'est pas optimisée, car ils nécessitent une gestion plus complexe de la mémoire et peuvent réduire l'efficacité de la vectorisation [3].
2.  **Compression des Données** : DuckDB utilise des techniques de compression avancées, notamment le *bit-packing* pour les entiers. Un choix de types de données approprié permet une meilleure compression, réduisant ainsi la taille des données sur disque et en mémoire, ce qui accélère les lectures et les traitements [3].
3.  **Coût des Conversions de Type (Typecasting)** : Les conversions implicites ou explicites entre types de données peuvent introduire une surcharge de performance. Il est préférable de stocker les données dans le type natif le plus approprié pour éviter des conversions répétées lors de l'exécution des requêtes [1].
4.  **Impact des Contraintes et Index** : Bien que les contraintes (`PRIMARY KEY`, `UNIQUE`) et les index puissent accélérer les opérations de recherche et de jointure sur des tables de petite taille ou des colonnes à faible cardinalité, ils ajoutent une surcharge lors de l'ingestion et de la modification des données. Pour les grandes tables analytiques, l'avantage des index est souvent compensé par le coût de leur maintenance [3].
5.  **Performance des Types Imbriqués** : Les types imbriqués sont puissants pour modéliser des données complexes, mais leur performance dépend de la manière dont ils sont interrogés. L'accès à des éléments spécifiques au sein d'un `STRUCT` ou d'une `LIST` est optimisé, mais des opérations complexes sur des structures très profondes peuvent être plus coûteuses. Il est souvent plus performant d'extraire les données imbriquées dans des colonnes séparées si elles sont fréquemment utilisées dans des filtres ou des jointures.

### Scalability Considerations

DuckDB est une base de données embarquée, ce qui signifie qu'elle est conçue pour fonctionner au sein de l'application qui l'utilise, plutôt que comme un serveur indépendant. Cette architecture a des implications spécifiques en matière de scalabilité :

1.  **Scalabilité Verticale** : La scalabilité de DuckDB est principalement verticale, c'est-à-dire qu'elle dépend des ressources (CPU, RAM, stockage) de la machine sur laquelle elle s'exécute. Un schéma bien conçu avec des types de données optimisés permet à DuckDB de gérer des volumes de données plus importants et des requêtes plus complexes sur une seule machine, en tirant le meilleur parti des ressources disponibles.
2.  **Gestion des Grands Volumes de Données** : DuckDB est capable de gérer des téraoctets de données en utilisant efficacement le stockage sur disque et en optimisant les E/S. Le choix de types de données compacts et l'utilisation de formats de fichiers externes comme Parquet (qui est déjà compressé et orienté colonne) sont cruciaux pour la scalabilité des données [6].
3.  **Intégration avec des Systèmes Distribués** : Bien que DuckDB ne soit pas une base de données distribuée en soi, elle peut s'intégrer dans des architectures distribuées en tant que moteur de traitement local. Par exemple, elle peut être utilisée pour traiter des sous-ensembles de données sur des nœuds individuels d'un cluster, ou pour des analyses rapides sur des données extraites de systèmes de stockage distribués. La capacité de DuckDB à lire directement des fichiers Parquet ou CSV depuis des systèmes de fichiers distribués (comme S3 via des extensions) facilite cette intégration.
4.  **Concurrence** : DuckDB est optimisé pour les charges de travail analytiques et gère la concurrence via MVCC (Multi-Version Concurrency Control), ce qui permet des lectures concurrentes sans blocage. Cependant, pour des scénarios de forte écriture concurrente, il est important de considérer l'impact sur les performances et l'intégrité des données.

### Reliability Considerations

La fiabilité des données dans DuckDB est assurée par plusieurs mécanismes, et la conception du schéma joue un rôle important :

1.  **Atomicité, Cohérence, Isolation, Durabilité (ACID)** : DuckDB est une base de données conforme aux propriétés ACID, garantissant la fiabilité des transactions. Cela signifie que les opérations sur les données sont atomiques, les données restent cohérentes, les transactions sont isolées les unes des autres, et les données sont durables même en cas de panne [7].
2.  **Contraintes d'Intégrité** : L'utilisation de contraintes (`NOT NULL`, `PRIMARY KEY`, `UNIQUE`, `FOREIGN KEY`) dans le schéma aide à maintenir l'intégrité des données en empêchant l'insertion de données invalides ou incohérentes. Bien que leur impact sur la performance doive être évalué, elles sont essentielles pour la fiabilité des données [3].
3.  **Récupération après Panne** : DuckDB utilise un mécanisme de journalisation (WAL - Write-Ahead Logging) pour assurer la durabilité des données. En cas de panne, la base de données peut être restaurée à un état cohérent. Une conception de schéma robuste contribue à la facilité de récupération.
4.  **Gestion des Erreurs de Type** : La typisation forte de DuckDB aide à prévenir les erreurs de données en amont en rejetant les valeurs qui ne correspondent pas au type de colonne défini. Cela contribue à la cohérence et à la fiabilité des données.

### Production Recommendations

Pour déployer DuckDB en production avec une conception de schéma et des types de données optimisés, considérez les recommandations suivantes :

1.  **Validation Rigoureuse du Schéma** : Avant la mise en production, validez minutieusement votre schéma pour vous assurer que les types de données sont les plus appropriés et que les contraintes nécessaires sont en place. Utilisez des jeux de données représentatifs pour tester les performances et l'intégrité.
2.  **Surveillance des Performances** : Mettez en place une surveillance continue des performances des requêtes et de l'utilisation des ressources (CPU, mémoire, disque). Cela vous permettra d'identifier rapidement les goulots d'étranglement liés à la conception du schéma ou au choix des types de données.
3.  **Gestion des Versions du Schéma** : Pour les applications en évolution, implémentez une stratégie de gestion des versions du schéma. Utilisez des outils de migration de schéma pour gérer les modifications de manière contrôlée et éviter les ruptures de compatibilité.
4.  **Optimisation des Fichiers Externes** : Si vous utilisez DuckDB pour interroger des fichiers externes (Parquet, CSV), assurez-vous que ces fichiers sont également optimisés. Par exemple, utilisez des types de données efficaces dans les fichiers Parquet et assurez-vous que les schémas sont cohérents.
5.  **Utilisation des Extensions** : DuckDB est extensible. Si votre cas d'usage nécessite des fonctionnalités spécifiques (par exemple, des types géospatiaux, des fonctions de hachage cryptographiques), explorez les extensions disponibles et intégrez-les de manière appropriée.
6.  **Documentation du Schéma** : Maintenez une documentation claire et à jour de votre schéma, y compris les types de données, les contraintes et les justifications des choix de conception. Cela facilite la maintenance et la collaboration.

### Official References

[1] DuckDB Documentation: Data Types Overview. `https://duckdb.org/docs/current/sql/data_types/overview.html`

[2] DuckDB Documentation: C API Types. `https://duckdb.org/docs/current/clients/c/types.html`

[3] DuckDB Documentation: Schema Performance Guide. `https://duckdb.org/docs/current/guides/performance/schema.html`

[4] MotherDuck Glossary: Schema. `https://motherduck.com/glossary/schema/`

[5] DuckDB: An in-process SQL OLAP database management system. `https://duckdb.org/`

[6] DuckDB Documentation: Data Sources. `https://duckdb.org/docs/current/data/data_sources.html`

[7] DuckDB Documentation: Transaction Management. `https://duckdb.org/docs/current/sql/statements/transactions.html`