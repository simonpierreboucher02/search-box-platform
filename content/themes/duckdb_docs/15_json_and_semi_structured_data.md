# DuckDB
## JSON and Semi-Structured Data

### Présentation générale

DuckDB, un système de gestion de base de données analytique embarqué et en processus, offre des capacités robustes pour la manipulation des données semi-structurées, notamment le format JSON. Bien que JSON ne soit pas intrinsèquement un format tabulaire efficace, son omniprésence dans les échanges de données modernes, des API web aux logs d'événements, rend son support essentiel pour les pipelines d'ingénierie de données et les charges de travail analytiques [1]. DuckDB aborde cette nécessité en permettant l'interrogation directe des fichiers JSON comme s'il s'agissait de tables relationnelles, simplifiant ainsi l'intégration et l'analyse de ces données [2].

L'extension JSON de DuckDB, qui est généralement auto-chargée lors de la première utilisation, fournit un ensemble complet de fonctions SQL pour créer, lire et manipuler des chaînes JSON. Cette fonctionnalité est comparable à celle offerte par d'autres systèmes de bases de données tels que PostgreSQL et MySQL. En interne, DuckDB s'appuie sur la bibliothèque haute performance `yyjson`, écrite en ANSI C, pour l'analyse syntaxique (parsing) du JSON, garantissant ainsi une efficacité remarquable [2].

L'une des caractéristiques distinctives de DuckDB est sa capacité à détecter automatiquement le schéma des fichiers JSON, convertissant les valeurs JSON en vecteurs DuckDB optimisés pour le traitement analytique. Cette détection automatique de schéma réduit considérablement la complexité liée à la préparation des données et accélère les requêtes subséquentes. De plus, DuckDB prend en charge la lecture de fichiers JSON délimités par des retours à la ligne (NDJSON), permettant une parallélisation efficace de la lecture pour des volumes de données importants [2].

| Caractéristique Clé | Description                                                                                                                               |
| :------------------ | :---------------------------------------------------------------------------------------------------------------------------------------- |
| **Intégration Directe** | Interrogation des fichiers JSON comme des tables relationnelles sans pré-traitement externe.                                              |
| **Extension JSON**  | Fournit des fonctions SQL pour la création, lecture et manipulation de données JSON.                                                      |
| **Performance**     | Utilise `yyjson` pour un parsing rapide et s'appuie sur l'architecture vectorisée de DuckDB pour des requêtes efficaces.                 |
| **Détection de Schéma** | Inférence automatique des types et noms de colonnes, simplifiant l'ingestion de données.                                                  |
| **Support NDJSON**  | Lecture et écriture optimisées des fichiers JSON délimités par des retours à la ligne, avec parallélisation possible.                     |

### Concepts fondamentaux

La gestion des données semi-structurées dans DuckDB repose sur plusieurs concepts clés qui permettent de concilier la flexibilité du format JSON avec les exigences de performance d'un moteur analytique relationnel.

Le type logique `JSON` dans DuckDB est fondamentalement similaire au type `VARCHAR`, mais il impose une contrainte stricte : la chaîne de caractères doit être un JSON valide. Physiquement, les données sont stockées sous forme de `VARCHAR`, ce qui signifie que les espaces blancs sont significatifs lors des comparaisons directes de chaînes, bien que les fonctions JSON gèrent l'analyse sémantique [3].

DuckDB utilise une approche d'extraction à la volée (shredding) pour traiter les données JSON. Plutôt que de stocker les objets JSON sous forme de blobs opaques et de les analyser à chaque requête, DuckDB peut "déchiqueter" (shred) les documents JSON profondément imbriqués en vecteurs colonnaires lors de la lecture. Cette transformation permet au moteur d'exécution vectorisé de DuckDB de traiter les données semi-structurées avec la même efficacité que les données tabulaires classiques [2].

De plus, DuckDB supporte cinq types de données imbriquées (nested data types) qui sont souvent utilisés conjointement avec JSON : `ARRAY`, `LIST`, `MAP`, `STRUCT` et `UNION`. Lors de la lecture de fichiers JSON avec détection automatique de schéma, DuckDB mappe les structures JSON vers ces types imbriqués natifs, facilitant ainsi l'interrogation via des requêtes SQL standard [4].

### Terminologie

Pour bien comprendre la manipulation des données JSON dans DuckDB, il est essentiel de maîtriser la terminologie suivante :

*   **JSON (JavaScript Object Notation)** : Un format d'échange de données léger, facile à lire et à écrire pour les humains, et facile à analyser et à générer pour les machines. Il est basé sur un sous-ensemble du langage de programmation JavaScript.
*   **NDJSON (Newline Delimited JSON)** : Un format où chaque ligne d'un fichier est un objet JSON valide. Ce format est particulièrement adapté au traitement en continu (streaming) et à la lecture parallélisée, car chaque ligne peut être traitée indépendamment [2].
*   **Shredding (Déchiquetage)** : Le processus par lequel DuckDB décompose un document JSON complexe et imbriqué en colonnes séparées (vecteurs) lors de l'ingestion, permettant un traitement analytique colonnaire optimisé.
*   **JSONPath** : Un langage de requête pour JSON, similaire à XPath pour XML, qui permet de sélectionner et d'extraire des éléments spécifiques d'un document JSON. DuckDB implémente des interfaces pour l'extraction JSON utilisant JSONPath [5].
*   **JSON Pointer** : Une syntaxe standardisée (RFC 6901) pour identifier une valeur spécifique au sein d'un document JSON. DuckDB supporte également cette notation pour l'extraction de données [5].
*   **Type Imbriqué (Nested Type)** : Types de données dans DuckDB (`STRUCT`, `LIST`, `MAP`, etc.) qui peuvent contenir d'autres types de données, permettant de représenter la structure hiérarchique inhérente au JSON dans un format typé et colonnaire [4].

> "Logically, the JSON type is similar to a VARCHAR, but with the restriction that it must be valid JSON. Physically, the data is stored as a VARCHAR." [3]

### Architecture interne et fonctionnement sous le capot

L'efficacité de DuckDB dans le traitement des données JSON repose sur une architecture interne sophistiquée qui intègre de manière transparente les données semi-structurées dans son moteur d'exécution relationnel.

Au cœur de cette architecture se trouve l'intégration de la bibliothèque `yyjson`. Écrite en ANSI C, `yyjson` est reconnue pour être l'une des bibliothèques d'analyse JSON les plus rapides disponibles. DuckDB l'utilise pour lire et analyser les chaînes JSON brutes. Cependant, la véritable innovation réside dans ce qui se passe après l'analyse initiale.

Lorsqu'une requête implique la lecture d'un fichier JSON (via `read_json` ou la détection automatique), DuckDB ne se contente pas de charger les objets JSON en mémoire. Il effectue une phase d'**inférence de schéma** (schema inference). Le système échantillonne une partie du fichier JSON pour déterminer la structure globale, les noms des clés et les types de données correspondants. 

Une fois le schéma inféré, DuckDB procède au **shredding** (déchiquetage). Les objets JSON imbriqués sont décomposés et transformés en **vecteurs** DuckDB natifs. Par exemple, un tableau JSON d'objets deviendra une série de colonnes vectorisées, où chaque clé de l'objet correspond à une colonne. Les structures imbriquées complexes sont mappées vers les types `STRUCT` ou `LIST` de DuckDB, qui sont eux-mêmes stockés de manière colonnaire en mémoire [2].

Cette transformation est cruciale car elle permet aux données JSON de quitter le domaine des chaînes de caractères non structurées pour entrer dans le domaine typé et structuré du moteur de base de données.

### Comportement lors de l'exécution des requêtes (Query execution behavior)

Le comportement d'exécution des requêtes sur des données JSON dans DuckDB est dicté par son moteur d'exécution vectorisé (vectorized query execution engine).

Contrairement aux systèmes traditionnels qui traitent les données ligne par ligne (modèle Volcano), DuckDB traite les données par lots (batches) de vecteurs, généralement de 2048 éléments à la fois. Parce que les données JSON ont été préalablement "déchiquetées" en vecteurs lors de la lecture, les opérations de filtrage, d'agrégation et de jointure sur ces données bénéficient de la même accélération matérielle (comme les instructions SIMD du processeur) que les données tabulaires standard.

Lorsqu'une fonction d'extraction JSON (comme `json_extract` ou l'opérateur `->`) est utilisée sur une colonne de type `JSON` (qui est physiquement un `VARCHAR`), l'exécution est légèrement différente. DuckDB doit invoquer le parseur `yyjson` à la volée pour chaque valeur de la colonne afin d'évaluer le chemin JSON (JSONPath). Bien que `yyjson` soit extrêmement rapide, cette approche est intrinsèquement plus lente que l'interrogation de données préalablement déchiquetées en colonnes natives. C'est pourquoi l'inférence de schéma à la lecture est toujours privilégiée pour les performances.

### Comportement au niveau du stockage (Storage behavior)

Le comportement de stockage des données semi-structurées dépend de la manière dont elles sont ingérées et définies dans le schéma de la table.

1.  **Stockage en tant que type JSON (VARCHAR)** : Si une colonne est explicitement définie comme type `JSON`, DuckDB stocke les données physiquement comme des chaînes de caractères (`VARCHAR`). Dans ce format, les données bénéficient de la compression standard des chaînes de caractères de DuckDB (comme la compression par dictionnaire ou RLE), mais le moteur ne comprend pas la structure interne des données au repos.
2.  **Stockage en tant que types imbriqués (STRUCT/LIST)** : Si le JSON est ingéré et converti en types natifs (via `read_json` avec inférence de schéma, ou en insérant dans une table avec des colonnes `STRUCT`), DuckDB stocke ces données de manière colonnaire. Chaque champ d'un `STRUCT` est stocké dans sa propre colonne physique sur le disque. Ce comportement de stockage colonnaire est extrêmement efficace car il permet au moteur de ne lire depuis le disque que les champs spécifiques (colonnes) nécessaires à une requête, minimisant ainsi les entrées/sorties (I/O).

### Modèle de performance (Performance model)

Le modèle de performance de DuckDB pour le JSON explique pourquoi il est souvent plus rapide que d'autres outils pour ces tâches :

*   **Zero-copy parsing** : Dans la mesure du possible, l'analyse JSON minimise la copie de données en mémoire, en utilisant des pointeurs vers les chaînes d'origine.
*   **Pushdown des projections** : Grâce au stockage colonnaire des types imbriqués, si une requête ne demande qu'un champ spécifique d'un objet JSON complexe, DuckDB ne lira que la colonne physique correspondante depuis le disque, ignorant le reste de la structure.
*   **Parallélisation NDJSON** : Pour les fichiers JSON délimités par des retours à la ligne (NDJSON), DuckDB peut diviser le fichier en plusieurs blocs et assigner chaque bloc à un thread différent. Chaque thread effectue l'analyse JSON et la conversion vectorielle de manière indépendante, offrant une scalabilité quasi-linéaire avec le nombre de cœurs du processeur [2].

| Approche de traitement | Avantages de performance | Inconvénients de performance |
| :--- | :--- | :--- |
| **Lecture directe (`read_json`) avec inférence** | Conversion en vecteurs, exécution vectorisée complète, I/O minimal (lecture colonnaire). | Coût initial d'inférence de schéma lors de la première lecture. |
| **Extraction à la volée (`json_extract`)** | Flexibilité maximale, pas besoin de schéma prédéfini. | Parsing répété à l'exécution, pas de pushdown de projection possible, plus lent. |

> "The automated schema detection dramatically simplifies working with JSON data and subsequent queries on DuckDB's vectors are significantly faster!" [2]

### Cas d'usage et flux de travail classiques (Common workflows)

DuckDB excelle dans l'intégration des données JSON directement dans les flux de travail analytiques, que ce soit via SQL ou Python. Sa capacité à interroger des fichiers JSON comme des tables relationnelles simplifie grandement l'analyse des données semi-structurées.

#### Lecture directe de fichiers JSON

Le cas d'usage le plus fondamental est la lecture directe d'un ou plusieurs fichiers JSON. DuckDB peut automatiquement inférer le schéma et traiter le contenu comme une table.

**Exemple SQL :**

```sql
-- Lecture d'un fichier JSON simple
SELECT * FROM 'data.json' LIMIT 5;

-- Lecture de plusieurs fichiers JSON avec un motif (globbing)
SELECT * FROM 'data_*.json';

-- Lecture de fichiers JSON délimités par des retours à la ligne (NDJSON)
SELECT * FROM read_ndjson('events.ndjson');
```

**Exemple Python :**

```python
import duckdb
import pandas as pd

### Connexion à une base de données in-memory
con = duckdb.connect(database=':memory:', read_only=False)

### Création d'un fichier JSON pour l'exemple
json_data = '''
[
  {"id": 1, "name": "Alice", "details": {"age": 30, "city": "New York"}},
  {"id": 2, "name": "Bob", "details": {"age": 24, "city": "London"}}
]
'''
with open('users.json', 'w') as f:
    f.write(json_data)

### Lecture directe du fichier JSON
df = con.execute("SELECT * FROM 'users.json'").fetchdf()
print(df)

### Accès aux champs imbriqués
df_nested = con.execute("SELECT id, name, details.age FROM 'users.json'").fetchdf()
print(df_nested)

### Utilisation de la fonction read_json avec des options
df_explicit = con.execute("SELECT * FROM read_json('users.json', format='array')").fetchdf()
print(df_explicit)

con.close()
```

#### Extraction de données JSON

DuckDB fournit des fonctions et des opérateurs pour extraire des valeurs spécifiques de colonnes JSON.

**Exemple SQL :**

```sql
-- Création d'une table avec une colonne JSON
CREATE TABLE products (id INTEGER, data JSON);
INSERT INTO products VALUES
  (1, '{"name": "Laptop", "specs": {"cpu": "i7", "ram": 16}}'),
  (2, '{"name": "Mouse", "specs": {"type": "wireless"}}');

-- Extraction d'un champ simple
SELECT id, data->'name' AS product_name FROM products;

-- Extraction d'un champ imbriqué
SELECT id, data->'specs'->'cpu' AS cpu_spec FROM products;

-- Extraction d'une valeur textuelle
SELECT id, data->>'name' AS product_name_text FROM products;

-- Vérifier l'existence d'une clé
SELECT id, json_exists(data, '$.specs.ram') AS has_ram_spec FROM products;
```

#### Transformation et aplatissement (Flattening)

Pour l'analyse, il est souvent nécessaire d'aplatir les structures JSON imbriquées en un format tabulaire.

**Exemple SQL :**

```sql
-- Aplatissement d'un tableau JSON dans une colonne
SELECT
  (json_each.value->>'item')::VARCHAR AS item,
  (json_each.value->>'quantity')::INTEGER AS quantity
FROM (SELECT '{"order_id": 101, "items": [{"item": "A", "quantity": 2}, {"item": "B", "quantity": 1}]}'::JSON AS order_data) AS t,
  json_each(t.order_data, '$.items') AS json_each;

-- Aplatissement d'objets imbriqués en utilisant la détection de schéma
-- Supposons un fichier 'orders.json' avec des objets comme: {"order_id": 1, "customer": {"name": "John", "email": "john@example.com"}}
SELECT
  order_id,
  customer.name AS customer_name,
  customer.email AS customer_email
FROM 'orders.json';
```

#### Création de JSON

DuckDB permet également de construire des objets JSON à partir de données relationnelles.

**Exemple SQL :**

```sql
-- Création d'un objet JSON à partir de colonnes
SELECT json_object('id', 1, 'name', 'ProductX', 'price', 99.99) AS product_json;

-- Agrégation en tableau JSON
SELECT json_group_array(json_object('id', id, 'name', name)) AS all_products_json
FROM (VALUES (1, 'Apple'), (2, 'Banana')) AS t(id, name);
```

### Bonnes pratiques (Best practices)

Pour optimiser l'utilisation des données JSON et semi-structurées dans DuckDB, il est recommandé de suivre les pratiques suivantes :

1.  **Privilégier la lecture directe avec inférence de schéma** : Lorsque c'est possible, utilisez `read_json` ou `read_ndjson` pour charger les fichiers JSON. Cela permet au moteur vectorisé de DuckDB d'opérer sur des données typées et colonnaires, maximisant l'efficacité [2].
2.  **Spécifier le schéma manuellement pour les grands ensembles de données** : Pour les fichiers JSON très volumineux ou complexes, la détection automatique de schéma peut prendre du temps. Spécifier les colonnes et leurs types via le paramètre `columns` de `read_json` peut accélérer l'ingestion et garantir la cohérence des types [2].
3.  **Utiliser les types imbriqués natifs** : Lorsque vous créez des tables ou insérez des données, utilisez les types `STRUCT`, `LIST`, `MAP` de DuckDB pour représenter les structures JSON imbriquées. Cela permet à DuckDB d'appliquer ses optimisations de stockage et d'exécution vectorisée.
4.  **Minimiser l'extraction à la volée** : Bien que les opérateurs `->` et `->>` soient pratiques, leur utilisation excessive sur des colonnes `JSON` (stockées comme `VARCHAR`) peut entraîner des performances moindres car chaque extraction nécessite une analyse JSON. Préférez l'aplatissement des données en colonnes natives lorsque l'analyse est fréquente.
5.  **Stocker les données transformées en Parquet** : Pour les données JSON qui sont fréquemment interrogées, il est souvent plus efficace de les lire une fois avec DuckDB, de les transformer en un format tabulaire optimisé (par exemple, en aplatissant les structures imbriquées), puis de les écrire dans un format colonnaire comme Parquet. DuckDB offre une excellente intégration avec Parquet, ce qui permet des lectures ultérieures beaucoup plus rapides [6].
6.  **Utiliser `json_group_structure` pour l'exploration** : Pour comprendre la structure d'un fichier JSON inconnu, la fonction `json_group_structure` est un outil précieux. Elle analyse un échantillon du JSON et renvoie un aperçu de son schéma, ce qui est utile pour la planification de l'ingestion et des requêtes [2].

### Erreurs fréquentes et pièges à éviter (Common mistakes)

*   **Ignorer la détection de schéma** : Ne pas laisser DuckDB inférer le schéma ou ne pas utiliser `read_json` pour la lecture directe peut entraîner un traitement moins efficace, car les données restent sous forme de chaînes `VARCHAR` nécessitant une analyse à chaque requête.
*   **Comparaisons de chaînes sur des JSON** : Comparer directement des colonnes de type `JSON` (qui sont des `VARCHAR` en interne) peut donner des résultats inattendus si les espaces blancs ou l'ordre des clés diffèrent, même si les documents JSON sont sémantiquement identiques. Utilisez les fonctions JSON pour des comparaisons sémantiques.
*   **Extraction inefficace de champs imbriqués** : Utiliser `data->'key1'->'key2'` de manière répétée dans des requêtes complexes peut être lent. Il est préférable d'extraire les champs nécessaires une seule fois dans une sous-requête ou une vue, puis de les interroger comme des colonnes normales.
*   **Gestion des valeurs NULL** : Les champs manquants dans les objets JSON sont traités comme `NULL` par DuckDB. Il est important de gérer ces `NULL` dans les requêtes pour éviter des résultats inattendus, par exemple avec `COALESCE` ou `WHERE field IS NOT NULL`.
*   **Indexation 0-basée pour JSON, 1-basée pour ARRAY/LIST** : DuckDB utilise une indexation 0-basée pour le type JSON (comme `json_extract(json_col, '$[0]')`) mais une indexation 1-basée pour les types `ARRAY` et `LIST` (`array_col[1]`). Cette distinction peut être une source de confusion et d'erreurs [5].

### Techniques avancées (Advanced techniques)

Pour les utilisateurs expérimentés, DuckDB offre des capacités avancées pour manipuler des structures JSON complexes et optimiser les performances.

#### Manipulation de schémas dynamiques

Dans les environnements où le schéma JSON évolue (schema evolution), DuckDB peut s'adapter grâce à son inférence de schéma. Cependant, pour un contrôle plus fin, on peut utiliser la fonction `json_group_structure` pour analyser dynamiquement la structure d'un lot de données JSON et adapter les requêtes en conséquence.

```sql
-- Analyser la structure d'un fichier JSON
SELECT json_group_structure(json)
FROM (SELECT * FROM read_ndjson_objects('data.json') LIMIT 1000);
```

Cette technique est particulièrement utile pour construire des pipelines ETL résilients qui peuvent alerter sur les changements de schéma inattendus.

#### Utilisation de `read_ndjson_objects`

Pour un contrôle total sur le processus d'analyse, la fonction `read_ndjson_objects` lit un fichier NDJSON et renvoie chaque ligne comme une chaîne JSON brute (sans inférence de schéma ni conversion en vecteurs). Cela permet d'appliquer des filtres ou des transformations personnalisées avant l'analyse complète.

```sql
-- Filtrer les objets JSON bruts avant l'extraction
SELECT json_extract(json, '$.user.name') AS name
FROM read_ndjson_objects('large_log.ndjson')
WHERE json_extract_string(json, '$.event_type') = 'login';
```

#### Intégration avec des fonctions définies par l'utilisateur (UDFs)

En Python, il est possible de définir des UDFs qui traitent des objets JSON complexes que SQL seul aurait du mal à manipuler, bien que cela puisse avoir un impact sur les performances en raison du passage des données entre le moteur C++ de DuckDB et l'interpréteur Python.

### Exemples concrets du monde réel (Real-world examples)

#### Analyse de logs d'événements (Event Logs)

Les applications modernes génèrent souvent des logs d'événements au format NDJSON. DuckDB est idéal pour analyser ces logs rapidement.

```sql
-- Exemple : Trouver les 5 utilisateurs les plus actifs dans un log d'événements
SELECT
  json_extract_string(json, '$.user_id') AS user_id,
  COUNT(*) AS event_count
FROM read_ndjson_objects('events-*.ndjson')
GROUP BY user_id
ORDER BY event_count DESC
LIMIT 5;
```

#### Traitement de réponses d'API

Les API REST renvoient généralement des données au format JSON. DuckDB peut être utilisé pour ingérer ces réponses, les aplatir et les stocker dans un format analytique.

```python
import requests
import duckdb

### Récupération de données depuis une API
response = requests.get('https://api.example.com/data')
data = response.json()

### Utilisation de DuckDB pour interroger les données JSON en mémoire
con = duckdb.connect()
# DuckDB peut interroger directement des listes de dictionnaires Python
df = con.execute("""
    SELECT id, name, status
    FROM data
    WHERE status = 'active'
""").fetchdf()
print(df)
```

#### Conversion de JSON en Parquet pour un Data Lakehouse

Un flux de travail très courant consiste à utiliser DuckDB comme moteur de transformation pour convertir des fichiers JSON bruts (souvent stockés dans un Data Lake comme S3) en fichiers Parquet optimisés.

```sql
-- Conversion d'un grand ensemble de fichiers JSON en un fichier Parquet partitionné
COPY (
  SELECT * FROM read_json_auto('s3://my-bucket/raw_json/**/*.json')
) TO 's3://my-bucket/processed_parquet/'
(FORMAT PARQUET, PARTITION_BY (year, month));
```

Cette approche permet de bénéficier de la flexibilité du JSON pour l'ingestion et des performances du Parquet pour l'analyse ultérieure [6].

### Considérations de performance (Performance considerations)

La performance du traitement JSON dans DuckDB est fortement influencée par la manière dont les données sont structurées et interrogées. Les points clés à considérer sont :

*   **Inférence de schéma vs. Extraction à la volée** : L'approche la plus performante est de laisser DuckDB inférer le schéma et convertir le JSON en types natifs lors de la lecture (`read_json`, `read_ndjson`). Cela permet au moteur vectorisé de DuckDB d'opérer sur des données typées et colonnaires, maximisant l'efficacité. L'extraction à la volée (`json_extract`, `->`) sur des colonnes `JSON` (stockées comme `VARCHAR`) est plus flexible mais intrinsèquement moins performante car elle nécessite une analyse répétée [2].
*   **Fichiers NDJSON** : Pour les grands volumes de données JSON, l'utilisation du format NDJSON (Newline Delimited JSON) est préférable. Il permet à DuckDB de paralléliser la lecture et l'analyse sur plusieurs cœurs, ce qui accélère considérablement l'ingestion et le traitement [2].
*   **Compression** : DuckDB gère efficacement les fichiers JSON compressés (par exemple, GZIP). Bien que la décompression ajoute un léger surcoût, elle réduit les E/S disque, ce qui est souvent un goulot d'étranglement plus important pour les grands fichiers [2].
*   **Projection Pushdown** : Lorsque le JSON est converti en types structurés natifs, DuckDB peut appliquer des optimisations de *projection pushdown*. Cela signifie que seules les colonnes (champs JSON) réellement nécessaires à la requête sont lues et traitées, minimisant la quantité de données déplacées en mémoire et traitées par le CPU.

### Considérations de scalabilité (Scalability considerations)

DuckDB est conçu comme une base de données embarquée et en processus, ce qui a des implications sur sa scalabilité pour les données JSON :

*   **Scalabilité verticale** : DuckDB tire pleinement parti de toutes les ressources (CPU, RAM, SSD) de la machine locale. Pour les charges de travail JSON intensives, l'ajout de plus de cœurs CPU et de RAM sur une seule machine peut améliorer considérablement les performances.
*   **Traitement distribué** : DuckDB n'est pas une base de données distribuée. Pour des ensembles de données JSON qui dépassent la capacité d'une seule machine, il est courant d'utiliser DuckDB en conjonction avec des systèmes de stockage distribués (comme S3) et de le faire fonctionner sur chaque nœud de calcul pour traiter des sous-ensembles de données. La conversion de JSON en Parquet est une stratégie clé pour la scalabilité horizontale dans un environnement de lac de données [6].
*   **Parallélisation interne** : Comme mentionné, la lecture de NDJSON est parallélisée, ce qui permet de traiter des fichiers JSON de plusieurs gigaoctets à l'échelle d'une machine [2].

### Considérations de fiabilité (Reliability considerations)

La fiabilité des données JSON dans DuckDB est assurée par les mécanismes généraux de la base de données :

*   **Transactions ACID** : DuckDB supporte les transactions ACID, ce qui garantit l'intégrité des données même lors de modifications de données JSON au sein de tables. Les opérations d'insertion, de mise à jour et de suppression de données JSON sont atomiques, cohérentes, isolées et durables.
*   **Validation JSON** : Le type `JSON` de DuckDB impose que la chaîne de caractères soit un JSON valide. Toute tentative d'insérer un JSON malformé entraînera une erreur, contribuant à la fiabilité des données stockées [3].
*   **Persistance** : Les bases de données DuckDB peuvent être persistantes sur disque, ce qui signifie que les données JSON stockées sont durables et survivent aux redémarrages du système. Des mécanismes de journalisation et de récupération sont en place pour assurer la résilience.

### Recommandations pour la mise en production (Production recommendations)

Pour utiliser efficacement DuckDB avec des données JSON en production, les recommandations suivantes sont cruciales :

1.  **Convertir en Parquet pour l'analyse à long terme** : Pour les données JSON qui nécessitent des analyses répétées ou qui sont volumineuses, la meilleure pratique est de les ingérer une fois avec DuckDB, de les transformer en un schéma tabulaire optimisé (en aplatissant les structures imbriquées si nécessaire), puis de les écrire au format Parquet. Cela permet de bénéficier des performances optimales de DuckDB pour les requêtes ultérieures et de l'intégration avec les écosystèmes de lacs de données [6].
2.  **Utiliser `read_json` avec des schémas explicites** : Pour les pipelines de production, il est souvent préférable de spécifier explicitement le schéma lors de la lecture des fichiers JSON plutôt que de s'appuyer uniquement sur l'inférence automatique. Cela rend le pipeline plus robuste aux changements inattendus dans la structure des données source et permet un meilleur contrôle des types de données.
3.  **Surveiller les changements de schéma** : Dans les environnements où les sources JSON peuvent évoluer, mettez en place des mécanismes pour surveiller les changements de schéma. `json_group_structure` peut être utilisé périodiquement pour détecter les dérives et ajuster les pipelines en conséquence.
4.  **Optimiser les requêtes d'extraction** : Si l'extraction à la volée est inévitable, assurez-vous que les chemins JSON sont aussi spécifiques que possible pour minimiser le travail d'analyse. Considérez la création de vues matérialisées ou de tables intermédiaires pour pré-extraire les champs fréquemment utilisés.
5.  **Gestion de la mémoire** : DuckDB est une base de données en mémoire pour ses opérations. Pour les très grands fichiers JSON, assurez-vous que la machine dispose de suffisamment de RAM ou utilisez des techniques de traitement par lots (batch processing) si l'ensemble des données ne tient pas en mémoire.
6.  **Connexions persistantes** : Réutilisez les connexions à la base de données DuckDB autant que possible, car l'établissement de nouvelles connexions peut entraîner un surcoût [7].

### Références officielles (Official references)

[1] DuckDB. (s.d.). *JSON Overview*. Consulté à l'adresse [https://duckdb.org/docs/current/data/json/overview.html](https://duckdb.org/docs/current/data/json/overview.html)
[2] Kuiper, L. (2023, 3 mars). *Shredding Deeply Nested JSON, One Vector at a Time*. DuckDB Blog. Consulté à l'adresse [https://duckdb.org/2023/03/03/json.html](https://duckdb.org/2023/03/03/json.html)
[3] DuckDB. (s.d.). *JSON Type*. Consulté à l'adresse [https://duckdb.org/docs/current/data/json/json_type.html](https://duckdb.org/docs/current/data/json/json_type.html)
[4] DuckDB. (s.d.). *Data Types*. Consulté à l'adresse [https://duckdb.org/docs/current/sql/data_types/overview.html](https://duckdb.org/docs/current/sql/data_types/overview.html)
[5] DuckDB. (s.d.). *JSON Processing Functions*. Consulté à l'adresse [https://duckdb.org/docs/current/data/json/json_functions.html](https://duckdb.org/docs/current/data/json/json_functions.html)
[6] Dumky. (2025, 22 septembre). *Turn Thousands of Messy JSON Files into One Parquet: DuckDB for Fast Data Warehouse Ingestion*. Consulté à l'adresse [https://www.dumky.net/posts/turn-thousands-of-messy-json-files-into-one-parquet-duckdb-for-fast-data-warehouse-ingestion/](https://www.dumky.net/posts/turn-thousands-of-messy-json-files-into-one-parquet-duckdb-for-fast-data-warehouse-ingestion/)
[7] DuckDB. (s.d.). *Tuning Workloads*. Consulté à l'adresse [https://duckdb.org/docs/current/guides/performance/how_to_tune_workloads.html](https://duckdb.org/docs/current/guides/performance/how_to_tune_workloads.html)