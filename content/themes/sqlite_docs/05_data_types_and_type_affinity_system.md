# SQLite
## Data Types and Type Affinity System

### Overview
L'un des aspects les plus originaux et souvent mal compris de SQLite est son système de typage dynamique, connu sous le nom de **Manifest Typing** [1]. Contrairement à la quasi-totalité des autres moteurs SQL qui utilisent un typage statique et rigide (où le type est associé à la colonne), SQLite associe le type de données à la valeur elle-même [1]. Cela offre une flexibilité de développement exceptionnelle, tout en maintenant une compatibilité ascendante avec les types SQL standards grâce au mécanisme d'**affinité de type** [1].

### Core Concepts and Terminology
* **Storage Class (Classe de stockage)** : La représentation physique de la valeur stockée sur le disque. Il existe exactement 5 classes de stockage dans SQLite : `NULL`, `INTEGER`, `REAL`, `TEXT` et `BLOB` [1].
* **Type Affinity (Affinité de type)** : La préférence de type recommandée pour une colonne. Lorsqu'une valeur est insérée, la colonne tente de la conversion vers son affinité, mais ne bloque pas l'insertion si la conversion est impossible [1].
* **STRICT Table (Table stricte)** : Une fonctionnalité moderne (introduite en version 3.37.0) qui permet de désactiver le typage dynamique pour une table spécifique, forçant un comportement de typage rigide classique identique à celui de PostgreSQL ou MySQL [1].

### Storage Classes and Type Affinity

#### Les 5 Classes de Stockage Physiques
Chaque valeur insérée dans la base de données est stockée dans l'une des classes suivantes [1] :

| Classe de Stockage | Description Physique |
| :--- | :--- |
| **NULL** | La valeur est une valeur NULL (absence de données). |
| **INTEGER** | Entier signé, stocké sur 1, 2, 3, 4, 6 ou 8 octets selon la grandeur de la valeur. |
| **REAL** | Nombre à virgule flottante, stocké sous forme de nombre réel IEEE sur 8 octets. |
| **TEXT** | Chaîne de caractères, stockée en utilisant l'encodage de la base (UTF-8, UTF-16BE, UTF-16LE). |
| **BLOB** | Bloc de données binaires (Binary Large Object), stocké exactement tel qu'il a été saisi. |

#### Le Système d'Affinité de Type (Type Affinity)
Pour assurer la compatibilité avec les scripts SQL écrits pour d'autres bases de données, chaque colonne se voit attribuer une affinité de type en fonction du type de données déclaré lors du `CREATE TABLE` [1]. Les 5 affinités disponibles sont :

1. **TEXT** : Convertit les nombres en leur représentation textuelle avant stockage.
2. **NUMERIC** : Tente de convertir la valeur en `INTEGER` ou `REAL` (dans cet ordre de préférence) si le texte représente un nombre valide. Si la conversion échoue, la valeur est stockée telle quelle en `TEXT`.
3. **INTEGER** : Identique à `NUMERIC`, mais force la conversion des réels sans partie fractionnaire (ex: `3.0`) en entiers (`3`).
4. **REAL** : Identique à `NUMERIC`, mais force la conversion des entiers en réels.
5. **BLOB** : N'effectue aucune conversion et stocke la valeur dans sa classe de stockage d'origine.

#### Règles de détermination de l'affinité
L'affinité d'une colonne est déterminée par son type déclaré selon les règles séquentielles suivantes [1] :
* Si le type déclaré contient `"INT"`, l'affinité est **INTEGER** (ex: `INT`, `INTEGER`, `TINYINT`, `BIGINT`).
* Si le type déclaré contient `"CHAR"`, `"CLOB"` ou `"TEXT"`, l'affinité est **TEXT** (ex: `VARCHAR(255)`, `TEXT`, `CHARACTER`).
* Si le type déclaré contient `"BLOB"` ou si aucun type n'est spécifié, l'affinité est **BLOB**.
* Si le type déclaré contient `"REAL"`, `"FLOA"` ou `"DOUB"`, l'affinité est **REAL** (ex: `REAL`, `FLOAT`, `DOUBLE`).
* Dans tous les autres cas, l'affinité est **NUMERIC** (ex: `NUMERIC`, `DECIMAL`, `BOOLEAN`, `DATE`).

### STRICT Tables : Le Typage Rigide Moderne
Pour les développeurs qui préfèrent la sécurité du typage statique traditionnel, SQLite propose les tables `STRICT` [1]. Pour les activer, il suffit d'ajouter le mot-clé `STRICT` à la fin de la déclaration de la table :

```sql
CREATE TABLE users(
    id INTEGER PRIMARY KEY,
    age INTEGER,
    name TEXT,
    salary REAL
) STRICT;
```

Dans une table `STRICT`, SQLite rejette immédiatement toute tentative d'insérer une valeur dont le type ne correspond pas exactement à la colonne déclarée (par exemple, insérer la chaîne `'quinze'` dans la colonne `age` lèvera une erreur `SQLITE_CONSTRAINT`) [1].

### Best Practices and Production Recommendations
* **Utiliser les types de données standard** : Déclarez toujours vos colonnes avec des types reconnus (`INTEGER`, `TEXT`, `REAL`, `BLOB`, `NUMERIC`) pour éviter les surprises d'affinité (par exemple, déclarer un type `POINT` donnera une affinité `INTEGER` à cause du sous-mot `"INT"` à la fin de `"POINT"`) [1].
* **Gérer les booléens et les dates de manière cohérente** : SQLite n'a pas de types natifs pour les booléens et les dates. Stockez les booléens sous forme d'entiers (`0` pour faux, `1` pour vrai) [1]. Pour les dates, choisissez un format unique pour toute votre application : soit des chaînes de caractères au format ISO8601 (`TEXT`), soit des timestamps Unix (`INTEGER`), soit des jours juliens (`REAL`), et utilisez les fonctions de date intégrées pour les manipuler [1].
* **Adopter `STRICT` pour les nouveaux projets** : Si vous construisez une application d'entreprise ou si vous intégrez SQLite dans un système où la cohérence des types est critique, utilisez les tables `STRICT`. Cela permet de détecter les bogues de conversion de type au plus tôt dans le cycle de développement.

### Common Mistakes
* **Croire que SQLite limite la longueur des chaînes** : Déclarer une colonne `VARCHAR(50)` n'empêchera pas SQLite d'y stocker une chaîne de 5000 caractères. Les contraintes de taille entre parenthèses sont purement et simplement ignorées par SQLite [1].
* **Mélanger les types dans une colonne d'index** : En typage dynamique, vous pouvez stocker un entier dans une colonne de texte. Cependant, lors des comparaisons ou des tris, l'entier `2` sera trié différemment de la chaîne `'2'`, ce qui peut fausser les résultats de vos requêtes `ORDER BY` ou de vos recherches indexées [1].

### References
[1] Datatypes In SQLite. https://sqlite.org/datatype3.html
