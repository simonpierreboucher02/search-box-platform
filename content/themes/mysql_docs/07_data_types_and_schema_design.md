# MySQL
## Data Types and Schema Design

### Overview
La conception du schéma et le choix rigoureux des types de données constituent le fondement de la performance, de l'intégrité et de la scalabilité d'une base de données MySQL [1]. Un choix inapproprié de types de données (par exemple, stocker des dates sous forme de chaînes de caractères ou utiliser systématiquement des types `BIGINT` pour de petits entiers) entraîne une consommation excessive de mémoire RAM et de stockage disque, ralentit l'indexation et dégrade l'efficacité du Buffer Pool d'InnoDB [2].

### Core Concepts and Terminology
MySQL propose une large gamme de types de données, classés en plusieurs grandes familles :
*   **Types numériques :** Entiers (`TINYINT`, `SMALLINT`, `MEDIUMINT`, `INT`, `BIGINT`) et décimaux (`DECIMAL`, `FLOAT`, `DOUBLE`).
*   **Types chaînes de caractères :** Longueur fixe (`CHAR`) et longueur variable (`VARCHAR`, `TEXT`, `BLOB`).
*   **Types date et heure :** `DATE`, `TIME`, `DATETIME`, `TIMESTAMP`.
*   **Types spécialisés :** `ENUM`, `SET`, `JSON` [3].

| Type de Donnée | Taille en Octets | Plage de Valeurs / Usage | Recommandation de Production |
| :--- | :--- | :--- | :--- |
| **`TINYINT UNSIGNED`** | 1 octet | 0 à 255 | Idéal pour les statuts, âges, ou booléens (0/1) [1]. |
| **`INT UNSIGNED`** | 4 octets | 0 à ~4,29 milliards | Choix standard pour les identifiants numériques [1]. |
| **`BIGINT UNSIGNED`** | 8 octets | 0 à ~18,4 milliards de milliards | Réservé aux tables à très forte volumétrie (logs, transactions globales). |
| **`DECIMAL(p,s)`** | Variable | Valeurs décimales exactes | **Obligatoire** pour les données financières et monétaires [1]. |
| **`VARCHAR(N)`** | Variable (L+1 ou L+2) | Chaînes de longueur variable | Définir la longueur `N` au plus juste des besoins réels [1]. |
| **`DATETIME`** | 5 à 8 octets | '1000-01-01' à '9999-12-31' | Stocke une date et heure absolue, indépendante du fuseau horaire [1]. |
| **`TIMESTAMP`** | 4 à 7 octets | '1970-01-01' à '2038-01-19' | Converti automatiquement selon le fuseau horaire du serveur [1]. |

### Internal Architecture & Storage Behavior
La manière dont MySQL stocke physiquement les types de données influence directement l'alignement de la mémoire et les performances d'I/O :
1.  **Stockage des VARCHAR :** Un champ `VARCHAR(255)` contenant la chaîne "MySQL" ne consomme que 6 octets sur le disque (5 octets pour les caractères + 1 octet pour enregistrer la longueur). Cependant, lors du traitement des requêtes complexes impliquant des tables temporaires internes en mémoire (par exemple, lors d'un tri `ORDER BY` ou d'un `GROUP BY`), MySQL peut allouer la taille maximale déclarée en mémoire vive, d'où l'importance de ne pas surdimensionner systématiquement la longueur déclarée [1].
2.  **Stockage du type DECIMAL :** Contrairement aux types `FLOAT` et `DOUBLE` qui subissent des approximations d'arrondis en raison de la représentation binaire à virgule flottante, le type `DECIMAL` stocke les nombres sous forme de chaînes de chiffres compactées (4 octets pour chaque groupe de 9 chiffres), garantissant une précision mathématique absolue indispensable pour les calculs financiers [1].

### Common Workflows
*   **Workflow de Normalisation vs Dénormalisation :** La conception d'un schéma de production commence généralement par la troisième forme normale (3NF) pour éliminer la redondance des données et garantir la cohérence via des clés étrangères. Cependant, pour des raisons de performance sur des volumes de données massifs (OLAP), une dénormalisation contrôlée (par exemple, stocker une valeur agrégée directement dans la table parente) peut être introduite pour éviter des jointures trop coûteuses.

### Best Practices & Production Recommendations
*   **Choisir le type le plus petit possible :** Si une colonne ne stockera jamais de valeurs supérieures à 200, utilisez un `TINYINT UNSIGNED` (1 octet) plutôt qu'un `INT` (4 octets). Sur une table de 100 millions de lignes, cette simple décision permet d'économiser 300 Mo de RAM et de disque, optimisant ainsi l'espace disponible dans le Buffer Pool d'InnoDB [1].
*   **Préférer `TIMESTAMP` ou `DATETIME` avec fuseau horaire :** Pour les applications multi-régions, stockez les dates en UTC ou utilisez le type `TIMESTAMP` qui gère automatiquement la conversion de fuseau horaire lors de la lecture/écriture [1].
*   **Éviter les types `TEXT` et `BLOB` volumineux dans les tables fréquemment lues :** InnoDB stocke les colonnes `TEXT/BLOB` volumineuses en dehors de la page de données principale (off-page storage), ce qui nécessite des lectures disques supplémentaires pour y accéder. Si ces colonnes sont indispensables, isolez-les dans une table secondaire liée par une relation 1:1.

### Common Mistakes to Avoid
*   **Utiliser `DOUBLE` ou `FLOAT` pour l'argent :** Stocker des prix ou des soldes bancaires dans des colonnes `FLOAT`. Les erreurs d'arrondi binaire s'accumuleront rapidement, faussant les calculs comptables. Utilisez toujours `DECIMAL` [1].
*   **Abuser du type `VARCHAR(255)` par paresse :** Déclarer toutes les colonnes de texte en `VARCHAR(255)` sans analyser le besoin réel. Cela nuit à l'optimisation de la mémoire lors de la création de tables temporaires internes [1].

### Advanced Techniques
*   **Generated Columns (Colonnes virtuelles) :** Utiliser des colonnes générées pour stocker le résultat d'une expression basée sur d'autres colonnes de la même ligne. Ces colonnes peuvent être `VIRTUAL` (calculées à la volée lors de la lecture) ou `STORED` (calculées lors de l'écriture et stockées physiquement). Les colonnes générées peuvent être indexées, ce qui est particulièrement puissant pour indexer des attributs spécifiques au sein d'un document `JSON` [3].

### Performance, Reliability, and Security Considerations
*   **Performance :** L'utilisation de types de données compacts réduit la taille des index, augmentant ainsi le taux de réussite (hit ratio) du Buffer Pool d'InnoDB en permettant de conserver plus de clés d'index en mémoire vive [2].
*   **Fiabilité :** Définir des contraintes strictes sur les types de données (par exemple, `NOT NULL` combiné avec une valeur par défaut cohérente) pour éviter les comportements imprévisibles liés aux valeurs `NULL` lors des jointures et des agrégations.
*   **Sécurité :** Valider et typer rigoureusement les données au niveau du schéma (par exemple, via des contraintes `CHECK` introduites dans MySQL 8.0) pour empêcher l'insertion de données corrompues ou malveillantes au niveau de la base de données.

### Real-World Example
Exemple de conception de schéma optimisé pour une table de produits e-commerce :

```sql
CREATE TABLE products (
    product_id INT UNSIGNED AUTO_INCREMENT,
    sku VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(10,2) UNSIGNED NOT NULL, -- Précision financière exacte
    stock_quantity SMALLINT UNSIGNED NOT NULL DEFAULT 0, -- Max 65535 unités
    is_active BOOLEAN NOT NULL DEFAULT TRUE, -- Équivalent TINYINT(1)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (product_id),
    UNIQUE KEY uq_sku (sku),
    CONSTRAINT chk_price CHECK (price > 0.00) -- Validation stricte
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

### References
1. [MySQL RJWeb - Best Practices for Datatypes in a MySQL Schema](https://mysql.rjweb.org/doc.php/schema_best_practices_mysql)
2. [JusDB - MySQL Architecture Explained (2026)](https://www.jusdb.com/blog/mysql-architecture-deep-dive-from-query-execution-to-physical-storage)
3. [Oracle - MySQL HeatWave Best Practices Series: Schema Design](https://blogs.oracle.com/mysql/mysql-heatwave-best-practices-series-schema-design)
