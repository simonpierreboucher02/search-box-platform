# DuckDB
## CSV Processing and Data Ingestion

### 1. Vue d'ensemble

DuckDB, un système de gestion de base de données analytique embarqué et en-mémoire, excelle dans le traitement des données locales, y compris les fichiers CSV (Comma-Separated Values). Malgré la réputation des fichiers CSV d'être lents et difficiles à manipuler en raison de leur nature textuelle et de l'absence de schéma strict, DuckDB a investi considérablement dans un lecteur CSV performant et robuste. Ce document explore en détail les mécanismes de DuckDB pour l'ingestion et le traitement des données CSV, en mettant l'accent sur ses capacités d'auto-détection, de gestion des erreurs et d'optimisation des performances.

### 2. Concepts fondamentaux et terminologie

L'ingestion de données CSV dans DuckDB repose sur plusieurs concepts clés et une terminologie spécifique :

*   **Fichier CSV** : Un format de fichier texte simple où les valeurs sont séparées par un délimiteur (souvent une virgule) et les lignes par un saut de ligne. Il est largement utilisé pour l'échange de données en raison de sa simplicité, mais souffre d'un manque de standardisation strict [1].
*   **Ingestion de données** : Le processus d'importation de données brutes provenant de diverses sources dans un système où elles peuvent être stockées et analysées. Dans DuckDB, cela inclut la lecture directe de fichiers CSV ou leur chargement dans des tables.
*   **Sniffer CSV** : Un composant intelligent de DuckDB qui analyse un échantillon du fichier CSV pour détecter automatiquement son dialecte (délimiteur, guillemets, caractères d'échappement, etc.) et les types de colonnes [2].
*   **Dialecte CSV** : L'ensemble des conventions de formatage utilisées dans un fichier CSV, incluant le caractère délimiteur, le caractère de guillemet, le caractère d'échappement et le format des sauts de ligne.
*   **Auto-détection** : La capacité de DuckDB à inférer automatiquement les paramètres de lecture d'un fichier CSV, réduisant ainsi la nécessité d'une configuration manuelle.
*   **`read_csv`** : Une fonction SQL de DuckDB qui permet de lire directement un ou plusieurs fichiers CSV et de les traiter comme une table temporaire ou de les utiliser dans une requête. Elle intègre l'auto-détection par défaut.
*   **`COPY` statement** : Une instruction SQL utilisée pour charger des données d'un fichier CSV (ou d'autres formats) dans une table existante ou pour créer une nouvelle table à partir du fichier. Similaire à PostgreSQL dans sa syntaxe.
*   **`ignore_errors`** : Une option qui, lorsqu'elle est activée, permet à DuckDB de sauter les lignes d'un fichier CSV qui contiennent des erreurs de parsing ou de conversion, au lieu d'interrompre l'importation [3].
*   **`store_rejects`** : Une option avancée qui, en plus d'ignorer les erreurs, enregistre les informations détaillées sur les lignes rejetées et les erreurs rencontrées dans des tables temporaires (`reject_scans` et `reject_errors`) pour faciliter le débogage et le nettoyage des données [3].
*   **`null_padding`** : Une option qui permet de compléter avec des valeurs `NULL` les colonnes manquantes dans une ligne CSV, utile lorsque les fichiers ont un nombre de colonnes incohérent [3].
*   **`strict_mode`** : Un paramètre qui contrôle la rigueur du lecteur CSV. En mode `true` (par défaut), toute incohérence provoque une erreur. En mode `false`, DuckDB tente de lire les fichiers même s'ils contiennent des problèmes de formatage courants, au prix d'une potentielle ambiguïté [3].

### 3. Architecture interne du Sniffer CSV

Le sniffer CSV de DuckDB est un composant sophistiqué conçu pour gérer la diversité et les incohérences des fichiers CSV. Son processus d'analyse se déroule en cinq phases distinctes [2] :

1.  **Détection du dialecte (Dialect Detection)** : Le sniffer teste diverses combinaisons de délimiteurs (virgule, point-virgule, tabulation, etc.), de caractères de guillemet et d'échappement, ainsi que de formats de saut de ligne. Il sélectionne la configuration qui produit le nombre de colonnes le plus cohérent par ligne sur un échantillon du fichier. Par défaut, 24 combinaisons sont évaluées.
2.  **Détection des types (Type Detection)** : Une fois le dialecte identifié, le sniffer analyse le premier bloc de données (par défaut, 2048 lignes) pour déterminer les types de données de chaque colonne. Il essaie de convertir les valeurs des types les plus spécifiques aux moins spécifiques (par exemple, `SQLNULL` → `BOOLEAN` → `BIGINT` → `DOUBLE` → `TIME` → `DATE` → `TIMESTAMP` → `VARCHAR`). Les utilisateurs peuvent spécifier des types candidats via l'option `auto_type_candidates`.
3.  **Détection de l'en-tête (Header Detection)** : Le sniffer vérifie si la première ligne valide du fichier peut être interprétée comme un en-tête. Si elle ne peut pas être convertie aux types de colonnes détectés, elle est considérée comme un en-tête et ses valeurs sont utilisées comme noms de colonnes.
4.  **Remplacement des types (Type Replacement)** : Si l'utilisateur a explicitement spécifié des types de colonnes (par exemple, via l'option `columns`), ces spécifications remplacent les types auto-détectés par le sniffer.
5.  **Affinement des types (Type Refinement)** : Dans cette phase finale, le sniffer valide les types détectés sur des sections supplémentaires du fichier. Si des incohérences sont trouvées (par exemple, une colonne initialement détectée comme `BOOLEAN` contient des valeurs non booléennes plus loin dans le fichier), le type de colonne est ajusté pour accommoder toutes les valeurs (par exemple, `BOOLEAN` est promu en `VARCHAR`).

Le processus d'auto-détection est exécuté sur un échantillon séquentiel du fichier CSV (par défaut, 20 480 tuples). Pour les très grands fichiers, il est possible d'ajuster la taille de l'échantillon via l'option `sample_size`.

### 4. Comportement lors de l'exécution des requêtes

DuckDB offre une grande flexibilité pour l'ingestion et le traitement des CSV, que ce soit pour des requêtes ad-hoc ou pour la création de tables persistantes. Le comportement varie légèrement selon la méthode utilisée :

*   **Lecture directe avec `read_csv`** : La fonction `read_csv` permet de lire un fichier CSV comme s'il s'agissait d'une table. L'auto-détection est activée par défaut, ce qui simplifie grandement l'exploration des données. Par exemple :

    ```sql
    SELECT * FROM read_csv('chemin/vers/mon_fichier.csv');
    ```

    Les options peuvent être explicitement définies pour affiner le comportement du lecteur, comme le délimiteur, les en-têtes, ou les types de colonnes :

    ```sql
    SELECT * FROM read_csv(
        'chemin/vers/mon_fichier.csv',
        delim = ';',
        header = true,
        columns = {'col1': 'VARCHAR', 'col2': 'INTEGER'}
    );
    ```

*   **Création de tables avec `CREATE TABLE ... AS`** : Pour créer une table persistante à partir d'un fichier CSV, on peut utiliser l'instruction `CREATE TABLE ... AS SELECT` :

    ```sql
    CREATE TABLE ma_table AS
        SELECT * FROM 'chemin/vers/mon_fichier.csv';
    ```

    Ou, de manière plus concise, avec la syntaxe `FROM`-first :

    ```sql
    CREATE TABLE ma_table AS
        FROM 'chemin/vers/mon_fichier.csv';
    ```

*   **Chargement avec `COPY`** : L'instruction `COPY` est utilisée pour charger des données dans une table existante. Elle nécessite que la table soit préalablement créée avec le schéma correct. `COPY` détecte également automatiquement les options de configuration du CSV.

    ```sql
    CREATE TABLE ma_table (
        col1 VARCHAR,
        col2 INTEGER
    );
    COPY ma_table FROM 'chemin/vers/mon_fichier.csv';
    ```

    Des options peuvent être spécifiées pour `COPY` également :

    ```sql
    COPY ma_table FROM 'chemin/vers/mon_fichier.csv' (DELIMITER ',', HEADER);
    ```

*   **Préservation de l'ordre** : Le lecteur CSV de DuckDB respecte l'option de configuration `preserve_insertion_order`. Si elle est `true` (par défaut), l'ordre des lignes dans le résultat est le même que dans le fichier source. Si `false`, l'ordre n'est pas garanti, ce qui peut permettre des optimisations de parallélisation [1].

### 5. Comportement au niveau du stockage physique et de la mémoire

Les fichiers CSV sont par nature des formats de stockage basés sur du texte et orientés ligne. Cela contraste avec les formats de stockage en colonnes comme Parquet, qui sont optimisés pour les requêtes analytiques. DuckDB, bien qu'étant un système de base de données en colonnes, traite les CSV de manière efficace en interne :

*   **Lecture en mémoire** : DuckDB charge des blocs de données CSV en mémoire pour les traiter. Le `buffer_size` peut être configuré pour ajuster la taille des tampons de lecture.
*   **Conversion interne** : Lors de l'ingestion, les données textuelles du CSV sont converties en types de données binaires et stockées dans le format columnar interne de DuckDB, ce qui permet des performances de requête ultérieures optimales.
*   **Gestion des tampons du sniffer** : Pendant la phase de sniffing, les tampons CSV générés sont mis en cache et gérés efficacement pour éviter des coûts initiaux substantiels, même si le sniffer doit relire des parties du fichier avec différentes options [2].

### 6. Modèle de performance

DuckDB est réputé pour ses performances élevées, et son lecteur CSV ne fait pas exception. Le modèle de performance repose sur plusieurs piliers :

*   **Sniffer optimisé** : Le sniffer multi-hypothèses est conçu pour être rapide, n'analysant qu'un échantillon du fichier par défaut pour déterminer les paramètres. Cela minimise le coût initial de lecture [2].
*   **Parallélisation** : DuckDB utilise un algorithme de parallélisation pour la lecture des fichiers CSV, ce qui permet de tirer parti des cœurs multiples du processeur pour accélérer l'ingestion, en particulier pour les fichiers volumineux [4].
*   **Architecture vectorisée** : Comme le reste de DuckDB, le lecteur CSV bénéficie de l'exécution de requêtes vectorisées, où les opérations sont appliquées sur des blocs de données plutôt que ligne par ligne, réduisant ainsi les frais généraux.
*   **Gestion efficace de la mémoire** : Le système de gestion de la mémoire de DuckDB est optimisé pour les charges de travail analytiques, ce qui contribue à la rapidité de l'ingestion CSV.
*   **Comparaison avec Parquet** : Bien que les fichiers Parquet soient intrinsèquement plus performants pour le stockage analytique en raison de leur format columnar et de leur compression, le lecteur CSV de DuckDB réduit considérablement l'écart de performance. Des benchmarks montrent que le lecteur CSV de DuckDB peut être seulement deux fois plus lent que le lecteur Parquet pour la création de tables, et l'écart se réduit encore pour les requêtes directes sur les fichiers [4].

### 7. Flux de travail courants

Voici des exemples de flux de travail courants pour le traitement des CSV et l'ingestion de données avec DuckDB :

#### 7.1. Lecture simple d'un fichier CSV

Le moyen le plus simple de lire un fichier CSV est d'utiliser la fonction `read_csv` :

```sql
SELECT * FROM read_csv('data/ventes.csv');
```

#### 7.2. Lecture avec options spécifiques

Si le sniffer ne détecte pas correctement le dialecte ou si des options spécifiques sont nécessaires, elles peuvent être fournies :

```sql
SELECT * FROM read_csv(
    'data/produits.csv',
    delim = ';', -- Délimiteur point-virgule
    header = true, -- Le fichier a un en-tête
    quote = '''' -- Caractère de guillemet simple
);
```

#### 7.3. Création d'une table à partir d'un CSV

Pour une utilisation répétée ou pour des jointures, il est souvent préférable de créer une table persistante :

```sql
CREATE TABLE produits_importes AS
SELECT * FROM read_csv('data/produits.csv', delim = ';', header = true);
```

#### 7.4. Ingestion de données dans une table existante

Si une table avec un schéma prédéfini existe déjà, l'instruction `COPY` est idéale :

```sql
CREATE TABLE commandes (
    id INTEGER,
    date_commande DATE,
    montant DECIMAL(10, 2)
);
COPY commandes FROM 'data/commandes.csv' (HEADER, DELIMITER ',');
```

#### 7.5. Gestion des fichiers CSV défectueux avec `store_rejects`

Pour identifier et isoler les lignes problématiques tout en chargeant les données valides :

```sql
-- Lire le fichier en stockant les rejets
SELECT * FROM read_csv(
    'data/donnees_corrompues.csv',
    columns = {'nom': 'VARCHAR', 'age': 'INTEGER'},
    store_rejects = true -- Active le stockage des rejets
);

-- Interroger les lignes rejetées
SELECT * FROM reject_errors;

-- Interroger les informations sur le scan
SELECT * FROM reject_scans;
```

#### 7.6. Lecture de plusieurs fichiers CSV

DuckDB peut lire plusieurs fichiers CSV en utilisant des motifs glob ou une liste de fichiers, et les combiner. L'option `union_by_name` est utile si les schémas des fichiers varient mais partagent des noms de colonnes [5].

```sql
-- Lire tous les fichiers CSV dans un répertoire
SELECT * FROM read_csv('data/*.csv');

-- Combiner des fichiers avec des schémas potentiellement différents par nom de colonne
SELECT * FROM read_csv(['data/annee_2023.csv', 'data/annee_2024.csv'], union_by_name = true);
```

### 8. Bonnes pratiques

*   **Utiliser `sniff_csv()` pour le diagnostic** : Avant de charger des fichiers CSV inconnus ou problématiques, utilisez `sniff_csv()` pour comprendre comment DuckDB interprète le fichier. Cela permet d'identifier rapidement les problèmes de dialecte ou de type et d'ajuster les options en conséquence [3].
*   **Spécifier les types de colonnes** : Pour les fichiers CSV de production, il est recommandé de spécifier explicitement les types de colonnes via l'option `columns` ou en créant une table avec un schéma défini avant d'utiliser `COPY`. Cela garantit la cohérence des données et peut améliorer les performances en évitant la détection de types à chaque lecture.
*   **Gérer les erreurs de manière proactive** : Plutôt que de laisser l'importation échouer, utilisez `ignore_errors = true` pour les cas où quelques lignes défectueuses sont acceptables, ou `store_rejects = true` pour isoler et analyser les problèmes sans interrompre le flux de travail.
*   **Optimiser la taille de l'échantillon** : Pour les très grands fichiers, ajustez `sample_size` pour le sniffer. Un échantillon trop petit peut manquer des variations de données, tandis qu'un échantillon trop grand peut ralentir le processus initial.
*   **Considérer `strict_mode = false` avec prudence** : Bien que utile pour les fichiers très désordonnés, l'utilisation de `strict_mode = false` peut introduire des ambiguïtés. Utilisez-le lorsque la robustesse est primordiale et que vous êtes prêt à accepter des compromis sur la précision des données.

### 9. Erreurs fréquentes et pièges à éviter

*   **Délimiteurs ou guillemets incorrects** : L'erreur la plus courante. Si le sniffer échoue, vérifiez manuellement le fichier et spécifiez `delim` et `quote`.
*   **Incohérences de schéma** : Des fichiers CSV avec un nombre de colonnes variable ou des types de données changeants peuvent causer des erreurs. `null_padding = true` et `union_by_name = true` (pour plusieurs fichiers) peuvent aider, mais une inspection manuelle est souvent nécessaire.
*   **Erreurs de conversion de type** : Des valeurs qui ne correspondent pas au type de données inféré ou spécifié (par exemple, du texte dans une colonne `INTEGER`). Utilisez `ignore_errors` ou ajustez les types de colonnes.
*   **Fichiers CSV mal encodés** : DuckDB prend en charge `UTF-8` (par défaut), `UTF-16` et `Latin-1`. D'autres encodages nécessitent une conversion préalable ou l'utilisation de l'extension `encodings` [1].
*   **Ignorer les messages d'erreur** : DuckDB fournit des messages d'erreur détaillés avec des suggestions de correction. Les ignorer peut prolonger le temps de débogage.

### 10. Techniques avancées

*   **`sniff_csv()` pour une analyse approfondie** : La fonction `sniff_csv()` peut être utilisée non seulement pour obtenir le `Prompt` de `read_csv` avec les options détectées, mais aussi pour inspecter les types de colonnes détectés via `unnest(Columns)` [3].
*   **Personnalisation des tables de rejets** : Les noms des tables temporaires `reject_scans` et `reject_errors` peuvent être personnalisés via les options `rejects_scan` et `rejects_table`. Un `rejects_limit` peut également être défini pour limiter le nombre d'erreurs enregistrées [3].
*   **`all_varchar = true`** : Pour les fichiers CSV extrêmement désordonnés où la détection de type est trop complexe, cette option force toutes les colonnes à être lues comme `VARCHAR`, permettant une ingestion brute pour un nettoyage ultérieur [1].
*   **`auto_type_candidates`** : Limiter les types que le sniffer doit considérer peut accélérer la détection ou résoudre des ambiguïtés de type [1].

### 11. Exemples concrets du monde réel

Considérons un fichier `cafes.csv` avec des erreurs délibérées [3] :

```csv
ZIP,Name,Country
1014,"Cafe ""Gedoogt""",Netherlands
1015,"Cafe "De Tuin" Amsterdam",Netherlands
1095,Joost
1872,Cafe Gezellig,Netherlands,5
```

Ce fichier contient :
*   Ligne 3 : Guillemets non échappés dans le nom.
*   Ligne 4 : Valeur manquante pour `Country`.
*   Ligne 5 : Colonne supplémentaire (`5`).

Une lecture naïve échouerait ou ne renverrait qu'une partie des données. En utilisant les options avancées de DuckDB :

```sql
FROM read_csv('cafes.csv',
    auto_detect = false,
    header = true,
    strict_mode = false, -- Permet de gérer les guillemets non échappés et les colonnes en trop
    delim = ',',
    quote = '"',
    escape = '"',
    columns = {'ZIP': 'INT16', 'Name': 'VARCHAR', 'Country': 'VARCHAR'},
    null_padding = true -- Gère les valeurs manquantes avec NULL
);
```

Résultat :

| ZIP | Name                    | Country     |
| --- | ----------------------- | ----------- |
| 1014 | Cafe "Gedoogt"          | Netherlands |
| 1015 | Cafe De Tuin Amsterdam  | Netherlands |
| 1095 | Joost                   | NULL        |
| 1872 | Cafe Gezellig           | Netherlands |

Cet exemple illustre la capacité de DuckDB à 
gérer des fichiers CSV complexes et mal formatés avec un contrôle granulaire.

### 12. Considérations de performance spécifiques

*   **Taille de l'échantillon du sniffer** : Pour les fichiers très volumineux, un `sample_size` trop grand peut entraîner un coût initial significatif. Il est souvent préférable de s'appuyer sur l'échantillonnage par défaut ou de le réduire si le format est connu.
*   **Spécification explicite du schéma** : Fournir les types de colonnes via l'option `columns` ou en utilisant `CREATE TABLE` avant `COPY` peut éviter au sniffer de faire des inférences coûteuses, surtout si les types sont ambigus ou si le fichier est très grand.
*   **`all_varchar = true`** : Bien que pratique pour l'ingestion initiale de données très désordonnées, le traitement ultérieur de ces données sera plus lent car DuckDB devra effectuer des conversions de type à la volée. À utiliser avec parcimonie.
*   **Parallélisation** : DuckDB utilise la parallélisation pour la lecture des CSV. Assurez-vous que votre environnement dispose de suffisamment de cœurs pour en tirer pleinement parti. L'option `parallel` est activée par défaut.
*   **Compression** : DuckDB peut lire des fichiers CSV compressés (gzip, zstd) directement. Bien que cela ajoute un coût de décompression, cela peut réduire les E/S disque pour les très grands fichiers.

### 13. Considérations de scalabilité

DuckDB est conçu pour des charges de travail analytiques sur des machines individuelles, tirant parti de toutes les ressources disponibles (CPU, RAM, SSD). Pour le traitement CSV :

*   **Fichiers uniques volumineux** : DuckDB peut gérer des fichiers CSV de plusieurs centaines de gigaoctets, voire téraoctets, à condition que la mémoire système soit suffisante pour les opérations intermédiaires et que le disque soit rapide.
*   **Multi-fichiers** : La capacité de lire plusieurs fichiers CSV via des motifs glob ou des listes, combinée à `union_by_name`, permet de scaler l'ingestion sur des ensembles de données distribués sur le système de fichiers local.
*   **Intégration avec les écosystèmes de données** : DuckDB s'intègre bien avec des outils comme Apache Arrow et Parquet, permettant des transferts de données efficaces et une scalabilité dans des architectures plus larges (par exemple, en utilisant DuckDB pour le traitement local de données issues d'un lac de données Parquet).

### 14. Considérations de fiabilité et de tolérance aux pannes

La fiabilité du traitement CSV dans DuckDB est renforcée par ses mécanismes de gestion des erreurs :

*   **Messages d'erreur détaillés** : DuckDB fournit des messages d'erreur très précis, indiquant la ligne, la colonne et la nature de l'erreur, ce qui facilite grandement le débogage [3].
*   **Options de récupération d'erreurs** : `ignore_errors` et `store_rejects` offrent des stratégies robustes pour continuer l'ingestion même en présence de données corrompues, évitant ainsi des échecs complets.
*   **`strict_mode`** : Le contrôle de la stricte conformité permet aux utilisateurs de choisir le niveau de tolérance aux erreurs, de la validation rigoureuse à la lecture 
best-effort des fichiers très désordonnés. Cette flexibilité est cruciale pour la fiabilité dans des environnements de données réels où les CSV sont souvent imparfaits [3].

### 15. Recommandations pour la mise en production

Pour une utilisation en production du traitement CSV avec DuckDB, les recommandations suivantes sont essentielles :

*   **Validation et nettoyage des données en amont** : Idéalement, les fichiers CSV devraient être validés et nettoyés avant d'être ingérés. DuckDB peut aider à identifier les problèmes, mais la résolution des problèmes de qualité des données devrait être une étape distincte du pipeline ETL/ELT.
*   **Utilisation de `store_rejects`** : En production, il est fortement recommandé d'utiliser `store_rejects = true` pour capturer toutes les lignes défectueuses et les erreurs associées. Cela permet une surveillance continue de la qualité des données et facilite les processus de correction ou de re-ingestion.
*   **Spécification explicite du schéma et des options** : Pour les charges de travail critiques, évitez de vous fier entièrement à l'auto-détection. Spécifiez explicitement les types de colonnes, les délimiteurs et autres options pour garantir un comportement prévisible et reproductible.
*   **Surveillance des performances** : Surveillez les temps d'ingestion et les ressources utilisées. Ajustez les paramètres comme `sample_size` ou la configuration de la parallélisation si nécessaire pour optimiser les performances.
*   **Gestion des versions des données** : Considérez l'intégration de DuckDB dans un système de gestion des versions des données (par exemple, avec Git ou DVC) pour suivre les modifications des fichiers CSV et des schémas.
*   **Intégration avec des formats plus robustes** : Pour les données qui seront interrogées fréquemment ou qui nécessitent une grande scalabilité, envisagez de convertir les CSV ingérés en formats plus performants et robustes comme Parquet ou Arrow, en utilisant DuckDB comme outil de conversion rapide.

### 16. Références officielles

Voici les liens vers la documentation officielle de DuckDB et d'autres ressources pertinentes :

1.  [DuckDB Documentation: CSV Import Overview](https://duckdb.org/docs/current/data/csv/overview.html)
2.  [DuckDB Blog: DuckDB's CSV Sniffer: Automatic Detection of Types and Dialects](https://duckdb.org/2023/10/27/csv-sniffer.html)
3.  [DuckDB Documentation: Reading Faulty CSV Files](https://duckdb.org/docs/lts/data/csv/reading_faulty_csv_files.html)
4.  [DuckDB Blog: CSV Files: Dethroning Parquet as the Ultimate Storage File Format — or Not?](https://duckdb.org/2024/12/05/csv-files-dethroning-parquet-or-not.html)
5.  [MotherDuck Blog: Taming Wild CSVs: Advanced DuckDB Techniques for Data Engineers](https://motherduck.com/blog/taming-wild-csvs-with-duckdb-data-engineering/)