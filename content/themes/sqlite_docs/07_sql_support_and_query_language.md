# SQLite
## SQL Support and Query Language

### Overview
SQLite implémente un sous-ensemble très large et robuste de la norme SQL-92, tout en y ajoutant des extensions modernes issues des normes SQL:1999, SQL:2003 et SQL:2011 (telles que les expressions de table communes CTE, les fonctions de fenêtrage et le support JSON) [1] [2]. Malgré sa légèreté, SQLite offre un langage de requête extrêmement puissant capable de rivaliser avec les SGBDR de classe entreprise.

### Core Concepts and Terminology
* **Common Table Expressions (CTE)** : Requêtes temporaires nommées définies à l'aide de la clause `WITH`, permettant de simplifier les requêtes complexes et de réaliser des requêtes récursives (utiles pour parcourir des structures hiérarchiques ou des graphes) [1].
* **Window Functions (Fonctions de fenêtrage)** : Fonctions de calcul (comme `ROW_NUMBER()`, `RANK()`, `LEAD()`, `LAG()`) appliquées à un ensemble de lignes associées à la ligne courante sans regrouper les lignes physiques [1].
* **Upsert** : Une extension syntaxique des instructions `INSERT` (comme `ON CONFLICT DO UPDATE`) qui permet de transformer une insertion en mise à jour si une contrainte d'unicité est violée [1].
* **Generated Columns (Colonnes générées)** : Colonnes dont la valeur est calculée automatiquement à partir d'une expression basée sur d'autres colonnes de la même ligne [1].

### SQL Dialect and Modern Features

#### Generated Columns (Colonnes Générées)
SQLite supporte les colonnes générées (aussi appelées colonnes calculées) depuis la version 3.31.0 [1]. Elles peuvent être de deux types :
* **STORED** : La valeur est calculée lors de l'insertion ou de la mise à jour de la ligne, puis stockée physiquement sur le disque. Elle consomme de l'espace disque mais se lit très rapidement.
* **VIRTUAL** (par défaut) : La valeur est recalculée à la volée à chaque lecture de la ligne. Elle ne consomme pas d'espace disque mais utilise du temps CPU lors des requêtes.

Exemple de syntaxe :
```sql
CREATE TABLE products(
    id INTEGER PRIMARY KEY,
    price REAL,
    tax_rate REAL,
    total_price REAL GENERATED ALWAYS AS (price * (1 + tax_rate)) VIRTUAL
);
```

#### UPSERT (ON CONFLICT)
L'UPSERT permet de gérer élégamment les conflits d'unicité lors des insertions [1] :
```sql
INSERT INTO user_clicks(user_id, click_count) 
VALUES(123, 1)
ON CONFLICT(user_id) 
DO UPDATE SET click_count = click_count + 1;
```

#### Common Table Expressions (CTE) Récursifs
SQLite supporte les CTE récursifs, ce qui est particulièrement utile pour générer des séries de données ou parcourir des structures arborescentes en SQL pur [1] :
```sql
WITH RECURSIVE cnt(x) AS (
    SELECT 1
    UNION ALL
    SELECT x + 1 FROM cnt LIMIT 10
)
SELECT x FROM cnt;
```

### Limitations of the SQL Dialect
Bien que très complet, le dialecte SQL de SQLite présente certaines limitations délibérées conçues pour maintenir la bibliothèque légère et simple :
1. **Support limité de `ALTER TABLE`** : SQLite ne supporte que l'ajout de colonnes (`ADD COLUMN`), le renommage de tables (`RENAME TO`) et le renommage de colonnes (`RENAME COLUMN`). Il est impossible de supprimer une colonne (`DROP COLUMN` n'a été ajouté que récemment en version 3.35.0), de modifier le type d'une colonne ou de modifier des contraintes sans recréer la table.
2. **Pas de vérification rigide des types par défaut** : Sauf dans les tables déclarées `STRICT`, les contraintes de type dans les déclarations de colonnes sont traitées comme des affinités et non comme des règles strictes [3].
3. **Pas de support des procédures stockées** : SQLite ne possède pas de langage de programmation procédural interne (comme PL/pgSQL ou T-SQL). Les traitements logiques complexes doivent être effectués dans le code de l'application hôte.

### Best Practices and Production Recommendations
* **Préférer les CTE pour la lisibilité** : Utilisez les expressions de table communes (`WITH`) pour décomposer les requêtes de jointure complexes en étapes logiques lisibles et faciles à maintenir.
* **Utiliser les colonnes générées pour optimiser les index** : Vous pouvez créer un index sur une colonne générée de type `STORED` ou `VIRTUAL` [1]. Cela permet d'accélérer considérablement les requêtes basées sur des expressions complexes sans surcharger le code de l'application.
* **Exploiter les fonctions de fenêtrage pour les rapports** : Pour les applications d'analyse de données locales, utilisez les fonctions de fenêtrage (`PARTITION BY`, `ORDER BY`) pour calculer des moyennes mobiles, des totaux cumulés ou des classements directement en SQL.

### Common Mistakes
* **Tenter d'utiliser des types complexes non supportés** : Déclarer des types comme `VARCHAR(255)` ou `DECIMAL(10,2)` en s'attendant à ce que SQLite lève des erreurs si la taille est dépassée ou si la précision est violée [3].
* **Ignorer les contraintes de clé étrangère** : Par défaut, SQLite ne vérifie pas les contraintes de clé étrangère pour des raisons de compatibilité historique. Vous devez impérativement activer leur vérification à chaque ouverture de connexion en exécutant `PRAGMA foreign_keys = ON;`.

### References
[1] SQLite Documentation (SQL Syntax). https://sqlite.org/docs.html  
[2] Appropriate Uses For SQLite. https://sqlite.org/whentouse.html  
[3] Datatypes In SQLite. https://sqlite.org/datatype3.html
